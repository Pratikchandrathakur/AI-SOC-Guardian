import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { upsertRule, deleteRule } from "@/lib/soc-ops.functions";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/rules")({
  head: () => ({ meta: [{ title: "Rules — Sentinel-Automator" }] }),
  component: RulesPage,
});

type RuleForm = {
  id: number;
  level: number;
  description: string;
  groups: string;
  mitre_tactics: string;
  mitre_techniques: string;
};

const emptyForm: RuleForm = {
  id: 100000,
  level: 7,
  description: "",
  groups: "",
  mitre_tactics: "",
  mitre_techniques: "",
};

function RulesPage() {
  const qc = useQueryClient();
  const upsert = useServerFn(upsertRule);
  const del = useServerFn(deleteRule);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<RuleForm | null>(null);

  const { data } = useQuery({
    queryKey: ["rules"],
    queryFn: async () =>
      (await supabase.from("rules").select("*").order("level", { ascending: false })).data ?? [],
  });

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (r) =>
          !search ||
          `${r.id} ${r.description} ${(r.groups as string[]).join(" ")}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      ),
    [data, search],
  );

  const startNew = () => {
    const nextId = Math.max(100000, ...(data ?? []).map((r) => r.id)) + 1;
    setEditing({ ...emptyForm, id: nextId });
  };
  const startEdit = (r: {
    id: number;
    level: number;
    description: string;
    groups: unknown;
    mitre_tactics: unknown;
    mitre_techniques: unknown;
  }) =>
    setEditing({
      id: r.id,
      level: r.level,
      description: r.description,
      groups: (r.groups as string[]).join(", "),
      mitre_tactics: (r.mitre_tactics as string[]).join(", "),
      mitre_techniques: (r.mitre_techniques as string[]).join(", "),
    });

  const save = async () => {
    if (!editing) return;
    try {
      await upsert({
        data: {
          id: editing.id,
          level: editing.level,
          description: editing.description,
          groups: editing.groups
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          mitre_tactics: editing.mitre_tactics
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          mitre_techniques: editing.mitre_techniques
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        },
      });
      toast.success(`Rule ${editing.id} saved`);
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["rules"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const remove = async (id: number) => {
    if (!confirm(`Delete rule ${id}? This cannot be undone.`)) return;
    try {
      await del({ data: { id } });
      toast.success(`Rule ${id} deleted`);
      qc.invalidateQueries({ queryKey: ["rules"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            soc.rules
          </p>
          <h1 className="font-display text-2xl font-semibold">Detection Rules</h1>
          <p className="text-sm text-muted-foreground">
            Threat-hunter / SOC manager / Admin can author rules. RLS enforces this server-side.
          </p>
        </div>
        <button
          onClick={startNew}
          className="rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20"
        >
          + New rule
        </button>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search rules by id, description, group…"
        className="w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-sm outline-none focus:border-primary"
      />

      {editing && (
        <div className="rounded-xl border border-primary/30 bg-surface-1 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold">
              {(data ?? []).some((r) => r.id === editing.id)
                ? `Edit rule ${editing.id}`
                : `New rule ${editing.id}`}
            </h2>
            <button
              onClick={() => setEditing(null)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Rule ID">
              <input
                type="number"
                value={editing.id}
                onChange={(e) => setEditing({ ...editing, id: Number(e.target.value) })}
                className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm"
              />
            </Field>
            <Field label="Level (0–15)">
              <input
                type="number"
                min={0}
                max={15}
                value={editing.level}
                onChange={(e) => setEditing({ ...editing, level: Number(e.target.value) })}
                className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm"
              />
            </Field>
            <Field label="Description" className="md:col-span-2">
              <input
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm"
              />
            </Field>
            <Field label="Groups (comma-separated)" className="md:col-span-2">
              <input
                value={editing.groups}
                onChange={(e) => setEditing({ ...editing, groups: e.target.value })}
                placeholder="authentication_failures, syslog"
                className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm"
              />
            </Field>
            <Field label="MITRE tactics">
              <input
                value={editing.mitre_tactics}
                onChange={(e) => setEditing({ ...editing, mitre_tactics: e.target.value })}
                placeholder="initial_access, execution"
                className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm"
              />
            </Field>
            <Field label="MITRE techniques">
              <input
                value={editing.mitre_techniques}
                onChange={(e) => setEditing({ ...editing, mitre_techniques: e.target.value })}
                placeholder="T1110, T1059"
                className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm"
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              onClick={save}
              className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
            >
              Save rule
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">ID</th>
              <th className="px-3 py-2 text-left">Lvl</th>
              <th className="px-3 py-2 text-left">Description</th>
              <th className="px-3 py-2 text-left">Groups</th>
              <th className="px-3 py-2 text-left">MITRE</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-3 py-2 font-mono">{r.id}</td>
                <td className="px-3 py-2 font-mono">{r.level}</td>
                <td className="px-3 py-2">{r.description}</td>
                <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                  {(r.groups as string[]).join(", ")}
                </td>
                <td className="px-3 py-2 font-mono text-xs">
                  {(r.mitre_tactics as string[]).join(", ")}
                </td>
                <td className="px-3 py-2 text-right">
                  <div className="inline-flex gap-1">
                    <button
                      onClick={() => startEdit(r)}
                      className="rounded-md border border-border bg-surface-2 px-2 py-1 text-[11px] hover:bg-accent/40"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => remove(r.id)}
                      className="rounded-md border border-sev-critical/40 bg-sev-critical/10 px-2 py-1 text-[11px] text-sev-critical hover:bg-sev-critical/20"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-muted-foreground">
                  No rules match. Click <span className="text-primary">+ New rule</span> to add one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="mb-1 block font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
