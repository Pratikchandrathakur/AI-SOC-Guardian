import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { SeverityBadge } from "@/components/severity-badge";
import { formatStatus, statusToken, type Severity } from "@/lib/severity";
import { updateAlertStatus } from "@/lib/soc-ops.functions";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/alerts")({
  head: () => ({ meta: [{ title: "Alerts — Sentinel-Automator" }] }),
  component: AlertsPage,
});

type Alert = {
  id: string;
  title: string;
  severity: Severity;
  status: string;
  agent_name: string | null;
  src_ip: unknown;
  ts: string;
  ai_category: string | null;
  ai_confidence: number | null;
  mitre_tactic: string | null;
  rule_id: number | null;
  rule_level: number | null;
};

function AlertsPage() {
  const qc = useQueryClient();
  const updateStatusFn = useServerFn(updateAlertStatus);
  const [sev, setSev] = useState<Severity | "all">("all");
  const [status, setStatus] = useState<string>("open");

  useEffect(() => {
    const ch = supabase
      .channel("alerts-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "alerts" }, () =>
        qc.invalidateQueries({ queryKey: ["alerts-list"] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);

  const { data, isLoading } = useQuery<Alert[]>({
    queryKey: ["alerts-list", sev, status],
    queryFn: async () => {
      let q = supabase
        .from("alerts")
        .select(
          "id,title,severity,status,agent_name,src_ip,ts,ai_category,ai_confidence,mitre_tactic,rule_id,rule_level",
        )
        .order("ts", { ascending: false })
        .limit(200);
      if (sev !== "all") q = q.eq("severity", sev);
      if (status === "open") q = q.in("status", ["new", "triaged", "investigating"] as const);
      else if (status !== "all")
        q = q.eq("status", status as "closed_resolved" | "closed_false_positive");
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Alert[];
    },
  });

  const updateStatus = async (
    id: string,
    newStatus:
      | "new"
      | "triaged"
      | "investigating"
      | "contained"
      | "closed_resolved"
      | "closed_false_positive",
  ) => {
    try {
      await updateStatusFn({ data: { id, status: newStatus } });
      toast.success(`Alert → ${formatStatus(newStatus)}`);
      qc.invalidateQueries({ queryKey: ["alerts-list"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-6 py-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          soc.alerts
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold">Alert queue</h1>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-1 p-2">
        <span className="ml-2 mr-1 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          severity
        </span>
        {(["all", "critical", "high", "medium", "low", "info"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSev(s as Severity | "all")}
            className={`rounded-md px-2.5 py-1 text-xs capitalize transition ${sev === s ? "bg-primary text-primary-foreground" : "hover:bg-accent/40"}`}
          >
            {s}
          </button>
        ))}
        <div className="mx-2 h-5 w-px bg-border" />
        <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          status
        </span>
        {[
          ["open", "Open"],
          ["all", "All"],
          ["closed_resolved", "Resolved"],
          ["closed_false_positive", "FP"],
        ].map(([v, l]) => (
          <button
            key={v}
            onClick={() => setStatus(v)}
            className={`rounded-md px-2.5 py-1 text-xs transition ${status === v ? "bg-primary text-primary-foreground" : "hover:bg-accent/40"}`}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-surface-1">
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-left font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5">Sev</th>
              <th className="px-4 py-2.5">Title / Agent</th>
              <th className="px-4 py-2.5">AI</th>
              <th className="px-4 py-2.5">MITRE</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">When</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && data && data.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  No alerts match these filters.
                </td>
              </tr>
            )}
            {(data ?? []).map((a) => (
              <tr key={a.id} className="hover:bg-surface-2/40">
                <td className="px-4 py-2.5">
                  <SeverityBadge severity={a.severity} />
                </td>
                <td className="px-4 py-2.5">
                  <div className="font-medium">{a.title}</div>
                  <div className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                    {a.agent_name ?? "—"} · src {String(a.src_ip ?? "—")} · rule {a.rule_id ?? "?"}{" "}
                    · L{a.rule_level ?? "?"}
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  <div className="text-xs">{a.ai_category ?? "—"}</div>
                  <div className="font-mono text-[10px] text-muted-foreground">
                    {a.ai_confidence ? `${Math.round(a.ai_confidence * 100)}% conf` : "—"}
                  </div>
                </td>
                <td className="px-4 py-2.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  {a.mitre_tactic ?? "—"}
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide ${statusToken[a.status] ?? ""}`}
                  >
                    {formatStatus(a.status)}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-mono text-[10px] text-muted-foreground">
                  {new Date(a.ts).toLocaleString()}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="inline-flex gap-1">
                    {a.status === "new" && (
                      <button
                        onClick={() => updateStatus(a.id, "investigating")}
                        className="rounded-md border border-border bg-surface-2 px-2 py-1 text-[11px] hover:bg-accent/40"
                      >
                        Investigate
                      </button>
                    )}
                    {["new", "triaged", "investigating"].includes(a.status) && (
                      <>
                        <button
                          onClick={() => updateStatus(a.id, "contained")}
                          className="rounded-md border border-status-contained/40 bg-status-contained/10 px-2 py-1 text-[11px] text-status-contained hover:bg-status-contained/20"
                        >
                          Contain
                        </button>
                        <button
                          onClick={() => updateStatus(a.id, "closed_false_positive")}
                          className="rounded-md border border-border bg-surface-2 px-2 py-1 text-[11px] text-muted-foreground hover:bg-accent/40"
                        >
                          FP
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
