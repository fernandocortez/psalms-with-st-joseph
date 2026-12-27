# Psalms with St. Joseph / Siguiendo los pasos de San José

Cloudflare Workers + Hono + HTMX + D1 web app for daily Web Push notifications of 4 Psalms (Psalms 127, 23, 121, and 51) with per-device settings (no accounts) on Android and iOS.

## Setup

1. Install dependencies:
   ```bash
   pnpm install
   ```

2. Generate VAPID keys for Web Push:
   ```bash
   pnpm vapid:generate
   ```
   Copy the output into `.dev.vars` for local development.

3. Apply D1 migrations locally:
   ```bash
   pnpm db:migrate:local
   ```

4. Start local dev server (with scheduled cron testing enabled):
   ```bash
   pnpm dev
   ```
   To manually trigger the 1-minute cron locally:
   ```bash
   curl "http://localhost:8787/__scheduled"
   ```

5. Run the checks:
   ```bash
   pnpm typecheck
   pnpm test
   ```

## Production Deployment (Cloudflare)

1. Create the D1 database and put its `database_id` into `wrangler.jsonc`:
   ```bash
   pnpm wrangler d1 create psalms_db
   ```
2. Apply remote migrations:
   ```bash
   pnpm db:migrate:remote
   ```
3. Set production secrets:
   ```bash
   pnpm wrangler secret put VAPID_PUBLIC_KEY
   pnpm wrangler secret put VAPID_PRIVATE_KEY
   pnpm wrangler secret put VAPID_SUBJECT
   ```
4. Deploy:
   ```bash
   pnpm deploy
   ```
