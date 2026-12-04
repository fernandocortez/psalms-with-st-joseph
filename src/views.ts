import { html, raw } from "hono/html";
import type { HtmlEscapedString } from "hono/utils/html";
import { LANGS, PAGE_KEYS, type Lang } from "./i18n";

export type Theme = "auto" | "light" | "dark";
type T = (key: string) => string;

export interface ReminderRow { slot: number; enabled: number; time: string; page: string }

export function layout(opts: { t: T; lang: Lang; theme: Theme; title: string; body: HtmlEscapedString | Promise<HtmlEscapedString>; script?: boolean }) {
  const { t, lang, theme, title, body } = opts;
  return html`<!doctype html>
<html lang="${lang}"${theme === "auto" ? raw("") : raw(` data-theme="${theme}"`)}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>${title}</title>
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="icon" href="/icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/icon-192.png">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <link rel="stylesheet" href="/style.css">
  <script src="/htmx.min.js" defer></script>
</head>
<body>
<main>${body}</main>
${opts.script ? html`<script src="/push.js" defer></script>` : ""}
</body>
</html>`;
}

export function reminderCard(t: T, r: ReminderRow) {
  const on = r.enabled === 1;
  return html`<form class="card${on ? "" : " off"}" id="slot-${r.slot}"
      hx-post="/reminders/${r.slot}" hx-trigger="change" hx-swap="outerHTML">
    <div class="row">
      <strong>${t("reminder")} ${r.slot}</strong>
      <label class="switch"><input type="checkbox" name="enabled" value="1" ${on ? "checked" : ""}> ${t("enabled")}</label>
    </div>
    <div class="fields">
      <div><label for="time-${r.slot}">${t("time")}</label>
        <input id="time-${r.slot}" type="time" name="time" value="${r.time}" required></div>
      <div><label for="page-${r.slot}">${t("opens")}</label>
        <select id="page-${r.slot}" name="page">
          ${PAGE_KEYS.map((k) => html`<option value="${k}" ${k === r.page ? "selected" : ""}>${t(k === "psalm" ? "pagePsalm" : "pagePrayer")}</option>`)}
        </select></div>
    </div>
  </form>`;
}

export function settingsPage(opts: {
  t: T; lang: Lang; theme: Theme; reminders: ReminderRow[]; tz: string; vapidKey: string;
}) {
  const { t, lang, theme } = opts;
  const body = html`
<header>
  <div><h1>${t("appName")}</h1><p>${t("tagline")}</p></div>
</header>

<h2>${t("notifications")}</h2>
<div class="card">
  <button id="push-toggle" type="button" data-key="${opts.vapidKey}"
    data-label-on="${t("pushOn")}" data-label-off="${t("pushOff")}"
    data-msg-on="${t("pushMsgOn")}" data-msg-off="${t("pushMsgOff")}"
    data-msg-denied="${t("pushMsgDenied")}" data-msg-unsupported="${t("pushMsgUnsupported")}"
    data-msg-ios="${t("pushMsgIos")}" data-msg-error="${t("pushMsgError")}">${t("pushOn")}</button>
  <p id="push-status" role="status"></p>
  <button class="secondary" type="button" hx-post="/api/test" hx-target="#test-result">${t("sendTest")}</button>
  <span id="test-result" class="saved" role="status"></span>
  <p><small>${t("tz")}: ${opts.tz}</small></p>
</div>

<h2>${t("reminders")}</h2>
<p>${t("remindersHelp")}</p>
${opts.reminders.map((r) => reminderCard(t, r))}

<h2>${t("language")} · ${t("theme")}</h2>
<div class="card row">
  <div>${LANGS.map((l) => html`<a class="btn${l === lang ? "" : " secondary"}" style="margin-right:.5rem;text-decoration:none" href="/lang/${l}">${l.toUpperCase()}</a>`)}</div>
  <div>${(["auto", "light", "dark"] as Theme[]).map((th) => html`<a class="btn${th === theme ? "" : " secondary"}" style="margin-right:.5rem;text-decoration:none" href="/theme/${th}">${t("theme" + th[0].toUpperCase() + th.slice(1))}</a>`)}</div>
</div>`;
  return layout({ t, lang, theme, title: t("appName"), body, script: true });
}

export function contentPage(opts: { t: T; lang: Lang; theme: Theme; title: string; text: string }) {
  const body = html`<p><a href="/">← ${opts.t("back")}</a></p><h1>${opts.title}</h1><p style="color:var(--fg)">${opts.text}</p>`;
  return layout({ t: opts.t, lang: opts.lang, theme: opts.theme, title: opts.title, body });
}
