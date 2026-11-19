import { createHash, createHmac, randomUUID } from 'node:crypto';

const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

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

function base32Decode(value) {
  let bits = '';
  for (const character of value.replace(/=+$/g, '').toUpperCase()) {
    const index = BASE32_ALPHABET.indexOf(character);
    assert(index >= 0, 'Invalid base32 secret', value);
    bits += index.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let index = 0; index + 8 <= bits.length; index += 8) {
    bytes.push(Number.parseInt(bits.slice(index, index + 8), 2));
  }
  return Buffer.from(bytes);
}

function totp(secret) {
  const counter = Math.floor(Date.now() / 30_000);
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac('sha1', base32Decode(secret))
    .update(counterBuffer)
    .digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const value =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return (value % 1_000_000).toString().padStart(6, '0');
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


const quranSurahs = await request('/quran/surahs');
assert(quranSurahs.response.status === 200, 'Quran surah directory failed', quranSurahs);
assert(
  Array.isArray(quranSurahs.body?.data) && quranSurahs.body.data.length === 114,
  'Quran surah directory is incomplete',
  { count: quranSurahs.body?.data?.length },
);
assert(
  quranSurahs.body.data[0]?.surahNumber === 1 &&
    quranSurahs.body.data[0]?.versesCount === 7 &&
    quranSurahs.body.data[113]?.surahNumber === 114,
  'Quran surah boundaries are invalid',
  quranSurahs.body.data,
);

const alFatiha = await request('/quran/surahs/1?from=1&to=7');
assert(alFatiha.response.status === 200, 'Quran surah reading failed', alFatiha);
assert(
  alFatiha.body?.data?.surah?.surahNumber === 1 &&
    alFatiha.body?.data?.ayahs?.length === 7,
  'Al-Fatiha ayahs are incomplete',
  alFatiha.body,
);
assert(
  alFatiha.body.data.ayahs.every(
    (ayah) =>
      /^[0-9a-f]{64}$/.test(ayah.textHash) &&
      createHash('sha256').update(ayah.uthmaniText).digest('hex') === ayah.textHash,
  ),
  'Quran ayah hash verification failed',
  alFatiha.body.data.ayahs.map(({ surahNumber, ayahNumber }) => ({ surahNumber, ayahNumber })),
);

const suffix = randomUUID().replaceAll('-', '').slice(0, 12);
const email = `api-smoke-${suffix}@example.com`;
const password = `Saad-${suffix}-Secure!`;
const newPassword = `Saad-${suffix}-Reset!`;
const phone = `+964770${Math.floor(Math.random() * 10_000_000)
  .toString()
  .padStart(7, '0')}`;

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

const saadCard = await request('/saad-card/me', {
  headers: bearer(firstTokens.accessToken),
});
assert(saadCard.response.status === 200, 'Saad Card endpoint failed', saadCard);
assert(saadCard.body?.data?.identity?.publicId, 'Saad Card identity is missing', saadCard.body);
assert(saadCard.body?.data?.card?.level === 1, 'New member Saad Card level is invalid', saadCard.body);
assert(saadCard.body?.data?.card?.totalPoints === 0, 'New member Saad Card points are invalid', saadCard.body);
assert(
  Array.isArray(saadCard.body?.data?.achievements),
  'Saad Card achievements are missing',
  saadCard.body,
);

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

const concurrentRefreshes = await Promise.all([
  request('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: firstTokens.refreshToken }),
  }),
  request('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: firstTokens.refreshToken }),
  }),
]);
const successfulRefreshes = concurrentRefreshes.filter(
  (attempt) => attempt.response.status === 200,
);
const rejectedRefreshes = concurrentRefreshes.filter(
  (attempt) => attempt.response.status === 401,
);
assert(
  successfulRefreshes.length === 1 && rejectedRefreshes.length === 1,
  'Concurrent refresh-token reuse was not rejected atomically',
  concurrentRefreshes,
);
const rotatedTokens = successfulRefreshes[0].body?.data;
assert(
  rotatedTokens?.accessToken && rotatedTokens?.refreshToken,
  'Successful refresh did not return a rotated token pair',
  successfulRefreshes[0],
);

