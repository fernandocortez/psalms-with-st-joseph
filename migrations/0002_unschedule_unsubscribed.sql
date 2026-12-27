-- 9999999999 = NOT_SCHEDULED: devices without a push subscription have nothing due.
UPDATE schedules
SET next_fire_at = 9999999999
WHERE device_id IN (SELECT id FROM devices WHERE push_endpoint IS NULL);
