import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/_authenticated/audit")({
  head: () => ({ meta: [{ title: "Audit — Sentinel-Automator" }] }),
  component: AuditPage,
});

function AuditPage() {
  const [q, setQ] = useState("");
  const [entity, setEntity] = useState<string>("all");

  const { data, isLoading } = useQuery({
    queryKey: ["audit"],
    queryFn: async () =>
      (
        await supabase
          .from("audit_log")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(500)
      ).data ?? [],
  });

  const entities = useMemo(
    () => Array.from(new Set((data ?? []).map((r) => r.entity_type))),
    [data],
  );
  const filtered = useMemo(() => {
    return (data ?? []).filter((r) => {
      if (entity !== "all" && r.entity_type !== entity) return false;
      if (
        q &&
        !`${r.action} ${r.entity_type} ${r.entity_id ?? ""}`.toLowerCase().includes(q.toLowerCase())
      )
        return false;
      return true;
    });
  }, [data, q, entity]);

  const exportCsv = () => {
    const rows = [
      ["time", "actor", "action", "entity_type", "entity_id"],
      ...filtered.map((r) => [
        r.created_at,
        r.actor_id ?? "system",
        r.action,
        r.entity_type,
        r.entity_id ?? "",
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Audit Log</h1>
          <p className="text-sm text-muted-foreground">
            Tamper-evident record of privileged actions. Manager/Admin only.
          </p>
        </div>
        <button
          onClick={exportCsv}
          className="rounded-md border border-border bg-surface-2 px-2.5 py-1 text-xs hover:bg-accent/40"
        >
          Export CSV
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-1 p-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search action / entity…"
          className="flex-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs outline-none focus:border-primary"
        />
        <select
          value={entity}
          onChange={(e) => setEntity(e.target.value)}
          className="rounded-md border border-border bg-background px-2 py-1 text-xs"
        >
          <option value="all">All entities</option>
          {entities.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
        <span className="font-mono text-[10px] text-muted-foreground">
          {filtered.length} / {data?.length ?? 0}
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-xs">
          <thead className="bg-muted/40 uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">Time</th>
              <th className="px-3 py-2 text-left">Actor</th>
              <th className="px-3 py-2 text-left">Action</th>
              <th className="px-3 py-2 text-left">Entity</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={4} className="p-4 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="p-6 text-center text-xs text-muted-foreground">
                  <div className="space-y-1">
                    <p>No audit entries visible.</p>
                    <p>Two reasons this can be empty:</p>
                    <p>
                      1. Your role is below{" "}
                      <span className="font-mono text-foreground">soc_manager</span>. Audit is
                      restricted by RLS to manager/admin accounts. Sign in with an admin/manager
                      demo user (see{" "}
                      <span className="font-mono text-foreground">CREDENTIALS.md</span>).
                    </p>
                    <p>
                      2. No privileged actions have happened yet. Go to{" "}
                      <span className="font-mono text-foreground">Rules</span> (edit one),{" "}
                      <span className="font-mono text-foreground">Alerts</span> (change a status),
                      or <span className="font-mono text-foreground">Incidents</span> (run AI
                      correlation / resolve) — entries appear here instantly.
                    </p>
                  </div>
                </td>
              </tr>
            )}
            {filtered.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-3 py-2 font-mono">{new Date(r.created_at).toLocaleString()}</td>
                <td className="px-3 py-2 font-mono">{r.actor_id?.slice(0, 8) ?? "system"}</td>
                <td className="px-3 py-2 font-mono">{r.action}</td>
                <td className="px-3 py-2 font-mono">
                  {r.entity_type}/{r.entity_id ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