const oldRefreshReplay = await request('/auth/refresh', {
  method: 'POST',
  body: JSON.stringify({ refreshToken: firstTokens.refreshToken }),
});
assert(
  oldRefreshReplay.response.status === 401,
  'Rotated refresh token remained reusable',
  oldRefreshReplay,
);

const oldAccessAfterRefresh = await request('/auth/me', {
  headers: bearer(firstTokens.accessToken),
});
assert(oldAccessAfterRefresh.response.status === 401, 'Rotated access token remained active', oldAccessAfterRefresh);

const resetOtp = await request('/otp/request', {
  method: 'POST',
  body: JSON.stringify({ email, type: 'PASSWORD_RESET' }),
});
assert(resetOtp.response.status === 201, 'Password reset OTP request failed', resetOtp);

const resetRequest = () => request('/otp/password/reset', {
  method: 'POST',
  body: JSON.stringify({
    email,
    code: resetOtp.body.data.testCode,
    newPassword,
  }),
});
const concurrentResets = await Promise.all([resetRequest(), resetRequest()]);
assert(
  concurrentResets.map((result) => result.response.status).sort((a, b) => a - b).join(',') === '200,400',
  'Concurrent password reset code reuse was not rejected atomically',
  concurrentResets,
);

const accessAfterPasswordReset = await request('/auth/me', {
  headers: bearer(rotatedTokens.accessToken),
});
assert(accessAfterPasswordReset.response.status === 401, 'Password reset did not revoke active sessions', accessAfterPasswordReset);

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
const accountTokens = newPasswordLogin.body?.data;
assert(accountTokens?.accessToken, 'Reset-password login did not return tokens', newPasswordLogin.body);

const phoneOtp = await request('/otp/phone/request', {
  method: 'POST',
  headers: bearer(accountTokens.accessToken),
  body: JSON.stringify({ phone }),
});
assert(phoneOtp.response.status === 201, 'Phone OTP request failed', phoneOtp);
assert(phoneOtp.body?.data?.testCode, 'Phone test OTP code was not returned', phoneOtp.body);

const phoneVerification = await request('/otp/phone/verify', {
  method: 'POST',
  headers: bearer(accountTokens.accessToken),
  body: JSON.stringify({ phone, code: phoneOtp.body.data.testCode }),
});
assert(phoneVerification.response.status === 200, 'Phone OTP verification failed', phoneVerification);

const verifiedProfile = await request('/auth/me', {
  headers: bearer(accountTokens.accessToken),
});
assert(verifiedProfile.body?.data?.phone === phone, 'Verified phone was not saved', verifiedProfile.body);
assert(verifiedProfile.body?.data?.phoneVerifiedAt, 'Phone verification timestamp is missing', verifiedProfile.body);

const enrollment = await request('/auth/2fa/enroll', {
  method: 'POST',
  headers: bearer(accountTokens.accessToken),
  body: JSON.stringify({}),
});
assert(enrollment.response.status === 201, '2FA enrollment failed', enrollment);
const secret = enrollment.body?.data?.secret;
const recoveryCodes = enrollment.body?.data?.recoveryCodes;
assert(secret, '2FA enrollment did not return a secret', enrollment.body);
assert(Array.isArray(recoveryCodes) && recoveryCodes.length === 10, '2FA recovery codes are invalid', enrollment.body);

const enableTwoFactor = await request('/auth/2fa/enable', {
  method: 'POST',
  headers: bearer(accountTokens.accessToken),
  body: JSON.stringify({ code: totp(secret) }),
});
assert(enableTwoFactor.response.status === 200, '2FA enable failed', enableTwoFactor);

