import { Hono, type Context } from 'hono';
import { isValidPsalmNumber } from '../data/psalms';
import {
  clearPushSubscriptions,
  getDeviceByEndpoint,
  getSchedule,
  savePushSubscription,
  updateDeviceLocale,
  updateDeviceTimezone,
  updateSchedule,
} from '../db/queries';
import { getMessages, isSupportedLocale } from '../i18n';
import { isValidLocalTime, isValidTimeZone } from '../lib/time';
import { sendWebPush } from '../lib/webpush';
import { getOrCreateDevice, setDeviceCookie, type AppVariables } from '../middleware/device';
import type { AppBindings } from '../types';
import { PsalmCard } from '../views/PsalmCard';

export const apiRoutes = new Hono<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>();

async function handleScheduleUpdate(
  c: Context<{ Bindings: AppBindings; Variables: AppVariables }, '/schedules/:number'>,
) {
  const msg = getMessages(c.get('device').locale);
  const num = Number.parseInt(c.req.param('number'), 10);

  if (!isValidPsalmNumber(num)) {
    return c.text(msg.psalmNotFound, 404);
  }

  const device = await getOrCreateDevice(c);
  const current = await getSchedule(c.env.DB, device.id, num);
  if (!current) {
    return c.text(msg.psalmNotFound, 404);
  }

  const formData = await c.req.formData();
  const enabledValues = formData.getAll('enabled').map(String);
  const enabled = enabledValues.includes('1') || enabledValues.includes('on');

  const rawTime = formData.get('local_time');
  const localTime =
    typeof rawTime === 'string' && rawTime.trim() !== ''
      ? rawTime.trim()
      : current.local_time;

  if (!isValidLocalTime(localTime)) {
    return c.text(msg.invalidInput, 400);
  }

  const updated = await updateSchedule(
    c.env.DB,
    device,
    num,
    enabled,
    localTime,
  );

  if (c.req.header('HX-Request') === 'true') {
    return c.html(<PsalmCard schedule={updated} locale={device.locale} justSaved />);
  }

  return c.redirect('/settings', 303);
}

apiRoutes.patch('/schedules/:number', handleScheduleUpdate);
apiRoutes.post('/schedules/:number', handleScheduleUpdate);

apiRoutes.post('/device/locale', async (c) => {
  const formData = await c.req.formData();
  const rawLocale = String(formData.get('locale') ?? '');
  const returnTo = String(formData.get('returnTo') ?? '/');

  if (!isSupportedLocale(rawLocale)) {
    return c.text('Invalid locale', 400);
  }

  const device = await getOrCreateDevice(c);
  await updateDeviceLocale(c.env.DB, device.id, rawLocale);

  const safeReturnTo =
    returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/';
  return c.redirect(safeReturnTo, 303);
});

apiRoutes.post('/device/timezone', async (c) => {
  const msg = getMessages(c.get('device').locale);
  const contentType = c.req.header('Content-Type') ?? '';

  let timezone = '';
  if (contentType.includes('application/json')) {
    const body: { timezone?: string } = await c.req
      .json<{ timezone?: string }>()
      .catch(() => ({}));
    timezone = String(body.timezone ?? '').trim();
  } else {
    const formData = await c.req.formData();
    timezone = String(formData.get('timezone') ?? '').trim();
  }

  if (!isValidTimeZone(timezone)) {
    return c.text(msg.invalidInput, 400);
  }

  await updateDeviceTimezone(c.env.DB, await getOrCreateDevice(c), timezone);

  if (contentType.includes('application/json')) {
    return c.json({ ok: true, timezone });
  }
  if (c.req.header('HX-Request') === 'true') {
    return c.text(msg.savedStatus);
  }
  return c.redirect('/settings', 303);
});

apiRoutes.post('/push/subscribe', async (c) => {
  const body = await c.req
    .json<{
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
      timezone?: string;
    }>()
    .catch(() => null);

  if (
    !body?.endpoint ||
    !body.keys?.p256dh ||
    !body.keys?.auth ||
    !body.endpoint.startsWith('https://')
  ) {
    return c.json({ ok: false, error: 'Invalid push subscription' }, 400);
  }

  const device = await getOrCreateDevice(c);
  const timezone =
    body.timezone && isValidTimeZone(body.timezone) ? body.timezone : device.timezone;

  await savePushSubscription(c.env.DB, device.id, timezone, {
    endpoint: body.endpoint,
    p256dh: body.keys.p256dh,
    auth: body.keys.auth,
  });

  return c.json({ ok: true });
});

apiRoutes.delete('/push/subscribe', async (c) => {
  const { push_endpoint } = c.get('device');
  if (push_endpoint) {
    await clearPushSubscriptions(c.env.DB, [push_endpoint]);
  }
  return c.json({ ok: true });
});

apiRoutes.post('/push/sync', async (c) => {
  const device = c.get('device');
  const body = await c.req
    .json<{
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
    }>()
    .catch(() => null);

  if (!body?.endpoint) {
    return c.json({ ok: false, relinked: false }, 400);
  }

  const existing = await getDeviceByEndpoint(c.env.DB, body.endpoint);
  if (existing && existing.id !== device.id) {
    // Restore original device identity if cookies were cleared on this device.
    setDeviceCookie(c, existing.id);
    return c.json({ ok: true, relinked: true });
  }

  if (!existing && body.keys?.p256dh && body.keys?.auth && body.endpoint.startsWith('https://')) {
    const { id, timezone } = await getOrCreateDevice(c);
    await savePushSubscription(c.env.DB, id, timezone, {
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
    });
  }

  return c.json({ ok: true, relinked: false });
});

apiRoutes.post('/push/test', async (c) => {
  const device = c.get('device');
  const msg = getMessages(device.locale);

  if (!device.push_endpoint || !device.push_p256dh || !device.push_auth) {
    return c.text(msg.notificationsDisabled, 400);
  }

  const result = await sendWebPush(
    {
      endpoint: device.push_endpoint,
      p256dh: device.push_p256dh,
      auth: device.push_auth,
    },
    {
      title: msg.testNotificationTitle,
      body: msg.testNotificationBody,
      url: '/psalms/127',
      tag: 'psalm-test',
    },
    {
      subject: c.env.VAPID_SUBJECT,
      publicKey: c.env.VAPID_PUBLIC_KEY,
      privateKey: c.env.VAPID_PRIVATE_KEY,
    },
  );

  if (result.gone) {
    await clearPushSubscriptions(c.env.DB, [device.push_endpoint]);
  }

  if (!result.ok) {
    return c.text(`${msg.testSentError} (${result.status})`, 502);
  }

  return c.text(msg.testSentSuccess);
});
