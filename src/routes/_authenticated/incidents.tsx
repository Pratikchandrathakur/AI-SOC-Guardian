import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { SeverityBadge } from "@/components/severity-badge";
import { formatStatus, statusToken } from "@/lib/severity";
import { correlateAlerts, resolveIncident } from "@/lib/soc-ops.functions";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/incidents")({
  head: () => ({ meta: [{ title: "Incidents — Sentinel-Automator" }] }),
  component: IncidentsPage,
});

function IncidentsPage() {
  const qc = useQueryClient();
  const correlate = useServerFn(correlateAlerts);
  const resolve = useServerFn(resolveIncident);
  const [busy, setBusy] = useState(false);

  const { data } = useQuery({
    queryKey: ["incidents-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("incidents")
        .select("*")
        .order("started_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const runCorrelate = async () => {
    setBusy(true);
    try {
      const res = await correlate();
      toast.success(
        `Correlated ${res.alerts_scanned} alerts → ${res.incidents_created} incident(s)`,
      );
      qc.invalidateQueries({ queryKey: ["incidents-list"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onResolve = async (id: string) => {
    try {
      const res = await resolve({ data: { id } });
      toast.success(`Resolved · MTTR ${res.mttr_seconds ?? 0}s`);
      qc.invalidateQueries({ queryKey: ["incidents-list"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-6 py-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            soc.incidents
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold">Active incidents</h1>
        </div>
        <button
          onClick={runCorrelate}
          disabled={busy}
          className="rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 disabled:opacity-50"
        >
          {busy ? "Correlating…" : "Run AI correlation"}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(data ?? []).map((i) => (
          <div key={i.id} className="rounded-xl border border-border bg-surface-1 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate font-display text-base font-semibold">{i.title}</div>
                <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  started {new Date(i.started_at).toLocaleString()}
                </div>
              </div>
              <SeverityBadge severity={i.severity} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${statusToken[i.status] ?? ""}`}
              >
                {formatStatus(i.status)}
              </span>
              {(i.mitre_tactics ?? []).slice(0, 4).map((t: string) => (
                <span
                  key={t}
                  className="rounded-md border border-border bg-surface-2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground"
                >
                  {t}
                </span>
              ))}
            </div>
            {i.ai_narrative && (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{i.ai_narrative}</p>
            )}
            {i.status !== "closed_resolved" && (
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => onResolve(i.id)}
                  className="rounded-md border border-status-resolved/40 bg-status-resolved/10 px-2.5 py-1 text-[11px] text-status-resolved hover:bg-status-resolved/20"
                >
                  Mark resolved
                </button>
              </div>
            )}
          </div>
        ))}
        {data && data.length === 0 && (
          <div className="md:col-span-2 rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
            No incidents yet. Click{" "}
            <span className="font-medium text-primary">Run AI correlation</span> to cluster open
            alerts into incidents.
          </div>
        )}
      </div>
    </div>
  );
}
