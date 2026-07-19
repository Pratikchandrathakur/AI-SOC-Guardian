import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Reports — Sentinel-Automator" }] }),
  component: ReportsPage,
});

type Window = "24h" | "7d" | "30d";
const windowMs: Record<Window, number> = {
  "24h": 86_400_000,
  "7d": 604_800_000,
  "30d": 2_592_000_000,
};
const sevOrder = ["critical", "high", "medium", "low", "info"] as const;
const sevColor: Record<string, string> = {
  critical: "bg-sev-critical",
  high: "bg-sev-high",
  medium: "bg-sev-medium",
  low: "bg-sev-low",
  info: "bg-sev-info",
};

function ReportsPage() {
  const [win, setWin] = useState<Window>("7d");
  const since = useMemo(() => new Date(Date.now() - windowMs[win]).toISOString(), [win]);

  const { data: stats } = useQuery({
    queryKey: ["report-stats", win],
    queryFn: async () => {
      const [alerts, incidents, agents, audit] = await Promise.all([
        supabase
          .from("alerts")
          .select("id,severity,status,ts,mitre_tactic,agent_name")
          .gte("ts", since),
        supabase
          .from("incidents")
          .select("id,status,severity,mttr_seconds,started_at,resolved_at")
          .gte("started_at", since),
        supabase.from("agents").select("status"),
        supabase.from("audit_log").select("action").gte("created_at", since),
      ]);
      return {
        alerts: alerts.data ?? [],
        incidents: incidents.data ?? [],
        agents: agents.data ?? [],
        audit: audit.data ?? [],
      };
    },
  });

  const by = <T, K extends string>(arr: T[], key: (x: T) => K) =>
    arr.reduce(
      (acc, x) => {
        const k = key(x);
        acc[k] = (acc[k] ?? 0) + 1;
        return acc;
      },
      {} as Record<K, number>,
    );

  const sevDist = stats ? by(stats.alerts, (a) => (a as { severity: string }).severity) : {};
  const incStatus = stats ? by(stats.incidents, (i) => (i as { status: string }).status) : {};
  const tactics = stats
    ? by(
        stats.alerts.filter((a) => (a as { mitre_tactic: string | null }).mitre_tactic),
        (a) => (a as { mitre_tactic: string }).mitre_tactic,
      )
    : {};
  const topAgents = stats
    ? Object.entries(
        by(
          stats.alerts.filter((a) => (a as { agent_name: string | null }).agent_name),
          (a) => (a as { agent_name: string }).agent_name,
        ),
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
    : [];

  const openIncidents = Object.entries(incStatus)
    .filter(([k]) => k !== "closed_resolved" && k !== "closed_false_positive")
    .reduce((s, [, v]) => s + (v as number), 0);
  const resolvedIncidents =
    stats?.incidents.filter((i) => (i as { resolved_at: string | null }).resolved_at) ?? [];
  const mttrAvg = resolvedIncidents.length
    ? Math.round(
        resolvedIncidents.reduce(
          (s, i) => s + ((i as { mttr_seconds: number | null }).mttr_seconds ?? 0),
          0,
        ) / resolvedIncidents.length,
      )
    : 0;
  const sevMax = Math.max(1, ...Object.values(sevDist));
  const tacMax = Math.max(1, ...Object.values(tactics));

  const exportCsv = () => {
    if (!stats) return;
    const rows = [
      ["id", "severity", "status", "ts", "mitre_tactic", "agent"],
      ...stats.alerts.map((a) => {
        const x = a as {
          id: string;
          severity: string;
          status: string;
          ts: string;
          mitre_tactic: string | null;
          agent_name: string | null;
        };
        return [x.id, x.severity, x.status, x.ts, x.mitre_tactic ?? "", x.agent_name ?? ""];
      }),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `soc-alerts-${win}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV downloaded");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6 print:max-w-none">
      <header className="flex flex-wrap items-end justify-between gap-3 print:block">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            soc.reports
          </p>
          <h1 className="font-display text-2xl font-semibold">Executive Report</h1>
          <p className="text-sm text-muted-foreground">
            Window: last {win} · generated {new Date().toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          {(["24h", "7d", "30d"] as const).map((w) => (
            <button
              key={w}
              onClick={() => setWin(w)}
              className={`rounded-md px-2.5 py-1 text-xs ${win === w ? "bg-primary text-primary-foreground" : "border border-border bg-surface-2 hover:bg-accent/40"}`}
            >
              {w}
            </button>
          ))}
          <button
            onClick={exportCsv}
            className="rounded-md border border-border bg-surface-2 px-2.5 py-1 text-xs hover:bg-accent/40"
          >
            Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs text-primary hover:bg-primary/20"
          >
            Export PDF
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Total alerts" value={stats?.alerts.length ?? 0} />
        <Stat label="Open incidents" value={openIncidents} />
        <Stat label="Resolved incidents" value={resolvedIncidents.length} />
        <Stat
          label="Avg MTTR"
          value={mttrAvg ? `${Math.floor(mttrAvg / 60)}m ${mttrAvg % 60}s` : "—"}
        />
        <Stat label="Audit events" value={stats?.audit.length ?? 0} />
      </div>

      <Section title="Alert severity distribution">
        {sevOrder.filter((s) => sevDist[s]).length === 0 ? (
          <p className="text-sm text-muted-foreground">No alerts in window.</p>
        ) : (
          <div className="space-y-2">
            {sevOrder.map((s) =>
              sevDist[s] ? (
                <div key={s} className="flex items-center gap-3">
                  <div className="w-20 font-mono text-[11px] uppercase text-muted-foreground">
                    {s}
                  </div>
                  <div className="h-3 flex-1 overflow-hidden rounded bg-surface-2">
                    <div
                      className={`h-full ${sevColor[s]}`}
                      style={{ width: `${(sevDist[s] / sevMax) * 100}%` }}
                    />
                  </div>
                  <div className="w-10 text-right font-mono text-xs">{sevDist[s]}</div>
                </div>
              ) : null,
            )}
          </div>
        )}
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title="Top MITRE tactics">
          {Object.keys(tactics).length === 0 ? (
            <p className="text-sm text-muted-foreground">No MITRE-tagged alerts.</p>
          ) : (
            <div className="space-y-2">
              {Object.entries(tactics)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 8)
                .map(([t, c]) => (
                  <div key={t} className="flex items-center gap-3">
                    <div className="w-32 truncate font-mono text-[11px] uppercase text-muted-foreground">
                      {t}
                    </div>
                    <div className="h-2 flex-1 overflow-hidden rounded bg-surface-2">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${(c / tacMax) * 100}%` }}
                      />
                    </div>
                    <div className="w-8 text-right font-mono text-xs">{c}</div>
                  </div>
                ))}
            </div>
          )}
        </Section>
        <Section title="Top targeted agents">
          {topAgents.length === 0 ? (
            <p className="text-sm text-muted-foreground">No agent data.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {topAgents.map(([a, c]) => (
                <li
                  key={a}
                  className="flex items-center justify-between rounded-md border border-border bg-surface-2 px-3 py-2"
                >
                  <span className="font-mono text-xs">{a}</span>
                  <span className="rounded bg-primary/15 px-2 py-0.5 font-mono text-[10px] text-primary">
                    {c} alerts
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Incident status breakdown">
        {Object.keys(incStatus).length === 0 ? (
          <p className="text-sm text-muted-foreground">No incidents in window.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
            {Object.entries(incStatus).map(([k, v]) => (
              <li key={k} className="rounded-md border border-border bg-surface-2 px-3 py-2">
                <div className="font-mono text-[10px] uppercase text-muted-foreground">
                  {k.replace(/_/g, " ")}
                </div>
                <div className="mt-0.5 font-display text-xl font-semibold">{v}</div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 font-display text-2xl font-semibold">{value}</div>
    </div>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <h2 className="mb-3 font-display text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}
