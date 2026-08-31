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

async function register(label, suffix) {
  const result = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: `nearby-${label}-${suffix}@example.com`,
      password: 'Nearby-Test-Password-2026!',
      fullName: `عضو قريب منك ${label}`,
      gender: 'UNSPECIFIED',
      birthDate: '1991-01-01',
      countryCode: 'IQ',
      city: 'Baghdad',
    }),
  });
  assert(result.response.status === 201, `${label} registration failed`, result);
  return result.body?.data?.accessToken;
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const owner = await register('owner', suffix);
const confirmerOne = await register('confirm-one', suffix);
const confirmerTwo = await register('confirm-two', suffix);
const confirmerThree = await register('confirm-three', suffix);

const created = await request('/mosques', {
  method: 'POST',
  headers: auth(owner),
  body: JSON.stringify({
    name: `جامع اختبار السعد ${suffix}`,
    address: 'قرب موقع الاختبار',
    city: 'بغداد',
    countryCode: 'IQ',
    latitude: 33.315241,
    longitude: 44.366067,
    notes: 'موقع تجريبي لفحص ميزة قريب منك.',
  }),
});
assert(created.response.status === 201, 'Mosque creation failed', created);
const mosque = created.body?.data;
assert(/^msq_[0-9a-f]{16}$/i.test(mosque?.publicId), 'Mosque public id is invalid', created.body);
assert(mosque?.ownedByViewer === true, 'Created mosque is not marked as owned', created.body);
assert(mosque?.confirmationCount === 0, 'New mosque unexpectedly has confirmations', created.body);

const duplicate = await request('/mosques', {
  method: 'POST',
  headers: auth(owner),
  body: JSON.stringify({
    name: `جامع مكرر ${suffix}`,
    city: 'بغداد',
    countryCode: 'IQ',
    latitude: 33.31525,
    longitude: 44.36608,
  }),
});
assert(duplicate.response.status === 409, 'Near-duplicate mosque was not rejected', duplicate);

const invalid = await request('/mosques', {
  method: 'POST',
  headers: auth(owner),
  body: JSON.stringify({
    name: 'موقع غير صالح',
    latitude: 120,
    longitude: 44,
  }),
});
assert(invalid.response.status === 400, 'Invalid coordinates were accepted', invalid);

const recent = await request('/mosques/recent?limit=20', { headers: auth(confirmerOne) });
assert(recent.response.status === 200, 'Recent mosque listing failed', recent);
assert(
  recent.body?.data?.some((item) => item.publicId === mosque.publicId),
  'Created mosque is missing from recent listing',
  recent.body,
);

const nearby = await request('/mosques/nearby?lat=33.3152&lng=44.3660&radiusKm=5&limit=20', {
  headers: auth(confirmerOne),
});
assert(nearby.response.status === 200, 'Nearby mosque listing failed', nearby);
const nearbyMosque = nearby.body?.data?.find((item) => item.publicId === mosque.publicId);
assert(nearbyMosque, 'Created mosque is missing from nearby listing', nearby.body);
assert(nearbyMosque.distanceKm < 0.1, 'Nearby distance calculation is incorrect', nearbyMosque);

const ownConfirm = await request(`/mosques/${mosque.publicId}/confirm`, {
  method: 'POST',
  headers: auth(owner),
  body: JSON.stringify({}),
});
assert(ownConfirm.response.status === 400, 'Owner confirmed own mosque location', ownConfirm);

for (const [index, token] of [confirmerOne, confirmerTwo, confirmerThree].entries()) {
  const confirmed = await request(`/mosques/${mosque.publicId}/confirm`, {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({}),
  });
  assert(confirmed.response.status === 201, `Confirmation ${index + 1} failed`, confirmed);
  assert(
    confirmed.body?.data?.confirmationCount === index + 1,
    `Confirmation count ${index + 1} is incorrect`,
    confirmed.body,
  );
}

const repeated = await request(`/mosques/${mosque.publicId}/confirm`, {
  method: 'POST',
  headers: auth(confirmerOne),
  body: JSON.stringify({}),
});
assert(repeated.response.status === 201, 'Repeated confirmation failed', repeated);
assert(repeated.body?.data?.duplicate === true, 'Repeated confirmation was not idempotent', repeated.body);
assert(repeated.body?.data?.confirmationCount === 3, 'Repeated confirmation changed count', repeated.body);
assert(repeated.body?.data?.communityVerified === true, 'Three confirmations did not verify location', repeated.body);

console.log('Nearby mosque map creation, validation, proximity, duplicate, and community confirmation smoke test passed.');