const logoutBeforeTwoFactorLogin = await request('/auth/logout', {
  method: 'POST',
  headers: bearer(accountTokens.accessToken),
});
assert(logoutBeforeTwoFactorLogin.response.status === 204, 'Pre-2FA logout failed', logoutBeforeTwoFactorLogin);

const challengedLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password: newPassword }),
});
assert(challengedLogin.response.status === 200, '2FA password stage failed', challengedLogin);
assert(challengedLogin.body?.data?.requiresTwoFactor === true, '2FA challenge was not required', challengedLogin.body);

const completedTwoFactor = await request('/auth/2fa/login/verify', {
  method: 'POST',
  body: JSON.stringify({
    challengeToken: challengedLogin.body.data.challengeToken,
    code: totp(secret),
  }),
});
assert(completedTwoFactor.response.status === 200, 'TOTP login completion failed', completedTwoFactor);
const twoFactorTokens = completedTwoFactor.body?.data;
assert(twoFactorTokens?.accessToken, 'TOTP completion did not return tokens', completedTwoFactor.body);

await request('/auth/logout', {
  method: 'POST',
  headers: bearer(twoFactorTokens.accessToken),
});

const recoveryLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password: newPassword }),
});
assert(recoveryLogin.body?.data?.requiresTwoFactor === true, 'Recovery login challenge missing', recoveryLogin.body);

const recoveryCompletion = await request('/auth/2fa/login/verify', {
  method: 'POST',
  body: JSON.stringify({
    challengeToken: recoveryLogin.body.data.challengeToken,
    code: recoveryCodes[0],
  }),
});
assert(recoveryCompletion.response.status === 200, 'Recovery-code login failed', recoveryCompletion);
const finalTokens = recoveryCompletion.body?.data;

const lockSuffix = randomUUID().replaceAll('-', '').slice(0, 12);
const lockEmail = `lock-${lockSuffix}@example.com`;
const lockPassword = `Saad-${lockSuffix}-Secure!`;
const lockRegistration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email: lockEmail,
    password: lockPassword,
    fullName: 'مستخدم اختبار القفل',
    gender: 'MALE',
    birthDate: '1990-01-01',
  }),
});
assert(lockRegistration.response.status === 201, 'Lockout test registration failed', lockRegistration);

for (let attempt = 0; attempt < 5; attempt += 1) {
  const failedLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: lockEmail, password: `${lockPassword}-wrong` }),
  });
  assert(failedLogin.response.status === 401, 'Failed login was unexpectedly accepted', failedLogin);
}

const lockedCorrectLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email: lockEmail, password: lockPassword }),
});
assert(lockedCorrectLogin.response.status === 401, 'Temporary account lock was not enforced', lockedCorrectLogin);

const savedQuranProgress = await request('/quran/me/progress', {
  method: 'PUT',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({ surahNumber: 2, ayahNumber: 1, pageNumber: 2 }),
});
assert(savedQuranProgress.response.status === 200, 'Quran progress for daily wird start failed', savedQuranProgress);

const dailyWird = await request('/quran/me/wird/today', {
  headers: bearer(finalTokens.accessToken),
});
assert(dailyWird.response.status === 200, 'Daily Quran wird was not created', dailyWird);
assert(dailyWird.body?.data?.unit === 'PAGE', 'Daily wird unit is not one page', dailyWird.body);
assert(dailyWird.body?.data?.pageNumber === 2, 'Daily wird ignored saved Quran progress', dailyWird.body);
assert(
  Number.isInteger(dailyWird.body?.data?.pageNumber) &&
    dailyWird.body.data.pageNumber >= 1 &&
    dailyWird.body.data.pageNumber <= 604,
  'Daily wird page is outside the Mushaf',
  dailyWird.body,
);

