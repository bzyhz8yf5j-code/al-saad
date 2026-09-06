import { randomUUID } from 'node:crypto';

const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';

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

const suffix = randomUUID().replaceAll('-', '').slice(0, 12);
const email = `delete-${suffix}@example.com`;
const password = `Saad-${suffix}-Delete!`;

const registration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email,
    password,
    fullName: 'مستخدم حذف الحساب',
    gender: 'MALE',
    birthDate: '1991-02-03',
    countryCode: 'IQ',
  }),
});
assert(registration.response.status === 201, 'Account deletion test registration failed', registration);
const accessToken = registration.body?.data?.accessToken;
assert(accessToken, 'Account deletion registration did not return an access token', registration.body);

const badConfirmation = await request('/users/me', {
  method: 'DELETE',
  headers: bearer(accessToken),
  body: JSON.stringify({ password, confirmation: 'حذف' }),
});
assert(badConfirmation.response.status === 400, 'Account deletion accepted an invalid confirmation phrase', badConfirmation);

const wrongPassword = await request('/users/me', {
  method: 'DELETE',
  headers: bearer(accessToken),
  body: JSON.stringify({ password: `${password}x`, confirmation: 'حذف حسابي' }),
});
assert(wrongPassword.response.status === 401, 'Account deletion accepted an invalid password', wrongPassword);

const deletion = await request('/users/me', {
  method: 'DELETE',
  headers: bearer(accessToken),
  body: JSON.stringify({ password, confirmation: 'حذف حسابي' }),
});
assert(deletion.response.status === 200, 'Account deletion failed', deletion);
assert(deletion.body?.data?.deleted === true, 'Account deletion did not confirm completion', deletion.body);

const oldSession = await request('/users/me/profile', {
  headers: bearer(accessToken),
});
assert(oldSession.response.status === 401, 'Deleted account retained an active authenticated session', oldSession);

const loginAfterDeletion = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password }),
});
assert(loginAfterDeletion.response.status === 401, 'Deleted account can still log in with its former credentials', loginAfterDeletion);

console.log('Al-Saad self-service account deletion smoke test passed.');
