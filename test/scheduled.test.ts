import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { after, before, beforeEach, mock, test } from 'node:test';
import { getPlatformProxy } from 'wrangler';
import {
  NOT_SCHEDULED,
  clearPushSubscriptions,
  createDeviceWithDefaults,
  getDeviceById,
  getSchedulesForDevice,
  savePushSubscription,
  updateDeviceTimezone,
  updateSchedule,
} from '../src/db/queries.ts';
import { MAX_BATCH_SIZE, MAX_LATE_SECONDS, handleScheduled } from '../src/scheduled.ts';

// Runs against a real, in-memory local D1. Push services are faked through fetch.
const PUSH = 'https://push.test/';
const realFetch = globalThis.fetch;
let platform: Awaited<ReturnType<typeof getPlatformProxy>>;
let db: any;
let env: any;
let sent: string[] = [];
let respond: (id: string) => Response | Promise<Response>;

const now = () => Math.floor(Date.now() / 1000);

function newKeys() {
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  return {
    p256dh: ecdh.getPublicKey('base64url'),
    auth: randomBytes(16).toString('base64url'),
    privateKey: ecdh.getPrivateKey('base64url'),
  };
}

before(async () => {
  platform = await getPlatformProxy({ persist: false });
  db = platform.env.DB;
  for (const file of readdirSync('migrations').sort()) {
    const sql = readFileSync(`migrations/${file}`, 'utf8').replace(/^--.*$/gm, '');
    for (const statement of sql.split(';').filter((part) => part.trim())) {
      await db.prepare(statement).run();
    }
  }
  const vapid = newKeys();
  env = {
    DB: db,
    VAPID_SUBJECT: 'mailto:test@example.com',
    VAPID_PUBLIC_KEY: vapid.p256dh,
    VAPID_PRIVATE_KEY: vapid.privateKey,
  };
  globalThis.fetch = (async (input: any, init: any) => {
    const url = String(input?.url ?? input);
    if (!url.startsWith(PUSH)) return realFetch(input, init);
    const id = url.slice(PUSH.length);
    sent.push(id);
    return respond(id);
  }) as typeof fetch;
  mock.method(console, 'error', () => {});
});

after(async () => {
  globalThis.fetch = realFetch;
  await platform.dispose();
});

beforeEach(async () => {
  await db.batch([db.prepare('DELETE FROM schedules'), db.prepare('DELETE FROM devices')]);
  sent = [];
  respond = () => new Response(null, { status: 201 });
});

async function subscribe(id: string) {
  await createDeviceWithDefaults(db, id, 'es', 'UTC');
  await savePushSubscription(db, id, 'America/New_York', { endpoint: PUSH + id, ...newKeys() });
}

const setDue = (id: string, psalm: number, at: number) =>
  db
    .prepare('UPDATE schedules SET next_fire_at = ? WHERE device_id = ? AND psalm_number = ?')
    .bind(at, id, psalm)
    .run();

const nextFire = async (id: string, psalm: number) =>
  (await getSchedulesForDevice(db, id)).find((s) => s.psalm_number === psalm)!.next_fire_at;

const run = () => handleScheduled({ cron: '' }, env);

test('nothing is scheduled until the device subscribes, and nothing is overdue then', async () => {
  await createDeviceWithDefaults(db, 'a', 'en', 'UTC');
  await updateDeviceTimezone(db, (await getDeviceById(db, 'a'))!, 'America/New_York');
  await updateSchedule(db, (await getDeviceById(db, 'a'))!, 127, true, '08:00');
  for (const s of await getSchedulesForDevice(db, 'a')) assert.equal(s.next_fire_at, NOT_SCHEDULED);

  await savePushSubscription(db, 'a', 'America/New_York', { endpoint: `${PUSH}a`, ...newKeys() });
  for (const s of await getSchedulesForDevice(db, 'a')) {
    assert.ok(s.next_fire_at > now() && s.next_fire_at <= now() + 25 * 3600);
  }
  await run();
  assert.deepEqual(sent, []);
});

test('unsubscribing unschedules, and only for that endpoint', async () => {
  await subscribe('a');
  await subscribe('b');
  await clearPushSubscriptions(db, [`${PUSH}a`]);
  assert.equal(await nextFire('a', 127), NOT_SCHEDULED);
  assert.equal((await getDeviceById(db, 'a'))!.push_endpoint, null);
  assert.ok((await nextFire('b', 127)) < NOT_SCHEDULED);
});

test('sends once, then waits for the next day', async () => {
  await subscribe('a');
  await setDue('a', 23, now() - 5);
  await run();
  await run();
  assert.deepEqual(sent, ['a']);
  assert.ok((await nextFire('a', 23)) > now());
});

test('the schedule has already advanced while the send is in progress', async () => {
  await subscribe('a');
  await setDue('a', 23, now() - 5);
  let during = 0;
  respond = async () => {
    during = await nextFire('a', 23);
    return new Response(null, { status: 201 });
  };
  await run();
  assert.ok(during > now());
});

test('overlapping runs do not send twice', async () => {
  await subscribe('a');
  await setDue('a', 23, now() - 5);
  await Promise.all([run(), run()]);
  assert.deepEqual(sent, ['a']);
});

test('temporary failures are retried on the next run', async () => {
  await subscribe('a');
  const due = now() - 5;
  await setDue('a', 23, due);
  respond = () => new Response('busy', { status: 503 });
  await run();
  assert.equal(await nextFire('a', 23), due);

  respond = () => {
    throw new Error('network down');
  };
  await run();
  assert.equal(await nextFire('a', 23), due);

  respond = () => new Response(null, { status: 201 });
  await run();
  assert.equal(sent.length, 3);
  assert.ok((await nextFire('a', 23)) > now());
});

test('permanent rejections are not retried', async () => {
  await subscribe('a');
  await setDue('a', 23, now() - 5);
  respond = () => new Response('bad', { status: 400 });
  await run();
  await run();
  assert.equal(sent.length, 1);
});

test('very late Psalms are skipped until their next day', async () => {
  await subscribe('a');
  await setDue('a', 23, now() - MAX_LATE_SECONDS - 60);
  await run();
  assert.deepEqual(sent, []);
  assert.ok((await nextFire('a', 23)) > now());
});

test('expired subscriptions are removed', async () => {
  await subscribe('a');
  await setDue('a', 23, now() - 5);
  respond = () => new Response(null, { status: 410 });
  await run();
  assert.equal((await getDeviceById(db, 'a'))!.push_endpoint, null);
  assert.equal(await nextFire('a', 23), NOT_SCHEDULED);
});

test('a backlog drains in batches, with retries behind first attempts', async () => {
  const total = MAX_BATCH_SIZE + 2;
  for (let i = 0; i < total; i += 1) {
    await subscribe(`d${i}`);
    await setDue(`d${i}`, 23, now() - 5);
  }
  await db.prepare('UPDATE schedules SET updated_at = updated_at - 100').run();
  respond = () => new Response(null, { status: 503 });
  await run();
  assert.equal(sent.length, MAX_BATCH_SIZE);
  respond = () => new Response(null, { status: 201 });
  await run();
  assert.equal(new Set(sent).size, total);
});
