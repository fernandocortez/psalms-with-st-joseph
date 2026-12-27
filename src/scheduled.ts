import { PSALMS } from './data/psalms.ts';
import {
  clearPushSubscriptions,
  getDueNotifications,
  moveSchedules,
  scheduleKey,
} from './db/queries.ts';
import { computeNextFireAt } from './lib/time.ts';
import { sendWebPush } from './lib/webpush.ts';
import type { AppBindings } from './types.ts';

// The Workers free plan allows 10 ms of CPU per run, and encrypting one push took
// 0.5-0.8 ms locally. Any overflow goes out on the following minutes. This can be
// raised a lot on the paid plan.
export const MAX_BATCH_SIZE = 10;

// A Psalm this late is skipped until its next day, which also ends retries.
export const MAX_LATE_SECONDS = 60 * 60;

export async function handleScheduled(
  _controller: Pick<ScheduledController, 'cron'>,
  env: AppBindings,
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const due = await getDueNotifications(env.DB, now, MAX_BATCH_SIZE);

  if (due.length === 0) {
    return;
  }

  // Advance every row before sending. If this run is cut short, a Psalm may be
  // missed, but nobody gets the same one again every minute.
  const claims = due.map((item) => ({
    item,
    next: computeNextFireAt(item.local_time, item.timezone, now),
  }));
  const claimed = await moveSchedules(
    env.DB,
    claims.map(({ item, next }) => ({
      device_id: item.device_id,
      psalm_number: item.psalm_number,
      from: item.next_fire_at,
      to: next,
    })),
    now,
  );

  const toSend = claims.filter(
    ({ item }) =>
      claimed.has(scheduleKey(item)) && now - item.next_fire_at <= MAX_LATE_SECONDS,
  );

  const vapid = {
    subject: env.VAPID_SUBJECT,
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
  };

  const sent = await Promise.all(
    toSend.map(async ({ item, next }) => {
      const { content } = PSALMS[item.psalm_number];
      const localized = content[item.locale] ?? content.en;

      const result = await sendWebPush(
        {
          endpoint: item.push_endpoint,
          p256dh: item.push_p256dh,
          auth: item.push_auth,
        },
        {
          title: `${localized.title} — ${localized.slotLabel}`,
          body: localized.notificationBody,
          url: `/psalms/${item.psalm_number}`,
          tag: `psalm-${item.psalm_number}`,
        },
        vapid,
      );

      if (!result.ok && !result.gone) {
        console.error('Push failed', {
          psalm: item.psalm_number,
          status: result.status,
          retry: result.retry,
          error: result.error,
        });
      }

      return { item, next, result };
    }),
  );

  // Put temporary failures back at their original time so the next run retries them.
  await moveSchedules(
    env.DB,
    sent
      .filter(({ result }) => result.retry)
      .map(({ item, next }) => ({
        device_id: item.device_id,
        psalm_number: item.psalm_number,
        from: next,
        to: item.next_fire_at,
      })),
    now,
  );

  await clearPushSubscriptions(
    env.DB,
    sent.filter(({ result }) => result.gone).map(({ item }) => item.push_endpoint),
  );
}
