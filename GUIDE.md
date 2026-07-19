# Sentinel-Automator SOAR — Operator Guide

A hyper-realistic AI SOC-in-a-box modeled on Wazuh data structures, with a clean seam to swap the simulator for a real Wazuh manager + EDR/firewall APIs.

## 1. First-run setup

1. Open the deployed app and click **Sign in**.
2. Create your own account (email/password or Google).
3. Visit `/admin` → **Seed demo users**. This creates six personas (see `CREDENTIALS.md`).
4. Sign out and sign in as `admin@sentinel.demo` for the full tour.

## 2. The six roles and what they do

| Role          | Primary surface                  | Can do                                                         |
| ------------- | -------------------------------- | -------------------------------------------------------------- |
| t1_analyst    | Dashboard, Alerts                | Triage queue, mark false positives, escalate to incidents      |
| t2_analyst    | Alerts, Incidents, Playbooks     | Open/own incidents, run non-destructive playbooks, link alerts |
| t3_responder  | Incidents, Containment, IoCs     | Execute containment (isolate host, block IP), manage IoCs      |
| threat_hunter | Hunt, Rules, IoCs                | Free-text hunts across raw events, author detection rules      |
| soc_manager   | Dashboard, Reports, Audit, Admin | Approve actions, view all audit logs, manage users             |
| admin         | Admin, Settings, Integrations    | Full control: seeder, integrations, simulator toggle           |

RBAC is enforced both by `_authenticated` route guards and by Postgres RLS via `public.has_any_role()`.

## 3. The data flow

```
Wazuh agents ──► Wazuh manager ──► /api/public/wazuh-ingest (HMAC)
                                         │
                                         ▼
                              ingestEvent (server fn)
                              ├─ writes raw event
                              ├─ AI classify (category, MITRE, confidence)
                              ├─ anomaly score vs. baseline
                              └─ promotes ≥ level 7 to alerts
                                         │
                                         ▼
            Supabase realtime ──► dashboard, alerts queue, incidents
```

In demo mode the **Simulator** (`/simulator`) emits realistic Wazuh-shaped events through the same `ingestEvent` server function. Disable the simulator and point your real Wazuh manager at `/api/public/wazuh-ingest` to go live.

## 4. Operating the SOC

### Tier 1 — Triage

1. Open `/alerts`. New alerts stream in via Supabase realtime.
2. Filter by severity (`critical`, `high`, …) and status (`open`).
3. For each alert: **Investigate** (move to in_progress), **False positive**, or **Escalate**.

### Tier 2 / Tier 3 — Incidents

1. `/incidents` shows open cases grouped by status.
2. Open a case to see linked alerts, MITRE tactics, and the AI narrative.
3. From the incident, run a **Playbook** (e.g. _isolate-host_, _block-ip_) — actions are recorded in `containment_actions` with a rollback token.

### Threat hunting

- `/hunt` runs free-text `ilike` searches against raw events (rule description, full log, agent name). Use it after Copilot points you at an indicator.

### Copilot

- `/copilot` opens an AI chat backed by Lovable AI Gateway (Gemini 2.5 Flash). Ask it to triage an alert, draft a containment plan, or map a behavior to MITRE ATT&CK.

### Reports

- `/reports` is a printable executive snapshot (Cmd/Ctrl+P → "Save as PDF").

### Audit

- `/audit` shows every write recorded in `audit_log`. Restricted to manager/admin roles.

## 5. Public ingest webhook

External Wazuh managers POST to:

```
POST https://<your-domain>/api/public/wazuh-ingest
Content-Type: application/json
X-Wazuh-Signature: <hex hmac-sha256 of raw body, secret = WAZUH_WEBHOOK_SECRET>

[
  { "rule": { "id": 5710, "level": 10, "description": "sshd: Multiple auth fails" },
    "agent": { "id": "001", "name": "web-01", "ip": "10.0.1.20" },
    "data":  { "srcip": "203.0.113.42", "dstuser": "root" },
    "full_log": "Failed password for invalid user root from 203.0.113.42",
    "decoder": { "name": "sshd" },
    "location": "/var/log/auth.log",
    "timestamp": "2026-05-29T12:34:56Z"
  }
]
```

Set the secret in Lovable Cloud → Project Secrets as `WAZUH_WEBHOOK_SECRET`. If unset, signature verification is skipped (demo mode only).

## 6. The path to production

Each demo layer has a clean seam to swap for the real thing:

| Demo layer                          | Production swap                                                 |
| ----------------------------------- | --------------------------------------------------------------- |
| `simulator-scenarios.ts`            | Real Wazuh manager peering to `/api/public/wazuh-ingest`        |
| `containment_actions` (logged-only) | Real EDR/firewall/IdP API calls (CrowdStrike, Palo Alto, Okta…) |
| Lovable AI Gateway (Gemini)         | Self-hosted model + on-prem inference                           |
| Email + Google auth                 | SAML SSO via your IdP                                           |
| Lovable Cloud Postgres              | On-prem Postgres / managed Supabase                             |

## 7. Where to look in the codebase

```
src/lib/ingest.functions.ts        # event → alert pipeline (AI classify, anomaly)
src/lib/copilot.functions.ts       # AI chat (Lovable AI Gateway)
src/lib/seed.functions.ts          # demo user seeder
src/lib/simulator-scenarios.ts     # 6 multi-stage attack scripts
src/routes/api/public/wazuh-ingest.ts  # public HMAC webhook
src/routes/_authenticated/*        # protected SOC console pages
supabase/migrations/*              # schema, RLS, role helpers
```

Happy hunting.
