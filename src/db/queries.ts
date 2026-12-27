import { PSALM_ORDER, PSALMS } from '../data/psalms.ts';
import { computeNextFireAt } from '../lib/time.ts';
import type {
  DeviceRow,
  DueNotificationRow,
  Locale,
  PsalmNumber,
  ScheduleRow,
} from '../types.ts';

/**
 * `next_fire_at` for devices without a push subscription. Keeps them out of the
 * cron's index scan, and means subscribing always starts from a fresh time.
 */
export const NOT_SCHEDULED = 9_999_999_999;

export function defaultSchedules(deviceId: string): ScheduleRow[] {
  return PSALM_ORDER.map((psalmNumber) => ({
    device_id: deviceId,
    psalm_number: psalmNumber,
    enabled: 1,
    local_time: PSALMS[psalmNumber].defaultTime,
    next_fire_at: NOT_SCHEDULED,
    updated_at: 0,
  }));
}

export async function getDeviceById(
  db: D1Database,
  deviceId: string,
): Promise<DeviceRow | null> {
  return db
    .prepare('SELECT * FROM devices WHERE id = ?')
    .bind(deviceId)
    .first<DeviceRow>();
}

export async function getDeviceByEndpoint(
  db: D1Database,
  endpoint: string,
): Promise<DeviceRow | null> {
  return db
    .prepare('SELECT * FROM devices WHERE push_endpoint = ?')
    .bind(endpoint)
    .first<DeviceRow>();
}

