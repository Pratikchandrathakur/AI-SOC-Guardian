# Architecture

## High-level diagram

```text
                ┌────────────────────────────┐
   Wazuh agents │ Wazuh manager (or          │
   / EDR /      │ in-app Simulator)          │
   firewalls    └─────────────┬──────────────┘
                              │ JSON events + HMAC
                              ▼
              ┌──────────────────────────────────┐
              │ /api/public/wazuh-ingest          │  TanStack server route
              │ (signature verify)                │
              └─────────────┬────────────────────┘
                            ▼
              ┌──────────────────────────────────┐
              │ ingestEvent (createServerFn)     │
              │  • write raw event               │
              │  • AI classify (Gemini)          │
              │  • anomaly score vs baseline     │
              │  • promote ≥ level 7 → alert     │
              └─────────────┬────────────────────┘
                            ▼
              ┌──────────────────────────────────┐
              │ Postgres (Lovable Cloud)         │
              │  events · alerts · incidents     │
              │  agents · rules · iocs           │
              │  playbooks · containment · audit │
              │  Row-Level Security + roles      │
              └─────────────┬────────────────────┘
                            │ Supabase Realtime
                            ▼
              ┌──────────────────────────────────┐
              │ React 19 SOC console (TanStack)  │
              │  14 role-aware surfaces          │
              └──────────────────────────────────┘
```

## Tech choices & why

| Layer    | Choice                          | Why                                                                |
| -------- | ------------------------------- | ------------------------------------------------------------------ |
| Frontend | React 19 + TanStack Start v1    | File-based routing, SSR, typed server functions, fast HMR          |
| Styling  | Tailwind v4 + shadcn/ui         | Design tokens in `src/styles.css`, accessible primitives           |
| DB       | Postgres (via Lovable Cloud)    | RLS lets us encode RBAC in SQL; realtime subscriptions for live UI |
| Auth     | Supabase Auth (email + Google)  | HIBP password check, OAuth broker, JWT for RLS                     |
| AI       | Lovable AI Gateway (Gemini 2.5) | No API key in client; rate-limited, observable                     |
| Bundler  | Vite 7                          | TanStack Start ships its plugin; Worker-target SSR                 |

## Data model (high level)

- **events** — raw Wazuh-shape ingestion
- **alerts** — promoted events (level ≥ 7) with classification + MITRE
- **incidents** — analyst-owned cases, kanban statuses
- **agents** — endpoints reporting in
- **rules** — detection rules with MITRE mapping
- **iocs** — indicators of compromise
- **playbooks** + **containment_actions** — response automation
- **audit_log** — every privileged write
- **profiles** + **user_roles** — RBAC (6 roles)

## RBAC

Roles live in `public.user_roles` (NEVER on `profiles` — that's the well-documented privilege-escalation footgun).

Checks happen via a `SECURITY DEFINER` function:

```sql
public.has_any_role(_user_id uuid, _roles app_role[])
```

…called from every RLS policy. The React app reads the same role list through a server function to drive route guards and menu visibility. The DB is the source of truth.

## AI pipeline

Three server functions in `src/lib/ingest.functions.ts`:

1. **classifier** — turns a raw event into `{ category, mitre_techniques, confidence, summary }` via Gemini.
2. **anomaly scorer** — compares the event's agent/source/rule frequency against a 24h rolling baseline.
3. **correlator** — groups recent alerts on the same agent or source IP into one incident.

Copilot (`src/lib/copilot.functions.ts`) is a separate `chatCopilot` server function that streams Gemini responses for analyst questions.

## Path to production

| Demo layer                     | Production swap                                 |
| ------------------------------ | ----------------------------------------------- |
| Simulator                      | Real Wazuh manager → `/api/public/wazuh-ingest` |
| `containment_actions` log-only | CrowdStrike Falcon / Palo Alto / Okta API calls |
| Lovable AI Gateway             | Self-hosted Llama / private Gemini deployment   |
| Email + Google auth            | SAML SSO via Okta / Azure AD                    |
| Lovable Cloud Postgres         | On-prem Postgres or managed Supabase Enterprise |

Each swap is a single module — the rest of the app does not change.

## Where the code lives

```
src/
├── routes/
│   ├── __root.tsx              # shell + auth-state listener
│   ├── _authenticated.tsx      # route guard (RBAC)
│   ├── _authenticated/         # 14 protected SOC pages
│   ├── login.tsx
│   ├── index.tsx               # landing
│   └── api/public/
│       └── wazuh-ingest.ts     # HMAC-verified webhook
├── lib/
│   ├── ingest.functions.ts     # event → alert pipeline
│   ├── copilot.functions.ts    # AI chat
│   ├── seed.functions.ts       # demo user provisioning
│   └── simulator-scenarios.ts  # 6 attack scripts
├── components/
│   ├── app-shell.tsx           # nav + theme + role menu
│   └── ui/                     # shadcn primitives
├── integrations/supabase/      # AUTO-GENERATED, don't edit
└── styles.css                  # design tokens (oklch)

supabase/migrations/            # schema, RLS, role helpers
```
