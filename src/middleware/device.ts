import type { Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { createDeviceWithDefaults, getDeviceById } from '../db/queries';
import { detectLocale } from '../i18n';
import type { AppBindings, DeviceRow } from '../types';

export const DEVICE_COOKIE_NAME = 'psalms_device_id';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 400; // 400 days (browser max)

export interface AppVariables {
  device: DeviceRow;
}

export function setDeviceCookie(c: { req: { url: string } }, deviceId: string): void {
  const isHttps = c.req.url.startsWith('https://');
  setCookie(c as never, DEVICE_COOKIE_NAME, deviceId, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isHttps,
    path: '/',
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });
}

export const deviceMiddleware = createMiddleware<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>(async (c, next) => {
  const existingId = getCookie(c, DEVICE_COOKIE_NAME);
  let device: DeviceRow | null = null;

  if (existingId) {
    device = await getDeviceById(c.env.DB, existingId);
  }

  if (!device) {
    // Not stored yet: crawlers and people just reading must not cost database writes.
    device = {
      id: '',
      locale: detectLocale(c.req.header('Accept-Language')),
      timezone: 'UTC',
      push_endpoint: null,
      push_p256dh: null,
      push_auth: null,
      created_at: 0,
      updated_at: 0,
    };
  }

  c.set('device', device);
  await next();
});

/** Returns the visitor's stored device, creating it on their first saved change. */
export async function getOrCreateDevice(
  c: Context<{ Bindings: AppBindings; Variables: AppVariables }>,
): Promise<DeviceRow> {
  const current = c.get('device');
  if (current.id) return current;

  const device = await createDeviceWithDefaults(
    c.env.DB,
    crypto.randomUUID(),
    current.locale,
    current.timezone,
  );
  setDeviceCookie(c, device.id);
  c.set('device', device);
  return device;
}
