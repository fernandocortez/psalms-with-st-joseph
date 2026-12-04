# Psalms with St Joseph

Daily web-push reminders for prayer. Cloudflare Workers + Hono + TypeScript, server-rendered HTML with htmx (no frontend framework). English and Spanish, light/dark/auto theme.

Each device can configure four reminders: on/off, time of day (device time zone), and which page opens when the notification is tapped. A Cron Trigger runs every minute and sends reminders whose time has passed (10 min grace, once per local day).

## Setup
```sh
npm install
npm run vapid                              # generate VAPID keys
npx wrangler d1 create psalms              # paste database_id into wrangler.jsonc
# put VAPID_PUBLIC_KEY / VAPID_SUBJECT in wrangler.jsonc vars
npx wrangler secret put VAPID_PRIVATE_KEY
npm run db:migrate:remote
npm run deploy
```
Local: copy `.dev.vars.example` to `.dev.vars`, run `npm run db:migrate:local` and `npm run dev`. Push needs HTTPS, so test on the deployed URL.

## iPhone
Push works only for the installed PWA (iOS/iPadOS 16.4+): Share → Add to Home Screen, open from the Home Screen, then turn on notifications.

## Layout
- `src/index.ts` routes; `src/views.ts` HTML; `src/i18n.ts` strings; `src/push.ts` VAPID push; `src/schedule.ts` cron dispatch
- `public/` static assets, service worker, manifest
- `migrations/` D1 schema