const completedDailyWird = await request('/quran/me/wird/today/complete', {
  method: 'POST',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({}),
});
assert(completedDailyWird.response.status === 201, 'Daily Quran wird completion failed', completedDailyWird);
assert(completedDailyWird.body?.data?.isCompleted === true, 'Daily wird was not marked complete', completedDailyWird.body);
assert(
  completedDailyWird.body?.data?.completedAmount === completedDailyWird.body?.data?.targetAmount,
  'Daily wird completion amount is inconsistent',
  completedDailyWird.body,
);

const repeatedDailyWirdCompletion = await request('/quran/me/wird/today/complete', {
  method: 'POST',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({}),
});
assert(repeatedDailyWirdCompletion.response.status === 201, 'Repeated daily wird completion failed', repeatedDailyWirdCompletion);
assert(
  repeatedDailyWirdCompletion.body?.data?.publicId === dailyWird.body?.data?.publicId,
  'Repeated completion created a second daily wird',
  repeatedDailyWirdCompletion.body,
);

const createdKhatmah = await request('/quran/me/khatmahs', {
  method: 'POST',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({
    title: 'ختمة اختبار السعد',
    targetEndDate: '2030-12-31T12:00:00.000Z',
  }),
});
assert(createdKhatmah.response.status === 201, 'Member khatmah creation failed', createdKhatmah);
assert(createdKhatmah.body?.data?.status === 'ACTIVE', 'Created khatmah is not active', createdKhatmah.body);
const createdKhatmahId = createdKhatmah.body?.data?.id;
assert(createdKhatmahId, 'Created khatmah id is missing', createdKhatmah.body);

const memberKhatmahs = await request('/quran/me/khatmahs', {
  headers: bearer(finalTokens.accessToken),
});
assert(memberKhatmahs.response.status === 200, 'Member khatmah list failed', memberKhatmahs);
assert(
  memberKhatmahs.body?.data?.filter((item) => item.status === 'ACTIVE').length === 1,
  'More than one member khatmah is active',
  memberKhatmahs.body,
);
assert(
  memberKhatmahs.body?.data?.some(
    (item) => item.id !== createdKhatmahId && item.status === 'PAUSED',
  ),
  'Previous daily-wird khatmah was not paused',
  memberKhatmahs.body,
);

const pausedKhatmah = await request(`/quran/me/khatmahs/${createdKhatmahId}/status`, {
  method: 'PUT',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({ status: 'PAUSED' }),
});
assert(pausedKhatmah.response.status === 200, 'Member khatmah pause failed', pausedKhatmah);
assert(pausedKhatmah.body?.data?.status === 'PAUSED', 'Member khatmah stayed active after pause', pausedKhatmah.body);

const resumedKhatmah = await request(`/quran/me/khatmahs/${createdKhatmahId}/status`, {
  method: 'PUT',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({ status: 'ACTIVE' }),
});
assert(resumedKhatmah.response.status === 200, 'Member khatmah resume failed', resumedKhatmah);
assert(resumedKhatmah.body?.data?.status === 'ACTIVE', 'Member khatmah was not resumed', resumedKhatmah.body);

const completedKhatmah = await request(`/quran/me/khatmahs/${createdKhatmahId}/progress`, {
  method: 'POST',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({
    surahNumber: 114,
    fromAyah: 1,
    toAyah: 6,
    fromPage: 604,
    toPage: 604,
    notes: 'API smoke completion',
  }),
});
assert(completedKhatmah.response.status === 201, 'Member khatmah completion failed', completedKhatmah);
assert(completedKhatmah.body?.data?.status === 'COMPLETED', 'Khatmah did not complete at page 604', completedKhatmah.body);
assert(Number(completedKhatmah.body?.data?.progressRate) === 100, 'Completed khatmah progress is not 100%', completedKhatmah.body);

const cancellableKhatmah = await request('/quran/me/khatmahs', {
  method: 'POST',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({ title: 'ختمة قابلة للإلغاء' }),
});
const cancellableKhatmahId = cancellableKhatmah.body?.data?.id;
assert(cancellableKhatmah.response.status === 201 && cancellableKhatmahId, 'Cancellable khatmah creation failed', cancellableKhatmah);

