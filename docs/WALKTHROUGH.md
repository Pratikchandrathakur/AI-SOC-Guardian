# Sentinel-Automator SOAR — Complete Walkthrough

A step-by-step tour of every screen, with the exact button to click to make data appear. Follow it top-to-bottom and you'll exercise the full SOC lifecycle: **detect → triage → investigate → contain → resolve → report → audit**.

---

## 0. Sign in with the right role

Every page enforces RLS (Row Level Security). What you can see and do depends on your role.

Open `CREDENTIALS.md` (repo root) for the seeded demo accounts. Quick map:

| Role            | What it can do                            | Use to demo…                    |
| --------------- | ----------------------------------------- | ------------------------------- |
| `t1_analyst`    | Triage alerts, comment                    | Alerts queue, basic dashboard   |
| `t2_analyst`    | + Create/own incidents                    | Incidents kanban, investigation |
| `t3_responder`  | + Run containment, manage IoCs            | Playbooks, containment actions  |
| `threat_hunter` | + Author detection rules                  | Rules CRUD, Hunt                |
| `soc_manager`   | + Read audit, manage playbooks, simulator | Audit log, Reports, Admin       |
| `admin`         | Everything, incl. user roles              | Admin → Users                   |

> **If a page looks empty, it's almost always a role/RLS issue first.** Sign in as `admin@demo.local` to see everything.

---

## 1. Dashboard (`/dashboard`)

Real-time SOC overview.

- **Live stream**: events flowing in from the simulator.
- **MTTD / MTTR / open-alert tiles**: rolling KPIs.
- **Severity heatmap & agent health**: which hosts are noisy / offline.

**Make data move:** go to `/simulator`, pick a scenario, hit **Run**. Alerts and events start flowing within seconds.

---

## 2. Simulator (`/simulator`) — start here on every demo

6 multi-stage scenarios that produce realistic Wazuh-shape events:

1. SSH brute-force → lateral movement
2. Web SQLi → RCE
3. Phishing → credential exfil
4. Ransomware staging
5. Insider data theft
6. Living-off-the-land (lolbins)

**Click Run** on one scenario. Watch `/dashboard` and `/alerts` populate.

---

## 3. Alerts (`/alerts`)

The Tier-1 queue.

- Filter by severity / status / agent.
- Open an alert → see rule, MITRE mapping, AI classifier output (category, attacker goal, recommended playbook), anomaly score.
- **Triage**: change status to `triaged` / `investigating` / `closed_false_positive`. **Every status change is written to the audit log** via the `updateAlertStatus` server function.

---

## 4. Incidents (`/incidents`) — was empty? Here's why and how to fill it

Incidents are clusters of related alerts. They are **not** created automatically by the simulator — you generate them on demand.

**To populate Incidents:**

1. Make sure the simulator has produced at least a few alerts on the same agent (run a scenario for ~30s).
2. Open `/incidents` and click **Run AI correlation**.
3. The `correlateAlerts` server function clusters open alerts on the same agent within a 60-minute window (2+ alerts = an incident), rolls up the severity, and generates an AI narrative.

In the incident detail:

- See member alerts, MITRE tactics, AI narrative.
- Add comments, assign owner, change kanban column.
- **Resolve incident** → captures MTTR (time from first alert to resolution) and writes an audit entry.

---

## 5. Playbooks (`/playbooks`) and Containment

- Browse the 6 seeded playbooks (isolate host, kill process, block IP, disable user, snapshot disk, notify).
- Trigger one against an incident → `playbook_runs` records the step log.
- Containment actions appear in the incident timeline. Requires `t3_responder` or higher.

---

## 6. Rules (`/rules`) — full CRUD

- Search rules by ID / description / group.
- Click **+ New rule** → set ID, level (0–15), description, groups, MITRE tactics & techniques. Save.
- Edit or delete existing rules inline.
- Requires `threat_hunter` / `soc_manager` / `admin`. RLS enforces this server-side via `upsertRule` / `deleteRule`. Every change is audited.

---

## 7. IoCs (`/iocs`)

Indicators of compromise (IPs, domains, hashes). Add/edit/expire. Requires `t3_responder`+.

