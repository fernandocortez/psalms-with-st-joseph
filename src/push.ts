import { buildPushPayload } from "@block65/webcrypto-web-push";
import { makeT, PAGE_PATHS, type Lang, type PageKey } from "./i18n";

export interface Env {
  DB: D1Database;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string;
}

export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** Returns "gone" when the subscription is no longer valid and should be removed. */
export async function sendPush(
  env: Env,
  target: PushTarget,
  lang: Lang,
  page: PageKey,
): Promise<"ok" | "gone" | "error"> {
  const t = makeT(lang);
  const payload = await buildPushPayload(
    {
      data: {
        title: t("notifTitle"),
        body: t(page === "psalm" ? "notifPsalm" : "notifPrayer"),
        url: `${PAGE_PATHS[page]}?lang=${lang}`,
        icon: "/icon-192.png",
      },
      options: { ttl: 3600, urgency: "normal" },
    },
    {
      endpoint: target.endpoint,
      expirationTime: null,
      keys: { p256dh: target.p256dh, auth: target.auth },
    },
    {
      subject: env.VAPID_SUBJECT,
      publicKey: env.VAPID_PUBLIC_KEY,
      privateKey: env.VAPID_PRIVATE_KEY,
    },
  );
  const res = await fetch(target.endpoint, payload);
  if (res.ok) return "ok";
  if (res.status === 404 || res.status === 410) return "gone";
  console.error("push failed", res.status, await res.text().catch(() => ""));
  return "error";
}
