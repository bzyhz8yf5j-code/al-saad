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
    email: `support-${suffix}@example.com`,
    username: `support${suffix}`,
    password: 'Saad-Support-Test-Password-2026!',
    fullName: 'عضو اختبار دعم السعد',
    gender: 'UNSPECIFIED',
    birthDate: '1992-01-01',
    countryCode: 'IQ',
    city: 'Baghdad',
  }),
});
assert(registration.response.status === 201, 'Support member registration failed', registration);
const token = registration.body?.data?.accessToken;
assert(token, 'Support member access token missing', registration.body);

const payload = {
  topic: 'MESSAGING',
  subject: `الرسائل لا تصل ${suffix}`,
  details: 'هذا طلب دعم اختباري للتأكد من أن المشكلة تصل إلى قناة الدعم الخاصة من دون كشفها في بذرة السعد.',
};

const created = await request('/support/requests', {
  method: 'POST',
  headers: auth(token),
  body: JSON.stringify(payload),
});
assert(created.response.status === 201, 'Support request creation failed', created);
const record = created.body?.data;
assert(/^seed_[0-9a-f]{16}$/i.test(record?.publicId), 'Support public id is invalid', created.body);
assert(record?.topic === 'MESSAGING', 'Support topic was not preserved', created.body);
assert(record?.status === 'SUBMITTED', 'Support request is not pending review', created.body);
assert(record?.subject === payload.subject, 'Support subject was not preserved', created.body);

const duplicate = await request('/support/requests', {
  method: 'POST',
  headers: auth(token),
  body: JSON.stringify(payload),
});
assert(duplicate.response.status === 409, 'Duplicate support request was not rejected', duplicate);

const mine = await request('/support/requests?limit=10', { headers: auth(token) });
assert(mine.response.status === 200, 'Support history listing failed', mine);
assert(
  mine.body?.data?.some((item) => item.publicId === record.publicId),
  'Created support request is missing from private support history',
  mine.body,
);

const ideas = await request('/saad-seeds/me?limit=10', { headers: auth(token) });
assert(ideas.response.status === 200, 'Own Saad Seed listing failed during support isolation test', ideas);
assert(
  !ideas.body?.data?.some((item) => item.publicId === record.publicId),
  'Private support request leaked into the member idea list',
  ideas.body,
);

const approved = await request('/saad-seeds/approved?limit=10', { headers: auth(token) });
assert(approved.response.status === 200, 'Approved Saad Seed listing failed during support isolation test', approved);
assert(
  !approved.body?.data?.some((item) => item.publicId === record.publicId),
  'Private support request leaked into the public approved idea feed',
  approved.body,
);

const invalid = await request('/support/requests', {
  method: 'POST',
  headers: auth(token),
  body: JSON.stringify({ topic: 'INVALID', subject: 'قص', details: 'قصير' }),
});
assert(invalid.response.status === 400, 'Invalid support request payload was accepted', invalid);

console.log('Support request privacy, validation, duplicate protection, private history, and Saad Seed isolation smoke test passed.');
