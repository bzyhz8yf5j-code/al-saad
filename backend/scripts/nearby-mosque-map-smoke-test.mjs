import pg from 'pg';
import { randomUUID } from 'node:crypto';

const { Client } = pg;
const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';
const databaseUrl = process.env.DATABASE_URL;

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
assert(mosque?.source === 'SAAD', 'Created mosque is missing its Al-Saad source', created.body);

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

const directoryWithoutAuth = await request(
  '/mosques/directory?lat=33.3152&lng=44.3660&radiusKm=5&limit=20',
);
assert(
  directoryWithoutAuth.response.status === 401,
  'Public directory unexpectedly bypassed authentication',
  directoryWithoutAuth,
);

const sourceRef = `node:${Date.now()}${process.pid}`;
const forbiddenOverride = await request('/mosques/directory/override', {
  method: 'POST',
  headers: auth(confirmerOne),
  body: JSON.stringify({
    sourceRef,
    name: `جامع الدليل المفتوح ${suffix}`,
    city: 'بغداد',
    countryCode: 'IQ',
    latitude: 33.49,
    longitude: 44.49,
  }),
});
assert(
  forbiddenOverride.response.status === 403,
  'Ordinary member edited the public mosque directory',
  forbiddenOverride,
);

assert(databaseUrl, 'DATABASE_URL is required for directory supervision smoke test');
const database = new Client({ connectionString: databaseUrl });
await database.connect();
try {
  const identity = await request('/auth/me', { headers: auth(owner) });
  assert(identity.response.status === 200, 'Owner identity lookup failed', identity);
  const ownerId = identity.body?.data?.id;
  const role = await database.query(
    'SELECT id FROM roles WHERE code = $1 AND is_active = true LIMIT 1',
    ['PLATFORM_ADMIN'],
  );
  assert(ownerId && role.rowCount === 1, 'PLATFORM_ADMIN role or owner id is missing', {
    ownerId,
    role: role.rows,
  });
  await database.query(
    `INSERT INTO user_roles (user_id, role_id, assigned_by)
     VALUES ($1, $2, $1)
     ON CONFLICT (user_id, role_id) DO NOTHING`,
    [ownerId, role.rows[0].id],
  );
  await database.query(
    `INSERT INTO two_factor_authentication
       (id, public_id, user_id, secret_encrypted, is_enabled, enabled_at, updated_at)
     VALUES ($1, $2, $3, $4, true, NOW(), NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       is_enabled = true,
       enabled_at = NOW(),
       disabled_at = NULL,
       updated_at = NOW()`,
    [
      randomUUID(),
      `tfa_${randomUUID().replaceAll('-', '').slice(0, 10)}`,
      ownerId,
      'ci-nearby-two-factor-enabled',
    ],
  );

  const overridden = await request('/mosques/directory/override', {
    method: 'POST',
    headers: auth(owner),
    body: JSON.stringify({
      sourceRef,
      name: `جامع الدليل المفتوح ${suffix}`,
      address: 'قرب موقع اختبار الدليل',
      city: 'بغداد',
      countryCode: 'IQ',
      latitude: 33.49,
      longitude: 44.49,
      notes: 'تصحيح معتمد من مشرف السعد.',
    }),
  });
  assert(overridden.response.status === 201, 'Directory override failed', overridden);
  const managed = overridden.body?.data;
  assert(
    managed?.source === 'OPENSTREETMAP' &&
      managed?.sourceRef === sourceRef &&
      managed?.managedBySaad === true,
    'Directory override did not retain source provenance',
    overridden.body,
  );

  const updated = await request(`/mosques/${managed.publicId}`, {
    method: 'PATCH',
    headers: auth(owner),
    body: JSON.stringify({ name: `جامع مصحح ${suffix}` }),
  });
  assert(updated.response.status === 200, 'Managed mosque update failed', updated);
  assert(
    updated.body?.data?.name === `جامع مصحح ${suffix}`,
    'Managed mosque update was not persisted',
    updated.body,
  );

  const invalidDirectoryRadius = await request(
    '/mosques/directory?lat=33.3152&lng=44.3660&radiusKm=30&limit=20',
    { headers: auth(owner) },
  );
  assert(
    invalidDirectoryRadius.response.status === 400,
    'Directory radius limit was not enforced',
    invalidDirectoryRadius,
  );

  const archived = await request(`/mosques/${managed.publicId}`, {
    method: 'DELETE',
    headers: auth(owner),
  });
  assert(archived.response.status === 200, 'Managed mosque archive failed', archived);
  assert(archived.body?.data?.archived === true, 'Archive response is invalid', archived.body);

  const persisted = await database.query(
    'SELECT source, source_ref, status FROM mosque_locations WHERE public_id = $1',
    [managed.publicId],
  );
  assert(
    persisted.rows[0]?.source === 'OPENSTREETMAP' &&
      persisted.rows[0]?.source_ref === sourceRef &&
      persisted.rows[0]?.status === 'ARCHIVED',
    'Directory provenance or archive status was not persisted',
    persisted.rows,
  );
} finally {
  await database.end();
}

console.log('Nearby mosque map, OSM provenance, mandatory admin 2FA, supervision, validation, proximity, duplicate, and community confirmation smoke test passed.');
