CREATE TABLE devices (
  id TEXT PRIMARY KEY,
  endpoint TEXT UNIQUE,
  p256dh TEXT,
  auth TEXT,
  tz TEXT NOT NULL DEFAULT 'UTC',
  lang TEXT NOT NULL DEFAULT 'en',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Exactly four slots per device (1..4).
CREATE TABLE reminders (
  device_id TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  slot INTEGER NOT NULL CHECK (slot BETWEEN 1 AND 4),
  enabled INTEGER NOT NULL DEFAULT 0,
  time TEXT NOT NULL,            -- 'HH:MM' in the device's local time zone
  page TEXT NOT NULL,            -- page key opened when the notification is tapped
  last_sent_date TEXT,           -- local 'YYYY-MM-DD' of the last send
  PRIMARY KEY (device_id, slot)
);
CREATE INDEX reminders_enabled ON reminders(enabled);
