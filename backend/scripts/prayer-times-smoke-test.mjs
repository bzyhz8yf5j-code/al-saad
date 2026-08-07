import { randomUUID } from 'node:crypto';
import pg from 'pg';

const { Client } = pg;
const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';
const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/al_saad';
const workerSecret =
  process.env.NOTIFICATION_WORKER_SECRET ??
  'ci-notification-worker-secret-at-least-32-characters';

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = text;
  }
  return { response, body };
}

function assert(condition, message, context) {
  if (condition) return;
  console.error(message);
  if (context !== undefined) console.error(context);
  process.exit(1);
}

function bearer(token) {
  return { authorization: `Bearer ${token}` };
}

function dateOffset(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 12);
const registration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email: `prayer-${suffix}@example.com`,
    password: `Saad-${suffix}-Prayer!`,
    fullName: 'مستخدم محراب السعد',
    gender: 'MALE',
    birthDate: '1990-01-01',
    countryCode: 'IQ',
    city: 'بغداد',
  }),
});
assert(registration.response.status === 201, 'Prayer test registration failed', registration);
const accessToken = registration.body?.data?.accessToken;
assert(accessToken, 'Prayer test access token is missing', registration.body);

const member = await request('/auth/me', { headers: bearer(accessToken) });
assert(member.response.status === 200, 'Prayer test member read failed', member);
const userId = member.body?.data?.id;
assert(userId, 'Prayer test internal user id is missing', member.body);

const defaultSettings = await request('/prayer-times/settings', {
  headers: bearer(accessToken),
});
assert(defaultSettings.response.status === 200, 'Default prayer settings failed', defaultSettings);
assert(defaultSettings.body?.data?.city === 'بغداد', 'Default prayer city is not Baghdad', defaultSettings.body);
assert(
  defaultSettings.body?.data?.calculationVersion?.startsWith('adhan-js@4.4.4'),
  'Calculation version is not pinned',
  defaultSettings.body,
);

const rejectedDeviceLocation = await request('/prayer-times/settings', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({
    locationMode: 'DEVICE',
    latitude: 33.315241,
    longitude: 44.366067,
    locationConsent: false,
  }),
});
assert(
  rejectedDeviceLocation.response.status === 400,
  'Device coordinates were accepted without consent',
  rejectedDeviceLocation,
);

const updated = await request('/prayer-times/settings', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({
    locationMode: 'CITY',
    city: 'بغداد',
    countryCode: 'IQ',
    timezone: 'Asia/Baghdad',
    calculationMethod: 'IRAQ_DEFAULT',
    madhab: 'STANDARD',
    alertMode: 'AT_TIME',
    minutesBefore: 10,
    soundMode: 'GENTLE',
    respectQuietHours: false,
    fajrEnabled: true,
    dhuhrEnabled: false,
    asrEnabled: false,
    maghribEnabled: false,
    ishaEnabled: false,
    sunriseEnabled: false,
    nightPrayerEnabled: false,
  }),
});
assert(updated.response.status === 200, 'Prayer settings update failed', updated);
assert(updated.body?.data?.fajrEnabled === true, 'Fajr setting did not persist', updated.body);
assert(updated.body?.data?.dhuhrEnabled === false, 'Dhuhr setting did not persist', updated.body);

const futureStart = dateOffset(1);
const schedule = await request(`/prayer-times/schedule?startDate=${futureStart}&days=7`, {
  headers: bearer(accessToken),
});
assert(schedule.response.status === 200, 'Prayer schedule calculation failed', schedule);
assert(schedule.body?.data?.days?.length === 7, 'Seven cached prayer days were not returned', schedule.body);
assert(
  typeof schedule.body?.data?.days?.[0]?.times?.FAJR?.iso === 'string',
  'Fajr ISO time is missing',
  schedule.body,
);
assert(
  typeof schedule.body?.data?.days?.[0]?.times?.FAJR?.local === 'string',
  'Fajr local display time is missing',
  schedule.body,
);

const repeatedSchedule = await request(
  `/prayer-times/schedule?startDate=${futureStart}&days=7`,
  { headers: bearer(accessToken) },
);
assert(repeatedSchedule.response.status === 200, 'Cached prayer schedule read failed', repeatedSchedule);
assert(
  repeatedSchedule.body?.data?.days?.[0]?.times?.FAJR?.iso ===
    schedule.body?.data?.days?.[0]?.times?.FAJR?.iso,
  'Cached prayer schedule changed unexpectedly',
  repeatedSchedule.body,
);

const database = new Client({ connectionString: databaseUrl });
await database.connect();
try {
  const due = await database.query(
    `UPDATE prayer_alert_deliveries
       SET scheduled_for = now() - interval '1 minute', updated_at = now()
     WHERE id = (
       SELECT id
       FROM prayer_alert_deliveries
       WHERE user_id = $1
         AND status = 'SCHEDULED'
       ORDER BY scheduled_for ASC
       LIMIT 1
     )
     RETURNING id`,
    [userId],
  );
  assert(due.rowCount === 1, 'No future prayer alert was available for worker test', due.rows);
} finally {
  await database.end();
}

const firstDispatch = await request('/prayer-times/worker/dispatch?limit=20', {
  method: 'POST',
  headers: { 'x-worker-secret': workerSecret },
});
assert(firstDispatch.response.status === 200, 'Prayer alert worker failed', firstDispatch);
assert(firstDispatch.body?.data?.selected === 1, 'Expected one due Fajr alert', firstDispatch.body);
assert(firstDispatch.body?.data?.enqueued === 1, 'Due prayer alert was not enqueued', firstDispatch.body);

const secondDispatch = await request('/prayer-times/worker/dispatch?limit=20', {
  method: 'POST',
  headers: { 'x-worker-secret': workerSecret },
});
assert(secondDispatch.response.status === 200, 'Second prayer worker run failed', secondDispatch);
assert(secondDispatch.body?.data?.selected === 0, 'Prayer alert was selected twice', secondDispatch.body);

const notifications = await request('/notifications', {
  headers: bearer(accessToken),
});
assert(notifications.response.status === 200, 'Prayer notification read failed', notifications);
assert(
  notifications.body?.data?.some((item) => item.actionData?.category === 'PRAYER'),
  'Prayer notification was not stored',
  notifications.body,
);

console.log('Al-Saad persisted prayer settings, schedule cache, and duplicate-alert smoke test passed.');
