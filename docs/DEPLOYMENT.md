# Deployment Guide

Sentinel-Automator SOAR is a **TanStack Start v1** app (React 19 + Vite 7) with SSR. It deploys to any platform that runs Node.js or a Web-standard worker runtime.

---

## Option A — Vercel (recommended for portfolios)

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin git@github.com:<you>/sentinel-soar.git
git push -u origin main
```

### 2. Import into Vercel

1. Go to https://vercel.com/new → **Import** your repo.
2. Vercel auto-detects Vite. **Framework Preset:** `Vite`.
3. **Build Command:** `bun run build` (or `npm run build`)
4. **Output Directory:** `.output/public` (TanStack Start default)
5. **Install Command:** `bun install` (or `npm install`)

### 3. Configure environment variables

In **Project Settings → Environment Variables**, add (mark all as Production + Preview + Development):

| Name                            | Value                                    |
| ------------------------------- | ---------------------------------------- |
| `VITE_SUPABASE_URL`             | your Supabase URL                        |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | publishable / anon key                   |
| `VITE_SUPABASE_PROJECT_ID`      | your project ref                         |
| `SUPABASE_URL`                  | same as `VITE_SUPABASE_URL`              |
| `SUPABASE_PUBLISHABLE_KEY`      | same as publishable key                  |
| `SUPABASE_SERVICE_ROLE_KEY`     | **server-only**, never exposed to client |
| `LOVABLE_API_KEY`               | for AI Copilot                           |
| `WAZUH_WEBHOOK_SECRET`          | any long random string                   |

### 4. Deploy

Click **Deploy**. First build takes ~2 min. Subsequent pushes deploy automatically.

### 5. Update Supabase Auth redirect URLs

In Lovable Cloud (or Supabase dashboard) → **Authentication → URL Configuration**, add your Vercel URL:

- Site URL: `https://<your-app>.vercel.app`
- Redirect URLs: `https://<your-app>.vercel.app/**`

---

## Option B — Cloudflare Pages / Workers

TanStack Start ships a Cloudflare Worker target out of the box.

```bash
bun run build
npx wrangler deploy
```

Add the same env vars via `wrangler secret put <NAME>`.

---

## Option C — Self-hosted Node

```bash
bun run build
node .output/server/index.mjs
```

Put it behind nginx/Caddy with HTTPS. Use a process manager like `pm2` or a `systemd` unit.

---

## Post-deploy checklist

- [ ] Sign up works (check Supabase **Authentication → Users** for the new row)
- [ ] `/admin` → **Seed demo users** succeeds
- [ ] Sign in as each persona from `CREDENTIALS.md`
- [ ] `/simulator` → **Start** streams events into `/dashboard`
- [ ] Copilot at `/copilot` responds (requires `LOVABLE_API_KEY`)
- [ ] Webhook accepts a signed test request:

  ```bash
  BODY='[]'
  SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$WAZUH_WEBHOOK_SECRET" | awk '{print $2}')
  curl -X POST https://<your-app>/api/public/wazuh-ingest \
    -H "Content-Type: application/json" \
    -H "x-wazuh-signature: $SIG" \
    --data "$BODY"
  ```

---

## Custom domain

- **Vercel:** Project → Settings → Domains → add your domain → follow DNS instructions.
- **Cloudflare:** Pages → Custom domains → add.
- Update Supabase redirect URLs to match.

---

## Hardening for production

1. Rotate `SUPABASE_SERVICE_ROLE_KEY` and `LOVABLE_API_KEY` if they were ever committed.
2. Set `WAZUH_WEBHOOK_SECRET` to a 64+ char random string.
3. Disable demo seeding (`/admin` page) for production tenants.
4. Add rate limiting in front of `/api/public/wazuh-ingest` (Cloudflare WAF or Vercel Edge Middleware).
5. Enable Supabase **leaked-password protection** (already on by default in this project).