export async function createDeviceWithDefaults(
  db: D1Database,
  deviceId: string,
  locale: Locale,
  timezone: string,
): Promise<DeviceRow> {
  const now = Math.floor(Date.now() / 1000);

  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO devices (id, locale, timezone, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(deviceId, locale, timezone, now, now),
  ];

  for (const schedule of defaultSchedules(deviceId)) {
    statements.push(
      db
        .prepare(
          `INSERT INTO schedules (device_id, psalm_number, enabled, local_time, next_fire_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          deviceId,
          schedule.psalm_number,
          schedule.enabled,
          schedule.local_time,
          schedule.next_fire_at,
          now,
        ),
    );
  }

  await db.batch(statements);

  return {
    id: deviceId,
    locale,
    timezone,
    push_endpoint: null,
    push_p256dh: null,
    push_auth: null,
    created_at: now,
    updated_at: now,
  };
}

export async function getSchedulesForDevice(
  db: D1Database,
  deviceId: string,
): Promise<ScheduleRow[]> {
  const result = await db
    .prepare('SELECT * FROM schedules WHERE device_id = ?')
    .bind(deviceId)
    .all<ScheduleRow>();

  const byNumber = new Map<PsalmNumber, ScheduleRow>();
  for (const row of result.results) {
    byNumber.set(row.psalm_number, row);
  }

  return PSALM_ORDER.map((num) => byNumber.get(num)).filter(
    (row): row is ScheduleRow => row !== undefined,
  );
}

export async function getSchedule(
  db: D1Database,
  deviceId: string,
  psalmNumber: PsalmNumber,
): Promise<ScheduleRow | null> {
  return db
    .prepare('SELECT * FROM schedules WHERE device_id = ? AND psalm_number = ?')
    .bind(deviceId, psalmNumber)
    .first<ScheduleRow>();
}

export async function updateSchedule(
  db: D1Database,
  device: DeviceRow,
  psalmNumber: PsalmNumber,
  enabled: boolean,
  localTime: string,
): Promise<ScheduleRow> {
  const now = Math.floor(Date.now() / 1000);
  const nextFireAt = device.push_endpoint
    ? computeNextFireAt(localTime, device.timezone, now)
    : NOT_SCHEDULED;
  const enabledInt = enabled ? 1 : 0;

  await db
    .prepare(
      `UPDATE schedules
       SET enabled = ?, local_time = ?, next_fire_at = ?, updated_at = ?
       WHERE device_id = ? AND psalm_number = ?`,
    )
    .bind(enabledInt, localTime, nextFireAt, now, device.id, psalmNumber)
    .run();

  return {
    device_id: device.id,
    psalm_number: psalmNumber,
    enabled: enabledInt,
    local_time: localTime,
    next_fire_at: nextFireAt,
    updated_at: now,
  };
}

export async function updateDeviceLocale(
  db: D1Database,
  deviceId: string,
  locale: Locale,
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await db
    .prepare('UPDATE devices SET locale = ?, updated_at = ? WHERE id = ?')
    .bind(locale, now, deviceId)
    .run();
}

async function rescheduleStatements(
  db: D1Database,
  deviceId: string,
  timezone: string,
  now: number,
): Promise<D1PreparedStatement[]> {
  const schedules = await getSchedulesForDevice(db, deviceId);
  return schedules.map((s) =>
    db
      .prepare(
        `UPDATE schedules
         SET next_fire_at = ?, updated_at = ?
         WHERE device_id = ? AND psalm_number = ?`,
      )
      .bind(computeNextFireAt(s.local_time, timezone, now), now, deviceId, s.psalm_number),
  );
}

export async function updateDeviceTimezone(
  db: D1Database,
  device: DeviceRow,
  timezone: string,
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await db.batch([
    db
      .prepare('UPDATE devices SET timezone = ?, updated_at = ? WHERE id = ?')
      .bind(timezone, now, device.id),
    ...(device.push_endpoint ? await rescheduleStatements(db, device.id, timezone, now) : []),
  ]);
}

/** Saves the subscription and schedules every Psalm from now on. */
export async function savePushSubscription(
  db: D1Database,
  deviceId: string,
  timezone: string,
  subscription: { endpoint: string; p256dh: string; auth: string },
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await db.batch([
    // Detach this endpoint from any other stale device row first (unique constraint).
    db
      .prepare(
        `UPDATE schedules
         SET next_fire_at = ?, updated_at = ?
         WHERE device_id IN (SELECT id FROM devices WHERE push_endpoint = ? AND id != ?)`,
      )
      .bind(NOT_SCHEDULED, now, subscription.endpoint, deviceId),
    db
      .prepare(
        `UPDATE devices
         SET push_endpoint = NULL, push_p256dh = NULL, push_auth = NULL, updated_at = ?
         WHERE push_endpoint = ? AND id != ?`,
      )
      .bind(now, subscription.endpoint, deviceId),
    db
      .prepare(
        `UPDATE devices
         SET push_endpoint = ?, push_p256dh = ?, push_auth = ?, timezone = ?, updated_at = ?
         WHERE id = ?`,
      )
      .bind(subscription.endpoint, subscription.p256dh, subscription.auth, timezone, now, deviceId),
    ...(await rescheduleStatements(db, deviceId, timezone, now)),
  ]);
}

/**
 * Removes subscriptions by endpoint. Matching on the endpoint, not the device,
 * means a device that has already re-subscribed is left alone.
 */
export async function clearPushSubscriptions(
  db: D1Database,
  endpoints: string[],
): Promise<void> {
  if (endpoints.length === 0) return;
  const now = Math.floor(Date.now() / 1000);
  const json = JSON.stringify(endpoints);
  await db.batch([
    db
      .prepare(
        `UPDATE schedules
         SET next_fire_at = ?, updated_at = ?
         WHERE device_id IN (
           SELECT id FROM devices WHERE push_endpoint IN (SELECT value FROM json_each(?))
         )`,
      )
      .bind(NOT_SCHEDULED, now, json),
    db
      .prepare(
        `UPDATE devices
         SET push_endpoint = NULL, push_p256dh = NULL, push_auth = NULL, updated_at = ?
         WHERE push_endpoint IN (SELECT value FROM json_each(?))`,
      )
      .bind(now, json),
  ]);
}

export async function getDueNotifications(
  db: D1Database,
  nowSeconds: number,
  limit: number,
): Promise<DueNotificationRow[]> {
  // Least recently touched first, so failed sends being retried queue behind
  // devices that have not been tried yet.
  const result = await db
    .prepare(
      `SELECT
         s.device_id,
         s.psalm_number,
         s.local_time,
         s.next_fire_at,
         d.locale,
         d.timezone,
         d.push_endpoint,
         d.push_p256dh,
         d.push_auth
       FROM schedules s
       INNER JOIN devices d ON d.id = s.device_id
       WHERE s.enabled = 1
         AND s.next_fire_at <= ?
         AND d.push_endpoint IS NOT NULL
       ORDER BY s.updated_at ASC, s.next_fire_at ASC
       LIMIT ?`,
    )
    .bind(nowSeconds, limit)
    .all<DueNotificationRow>();

  return result.results;
}

export interface ScheduleMove {
  device_id: string;
  psalm_number: PsalmNumber;
  from: number;
  to: number;
}

/**
 * Moves many schedules in one query (D1 limits queries per invocation). A row
 * only moves if it still holds `from`; returns the keys of the rows that moved.
 */
export async function moveSchedules(
  db: D1Database,
  moves: ScheduleMove[],
  nowSeconds: number,
): Promise<Set<string>> {
  if (moves.length === 0) return new Set();
  const result = await db
    .prepare(
      `UPDATE schedules
       SET next_fire_at = json_extract(j.value, '$.to'), updated_at = ?
       FROM json_each(?) AS j
       WHERE schedules.device_id = json_extract(j.value, '$.device_id')
         AND schedules.psalm_number = json_extract(j.value, '$.psalm_number')
         AND schedules.next_fire_at = json_extract(j.value, '$.from')
       RETURNING schedules.device_id, schedules.psalm_number`,
    )
    .bind(nowSeconds, JSON.stringify(moves))
    .all<Pick<ScheduleRow, 'device_id' | 'psalm_number'>>();

  return new Set(result.results.map(scheduleKey));
}

export function scheduleKey(row: { device_id: string; psalm_number: number }): string {
  return `${row.device_id}:${row.psalm_number}`;
}
