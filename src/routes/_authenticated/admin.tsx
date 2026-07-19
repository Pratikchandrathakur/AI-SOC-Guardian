import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { seedDemoUsers } from "@/lib/seed.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — Sentinel-Automator" }] }),
  component: AdminPage,
});

const DEMO = [
  { role: "admin", email: "admin@sentinel.demo", password: "Sentinel#Admin2026!" },
  { role: "soc_manager", email: "manager@sentinel.demo", password: "Sentinel#Manager2026!" },
  { role: "t3_responder", email: "t3@sentinel.demo", password: "Sentinel#T3resp2026!" },
  { role: "t2_analyst", email: "t2@sentinel.demo", password: "Sentinel#T2anal2026!" },
  { role: "t1_analyst", email: "t1@sentinel.demo", password: "Sentinel#T1anal2026!" },
  { role: "threat_hunter", email: "hunter@sentinel.demo", password: "Sentinel#Hunter2026!" },
];

function AdminPage() {
  const seed = useServerFn(seedDemoUsers);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<string>("");

  const run = async () => {
    setBusy(true);
    try {
      const r = await seed();
      setOut(JSON.stringify(r.results, null, 2));
      toast.success("Demo users seeded");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <header>
        <h1 className="font-display text-2xl font-semibold">Admin Console</h1>
        <p className="text-sm text-muted-foreground">
          Seed the six demo personas, then sign in to each dashboard.
        </p>
      </header>

      <section className="rounded-lg border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Demo personas</h2>
            <p className="text-xs text-muted-foreground">
              Creates auth users and assigns RBAC roles. Idempotent.
            </p>
          </div>
          <button
            onClick={run}
            disabled={busy}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy ? "Seeding…" : "Seed demo users"}
          </button>
        </div>
        <div className="mt-4 overflow-hidden rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">Role</th>
                <th className="px-3 py-2 text-left">Email</th>
                <th className="px-3 py-2 text-left">Password</th>
              </tr>
            </thead>
            <tbody>
              {DEMO.map((u) => (
                <tr key={u.email} className="border-t border-border">
                  <td className="px-3 py-2 font-mono text-xs">{u.role}</td>
                  <td className="px-3 py-2">{u.email}</td>
                  <td className="px-3 py-2 font-mono text-xs">{u.password}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {out && (
          <pre className="mt-4 max-h-64 overflow-auto rounded-md bg-muted/30 p-3 text-xs">
            {out}
          </pre>
        )}
      </section>
    </div>
  );
}
