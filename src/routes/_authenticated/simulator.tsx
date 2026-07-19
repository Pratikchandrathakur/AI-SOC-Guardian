import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ingestEvent } from "@/lib/ingest.functions";
import { pickScenario, scenarios } from "@/lib/simulator-scenarios";
import { useEffect, useRef, useState } from "react";
import { Play, Pause, Zap } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/simulator")({
  head: () => ({ meta: [{ title: "Event Simulator — Sentinel-Automator" }] }),
  component: SimulatorPage,
});

type LogEntry = { ts: string; ok: boolean; scenario: string; alertId: string | null };

function SimulatorPage() {
  const ingest = useServerFn(ingestEvent);
  const [running, setRunning] = useState(false);
  const [rate, setRate] = useState(20); // per minute
  const [log, setLog] = useState<LogEntry[]>([]);
  const [counts, setCounts] = useState({ events: 0, alerts: 0 });
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const fire = async (scenarioName?: string) => {
    const sc = scenarioName
      ? (scenarios.find((s) => s.name === scenarioName) ?? pickScenario())
      : pickScenario();
    const payload = sc.build();
    try {
      const res = await (
        ingest as (opts: {
          data: unknown;
        }) => Promise<{ event_id: string; alert_id: string | null }>
      )({ data: payload });
      setCounts((c) => ({ events: c.events + 1, alerts: c.alerts + (res.alert_id ? 1 : 0) }));
      setLog((l) =>
        [
          { ts: new Date().toISOString(), ok: true, scenario: sc.name, alertId: res.alert_id },
          ...l,
        ].slice(0, 30),
      );
    } catch (e) {
      setLog((l) =>
        [{ ts: new Date().toISOString(), ok: false, scenario: sc.name, alertId: null }, ...l].slice(
          0,
          30,
        ),
      );
      toast.error(e instanceof Error ? e.message : "Ingest failed");
    }
  };

  useEffect(() => {
    if (!running) {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
      return;
    }
    const ms = Math.max(200, Math.round(60_000 / rate));
    timer.current = setInterval(() => {
      void fire();
    }, ms);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, rate]);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-6 py-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          soc.simulator
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold">Wazuh-shape event simulator</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Emits realistic events through the same ingest pipeline a live Wazuh manager would use.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-xl border border-border bg-surface-1 p-5">
          <div className="flex items-center justify-between">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              controls
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px]">
              <span
                className={`size-1.5 rounded-full ${running ? "bg-status-contained animate-pulse" : "bg-muted-foreground"}`}
              />
              <span className="uppercase tracking-[0.2em] text-muted-foreground">
                {running ? "running" : "idle"}
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              onClick={() => setRunning((r) => !r)}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition ${running ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"} hover:opacity-90`}
            >
              {running ? <Pause className="size-4" /> : <Play className="size-4" />}
              {running ? "Stop" : "Start"}
            </button>
            <button
              onClick={() => fire()}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-surface-2 px-4 py-2 text-sm font-medium hover:bg-accent/40"
            >
              <Zap className="size-4" />
              Fire one
            </button>
          </div>

          <div className="mt-6">
            <div className="flex justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              <span>rate</span>
              <span>{rate}/min</span>
            </div>
            <input
              type="range"
              min={5}
              max={120}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--primary)]"
            />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-md border border-border bg-surface-2 p-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                events
              </div>
              <div className="mt-1 font-display text-2xl font-semibold tabular-nums">
                {counts.events}
              </div>
            </div>
            <div className="rounded-md border border-border bg-surface-2 p-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                alerts
              </div>
              <div className="mt-1 font-display text-2xl font-semibold tabular-nums">
                {counts.alerts}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              manual scenarios
            </div>
            <div className="flex flex-wrap gap-1.5">
              {scenarios.map((s) => (
                <button
                  key={s.name}
                  onClick={() => fire(s.name)}
                  className="rounded-md border border-border bg-surface-2 px-2.5 py-1 text-xs hover:bg-accent/40"
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface-1">
          <div className="border-b border-border px-5 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            recent emissions
          </div>
          <ul className="divide-y divide-border">
            {log.length === 0 && (
              <li className="px-5 py-10 text-center text-sm text-muted-foreground">
                No emissions yet. Start the simulator above.
              </li>
            )}
            {log.map((e, i) => (
              <li
                key={i}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-5 py-2 text-sm"
              >
                <span
                  className={`size-1.5 rounded-full ${e.ok ? "bg-status-contained" : "bg-destructive"}`}
                />
                <div className="min-w-0">
                  <div className="truncate">{e.scenario}</div>
                  <div className="font-mono text-[10px] text-muted-foreground">
                    {e.alertId ? `→ alert ${e.alertId.slice(0, 8)}` : "→ event only"}
                  </div>
                </div>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {new Date(e.ts).toLocaleTimeString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
