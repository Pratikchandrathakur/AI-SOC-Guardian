import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — Sentinel-Automator" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const [displayName, setDisplayName] = useState("");
  const [team, setTeam] = useState("");
  const [shift, setShift] = useState("");
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setUserId(data.user.id);
      const { data: p } = await supabase
        .from("profiles")
        .select("display_name,team,shift")
        .eq("id", data.user.id)
        .maybeSingle();
      setDisplayName(p?.display_name ?? "");
      setTeam(p?.team ?? "");
      setShift(p?.shift ?? "");
    });
  }, []);

  const save = async () => {
    if (!userId) return;
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName, team, shift })
      .eq("id", userId);
    if (error) toast.error(error.message);
    else toast.success("Profile saved");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="font-display text-2xl font-semibold">Settings</h1>
      <div className="space-y-3 rounded-lg border border-border bg-card p-5">
        <Field label="Display name" value={displayName} onChange={setDisplayName} />
        <Field label="Team" value={team} onChange={setTeam} />
        <Field label="Shift" value={shift} onChange={setShift} placeholder="e.g. EMEA day" />
        <button
          onClick={save}
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90"
        >
          Save profile
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <div className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
      />
    </label>
  );
}
