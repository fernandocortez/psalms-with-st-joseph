import { PSALMS } from '../data/psalms';
import { getMessages } from '../i18n';
import type { Locale, ScheduleRow } from '../types';

interface PsalmCardProps {
  schedule: ScheduleRow;
  locale: Locale;
  justSaved?: boolean;
}

export function PsalmCard({ schedule, locale, justSaved = false }: PsalmCardProps) {
  const psalm = PSALMS[schedule.psalm_number];
  const localized = psalm.content[locale];
  const msg = getMessages(locale);
  const isEnabled = schedule.enabled === 1;
  const cardId = `psalm-card-${schedule.psalm_number}`;

  return (
    <article id={cardId}>
      <h3>
        <a href={`/psalms/${schedule.psalm_number}`}>{localized.title}</a>
      </h3>
      <p>{localized.slotLabel}</p>
      <form
        method="post"
        action={`/api/schedules/${schedule.psalm_number}`}
        hx-patch={`/api/schedules/${schedule.psalm_number}`}
        hx-trigger="change"
        hx-target={`#${cardId}`}
        hx-swap="outerHTML"
      >
        <p>
          <input type="hidden" name="enabled" value="0" />
          <label>
            <input
              type="checkbox"
              name="enabled"
              value="1"
              checked={isEnabled}
            />{' '}
            {msg.enableCheckboxLabel}
          </label>
        </p>
        <p>
          <label>
            {msg.timeInputLabel}:{' '}
            <input
              type="time"
              name="local_time"
              value={schedule.local_time}
              disabled={!isEnabled}
              required
            />
          </label>
        </p>
        <noscript>
          <button type="submit">{msg.savedStatus}</button>
        </noscript>
        <p role="status" aria-live="polite">
          {!isEnabled ? msg.disabledStatus : justSaved ? msg.savedStatus : ''}
        </p>
      </form>
      <p>
        <a href={`/psalms/${schedule.psalm_number}`}>{msg.readPsalmLink}</a>
      </p>
      <hr />
    </article>
  );
}
