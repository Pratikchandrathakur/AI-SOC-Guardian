import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/hunt")({
  head: () => ({ meta: [{ title: "Threat Hunt — Sentinel-Automator" }] }),
  component: HuntPage,
});

function HuntPage() {
  const [q, setQ] = useState("");
  const { data, refetch, isFetching } = useQuery({
    queryKey: ["hunt", q],
    queryFn: async () => {
      let query = supabase
        .from("events")
        .select("id,ts,rule_description,agent_name,src_ip,full_log,rule_level")
        .order("ts", { ascending: false })
        .limit(100);
      if (q)
        query = query.or(
          `rule_description.ilike.%${q}%,full_log.ilike.%${q}%,agent_name.ilike.%${q}%`,
        );
      const { data } = await query;
      return data ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-6">
      <header>
        <h1 className="font-display text-2xl font-semibold">Threat Hunt</h1>
        <p className="text-sm text-muted-foreground">Free-text search across raw Wazuh events.</p>
      </header>
      <div className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") refetch();
          }}
          placeholder="agent_name ilike, rule description, log substring…"
          className="flex-1 rounded-md border border-input bg-background px-3 py-2 font-mono text-sm"
        />
        <button
          onClick={() => refetch()}
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          Hunt
        </button>
      </div>
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-xs">
          <thead className="bg-muted/40 uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">Time</th>
              <th className="px-3 py-2 text-left">Lvl</th>
              <th className="px-3 py-2 text-left">Agent</th>
              <th className="px-3 py-2 text-left">Source</th>
              <th className="px-3 py-2 text-left">Rule</th>
            </tr>
          </thead>
          <tbody>
            {isFetching && (
              <tr>
                <td colSpan={5} className="p-4 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {data?.map((r) => (
              <tr key={r.id} className="border-t border-border align-top">
                <td className="px-3 py-2 font-mono">{new Date(r.ts).toLocaleTimeString()}</td>
                <td className="px-3 py-2 font-mono">{r.rule_level}</td>
                <td className="px-3 py-2">{r.agent_name}</td>
                <td className="px-3 py-2 font-mono">{String(r.src_ip ?? "—")}</td>
                <td className="px-3 py-2">
                  <div>{r.rule_description}</div>
                  <div className="mt-1 truncate font-mono text-[10px] text-muted-foreground">
                    {r.full_log}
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
