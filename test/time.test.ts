import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeNextFireAt, isValidLocalTime, isValidTimeZone } from '../src/lib/time.ts';

const next = (time: string, zone: string, now: string) =>
  new Date(computeNextFireAt(time, zone, Date.parse(now) / 1000) * 1000).toISOString();

const NY = 'America/New_York';

test('later today, or tomorrow once the time has arrived', () => {
  assert.equal(next('09:00', NY, '2026-01-15T13:59:59Z'), '2026-01-15T14:00:00.000Z');
  assert.equal(next('09:00', NY, '2026-01-15T14:00:00Z'), '2026-01-16T14:00:00.000Z');
});

test('uses the local date, not the UTC date', () => {
  assert.equal(next('21:00', NY, '2026-01-16T01:30:00Z'), '2026-01-16T02:00:00.000Z');
  assert.equal(next('09:00', 'Pacific/Auckland', '2026-01-15T21:00:00Z'), '2026-01-16T20:00:00.000Z');
});

test('crosses the end of a year', () => {
  assert.equal(next('09:00', NY, '2026-12-31T15:00:00Z'), '2027-01-01T14:00:00.000Z');
});

test('stays at 9am local when clocks change', () => {
  // US clocks: forward 8 March 2026, back 1 November 2026.
  assert.equal(next('09:00', NY, '2026-03-07T14:00:00Z'), '2026-03-08T13:00:00.000Z');
  assert.equal(next('09:00', NY, '2026-10-31T13:00:00Z'), '2026-11-01T14:00:00.000Z');
});

test('a skipped or repeated local time still fires once that day', () => {
  // 02:30 does not exist on 8 March: fire within an hour of it.
  const skipped = next('02:30', NY, '2026-03-08T05:00:00Z');
  assert.ok(['2026-03-08T06:30:00.000Z', '2026-03-08T07:30:00.000Z'].includes(skipped), skipped);
  assert.equal(next('02:30', NY, skipped), '2026-03-09T06:30:00.000Z');

  // 01:30 happens twice on 1 November.
  const repeated = next('01:30', NY, '2026-11-01T04:00:00Z');
  assert.ok(['2026-11-01T05:30:00.000Z', '2026-11-01T06:30:00.000Z'].includes(repeated), repeated);
  assert.equal(next('01:30', NY, repeated), '2026-11-02T06:30:00.000Z');
});

test('handles half-hour offsets', () => {
  assert.equal(next('09:00', 'Asia/Kolkata', '2026-06-01T00:00:00Z'), '2026-06-01T03:30:00.000Z');
});

test('validates input', () => {
  assert.ok(isValidLocalTime('23:59'));
  assert.ok(!isValidLocalTime('24:00'));
  assert.ok(!isValidLocalTime('9:00'));
  assert.ok(isValidTimeZone('America/Mexico_City'));
  assert.ok(!isValidTimeZone('Mars/Olympus'));
  assert.ok(!isValidTimeZone(''));
});
