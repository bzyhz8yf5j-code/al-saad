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
const email = `security-${suffix}@example.com`;
const password = `Saad-${suffix}-Secure!`;

const registration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email,
    password,
    fullName: 'مستخدم إدارة الأمان',
    gender: 'MALE',
    birthDate: '1990-01-01',
  }),
});
assert(registration.response.status === 201, 'Security test registration failed', registration);
const firstTokens = registration.body?.data;
assert(firstTokens?.accessToken, 'First session token is missing', registration.body);

const firstDevice = await request('/security/devices', {
  method: 'POST',
  headers: bearer(firstTokens.accessToken),
  body: JSON.stringify({
    platform: 'IOS',
    deviceName: 'iPhone Primary',
    deviceModel: 'iPhone',
    operatingSystem: 'iOS',
    osVersion: '18',
    appVersion: '1.0.0',
    deviceFingerprint: `ios-primary-${suffix}`,
    pushToken: `push-primary-${suffix}`,
  }),
});
assert(firstDevice.response.status === 201, 'Primary device registration failed', firstDevice);
assert(firstDevice.body?.data?.isCurrent === true, 'Primary device was not attached to current session', firstDevice.body);
const firstDeviceId = firstDevice.body?.data?.id;

const trustedFirstDevice = await request(`/security/devices/${firstDeviceId}/trust`, {
  method: 'PATCH',
  headers: bearer(firstTokens.accessToken),
  body: JSON.stringify({ isTrusted: true }),
});
assert(trustedFirstDevice.response.status === 200, 'Trusting primary device failed', trustedFirstDevice);
assert(trustedFirstDevice.body?.data?.isTrusted === true, 'Primary device trust was not saved', trustedFirstDevice.body);

const devicesAfterRegistration = await request('/security/devices', {
  headers: bearer(firstTokens.accessToken),
});
assert(devicesAfterRegistration.response.status === 200, 'Device list failed', devicesAfterRegistration);
const primaryListed = devicesAfterRegistration.body?.data?.find((device) => device.id === firstDeviceId);
assert(primaryListed?.isCurrent === true, 'Current device marker is missing', devicesAfterRegistration.body);
assert(!('pushToken' in primaryListed), 'Push token leaked in device response', primaryListed);
assert(!('deviceFingerprint' in primaryListed), 'Device fingerprint leaked in device response', primaryListed);

const incompleteQuietHours = await request('/notifications/preferences/me', {
  method: 'PATCH',
  headers: bearer(firstTokens.accessToken),
  body: JSON.stringify({ quietHoursEnabled: true }),
});
assert(incompleteQuietHours.response.status === 400, 'Incomplete quiet hours were accepted', incompleteQuietHours);

const preferences = await request('/notifications/preferences/me', {
  method: 'PATCH',
  headers: bearer(firstTokens.accessToken),
  body: JSON.stringify({
    pushEnabled: false,
    emailEnabled: true,
    smsEnabled: true,
    inAppEnabled: true,
    securityAlerts: true,
    quietHoursEnabled: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '06:00',
  }),
});
assert(preferences.response.status === 200, 'Notification preference update failed', preferences);
assert(preferences.body?.data?.pushEnabled === false, 'Push preference was not updated', preferences.body);
assert(preferences.body?.data?.smsEnabled === true, 'SMS preference was not updated', preferences.body);
assert(preferences.body?.data?.quietHoursEnabled === true, 'Quiet hours were not enabled', preferences.body);

const secondLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password }),
});
assert(secondLogin.response.status === 200, 'Second session login failed', secondLogin);
const secondTokens = secondLogin.body?.data;

const secondDevice = await request('/security/devices', {
  method: 'POST',
  headers: bearer(secondTokens.accessToken),
  body: JSON.stringify({
    platform: 'WEB',
    deviceName: 'Safari Secondary',
    operatingSystem: 'iOS',
    appVersion: '1.0.0',
    deviceFingerprint: `web-secondary-${suffix}`,
  }),
});
assert(secondDevice.response.status === 201, 'Secondary device registration failed', secondDevice);
const secondDeviceId = secondDevice.body?.data?.id;

const sessions = await request('/security/sessions', {
  headers: bearer(secondTokens.accessToken),
});
assert(sessions.response.status === 200, 'Session list failed', sessions);
const activeSessions = sessions.body?.data?.filter((session) => session.status === 'ACTIVE') ?? [];
assert(activeSessions.length === 2, 'Expected two active sessions', sessions.body);
assert(activeSessions.filter((session) => session.isCurrent).length === 1, 'Current session marker is invalid', sessions.body);

const revokeOthers = await request('/security/sessions/revoke-others', {
  method: 'POST',
  headers: bearer(secondTokens.accessToken),
});
assert(revokeOthers.response.status === 201, 'Remote session revocation failed', revokeOthers);
assert(revokeOthers.body?.data?.revoked >= 1, 'No other session was revoked', revokeOthers.body);

const firstTokenAfterRevoke = await request('/auth/me', {
  headers: bearer(firstTokens.accessToken),
});
assert(firstTokenAfterRevoke.response.status === 401, 'Revoked remote session remained active', firstTokenAfterRevoke);

const trustSecondDevice = await request(`/security/devices/${secondDeviceId}/trust`, {
  method: 'PATCH',
  headers: bearer(secondTokens.accessToken),
  body: JSON.stringify({ isTrusted: true }),
});
assert(trustSecondDevice.response.status === 200, 'Trusting secondary device failed', trustSecondDevice);

const revokeFirstDevice = await request(`/security/devices/${firstDeviceId}/revoke`, {
  method: 'POST',
  headers: bearer(secondTokens.accessToken),
});
assert(revokeFirstDevice.response.status === 201, 'Remote device revocation failed', revokeFirstDevice);
assert(revokeFirstDevice.body?.data?.revoked === true, 'Remote device was not revoked', revokeFirstDevice.body);

const overview = await request('/security/overview', {
  headers: bearer(secondTokens.accessToken),
});
assert(overview.response.status === 200, 'Security overview failed', overview);
assert(overview.body?.data?.activeSessions === 1, 'Security overview active-session count is invalid', overview.body);
assert(overview.body?.data?.activeDevices === 1, 'Security overview active-device count is invalid', overview.body);
assert(overview.body?.data?.trustedDevices === 1, 'Security overview trusted-device count is invalid', overview.body);

const finalLogout = await request('/auth/logout', {
  method: 'POST',
  headers: bearer(secondTokens.accessToken),
});
assert(finalLogout.response.status === 204, 'Security management logout failed', finalLogout);

console.log('Al-Saad trusted devices, sessions, and notification preferences smoke test passed.');
