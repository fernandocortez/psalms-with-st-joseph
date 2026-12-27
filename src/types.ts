export type Locale = 'en' | 'es';

export type PsalmNumber = 127 | 23 | 121 | 51;

export interface AppBindings {
  DB: D1Database;
  ASSETS: Fetcher;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string;
}

export interface DeviceRow {
  id: string;
  locale: Locale;
  timezone: string;
  push_endpoint: string | null;
  push_p256dh: string | null;
  push_auth: string | null;
  created_at: number;
  updated_at: number;
}

export interface ScheduleRow {
  device_id: string;
  psalm_number: PsalmNumber;
  enabled: number;
  local_time: string;
  next_fire_at: number;
  updated_at: number;
}

export interface DueNotificationRow {
  device_id: string;
  psalm_number: PsalmNumber;
  local_time: string;
  next_fire_at: number;
  locale: Locale;
  timezone: string;
  push_endpoint: string;
  push_p256dh: string;
  push_auth: string;
}
