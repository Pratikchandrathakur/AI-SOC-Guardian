import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, Lock } from "lucide-react";

export const Route = createFileRoute("/_authenticated/playbooks")({
  head: () => ({ meta: [{ title: "Playbooks — Sentinel-Automator" }] }),
  component: PlaybooksPage,
});

function PlaybooksPage() {
  const { data } = useQuery({
    queryKey: ["playbooks-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("playbooks").select("*").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-6 py-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          soar.playbooks
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold">Response playbooks</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {(data ?? []).map((p) => {
          const steps = Array.isArray(p.steps) ? p.steps : [];
          return (
            <div key={p.id} className="rounded-xl border border-border bg-surface-1 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="size-4 text-primary" />
                  <span className="font-display text-base font-semibold">{p.name}</span>
                </div>
                {p.requires_approval && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-sev-medium/30 bg-sev-medium/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-sev-medium">
                    <Lock className="size-2.5" />
                    approval
                  </span>
                )}
              </div>
              {p.description && (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {p.description}
                </p>
              )}
              <div className="mt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                requires: {p.requires_role.replace("_", " ")}
              </div>
              {steps.length > 0 && (
                <ol className="mt-3 space-y-1 text-xs">
                  {steps.slice(0, 6).map((s, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-mono text-muted-foreground">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span>{typeof s === "string" ? s : JSON.stringify(s)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          );
        })}
        {data && data.length === 0 && (
          <div className="md:col-span-2 rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
            No playbooks configured.
          </div>
        )}
      </div>
    </div>
  );
}
