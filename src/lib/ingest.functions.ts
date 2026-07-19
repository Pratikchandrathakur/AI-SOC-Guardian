import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { tierFromLevel } from "@/lib/severity";
import { GoogleGenAI } from "@google/genai";

const WazuhEvent = z.object({
  rule: z.object({
    id: z.number().int(),
    level: z.number().int().min(0).max(15),
    description: z.string().max(500),
    mitre: z
      .object({
        tactic: z.array(z.string()).optional().default([]),
        technique: z.array(z.string()).optional().default([]),
      })
      .optional(),
    groups: z.array(z.string()).optional().default([]),
  }),
  agent: z.object({
    id: z.string().max(64),
    name: z.string().max(128).optional(),
    ip: z.string().max(64).optional(),
  }),
  data: z
    .object({
      srcip: z.string().max(64).optional(),
      dstip: z.string().max(64).optional(),
      srcuser: z.string().max(128).optional(),
      dstuser: z.string().max(128).optional(),
    })
    .optional()
    .default({}),
  decoder: z.object({ name: z.string().max(128).optional() }).optional(),
  full_log: z.string().max(8000).optional(),
  location: z.string().max(256).optional(),
  timestamp: z.string().optional(),
});

type WazuhEventT = z.infer<typeof WazuhEvent>;

function shouldPromote(e: WazuhEventT): boolean {
  return (e.rule.level ?? 0) >= 7;
}

async function aiClassify(e: WazuhEventT) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return fallbackClassify(e);
  }
  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Analyze this Wazuh security event and return a JSON object with exactly these keys: category (string, e.g., "Suspicious activity", "Credential brute force"), goal (string, e.g., "Initial access", "Reconnaissance"), confidence (number between 0 and 1), and anomaly (number between 0 and 1, where >0.7 is highly anomalous).
Event: ${JSON.stringify(e)}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    if (response.text) {
      const parsed = JSON.parse(response.text);
      return {
        category: parsed.category || "Suspicious activity",
        goal: parsed.goal || "Reconnaissance",
        confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.8,
        anomaly: typeof parsed.anomaly === "number" ? parsed.anomaly : 0.5,
      };
    }
  } catch (error) {
    console.error("AI Classification failed, using fallback:", error);
  }
  return fallbackClassify(e);
}

function fallbackClassify(e: WazuhEventT) {
  const groups = e.rule.groups.join(",").toLowerCase();
  const desc = e.rule.description.toLowerCase();
  let category = "Suspicious activity";
  let goal = "Reconnaissance";
  if (/brute/.test(desc) || /authentication_failures/.test(groups)) {
    category = "Credential brute force";
    goal = "Initial access";
  } else if (/sqli|sql injection/.test(desc)) {
    category = "Web exploitation";
    goal = "Data exfiltration";
  } else if (/ransom|encrypt/.test(desc)) {
    category = "Ransomware activity";
    goal = "Impact";
  } else if (/malware|trojan|virus/.test(desc)) {
    category = "Malware execution";
    goal = "Execution";
  } else if (/privilege|sudo/.test(desc)) {
    category = "Privilege escalation";
    goal = "Privilege escalation";
  } else if (/lateral|psexec|smb/.test(desc)) {
    category = "Lateral movement";
    goal = "Lateral movement";
  }
  const confidence = Math.min(0.95, 0.55 + e.rule.level * 0.03);
  const anomaly = Math.min(1, e.rule.level / 15 + Math.random() * 0.15);
  return { category, goal, confidence, anomaly };
}

function toSmallintPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value * 100)));
}

export const ingestEvent = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => WazuhEvent.parse(input))
  .handler(async ({ data }) => {
    const ts = data.timestamp ?? new Date().toISOString();
    const severity = tierFromLevel(data.rule.level);
    const promoted = shouldPromote(data);
    const ai = await aiClassify(data);
    const srcIp = data.data?.srcip ?? "0.0.0.0";
    const dstIp = data.data?.dstip ?? "0.0.0.0";

    // ensure rule exists
    await supabaseAdmin.from("rules").upsert(
      {
        id: data.rule.id,
        level: data.rule.level,
        description: data.rule.description,
        groups: data.rule.groups,
        mitre_tactics: data.rule.mitre?.tactic ?? [],
        mitre_techniques: data.rule.mitre?.technique ?? [],
        mitre_ids: [],
        decoder_name: data.decoder?.name ?? null,
      },
      { onConflict: "id" },
    );

    // ensure agent exists (lightweight upsert)
    await supabaseAdmin.from("agents").upsert(
      {
        id: data.agent.id,
        name: data.agent.name ?? data.agent.id,
        ip: data.agent.ip ?? "0.0.0.0",
        status: "active",
        last_keepalive: ts,
      },
      { onConflict: "id" },
    );

    const { data: evt, error: evtErr } = await supabaseAdmin
      .from("events")
      .insert({
        ts,
        agent_id: data.agent.id,
        agent_name: data.agent.name ?? data.agent.id,
        agent_ip: data.agent.ip ?? "0.0.0.0",
        rule_id: data.rule.id,
        rule_level: data.rule.level,
        rule_description: data.rule.description,
        decoder_name: data.decoder?.name ?? null,
        src_ip: srcIp,
        dst_ip: dstIp,
        src_user: data.data?.srcuser ?? null,
        dst_user: data.data?.dstuser ?? null,
        full_log: data.full_log ?? null,
        location: data.location ?? null,
        promoted,
        raw: data as never,
      })
      .select("id")
      .single();
    if (evtErr) throw new Error(evtErr.message);

    if (!promoted) return { event_id: evt.id, alert_id: null as string | null };

    const tactic = data.rule.mitre?.tactic?.[0] ?? null;
    const technique = data.rule.mitre?.technique?.[0] ?? null;
    const slaMinutes =
      severity === "critical" ? 15 : severity === "high" ? 60 : severity === "medium" ? 240 : 1440;

    const { data: alert, error: alertErr } = await supabaseAdmin
      .from("alerts")
      .insert({
        ts,
        event_id: evt.id,
        title: data.rule.description,
        summary: `${data.rule.description} on ${data.agent.name ?? data.agent.id}`,
        severity,
        status: "new",
        rule_id: data.rule.id,
        rule_level: data.rule.level,
        agent_id: data.agent.id,
        agent_name: data.agent.name ?? data.agent.id,
        src_ip: srcIp,
        dst_ip: dstIp,
        mitre_tactic: tactic,
        mitre_technique: technique,
        ai_category: ai.category,
        ai_confidence: toSmallintPercent(ai.confidence),
        ai_reason: `Rule level ${data.rule.level}. ${ai.category} pattern detected on ${data.agent.name ?? data.agent.id}.`,
        attacker_goal: ai.goal,
        anomaly_score: toSmallintPercent(ai.anomaly),
        is_anomaly: ai.anomaly > 0.7,
        kill_chain_phase: tactic,
        triage_queue: true,
        sla_due_at: new Date(Date.now() + slaMinutes * 60_000).toISOString(),
      })
      .select("id")
      .single();
    if (alertErr) throw new Error(alertErr.message);

    return { event_id: evt.id, alert_id: alert.id };
  });
