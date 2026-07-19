import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { executePlaybookAction, type PlaybookActionType } from "./playbooks";

const SEV_RANK: Record<string, number> = { info: 0, low: 1, medium: 2, high: 3, critical: 4 };
const RANK_SEV = ["info", "low", "medium", "high", "critical"] as const;

async function writeAudit(
  actor: string | null,
  action: string,
  entityType: string,
  entityId: string | null,
  after?: Record<string, unknown>,
) {
  await supabaseAdmin.from("audit_log").insert({
    actor_id: actor,
    action,
    entity_type: entityType,
    entity_id: entityId,
    after_state: (after ?? null) as never,
  });
}

/** Cluster open alerts by agent within a 60-min window into incidents. */
export const correlateAlerts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const since = new Date(Date.now() - 60 * 60_000).toISOString();
    const { data: alerts, error } = await supabaseAdmin
      .from("alerts")
      .select("id,agent_id,agent_name,severity,mitre_tactic,title,ts")
      .gte("ts", since)
      .in("status", ["new", "triaged", "investigating"]);
    if (error) throw new Error(error.message);

    // exclude already-linked alerts
    const { data: linked } = await supabaseAdmin.from("incident_alerts").select("alert_id");
    const linkedIds = new Set((linked ?? []).map((r) => r.alert_id));
    const fresh = (alerts ?? []).filter((a) => !linkedIds.has(a.id) && a.agent_id);

    const groups = new Map<string, typeof fresh>();
    for (const a of fresh) {
      const key = a.agent_id as string;
      const arr = groups.get(key) ?? [];
      arr.push(a);
      groups.set(key, arr);
    }

    let createdCount = 0;
    for (const [agentId, group] of groups) {
      if (group.length < 2) continue; // only correlate clusters of 2+
      const topSev = group.reduce((m, a) => Math.max(m, SEV_RANK[a.severity] ?? 0), 0);
      const sev = RANK_SEV[topSev];
      const tactics = Array.from(
        new Set(group.map((a) => a.mitre_tactic).filter(Boolean) as string[]),
      );
      const agentName = group[0].agent_name ?? agentId;
      const narrative = `Auto-correlated ${group.length} alerts on ${agentName}. Tactics: ${tactics.join(", ") || "n/a"}. Primary signal: "${group[0].title}".`;

      const { data: inc, error: incErr } = await supabaseAdmin
        .from("incidents")
        .insert({
          title: `Cluster on ${agentName} — ${group.length} alerts`,
          severity: sev as never,
          status: "new" as never,
          mitre_tactics: tactics,
          ai_narrative: narrative,
          owner_id: context.userId,
        })
        .select("id")
        .single();
      if (incErr) continue;

      await supabaseAdmin
        .from("incident_alerts")
        .insert(group.map((a) => ({ incident_id: inc.id, alert_id: a.id })));
      await writeAudit(context.userId, "incident.create_from_correlation", "incident", inc.id, {
        alert_count: group.length,
        agent_id: agentId,
      });
      createdCount++;
    }
    return { incidents_created: createdCount, alerts_scanned: alerts?.length ?? 0 };
  });

const RuleInput = z.object({
  id: z.number().int().min(100).max(999999),
  level: z.number().int().min(0).max(15),
  description: z.string().min(3).max(500),
  groups: z.array(z.string().max(64)).max(20).default([]),
  mitre_tactics: z.array(z.string().max(64)).max(20).default([]),
  mitre_techniques: z.array(z.string().max(64)).max(20).default([]),
});

export const upsertRule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => RuleInput.parse(input))
  .handler(async ({ data, context }) => {
    // role check via authed client (RLS will enforce; this gives nicer error)
    const { error } = await context.supabase.from("rules").upsert(
      {
        id: data.id,
        level: data.level,
        description: data.description,
        groups: data.groups,
        mitre_tactics: data.mitre_tactics,
        mitre_techniques: data.mitre_techniques,
        mitre_ids: [],
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
    await writeAudit(context.userId, "rule.upsert", "rule", String(data.id), data);
    return { ok: true };
  });

export const deleteRule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.number().int() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("rules").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await writeAudit(context.userId, "rule.delete", "rule", String(data.id));
    return { ok: true };
  });

export const updateAlertStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum([
          "new",
          "triaged",
          "investigating",
          "contained",
          "eradicated",
          "recovered",
          "closed_resolved",
          "closed_false_positive",
        ]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("alerts")
      .update({ status: data.status as never, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await writeAudit(context.userId, `alert.status.${data.status}`, "alert", data.id, {
      status: data.status,
    });
    return { ok: true };
  });

export const resolveIncident = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const now = new Date().toISOString();
    const { data: inc } = await supabaseAdmin
      .from("incidents")
      .select("started_at")
      .eq("id", data.id)
      .single();
    const mttr = inc ? Math.round((Date.now() - new Date(inc.started_at).getTime()) / 1000) : null;
    const { error } = await context.supabase
      .from("incidents")
      .update({
        status: "closed_resolved" as never,
        resolved_at: now,
        mttr_seconds: mttr,
        updated_at: now,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await writeAudit(context.userId, "incident.resolve", "incident", data.id, {
      mttr_seconds: mttr,
    });
    return { ok: true, mttr_seconds: mttr };
  });

export const runPlaybook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    id: z.string().uuid(),
    actionType: z.enum(["webhook", "shell"]),
    target: z.string().min(1),
    payload: z.any().optional()
  }).parse(input))
  .handler(async ({ data, context }) => {
    // 1. Log the initiation
    await writeAudit(context.userId, "playbook.run.started", "playbook", data.id, { target: data.target });
    
    // 2. Execute
    const result = await executePlaybookAction({
      id: data.id,
      type: data.actionType as PlaybookActionType,
      target: data.target,
      payload: data.payload
    });
    
    // 3. Log result
    await writeAudit(context.userId, "playbook.run.completed", "playbook", data.id, {
      target: data.target,
      success: result.success,
      output: result.output.substring(0, 1000)
    });
    
    return result;
  });
