import { randomUUID } from 'node:crypto';

const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';

function assert(condition, message, context) {
  if (condition) return;
  console.error(message);
  if (context !== undefined) console.error(context);
  process.exit(1);
}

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

function authHeader(value) {
  return { authorization: `Bearer ${value}` };
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const registration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email: `majalis-recovery-${suffix}@example.com`,
    password: 'Council-Test-Password-2026!',
    fullName: 'عضو اختبار إنشاء المجلس',
    gender: 'UNSPECIFIED',
    birthDate: '1991-01-01',
    countryCode: 'IQ',
    city: 'Baghdad',
  }),
});
assert(registration.response.status === 201, 'Recovery account registration failed', registration);
const sessionValue = registration.body?.data?.accessToken;
assert(sessionValue, 'Recovery account session value missing', registration.body);

const before = await request('/users/me/profile', { headers: authHeader(sessionValue) });
assert(before.response.status === 200, 'Recovery profile read failed', before);
assert(before.body?.data?.profile?.gender === 'UNSPECIFIED', 'Recovery account did not start unspecified', before.body);

const create = await request('/groups', {
  method: 'POST',
  headers: authHeader(sessionValue),
  body: JSON.stringify({
    name: `مجلس السعد التجريبي ${suffix}`,
    description: 'اختبار إنشاء المجلس مباشرة من حساب قديم غير محدد الفئة.',
    kind: 'QURAN_MEMORIZATION',
    audience: 'MEN',
    joinMode: 'INVITE_ONLY',
    capacity: 20,
    scheduleLabel: 'بعد المغرب',
  }),
});
assert(create.response.status === 201, 'Council creation recovery failed', create);
assert(create.body?.data?.audience === 'MEN', 'Recovered council audience is incorrect', create.body);
assert(create.body?.data?.myRole === 'OWNER', 'Recovered council owner membership is missing', create.body);

const after = await request('/users/me/profile', { headers: authHeader(sessionValue) });
assert(after.response.status === 200, 'Recovered profile read failed', after);
assert(after.body?.data?.profile?.gender === 'MALE', 'Council selection did not persist inferred gender', after.body);

const mismatched = await request('/groups', {
  method: 'POST',
  headers: authHeader(sessionValue),
  body: JSON.stringify({
    name: `مجلس غير مطابق ${suffix}`,
    kind: 'QURAN_MEMORIZATION',
    audience: 'WOMEN',
    joinMode: 'INVITE_ONLY',
    capacity: 20,
  }),
});
assert(mismatched.response.status === 403, 'Defined council audience was unexpectedly changed', mismatched);

const groups = await request('/groups', { headers: authHeader(sessionValue) });
assert(groups.response.status === 200, 'Recovered council listing failed', groups);
assert(groups.body?.data?.some((group) => group.publicId === create.body?.data?.publicId), 'New council missing from member list', groups.body);

console.log('Al-Saad Majalis council creation recovery smoke test passed.');
