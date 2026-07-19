import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { SeverityBadge } from "@/components/severity-badge";
import { formatStatus, statusToken } from "@/lib/severity";
import { Bell, FolderOpen, Server, Activity } from "lucide-react";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "SOC Dashboard — Sentinel-Automator" }] }),
  component: Dashboard,
});

type AlertRow = {
  id: string;
  title: string;
  severity: "info" | "low" | "medium" | "high" | "critical";
  status: string;
  agent_name: string | null;
  src_ip: unknown;
  ts: string;
  ai_category: string | null;
};

function useRealtimeKey() {
  const [k, setK] = useState(0);
  useEffect(() => {
    const ch = supabase
      .channel("dash-alerts")
      .on("postgres_changes", { event: "*", schema: "public", table: "alerts" }, () =>
        setK((x) => x + 1),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);
  return k;
}

function Dashboard() {
  const rtKey = useRealtimeKey();

  const stats = useQuery({
    queryKey: ["dash-stats", rtKey],
    queryFn: async () => {
      const since = new Date(Date.now() - 24 * 3600_000).toISOString();
      const [a, openA, inc, agentsQ] = await Promise.all([
        supabase.from("alerts").select("*", { count: "exact", head: true }).gte("ts", since),
        supabase
          .from("alerts")
          .select("*", { count: "exact", head: true })
          .in("status", ["new", "triaged", "investigating"]),
        supabase
          .from("incidents")
          .select("*", { count: "exact", head: true })
          .not("status", "in", "(closed_resolved,closed_false_positive)"),
        supabase.from("agents").select("status"),
      ]);
      const agentsActive = (agentsQ.data ?? []).filter((x) => x.status === "active").length;
      return {
        last24: a.count ?? 0,
        open: openA.count ?? 0,
        incidents: inc.count ?? 0,
        agents: agentsActive,
        total: agentsQ.data?.length ?? 0,
      };
    },
  });

  const sevBreakdown = useQuery({
    queryKey: ["dash-sev", rtKey],
    queryFn: async () => {
      const since = new Date(Date.now() - 24 * 3600_000).toISOString();
      const { data } = await supabase.from("alerts").select("severity").gte("ts", since);
      const map = { info: 0, low: 0, medium: 0, high: 0, critical: 0 } as Record<string, number>;
      (data ?? []).forEach((r) => {
        map[r.severity] = (map[r.severity] ?? 0) + 1;
      });
      return map;
    },
  });

  const recent = useQuery<AlertRow[]>({
    queryKey: ["dash-recent", rtKey],
    queryFn: async () => {
      const { data } = await supabase
        .from("alerts")
        .select("id,title,severity,status,agent_name,src_ip,ts,ai_category")
        .order("ts", { ascending: false })
        .limit(10);
      return (data ?? []) as AlertRow[];
    },
  });

  const cards = [
    { label: "Alerts (24h)", value: stats.data?.last24 ?? "—", icon: Bell, to: "/alerts" },
    { label: "Open alerts", value: stats.data?.open ?? "—", icon: Activity, to: "/alerts" },
    {
      label: "Active incidents",
      value: stats.data?.incidents ?? "—",
      icon: FolderOpen,
      to: "/incidents",
    },
    {
      label: "Agents online",
      value: stats.data ? `${stats.data.agents}/${stats.data.total}` : "—",
      icon: Server,
      to: "/agents",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-6 py-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            soc.dashboard
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold">
            Real-time situational overview
          </h1>
        </div>
        <Link
          to="/simulator"
          className="rounded-md border border-border bg-surface-2 px-3 py-1.5 text-xs font-medium hover:bg-accent/40"
        >
          Open simulator
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.label}
            to={c.to}
            className="group rounded-xl border border-border bg-surface-1 p-4 transition hover:border-primary/40"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                {c.label}
              </span>
              <c.icon className="size-4 text-muted-foreground group-hover:text-primary" />
            </div>
            <div className="mt-3 font-display text-3xl font-semibold tabular-nums">{c.value}</div>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface-1 p-5 lg:col-span-1">
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            severity · 24h
          </div>
          <div className="mt-4 space-y-2.5">
            {(["critical", "high", "medium", "low", "info"] as const).map((s) => {
              const v = sevBreakdown.data?.[s] ?? 0;
              const total = Object.values(sevBreakdown.data ?? {}).reduce((a, b) => a + b, 0) || 1;
              const pct = Math.round((v / total) * 100);
              return (
                <div key={s}>
                  <div className="flex justify-between text-xs">
                    <SeverityBadge severity={s} />
                    <span className="tabular-nums text-muted-foreground">{v}</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-3">
                    <div className={`h-full bg-sev-${s}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface-1 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              recent alerts
            </div>
            <Link to="/alerts" className="text-xs text-primary hover:underline">
              View all →
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {(recent.data ?? []).map((a) => (
              <li
                key={a.id}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-3 text-sm"
              >
                <SeverityBadge severity={a.severity} />
                <div className="min-w-0">
                  <div className="truncate font-medium">{a.title}</div>
                  <div className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                    {a.agent_name ?? "—"} · src {String(a.src_ip ?? "—")} ·{" "}
                    {a.ai_category ?? "uncategorized"}
                  </div>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide ${statusToken[a.status] ?? ""}`}
                >
                  {formatStatus(a.status)}
                </span>
              </li>
            ))}
            {recent.data && recent.data.length === 0 && (
              <li className="px-5 py-10 text-center text-sm text-muted-foreground">
                No alerts yet. Start the{" "}
                <Link to="/simulator" className="text-primary hover:underline">
                  simulator
                </Link>{" "}
                to seed activity.
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
