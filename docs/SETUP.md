# Local Setup Guide

Run **Sentinel-Automator SOAR** on your own machine in under 5 minutes.

## Prerequisites

| Tool                       | Version   | Install                                     |
| -------------------------- | --------- | ------------------------------------------- |
| Node.js                    | ≥ 20      | https://nodejs.org                          |
| Bun (recommended) _or_ npm | Bun ≥ 1.1 | `curl -fsSL https://bun.sh/install \| bash` |
| Git                        | any       | https://git-scm.com                         |

> Works on macOS, Linux, and Windows (WSL2 recommended on Windows).

---

## 1. Clone & install

```bash
git clone <your-repo-url> sentinel-soar
cd sentinel-soar
bun install         # or: npm install
```

## 2. Configure environment variables

Create a `.env` file at the project root:

```bash
# Backend (Lovable Cloud / Supabase)
VITE_SUPABASE_URL="https://aknognqjrlmbretdqzaf.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<your publishable / anon key>"
VITE_SUPABASE_PROJECT_ID="aknognqjrlmbretdqzaf"

# Server-side mirrors (used by TanStack server functions during SSR)
SUPABASE_URL="https://aknognqjrlmbretdqzaf.supabase.co"
SUPABASE_PUBLISHABLE_KEY="<same as above>"
SUPABASE_SERVICE_ROLE_KEY="<service role key — server-only, NEVER ship to client>"

# AI (optional — Lovable AI Gateway; Copilot fails gracefully if absent)
LOVABLE_API_KEY="<your Lovable API key>"

# Webhook (optional — required only for real Wazuh ingest)
WAZUH_WEBHOOK_SECRET="<any long random string>"
```

Where to find these values:

- **Lovable Cloud project** — open the project in Lovable → Connectors → **Lovable Cloud** → **View Backend**. The Supabase URL, publishable key, and service role key live in Project Settings → API.
- **Service role key** — same screen, marked `service_role`. Treat it like a password.
- **`LOVABLE_API_KEY`** — auto-provisioned by Lovable; copy from Project Settings → Secrets. If missing, ask Lovable to create one.

> **Self-hosting Supabase instead?** Spin up your own Supabase project, run every SQL file in `supabase/migrations/` in order, and substitute the URL + keys above.

## 3. Run the dev server

```bash
bun dev             # or: npm run dev
```

Open http://localhost:8080.

## 4. First-run

1. Click **Sign in** → create your account (email/password or Google).
2. Navigate to `/admin` → click **Seed demo users**.
3. Sign out, then sign back in as any persona listed in [`CREDENTIALS.md`](../CREDENTIALS.md).
4. Open `/simulator` → **Start** to stream realistic Wazuh events.
5. Watch `/dashboard`, `/alerts`, and `/incidents` populate in real time.

## 5. Useful scripts

```bash
bun dev             # local dev with HMR (port 8080)
bun run build       # production build
bun run preview     # preview the production build
bun run lint        # eslint
bun run format      # prettier
```

## Troubleshooting

| Symptom                                | Fix                                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------------- |
| Blank page / 401 from server functions | Check `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_URL` are present in `.env`             |
| Copilot returns "AI unavailable"       | Set `LOVABLE_API_KEY` in `.env` and restart dev server                                |
| `/admin` seed button errors            | The signed-in user needs the `admin` role; see [`GUIDE.md`](../GUIDE.md)              |
| Webhook returns 401                    | Ensure `x-wazuh-signature` header is `hmac-sha256(rawBody, WAZUH_WEBHOOK_SECRET)` hex |
| `port 8080 already in use`             | `PORT=3000 bun dev`                                                                   |

Ready to ship? See [`DEPLOYMENT.md`](./DEPLOYMENT.md).
