import { createFileRoute, Link } from "@tanstack/react-router";
import { Shield, Activity, Brain, Zap } from "lucide-react";

const HOME_URL = "https://sentinel-spark-63.lovable.app/";
const OG_IMAGE =
  "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/a5450df9-0c70-49f7-8c58-c0e4aec62aad";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sentinel-Automator SOAR — AI SOC-in-a-Box" },
      {
        name: "description",
        content:
          "Wazuh-shape ingest, AI triage, investigator copilot, and one-click containment in a complete SOC platform you can run today.",
      },
      { property: "og:title", content: "Sentinel-Automator SOAR — AI SOC-in-a-Box" },
      {
        property: "og:description",
        content:
          "AI-driven SOC platform modeled on real Wazuh data structures with automated triage and containment.",
      },
      { property: "og:url", content: HOME_URL },
      { property: "og:image", content: OG_IMAGE },
      { name: "twitter:title", content: "Sentinel-Automator SOAR — AI SOC-in-a-Box" },
      {
        name: "twitter:description",
        content: "AI-driven SOC platform modeled on real Wazuh data structures.",
      },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: HOME_URL }],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="absolute inset-0 bg-soc-grid opacity-30" aria-hidden />
      <div
        className="absolute inset-x-0 -top-40 h-[40rem] bg-[radial-gradient(ellipse_at_center,_var(--primary)_0%,_transparent_60%)] opacity-10"
        aria-hidden
      />

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <div className="relative grid size-8 place-items-center rounded-md bg-primary/10 text-primary">
            <Shield className="size-4" />
            <span className="absolute inset-0 rounded-md pulse-ring" aria-hidden />
          </div>
          <div className="leading-tight">
            <div className="font-display text-sm font-semibold">Sentinel-Automator</div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              soar · v1
            </div>
          </div>
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <Link
            to="/login"
            className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-accent/40 hover:text-foreground"
          >
            Login
          </Link>
          <Link
            to="/dashboard"
            className="rounded-md bg-primary px-3 py-1.5 font-medium text-primary-foreground transition hover:opacity-90"
          >
            Open console
          </Link>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-6 pt-16 pb-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2/60 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground backdrop-blur">
            <span className="size-1.5 rounded-full bg-sev-low animate-pulse" /> live ingest ·
            wazuh-shape
          </div>
          <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
            The AI SOC-in-a-Box,
            <br />
            <span className="bg-gradient-to-r from-primary to-status-contained bg-clip-text text-transparent">
              modeled on real Wazuh.
            </span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Ingest events in Wazuh's exact JSON shape. Score every event with an AI anomaly +
            classifier pipeline. Auto-correlate into incidents. Investigate with a streaming
            copilot. Contain with one click. Swap the simulator for a live Wazuh manager tomorrow
            with zero app changes.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/dashboard"
              className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Enter SOC console
            </Link>
            <a
              href="#capabilities"
              className="rounded-md border border-border bg-surface-2/40 px-5 py-2.5 text-sm font-medium backdrop-blur hover:bg-accent/40"
            >
              How it works
            </a>
          </div>
        </div>

        <div id="capabilities" className="mt-24 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Activity,
              h: "Wazuh-shape ingest",
              b: "rule.id, rule.level, MITRE tactics — every field matches the wazuh-alerts-* index.",
            },
            {
              icon: Brain,
              h: "AI pipeline",
              b: "Anomaly score → classifier → correlator → narrative. Structured output, not vibes.",
            },
            {
              icon: Zap,
              h: "One-click containment",
              b: "Isolate hosts, block IPs, disable users. Every action audited with a rollback token.",
            },
            {
              icon: Shield,
              h: "Investigator copilot",
              b: "Streaming chat with tool calls into your alert, agent, and IoC data.",
            },
          ].map(({ icon: Icon, h, b }) => (
            <div
              key={h}
              className="rounded-xl border border-border bg-surface-1/60 p-5 backdrop-blur transition hover:border-primary/40 hover:shadow-elevated"
            >
              <Icon className="size-5 text-primary" />
              <div className="mt-4 font-display text-sm font-semibold">{h}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{b}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-xl border border-border bg-surface-1/40 p-5 font-mono text-xs text-muted-foreground backdrop-blur">
          <div className="mb-2 flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-sev-low" />
            <span className="uppercase tracking-[0.2em]">POST /api/public/wazuh-ingest</span>
          </div>
          <pre className="overflow-x-auto leading-relaxed text-foreground/80">{`{
  "rule": { "id": 5712, "level": 10, "description": "sshd: brute force",
            "mitre": { "tactic": ["Credential Access"], "technique": ["T1110.001"] } },
  "agent": { "id": "001", "name": "web-dmz-01", "ip": "10.0.10.11" },
  "data": { "srcip": "45.137.21.18", "srcuser": "root" },
  "timestamp": "2026-05-29T14:02:11Z"
}`}</pre>
        </div>
      </main>

      <footer className="relative z-10 border-t border-border/60 py-6 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        sentinel-automator · ai soar · built on lovable cloud
      </footer>
    </div>
  );
}
