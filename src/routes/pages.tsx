import { Hono } from 'hono';
import { isValidPsalmNumber } from '../data/psalms';
import { defaultSchedules, getSchedulesForDevice } from '../db/queries';
import { getMessages } from '../i18n';
import type { AppVariables } from '../middleware/device';
import type { AppBindings } from '../types';
import { HomePage } from '../views/HomePage';
import { PsalmPage } from '../views/PsalmPage';
import { SettingsPage } from '../views/SettingsPage';

export const pageRoutes = new Hono<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>();

pageRoutes.get('/', (c) => {
  const device = c.get('device');
  return c.html(<HomePage locale={device.locale} />);
});

pageRoutes.get('/settings', async (c) => {
  const device = c.get('device');
  const schedules = device.id
    ? await getSchedulesForDevice(c.env.DB, device.id)
    : defaultSchedules(device.id);

  return c.html(
    <SettingsPage
      device={device}
      schedules={schedules}
      vapidPublicKey={c.env.VAPID_PUBLIC_KEY ?? ''}
    />,
  );
});

pageRoutes.get('/psalms/:number', (c) => {
  const device = c.get('device');
  const num = Number.parseInt(c.req.param('number'), 10);

  if (!isValidPsalmNumber(num)) {
    const msg = getMessages(device.locale);
    return c.text(msg.psalmNotFound, 404);
  }

  return c.html(<PsalmPage psalmNumber={num} locale={device.locale} />);
});
