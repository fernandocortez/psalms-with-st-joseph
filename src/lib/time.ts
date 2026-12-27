const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidLocalTime(value: string): boolean {
  return TIME_REGEX.test(value);
}

export function isValidTimeZone(tz: string): boolean {
  if (!tz || tz.length > 64) return false;
  try {
    getFormatter(tz);
    return true;
  } catch {
    return false;
  }
}

interface WallClockParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

// Building a formatter is far slower than using one, and Workers CPU time is limited.
const formatters = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

function getWallClockParts(epochMs: number, timeZone: string): WallClockParts {
  const parts = getFormatter(timeZone).formatToParts(new Date(epochMs));
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number.parseInt(part.value, 10);
    }
  }

  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

function localWallClockToUtcSeconds(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): number {
  const guessMs = Date.UTC(year, month - 1, day, hour, minute, 0);

  const p1 = getWallClockParts(guessMs, timeZone);
  const asUtc1 = Date.UTC(p1.year, p1.month - 1, p1.day, p1.hour, p1.minute, p1.second);
  const offset1 = asUtc1 - guessMs;
  const candidate1 = guessMs - offset1;

  // Second pass handles DST transition boundaries accurately.
  const p2 = getWallClockParts(candidate1, timeZone);
  const asUtc2 = Date.UTC(p2.year, p2.month - 1, p2.day, p2.hour, p2.minute, p2.second);
  const offset2 = asUtc2 - candidate1;
  const finalMs = guessMs - offset2;

  return Math.floor(finalMs / 1000);
}

/**
 * Computes the next UTC epoch timestamp (in seconds) when `localTime` ("HH:MM")
 * will occur in `timeZone` strictly after `nowSeconds`.
 */
export function computeNextFireAt(
  localTime: string,
  timeZone: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): number {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const match = TIME_REGEX.exec(localTime);
  const targetHour = match ? Number.parseInt(match[1], 10) : 9;
  const targetMinute = match ? Number.parseInt(match[2], 10) : 0;

  const nowParts = getWallClockParts(nowSeconds * 1000, safeTz);
  const todayTarget = localWallClockToUtcSeconds(
    nowParts.year,
    nowParts.month,
    nowParts.day,
    targetHour,
    targetMinute,
    safeTz,
  );

  if (todayTarget > nowSeconds) {
    return todayTarget;
  }

  // Advance to next local calendar date.
  const tomorrow = new Date(Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day + 1));
  return localWallClockToUtcSeconds(
    tomorrow.getUTCFullYear(),
    tomorrow.getUTCMonth() + 1,
    tomorrow.getUTCDate(),
    targetHour,
    targetMinute,
    safeTz,
  );
}
