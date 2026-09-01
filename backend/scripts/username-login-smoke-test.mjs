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

function messageOf(body) {
  return body?.message ?? body?.error?.message ?? body?.data?.message ?? null;
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const username = `Saad_User_${suffix}`;
const normalizedUsername = username.toLowerCase();
const email = `username-${suffix}@example.com`;
const password = `Saad-${suffix}-Username!`;

const registration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    username,
    email,
    password,
    fullName: 'مستخدم اسم السعد',
    gender: 'MALE',
    birthDate: '1990-01-01',
    countryCode: 'IQ',
    city: 'Baghdad',
  }),
});
assert(registration.response.status === 201, 'Username registration failed', registration);
assert(registration.body?.data?.accessToken, 'Username registration did not return tokens', registration.body);

const usernameLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ identifier: normalizedUsername, password }),
});
assert(usernameLogin.response.status === 200, 'Case-normalized username login failed', usernameLogin);
assert(usernameLogin.body?.data?.accessToken, 'Username login did not return tokens', usernameLogin.body);

const emailIdentifierLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ identifier: email.toUpperCase(), password }),
});
assert(emailIdentifierLogin.response.status === 200, 'Email identifier login failed', emailIdentifierLogin);

const legacyEmailLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password }),
});
assert(legacyEmailLogin.response.status === 200, 'Legacy email login payload stopped working', legacyEmailLogin);

const legacyUsernameLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email: username, password }),
});
assert(
  legacyUsernameLogin.response.status === 200,
  'Rolling iPhone compatibility did not accept username in the legacy identifier field',
  legacyUsernameLogin,
);

const duplicateUsername = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    username: normalizedUsername,
    email: `duplicate-${suffix}@example.com`,
    password,
    fullName: 'مستخدم مكرر',
    gender: 'MALE',
    birthDate: '1990-01-01',
    countryCode: 'IQ',
  }),
});
assert(
  duplicateUsername.response.status === 409,
  'Normalized duplicate username was not rejected',
  duplicateUsername,
);

const numericSuffix = suffix.replace(/[^0-9]/g, '').padEnd(9, '7').slice(0, 9);
const phone = `+9647${numericSuffix}`;
const phoneUsername = `phone_${suffix}`;
const phonePassword = `Saad-${suffix}-Phone!`;
const phoneRegistration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    username: phoneUsername,
    phone,
    password: phonePassword,
    fullName: 'مستخدم هاتف السعد',
    gender: 'MALE',
    birthDate: '1991-01-01',
    countryCode: 'IQ',
    city: 'Baghdad',
  }),
});
assert(phoneRegistration.response.status === 201, 'Phone-only registration failed', phoneRegistration);
assert(phoneRegistration.body?.data?.accessToken, 'Phone-only registration did not return tokens', phoneRegistration.body);

const phoneLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ identifier: phone, password: phonePassword }),
});
assert(phoneLogin.response.status === 200, 'Phone login failed', phoneLogin);
assert(phoneLogin.body?.data?.accessToken, 'Phone login did not return tokens', phoneLogin.body);

const duplicatePhone = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    username: `phone_duplicate_${suffix}`,
    phone,
    password: phonePassword,
    fullName: 'هاتف مكرر',
    gender: 'MALE',
    birthDate: '1991-01-01',
    countryCode: 'IQ',
  }),
});
assert(duplicatePhone.response.status === 409, 'Duplicate normalized phone was not rejected', duplicatePhone);

const missingContact = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    username: `no_contact_${suffix}`,
    password,
    fullName: 'بدون وسيلة دخول',
    gender: 'MALE',
    birthDate: '1990-01-01',
    countryCode: 'IQ',
  }),
});
assert(missingContact.response.status === 400, 'Registration without email or phone was not rejected', missingContact);

const unknownUsername = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ identifier: `unknown_${suffix}`, password: 'Wrong-Password-Value!' }),
});
const unknownEmail = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ identifier: `unknown-${suffix}@example.com`, password: 'Wrong-Password-Value!' }),
});
const unknownPhone = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ identifier: `+96479${numericSuffix.slice(0, 8)}`, password: 'Wrong-Password-Value!' }),
});
assert(
  unknownUsername.response.status === 401 && unknownEmail.response.status === 401 && unknownPhone.response.status === 401,
  'Unknown login identifiers did not receive the same unauthorized status',
  { unknownUsername, unknownEmail, unknownPhone },
);
assert(
  messageOf(unknownUsername.body) === messageOf(unknownEmail.body)
    && messageOf(unknownEmail.body) === messageOf(unknownPhone.body),
  'Login error message leaks whether an identifier looks like an existing account type',
  {
    usernameMessage: messageOf(unknownUsername.body),
    emailMessage: messageOf(unknownEmail.body),
    phoneMessage: messageOf(unknownPhone.body),
  },
);

console.log('Username/email/phone login smoke passed: registration, normalization, compatibility, uniqueness, and non-enumerating failures are healthy.');
