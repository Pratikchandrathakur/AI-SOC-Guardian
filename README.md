# Sentinel-Automator SOAR

<img width="1913" height="897" alt="image" src="https://github.com/user-attachments/assets/bf8f72f8-1b20-4a65-9da8-f3fcabe6106d" />

A hyper-realistic, AI-driven **SOC-in-a-box** built on real Wazuh data structures and SOAR workflows. Demo-ready today, architected so the simulator layer can be replaced with a real Wazuh manager + EDR/firewall APIs tomorrow.

> **Showcase project** — designed to be demoed to employers, professors, and reviewers. See [`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md) for a 5-minute guided walkthrough.

---

## What's inside

- **Wazuh-shape data model** — 20 tables, 6 enums, RLS, role helpers, seed data (12 agents, 15 rules, 8 IoCs, 6 playbooks)
- **6 role-based personas** — Admin, SOC Manager, T1/T2/T3 Analysts, Threat Hunter
- **AI pipeline** — Gemini-powered anomaly scoring, classifier, correlator, and Copilot chat (via Lovable AI Gateway, no API key required)
- **Attack simulator** — 6 multi-stage scenarios streaming realistic Wazuh events
- **Public HMAC-verified ingest webhook** — `/api/public/wazuh-ingest` for real Wazuh managers
- **14 SOC console surfaces** — Dashboard, Alerts, Incidents, Hunt, Rules, IoCs, Agents, Playbooks, Copilot, Simulator, Reports, Audit, Admin, Settings

---

## Quick start

1. Open the deployed app.
2. Sign up (email/password or Google).
3. Visit **`/admin`** → click **Seed demo users**.
4. Sign in with any persona from [`CREDENTIALS.md`](./CREDENTIALS.md).
5. Open **`/simulator`** → **Start** to stream live attack events.
6. Watch **`/dashboard`** and **`/alerts`** light up in real time.

---

## Documentation

| Doc                                              | What it covers                                      |
| ------------------------------------------------ | --------------------------------------------------- |
| [`docs/SETUP.md`](./docs/SETUP.md)               | Run locally on any system (macOS / Linux / Windows) |
| [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md)     | Deploy to Vercel, Cloudflare, or any Node host      |
| [`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md)   | 5-minute walkthrough for live demos                 |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Data flow, AI pipeline, RBAC, path to production    |
| [`GUIDE.md`](./GUIDE.md)                         | Full operator guide for every role                  |
| [`CREDENTIALS.md`](./CREDENTIALS.md)             | Demo persona logins                                 |

---

## Tech stack

React 19 · TanStack Start v1 · Vite 7 · TypeScript (strict) · Tailwind v4 · shadcn/ui · Lovable Cloud (Supabase: Postgres + Auth + Realtime + Storage) · Lovable AI Gateway (Gemini 2.5)

---

## License

MIT — built as an educational/portfolio project. Not affiliated with Wazuh Inc.

## Demo deployed link: lovable
https://sentinel-spark-63.lovable.app/
