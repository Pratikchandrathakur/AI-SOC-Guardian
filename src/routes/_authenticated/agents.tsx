import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Server } from "lucide-react";

export const Route = createFileRoute("/_authenticated/agents")({
  head: () => ({ meta: [{ title: "Agents — Sentinel-Automator" }] }),
  component: AgentsPage,
});

const statusColor: Record<string, string> = {
  active: "bg-status-contained/15 text-status-contained border-status-contained/30",
  disconnected: "bg-sev-high/15 text-sev-high border-sev-high/30",
  never_connected: "bg-muted text-muted-foreground border-border",
  pending: "bg-sev-medium/15 text-sev-medium border-sev-medium/30",
};

function AgentsPage() {
  const { data } = useQuery({
    queryKey: ["agents-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("agents").select("*").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-6 py-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          soc.agents
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold">Endpoint fleet</h1>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-surface-1">
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-left font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5">Agent</th>
              <th className="px-4 py-2.5">Group</th>
              <th className="px-4 py-2.5">IP</th>
              <th className="px-4 py-2.5">OS</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Last keepalive</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(data ?? []).map((a) => (
              <tr key={a.id} className="hover:bg-surface-2/40">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <Server className="size-3.5 text-muted-foreground" />
                    <span className="font-medium">{a.name}</span>
                  </div>
                  <div className="ml-5 font-mono text-[10px] text-muted-foreground">id {a.id}</div>
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                  {a.agent_group ?? "—"}
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px]">{String(a.ip ?? "—")}</td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground">
                  {[a.os_platform, a.os_version].filter(Boolean).join(" ") || "—"}
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${statusColor[a.status] ?? ""}`}
                  >
                    {a.status.replace("_", " ")}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-mono text-[10px] text-muted-foreground">
                  {a.last_keepalive ? new Date(a.last_keepalive).toLocaleString() : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
