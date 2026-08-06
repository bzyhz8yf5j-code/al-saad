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

const live = await request('/health/live');
assert(live.response.status === 200, 'Health live endpoint failed', live);
assert(live.body?.data?.status === 'ok', 'Health live payload is invalid', live.body);
assert(live.body?.data?.apiVersion === 'v1', 'Unexpected API version', live.body);

const ready = await request('/health/ready');
assert(ready.response.status === 200, 'Health ready endpoint failed', ready);
assert(ready.body?.data?.database === 'ok', 'Database readiness failed', ready.body);

const systemInfo = await request('/system/info');
assert(systemInfo.response.status === 200, 'System info endpoint failed', systemInfo);
assert(systemInfo.body?.data?.apiVersion === 'v1', 'System API version mismatch', systemInfo.body);

const suffix = randomUUID().replaceAll('-', '').slice(0, 12);
const email = `api-smoke-${suffix}@example.com`;
const password = `Saad-${suffix}-Secure!`;
const newPassword = `Saad-${suffix}-Reset!`;

const registration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email,
    password,
    fullName: 'مستخدم فحص السعد',
    gender: 'MALE',
    birthDate: '1990-01-01',
    countryCode: 'IQ',
    city: 'Baghdad',
  }),
});
assert(registration.response.status === 201, 'Registration failed', registration);

const firstTokens = registration.body?.data;
assert(firstTokens?.accessToken, 'Registration did not return an access token', registration.body);
assert(firstTokens?.refreshToken, 'Registration did not return a refresh token', registration.body);
assert(firstTokens?.expiresIn > 0, 'Registration returned an invalid expiry', registration.body);

const emailOtp = await request('/otp/request', {
  method: 'POST',
  body: JSON.stringify({ email, type: 'EMAIL_VERIFICATION' }),
});
assert(emailOtp.response.status === 201, 'Email OTP request failed', emailOtp);
assert(emailOtp.body?.data?.testCode, 'Test OTP code was not returned', emailOtp.body);

const emailVerification = await request('/otp/verify', {
  method: 'POST',
  body: JSON.stringify({
    email,
    type: 'EMAIL_VERIFICATION',
    code: emailOtp.body.data.testCode,
  }),
});
assert(emailVerification.response.status === 200, 'Email OTP verification failed', emailVerification);
assert(emailVerification.body?.data?.verified === true, 'Email was not verified', emailVerification.body);

const me = await request('/auth/me', {
  headers: bearer(firstTokens.accessToken),
});
assert(me.response.status === 200, 'Authenticated profile request failed', me);
assert(me.body?.data?.email === email, 'Authenticated profile does not match registration', me.body);
assert(me.body?.data?.emailVerifiedAt, 'Verified email timestamp is missing', me.body);

const refresh = await request('/auth/refresh', {
  method: 'POST',
  body: JSON.stringify({ refreshToken: firstTokens.refreshToken }),
});
assert(refresh.response.status === 200, 'Refresh failed', refresh);

const rotatedTokens = refresh.body?.data;
assert(rotatedTokens?.accessToken, 'Refresh did not return an access token', refresh.body);
assert(rotatedTokens?.refreshToken, 'Refresh did not return a refresh token', refresh.body);
assert(
  rotatedTokens.accessToken !== firstTokens.accessToken,
  'Refresh did not rotate the access token',
  refresh.body,
);

const oldAccessAfterRefresh = await request('/auth/me', {
  headers: bearer(firstTokens.accessToken),
});
assert(
  oldAccessAfterRefresh.response.status === 401,
  'Rotated access token remained active',
  oldAccessAfterRefresh,
);

const resetOtp = await request('/otp/request', {
  method: 'POST',
  body: JSON.stringify({ email, type: 'PASSWORD_RESET' }),
});
assert(resetOtp.response.status === 201, 'Password reset OTP request failed', resetOtp);
assert(resetOtp.body?.data?.testCode, 'Password reset OTP code was not returned', resetOtp.body);

const passwordReset = await request('/otp/password/reset', {
  method: 'POST',
  body: JSON.stringify({
    email,
    code: resetOtp.body.data.testCode,
    newPassword,
  }),
});
assert(passwordReset.response.status === 200, 'Password reset failed', passwordReset);
assert(passwordReset.body?.data?.reset === true, 'Password reset response is invalid', passwordReset.body);

const accessAfterPasswordReset = await request('/auth/me', {
  headers: bearer(rotatedTokens.accessToken),
});
assert(
  accessAfterPasswordReset.response.status === 401,
  'Password reset did not revoke active sessions',
  accessAfterPasswordReset,
);

const oldPasswordLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password }),
});
assert(oldPasswordLogin.response.status === 401, 'Old password remained valid', oldPasswordLogin);

const newPasswordLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password: newPassword }),
});
assert(newPasswordLogin.response.status === 200, 'Login with reset password failed', newPasswordLogin);

const resetTokens = newPasswordLogin.body?.data;
assert(resetTokens?.accessToken, 'Reset-password login did not return an access token', newPasswordLogin.body);

const logout = await request('/auth/logout', {
  method: 'POST',
  headers: bearer(resetTokens.accessToken),
});
assert(logout.response.status === 204, 'Logout failed', logout);

const accessAfterLogout = await request('/auth/me', {
  headers: bearer(resetTokens.accessToken),
});
assert(
  accessAfterLogout.response.status === 401,
  'Logged-out access token remained active',
  accessAfterLogout,
);

console.log('Al-Saad API authentication, OTP, and password recovery smoke test passed.');
