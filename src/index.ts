import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { isLang, makeT, pickLang, PAGE_KEYS, type Lang } from "./i18n";
import { sendPush, type Env } from "./push";
import { dispatchDue } from "./schedule";
import { contentPage, reminderCard, settingsPage, type ReminderRow, type Theme } from "./views";

type Vars = { lang: Lang; theme: Theme; t: ReturnType<typeof makeT> };
const app = new Hono<{ Bindings: Env; Variables: Vars }>();

const DEFAULT_TIMES = ["08:00", "12:00", "15:00", "21:00"];
const YEAR = 60 * 60 * 24 * 365;
const cookieOpts = { path: "/", maxAge: YEAR, sameSite: "Lax", secure: true } as const;

app.use("*", async (c, next) => {
  const q = c.req.query("lang");
  const lang = isLang(q) ? q : pickLang(getCookie(c, "lang"), c.req.header("accept-language"));
  const th = getCookie(c, "theme");
  c.set("lang", lang);
  c.set("theme", th === "light" || th === "dark" ? th : "auto");
  c.set("t", makeT(lang));
  await next();
});

async function ensureDevice(c: any): Promise<string> {
  let id = getCookie(c, "did");
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
    id = crypto.randomUUID();
    setCookie(c, "did", id, { ...cookieOpts, httpOnly: true });
  }
  const env = c.env as Env;
  await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO devices (id, lang) VALUES (?, ?)").bind(id, c.get("lang")),
    ...DEFAULT_TIMES.map((time, i) =>
      env.DB.prepare("INSERT OR IGNORE INTO reminders (device_id, slot, enabled, time, page) VALUES (?, ?, 0, ?, 'psalm')")
        .bind(id, i + 1, time)),
  ]);
  return id;
}

app.get("/", async (c) => {
  const id = await ensureDevice(c);
  const lang = c.get("lang");
  setCookie(c, "lang", lang, cookieOpts);
  await c.env.DB.prepare("UPDATE devices SET lang = ? WHERE id = ?").bind(lang, id).run();
  const { results } = await c.env.DB.prepare(
    "SELECT slot, enabled, time, page FROM reminders WHERE device_id = ? ORDER BY slot",
  ).bind(id).all<ReminderRow>();
  const dev = await c.env.DB.prepare("SELECT tz FROM devices WHERE id = ?").bind(id).first<{ tz: string }>();
  return c.html(settingsPage({
    t: c.get("t"), lang, theme: c.get("theme"), reminders: results,
    tz: dev?.tz ?? "UTC", vapidKey: c.env.VAPID_PUBLIC_KEY,
  }));
});

app.get("/lang/:l", (c) => {
  const l = c.req.param("l");
  if (isLang(l)) setCookie(c, "lang", l, cookieOpts);
  return c.redirect("/");
});

app.get("/theme/:th", (c) => {
  const th = c.req.param("th");
  if (th === "auto" || th === "light" || th === "dark") setCookie(c, "theme", th, cookieOpts);
  return c.redirect("/");
});

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

app.post("/reminders/:slot", async (c) => {
  const slot = Number(c.req.param("slot"));
  if (!Number.isInteger(slot) || slot < 1 || slot > 4) return c.text("bad slot", 400);
  const id = await ensureDevice(c);
  const form = await c.req.parseBody();
  const time = String(form.time ?? "");
  const page = String(form.page ?? "");
  if (!HHMM.test(time) || !(PAGE_KEYS as readonly string[]).includes(page)) return c.text("bad input", 400);
  const enabled = form.enabled === "1" ? 1 : 0;
  // Changing the time or re-enabling lets today's reminder fire again if it is still ahead.
  await c.env.DB.prepare(
    "UPDATE reminders SET enabled = ?, time = ?, page = ?, last_sent_date = NULL WHERE device_id = ? AND slot = ?",
  ).bind(enabled, time, page, id, slot).run();
  return c.html(reminderCard(c.get("t"), { slot, enabled, time, page }));
});

app.post("/api/subscribe", async (c) => {
  const id = await ensureDevice(c);
  const body = await c.req.json<{ subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }; tz?: string }>();
  const s = body.subscription;
  if (!s?.endpoint || !s.keys?.p256dh || !s.keys.auth || !s.endpoint.startsWith("https://")) return c.text("bad subscription", 400);
  let tz = body.tz ?? "UTC";
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); } catch { tz = "UTC"; }
  // A given endpoint belongs to one device record only.
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE devices SET endpoint = NULL, p256dh = NULL, auth = NULL WHERE endpoint = ? AND id <> ?").bind(s.endpoint, id),
    c.env.DB.prepare("UPDATE devices SET endpoint = ?, p256dh = ?, auth = ?, tz = ?, lang = ? WHERE id = ?")
      .bind(s.endpoint, s.keys.p256dh, s.keys.auth, tz, c.get("lang"), id),
  ]);
  return c.json({ ok: true });
});

app.post("/api/unsubscribe", async (c) => {
  const id = getCookie(c, "did");
  if (id) await c.env.DB.prepare("UPDATE devices SET endpoint = NULL, p256dh = NULL, auth = NULL WHERE id = ?").bind(id).run();
  return c.json({ ok: true });
});

app.post("/api/test", async (c) => {
  const t = c.get("t");
  const id = getCookie(c, "did");
  const d = id
    ? await c.env.DB.prepare("SELECT endpoint, p256dh, auth FROM devices WHERE id = ?").bind(id)
        .first<{ endpoint: string | null; p256dh: string; auth: string }>()
    : null;
  if (!d?.endpoint) return c.html(t("testNone"));
  const r = await sendPush(c.env, { endpoint: d.endpoint, p256dh: d.p256dh, auth: d.auth }, c.get("lang"), "psalm");
  return c.html(r === "ok" ? t("testSent") : t("pushMsgError"));
});

app.get("/psalm", (c) => {
  const t = c.get("t");
  return c.html(contentPage({ t, lang: c.get("lang"), theme: c.get("theme"), title: t("psalmTitle"), text: t("psalmBody") }));
});
app.get("/prayer", (c) => {
  const t = c.get("t");
  return c.html(contentPage({ t, lang: c.get("lang"), theme: c.get("theme"), title: t("prayerTitle"), text: t("prayerBody") }));
});

export default {
  fetch: app.fetch,
  async scheduled(_ev: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(dispatchDue(env));
  },
} satisfies ExportedHandler<Env>;
