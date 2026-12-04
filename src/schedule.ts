import { isLang, PAGE_KEYS, type Lang, type PageKey } from "./i18n";
import { sendPush, type Env } from "./push";

/** A reminder is sent if its time passed within this many minutes (covers missed cron ticks). */
const GRACE_MINUTES = 10;

export function localParts(now: Date, tz: string): { date: string; minutes: number } {
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
  } catch {
    return localParts(now, "UTC");
  }
  const p = Object.fromEntries(fmt.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

interface DueRow {
  device_id: string; slot: number; time: string; page: string; last_sent_date: string | null;
  endpoint: string; p256dh: string; auth: string; tz: string; lang: string;
}

export async function dispatchDue(env: Env, now = new Date()): Promise<void> {
  const { results } = await env.DB.prepare(
    `SELECT r.device_id, r.slot, r.time, r.page, r.last_sent_date,
            d.endpoint, d.p256dh, d.auth, d.tz, d.lang
       FROM reminders r JOIN devices d ON d.id = r.device_id
      WHERE r.enabled = 1 AND d.endpoint IS NOT NULL`,
  ).all<DueRow>();

  for (const r of results) {
    const local = localParts(now, r.tz);
    const diff = local.minutes - toMinutes(r.time);
    if (diff < 0 || diff >= GRACE_MINUTES || r.last_sent_date === local.date) continue;

    // Claim first so overlapping runs cannot double-send.
    const claim = await env.DB.prepare(
      `UPDATE reminders SET last_sent_date = ?1
        WHERE device_id = ?2 AND slot = ?3 AND (last_sent_date IS NULL OR last_sent_date <> ?1)`,
    ).bind(local.date, r.device_id, r.slot).run();
    if (!claim.meta.changes) continue;

    const page = (PAGE_KEYS as readonly string[]).includes(r.page) ? (r.page as PageKey) : "psalm";
    const lang: Lang = isLang(r.lang) ? r.lang : "en";
    try {
      const result = await sendPush(env, r, lang, page);
      if (result === "gone") {
        await env.DB.prepare(
          "UPDATE devices SET endpoint = NULL, p256dh = NULL, auth = NULL WHERE id = ?",
        ).bind(r.device_id).run();
      }
    } catch (e) {
      console.error("dispatch error", e);
    }
  }
}
