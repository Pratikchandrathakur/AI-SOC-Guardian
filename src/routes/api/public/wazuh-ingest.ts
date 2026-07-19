import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";
import { ingestEvent } from "@/lib/ingest.functions";

export const Route = createFileRoute("/api/public/wazuh-ingest")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.text();
        const secret = process.env.WAZUH_WEBHOOK_SECRET;

        // HMAC verification (optional — when secret is set)
        if (secret) {
          const sig = request.headers.get("x-wazuh-signature");
          const expected = createHmac("sha256", secret).update(body).digest("hex");
          if (
            !sig ||
            sig.length !== expected.length ||
            !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
          ) {
            return new Response("Invalid signature", { status: 401 });
          }
        }

        let payload: unknown;
        try {
          payload = JSON.parse(body);
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }

        const events = Array.isArray(payload) ? payload : [payload];
        const results: Array<{ ok: boolean; error?: string }> = [];
        for (const ev of events) {
          try {
            await (ingestEvent as unknown as (args: { data: unknown }) => Promise<unknown>)({
              data: ev,
            });
            results.push({ ok: true });
          } catch (e) {
            results.push({ ok: false, error: (e as Error).message });
          }
        }
        return Response.json({ accepted: results.length, results });
      },
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, x-wazuh-signature",
          },
        }),
    },
  },
});