---

## 8. Hunt (`/hunt`)

Free-form query interface against events/alerts for threat hunters.

---

## 9. Agents (`/agents`)

Wazuh-shape agent inventory: OS, IP, version, group, last keep-alive, status. Drill into per-agent activity.

---

## 10. Copilot (`/copilot`)

LLM-powered SOC assistant (Gemini via Lovable AI Gateway). Ask it to summarise an incident, explain a rule, suggest containment, draft a customer comms.

---

## 11. Reports (`/reports`) — interactive

- Time range buttons: **24h / 7d / 30d**.
- Severity bar chart, MTTR trend, top noisy agents.
- **Export CSV** (rolled-up metrics) and **Export PDF** (printable exec summary).
- Requires `soc_manager`+.

---

## 12. Audit (`/audit`) — why it might look empty

The audit page can be empty for **two reasons** — check both:

### Reason 1: Your role can't read it

`audit_log` SELECT policy: `soc_manager`, `senior_manager`, `admin` only. T1/T2/T3 analysts and threat hunters **cannot see audit by design** (separation of duties). Sign in as `admin@demo.local` or `manager@demo.local`.

### Reason 2: No privileged actions have been performed yet

Audit entries are written whenever any of these happen:

| Action you take                                        | Audit row written                                        |
| ------------------------------------------------------ | -------------------------------------------------------- |
| Edit/create rule (`/rules` → Save)                     | `rule.upsert`                                            |
| Delete rule (`/rules` → Delete)                        | `rule.delete`                                            |
| Triage an alert (`/alerts` → change status)            | `alert.status.<new_status>`                              |
| Run AI correlation (`/incidents` → Run AI correlation) | `incident.create_from_correlation` (one row per cluster) |
| Resolve an incident (`/incidents` → Resolve)           | `incident.resolve` (with MTTR)                           |

**Fastest way to fill the audit log from a clean state:**

1. Sign in as `admin@demo.local`.
2. `/simulator` → Run "SSH brute-force" for 30s.
3. `/alerts` → open any alert → set status to **triaged**. (1 audit row)
4. `/incidents` → **Run AI correlation**. (1+ audit rows)
5. Click into the new incident → **Resolve**. (1 audit row + MTTR)
6. `/rules` → Edit any rule, save. (1 audit row)
7. Refresh `/audit` → 4+ entries with actor, action, entity, timestamp.

Filter by entity type (`alert`, `incident`, `rule`) or search by action. **Export CSV** for compliance evidence.

---

## 13. Admin (`/admin`)

- Users & roles management (admin only): promote a user from `t1_analyst` to any tier.
- Integrations panel (Wazuh ingest webhook URL, HMAC secret rotate).
- Simulator master controls (enable/disable, rate per minute, allowed scenarios).

### Promoting yourself to admin

If you signed up with a fresh email, you start as `t1_analyst` and most pages will look limited. Two ways to fix:

- **Easy:** sign out and use the seeded `admin@demo.local` from `CREDENTIALS.md`.
- **Manual:** an existing admin can open `/admin → Users`, find your row, add the `admin` role.

---

## 14. Settings (`/settings`)

Profile, theme (dark/light), display name, shift/team.

---

## End-to-end demo script (5 minutes)

1. **Sign in** as `admin@demo.local`.
2. **`/simulator`** → run "Ransomware staging".
3. **`/dashboard`** → narrate: "Events streaming, anomaly score spiking on `host-04`."
4. **`/alerts`** → open the top critical alert. Show AI classification + recommended playbook. Set to `investigating`.
5. **`/incidents`** → click **Run AI correlation**. New incident appears with AI narrative.
6. Open the incident → run the "Isolate host" playbook → mark **Resolved**.
7. **`/reports`** → switch range to 24h, point at the MTTR you just produced. Export PDF.
8. **`/audit`** → show the trail of every action you just took, with actor + timestamp. Export CSV.
9. **`/copilot`** → ask: "Summarise the ransomware incident on host-04 for the CISO."

That's the full SOC loop, modelled on real Wazuh + SOAR operations, with AI helping at every step.
