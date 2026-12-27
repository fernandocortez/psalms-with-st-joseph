CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  locale TEXT NOT NULL DEFAULT 'en',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  push_endpoint TEXT UNIQUE,
  push_p256dh TEXT,
  push_auth TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS schedules (
  device_id TEXT NOT NULL,
  psalm_number INTEGER NOT NULL CHECK (psalm_number IN (127, 23, 121, 51)),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  local_time TEXT NOT NULL,
  next_fire_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (device_id, psalm_number),
  FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_schedules_due
  ON schedules (enabled, next_fire_at);
