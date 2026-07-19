import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { chatCopilot } from "@/lib/copilot.functions";
import { Sparkles, Send } from "lucide-react";

export const Route = createFileRoute("/_authenticated/copilot")({
  head: () => ({ meta: [{ title: "SOC Copilot — Sentinel-Automator" }] }),
  component: CopilotPage,
});

type Msg = { role: "user" | "assistant"; content: string };

function CopilotPage() {
  const send = useServerFn(chatCopilot);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "I'm SOC Copilot. Ask me to triage an alert, map a tactic to MITRE, or draft a containment plan.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  const onSend = async () => {
    if (!input.trim() || busy) return;
    const next: Msg[] = [...messages, { role: "user", content: input.trim() }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const r = await send({ data: { messages: next } });
      setMessages([...next, { role: "assistant", content: r.reply }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-3.5rem)] max-w-4xl flex-col p-6">
      <header className="mb-4 flex items-center gap-2">
        <Sparkles className="size-4 text-primary" />
        <h1 className="font-display text-xl font-semibold">SOC Copilot</h1>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto rounded-lg border border-border bg-card p-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] whitespace-pre-wrap rounded-lg px-3.5 py-2.5 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted/60"}`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {busy && <div className="text-xs text-muted-foreground">Copilot is thinking…</div>}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSend();
          }}
          placeholder="Ask Copilot…"
          className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <button
          onClick={onSend}
          disabled={busy}
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <Send className="size-4" />
        </button>
      </div>
    </div>
  );
}
