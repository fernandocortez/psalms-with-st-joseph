import { getMessages } from '../i18n';
import type { DeviceRow, ScheduleRow } from '../types';
import { Layout } from './Layout';
import { PsalmCard } from './PsalmCard';

interface SettingsPageProps {
  device: DeviceRow;
  schedules: ScheduleRow[];
  vapidPublicKey: string;
}

export function SettingsPage({ device, schedules, vapidPublicKey }: SettingsPageProps) {
  const msg = getMessages(device.locale);
  const hasPush = Boolean(device.push_endpoint);

  return (
    <Layout
      title={`${msg.settingsPageTitle} — ${msg.appTitle}`}
      locale={device.locale}
      returnTo="/settings"
    >
      <section
        id="push-panel"
        data-vapid-public-key={vapidPublicKey}
        data-has-subscription={hasPush ? '1' : '0'}
        data-device-timezone={device.timezone}
        data-msg-unsupported={msg.notificationsUnsupported}
        data-msg-blocked={msg.notificationsBlocked}
        data-msg-disabled={msg.notificationsDisabled}
        data-msg-enabled={msg.notificationsEnabled}
      >
        <h2>{msg.notificationsHeading}</h2>
        <p>{msg.notificationsDescription}</p>

        <p id="push-status" role="status" aria-live="polite">
          {msg.notificationsStatusChecking}
        </p>

        <div id="ios-install-guide" hidden>
          <h3>{msg.notificationsIosInstallHeading}</h3>
          <ol>
            {msg.notificationsIosInstallSteps.map((step) => (
              <li>{step}</li>
            ))}
          </ol>
        </div>

        <p id="push-actions">
          <button type="button" id="btn-enable-push" hidden>
            {msg.enableNotificationsButton}
          </button>{' '}
          <button type="button" id="btn-disable-push" hidden>
            {msg.disableNotificationsButton}
          </button>{' '}
          <button
            type="button"
            id="btn-test-push"
            hx-post="/api/push/test"
            hx-target="#push-test-result"
            hx-swap="innerHTML"
            hidden
          >
            {msg.sendTestButton}
          </button>
        </p>

        <p id="push-test-result" role="status" aria-live="polite"></p>

        <form
          id="timezone-form"
          method="post"
          action="/api/device/timezone"
          hx-post="/api/device/timezone"
          hx-target="#timezone-status"
          hx-swap="innerHTML"
        >
          <p>
            <label>
              {msg.timezoneLabel}:{' '}
              <input
                type="text"
                id="timezone-input"
                name="timezone"
                value={device.timezone}
                required
              />
            </label>{' '}
            <button type="submit">{msg.timezoneUpdateButton}</button>{' '}
            <span id="timezone-status" role="status" aria-live="polite"></span>
          </p>
        </form>
        <hr />
      </section>

      <section>
        <h2>{msg.schedulesHeading}</h2>
        {schedules.map((schedule) => (
          <PsalmCard schedule={schedule} locale={device.locale} />
        ))}
      </section>

      <script src="/push.js" defer></script>
    </Layout>
  );
}
