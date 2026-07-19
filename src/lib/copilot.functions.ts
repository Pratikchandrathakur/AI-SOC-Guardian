import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { GoogleGenAI } from "@google/genai";

const MsgSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string().min(1).max(8000),
      }),
    )
    .min(1)
    .max(30),
  context: z.string().max(4000).optional(),
});

export const chatCopilot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => MsgSchema.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env.GEMINI_API_KEY || process.env.LOVABLE_API_KEY;
    if (!apiKey) return { reply: "AI gateway not configured. Set GEMINI_API_KEY.", error: true };

    const system =
      "You are SOC Copilot, an expert SOC analyst assistant inside Sentinel-Automator SOAR. " +
      "Reason about Wazuh-shaped alerts, MITRE ATT&CK tactics/techniques, IoCs, and recommend triage steps and containment playbooks. " +
      "Be concise, precise, and cite rule IDs and tactic names when relevant.";

    const messages = [
      ...(data.context
        ? [{ role: "user" as const, content: `System Context:\n${data.context}` }]
        : []),
      ...data.messages,
    ];

    try {
      const ai = new GoogleGenAI({ apiKey });
      let contents = [];
      for (const msg of messages) {
        if (msg.role === "system") continue;
        contents.push({
          role: msg.role === "assistant" ? "model" : "user",
          parts: [{ text: msg.content }],
        });
      }

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: {
          systemInstruction: system,
        },
      });
      return { reply: response.text || "(no response)", error: false };
    } catch (e) {
      return { reply: `Network error: ${(e as Error).message}`, error: true };
    }
  });
