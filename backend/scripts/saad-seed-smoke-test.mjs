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

function auth(token) {
  return { authorization: `Bearer ${token}` };
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const registration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email: `seed-${suffix}@example.com`,
    username: `seed${suffix}`,
    password: 'Saad-Seed-Test-Password-2026!',
    fullName: 'عضو اختبار بذرة السعد',
    gender: 'UNSPECIFIED',
    birthDate: '1991-01-01',
    countryCode: 'IQ',
    city: 'Baghdad',
  }),
});
assert(registration.response.status === 201, 'Seed member registration failed', registration);
const token = registration.body?.data?.accessToken;
assert(token, 'Seed member access token missing', registration.body);

const initialApproved = await request('/saad-seeds/approved?limit=10', {
  headers: auth(token),
});
assert(initialApproved.response.status === 200, 'Approved seed listing failed', initialApproved);

const firstPayload = {
  title: `فكرة اختبار ${suffix}`,
  idea: 'فكرة اختبارية متكاملة للتأكد من حفظ بذرة السعد ومراجعتها بأمان.',
  category: 'COMMUNITY',
};
const created = await request('/saad-seeds', {
  method: 'POST',
  headers: auth(token),
  body: JSON.stringify(firstPayload),
});
assert(created.response.status === 201, 'Saad Seed creation failed', created);
const firstSeed = created.body?.data;
assert(/^seed_[0-9a-f]{16}$/i.test(firstSeed?.publicId), 'Seed public id is invalid', created.body);
assert(firstSeed?.status === 'SUBMITTED', 'New seed is not pending review', created.body);
assert(firstSeed?.category === 'COMMUNITY', 'Seed category was not preserved', created.body);

const duplicate = await request('/saad-seeds', {
  method: 'POST',
  headers: auth(token),
  body: JSON.stringify(firstPayload),
});
assert(duplicate.response.status === 409, 'Duplicate seed was not rejected', duplicate);

const mine = await request('/saad-seeds/me?limit=10', { headers: auth(token) });
assert(mine.response.status === 200, 'Own seed listing failed', mine);
assert(
  mine.body?.data?.some((seed) => seed.publicId === firstSeed.publicId),
  'Created seed is missing from own listing',
  mine.body,
);

for (let index = 2; index <= 3; index += 1) {
  const extra = await request('/saad-seeds', {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({
      title: `فكرة اختبار ${index} ${suffix}`,
      idea: `فكرة اختبارية رقم ${index} للتأكد من الحد اليومي لبذرة السعد بصورة آمنة.`,
      category: index === 2 ? 'QURAN' : 'FAMILY',
    }),
  });
  assert(extra.response.status === 201, `Seed ${index} creation failed`, extra);
}

const limited = await request('/saad-seeds', {
  method: 'POST',
  headers: auth(token),
  body: JSON.stringify({
    title: `فكرة رابعة ${suffix}`,
    idea: 'هذه الفكرة يجب أن تتوقف عند الحد اليومي لحماية جودة المراجعة ومنع الإغراق.',
    category: 'GENERAL',
  }),
});
assert(limited.response.status === 429, 'Saad Seed daily limit was not enforced', limited);

const invalid = await request('/saad-seeds', {
  method: 'POST',
  headers: auth(token),
  body: JSON.stringify({ title: 'قص', idea: 'قصير', category: 'INVALID' }),
});
assert(invalid.response.status === 400, 'Invalid seed payload was accepted', invalid);

console.log('Saad Seed submission, validation, duplicate protection, privacy listing, and daily limit smoke test passed.');
