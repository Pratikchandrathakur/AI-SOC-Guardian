# 5-Minute Demo Script

Use this to walk an employer, professor, or reviewer through Sentinel-Automator SOAR.

---

## Before the demo (30 sec setup)

1. Open the deployed app in a clean browser window.
2. Pre-seed demo users: sign in as your admin account → `/admin` → **Seed demo users**.
3. Sign out.

---

## Act 1 — "What is this?" (60 sec)

> _"This is Sentinel-Automator SOAR — an AI-driven Security Operations Center in a box. It's modeled on the real data structures used by Wazuh, the open-source SIEM, and replicates how an enterprise SOC triages and responds to attacks."_

- Open `/login`.
- Sign in as **`manager@sentinel.demo`** (SOC Manager) — credentials in `CREDENTIALS.md`.

## Act 2 — Live operations (90 sec)

- Land on `/dashboard`. Point out **MTTD / MTTR**, severity heatmap, agent health.
- Open `/simulator` in a new tab → click **Start**.
- Switch back to `/dashboard` → alerts stream in via Supabase realtime.
- Show `/alerts` — analysts triage by severity, escalate to incidents.

## Act 3 — AI Copilot (60 sec)

- Open `/copilot`.
- Paste: _"A host is showing 50 failed SSH logins from 203.0.113.42 followed by a successful sudo to root. What MITRE techniques are in play and what's my containment plan?"_
- The Gemini-backed Copilot returns a triage narrative + MITRE ATT&CK mapping + recommended playbook.

## Act 4 — Containment & Audit (45 sec)

- Open `/incidents` → pick an open case → run a **Playbook** (e.g. _isolate-host_).
- Show `/audit` — every action is logged with actor + timestamp + rollback token.

## Act 5 — RBAC & architecture (45 sec)

- Sign out → sign in as **`t1@sentinel.demo`** (Tier 1).
- Show: Admin / Audit menu items are hidden; can triage but can't run containment.
- _"RBAC is enforced two ways: route guards in the React app, and Postgres Row-Level Security via a `has_any_role()` security-definer function. Even if someone forged a request, the database refuses."_

## Closing (30 sec)

> _"Everything you saw is wired to the same `ingestEvent` server function. To go from this demo to a real SOC, you swap the simulator for a Wazuh manager pointed at the `/api/public/wazuh-ingest` HMAC-verified webhook — no app changes required. The containment actions currently log to an audit trail; the same hooks plug into CrowdStrike, Palo Alto, or Okta APIs."_

---

## Q&A cheatsheet

| Question                             | Answer                                                                                                                                                                                                                                              |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _"Is this production-ready?"_        | "It's a working prototype on a production-grade stack — React 19, TanStack Start, Postgres with RLS. To sell to enterprises you'd add SOC 2, SSO, on-prem deployment, and real EDR integrations. The architecture has clean seams for all of that." |
| _"Why Wazuh-shape?"_                 | "Wazuh is the most-deployed open-source SIEM. Mirroring its event schema means we can ingest real Wazuh manager output without remapping fields."                                                                                                   |
| _"What's the AI doing?"_             | "Three things: anomaly scoring against per-agent baselines, classifier to enrich category + MITRE, and a chat Copilot for triage. All run server-side through Lovable AI Gateway (Gemini)."                                                         |
| _"Could a junior analyst use this?"_ | "Yes — the Tier 1 view is intentionally minimal: a queue, three buttons (investigate / false positive / escalate), and the Copilot. Tier 2/3 unlock more surface area."                                                                             |