const cancelledKhatmah = await request(`/quran/me/khatmahs/${cancellableKhatmahId}/status`, {
  method: 'PUT',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({ status: 'CANCELLED' }),
});
assert(cancelledKhatmah.response.status === 200, 'Member khatmah cancellation failed', cancelledKhatmah);
assert(cancelledKhatmah.body?.data?.status === 'CANCELLED', 'Member khatmah was not cancelled', cancelledKhatmah.body);

const savedVerse = await request('/quran/me/bookmarks', {
  method: 'POST',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({
    surahNumber: 2,
    ayahNumber: 1,
    note: 'آية البداية',
  }),
});
assert(savedVerse.response.status === 201, 'Saved verse creation failed', savedVerse);
assert(savedVerse.body?.data?.id, 'Saved verse id is missing', savedVerse.body);
assert(savedVerse.body?.data?.ayah?.uthmaniText, 'Saved verse does not include verified Quran text', savedVerse.body);
assert(savedVerse.body?.data?.ayah?.surah?.nameAr === 'البقرة', 'Saved verse surah metadata is missing', savedVerse.body);
const savedVerseId = savedVerse.body.data.id;

const duplicateSavedVerse = await request('/quran/me/bookmarks', {
  method: 'POST',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({ surahNumber: 2, ayahNumber: 1 }),
});
assert(duplicateSavedVerse.response.status === 201, 'Duplicate saved verse request failed', duplicateSavedVerse);
assert(
  duplicateSavedVerse.body?.data?.id === savedVerseId,
  'Duplicate saved verse created a second active bookmark',
  duplicateSavedVerse.body,
);

const updatedSavedVerse = await request(`/quran/me/bookmarks/${savedVerseId}`, {
  method: 'PUT',
  headers: bearer(finalTokens.accessToken),
  body: JSON.stringify({ note: '  ملاحظة خاصة محفوظة  ' }),
});
assert(updatedSavedVerse.response.status === 200, 'Saved verse note update failed', updatedSavedVerse);
assert(updatedSavedVerse.body?.data?.note === 'ملاحظة خاصة محفوظة', 'Saved verse note was not normalized', updatedSavedVerse.body);

const savedVerseLibrary = await request('/quran/me/bookmarks', {
  headers: bearer(finalTokens.accessToken),
});
assert(savedVerseLibrary.response.status === 200, 'Saved verse library failed', savedVerseLibrary);
assert(
  savedVerseLibrary.body?.data?.some(
    (item) =>
      item.id === savedVerseId &&
      item.ayah?.surah?.nameAr === 'البقرة' &&
      item.ayah?.textHash,
  ),
  'Saved verse library is missing verified ayah metadata',
  savedVerseLibrary.body,
);

const removedSavedVerse = await request(`/quran/me/bookmarks/${savedVerseId}`, {
  method: 'DELETE',
  headers: bearer(finalTokens.accessToken),
});
assert(removedSavedVerse.response.status === 200, 'Saved verse removal failed', removedSavedVerse);
assert(removedSavedVerse.body?.data?.deleted === true, 'Saved verse was not soft-deleted', removedSavedVerse.body);

const savedVerseLibraryAfterRemoval = await request('/quran/me/bookmarks', {
  headers: bearer(finalTokens.accessToken),
});
assert(
  !savedVerseLibraryAfterRemoval.body?.data?.some((item) => item.id === savedVerseId),
  'Removed saved verse still appears in the private library',
  savedVerseLibraryAfterRemoval.body,
);

const finalLogout = await request('/auth/logout', {
  method: 'POST',
  headers: bearer(finalTokens.accessToken),
});
assert(finalLogout.response.status === 204, 'Final logout failed', finalLogout);

console.log('Al-Saad API, saved verses, daily wird, member khatmah, verified Quran, Saad Card, and authentication smoke test passed.');
