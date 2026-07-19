import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Crosshair } from "lucide-react";

export const Route = createFileRoute("/_authenticated/iocs")({
  head: () => ({ meta: [{ title: "IoCs — Sentinel-Automator" }] }),
  component: IocsPage,
});

function IocsPage() {
  const { data } = useQuery({
    queryKey: ["iocs-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("iocs")
        .select("*")
        .order("last_seen", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-6 py-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          threat.intel
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold">Indicators of Compromise</h1>
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-surface-1">
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-left font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Indicator</th>
              <th className="px-4 py-2.5">Source</th>
              <th className="px-4 py-2.5">Reputation</th>
              <th className="px-4 py-2.5">Last seen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(data ?? []).map((i) => (
              <tr key={i.id} className="hover:bg-surface-2/40">
                <td className="px-4 py-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 py-0.5 font-mono text-[10px] uppercase">
                    <Crosshair className="size-3" />
                    {i.ioc_type}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-mono text-xs">{i.value}</td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground">{i.source ?? "—"}</td>
                <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                  {i.reputation ?? "—"}
                </td>
                <td className="px-4 py-2.5 font-mono text-[10px] text-muted-foreground">
                  {new Date(i.last_seen).toLocaleString()}
                </td>
              </tr>
            ))}
            {data && data.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-muted-foreground">
                  No IoCs imported.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
