# Sentinel-Automator SOAR — Demo Credentials

These six demo personas cover every role in the SOC. Sign in at `/login` after seeding.

| Role          | Email                 | Password              |
| ------------- | --------------------- | --------------------- |
| admin         | admin@sentinel.demo   | Sentinel#Admin2026!   |
| soc_manager   | manager@sentinel.demo | Sentinel#Manager2026! |
| t3_responder  | t3@sentinel.demo      | Sentinel#T3resp2026!  |
| t2_analyst    | t2@sentinel.demo      | Sentinel#T2anal2026!  |
| t1_analyst    | t1@sentinel.demo      | Sentinel#T1anal2026!  |
| threat_hunter | hunter@sentinel.demo  | Sentinel#Hunter2026!  |

## How to seed

1. Sign up your own account at `/login` (any email).
2. In Lovable Cloud → Users, grant your account the `admin` role in `user_roles` (or temporarily remove RLS on the admin page if blocked).
3. Open `/admin` and click **Seed demo users**.
4. Sign out and sign in as any persona above.

> The seeder is idempotent — re-running it only upserts roles, it never duplicates accounts.
