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
const email = `profile-${suffix}@example.com`;
const password = `Saad-${suffix}-Profile!`;

const registration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email,
    password,
    fullName: 'مستخدم الملف الشخصي',
    gender: 'MALE',
    birthDate: '1992-04-12',
    countryCode: 'IQ',
    city: 'Baghdad',
  }),
});
assert(registration.response.status === 201, 'Profile test registration failed', registration);
const accessToken = registration.body?.data?.accessToken;
assert(accessToken, 'Registration did not return access token', registration.body);

const initialProfile = await request('/users/me/profile', {
  headers: bearer(accessToken),
});
assert(initialProfile.response.status === 200, 'Initial profile read failed', initialProfile);
assert(initialProfile.body?.data?.preferredLanguage === 'ar', 'Default language is not Arabic', initialProfile.body);
assert(initialProfile.body?.data?.timezone === 'Asia/Baghdad', 'Default timezone is incorrect', initialProfile.body);

const futureBirthDate = await request('/users/me/profile', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({ birthDate: '2999-01-01' }),
});
assert(futureBirthDate.response.status === 400, 'Future birth date was accepted', futureBirthDate);

const profileUpdate = await request('/users/me/profile', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({
    fullName: 'محمد مستخدم السعد',
    displayName: 'محمد',
    gender: 'MALE',
    birthDate: '1992-04-12',
    countryCode: 'IQ',
    city: 'الرمادي',
    avatarUrl: '/media/avatars/profile-test.webp',
    biography: 'محب للقرآن والعمل الخيري.',
  }),
});
assert(profileUpdate.response.status === 200, 'Profile update failed', profileUpdate);
assert(profileUpdate.body?.data?.profile?.displayName === 'محمد', 'Display name was not saved', profileUpdate.body);
assert(profileUpdate.body?.data?.profile?.city === 'الرمادي', 'City was not saved', profileUpdate.body);
assert(profileUpdate.body?.data?.profileCompletion === 100, 'Profile completion was not calculated', profileUpdate.body);

const privacyUpdate = await request('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({
    profileVisibility: 'PRIVATE',
    showFullName: false,
    showBirthDate: false,
    showGender: false,
    showCountry: true,
    showCity: false,
    showBiography: false,
    allowDirectMessages: false,
    allowGroupInvites: true,
  }),
});
assert(privacyUpdate.response.status === 200, 'Privacy update failed', privacyUpdate);
assert(privacyUpdate.body?.data?.profileVisibility === 'PRIVATE', 'Profile visibility was not saved', privacyUpdate.body);
assert(privacyUpdate.body?.data?.allowDirectMessages === false, 'Direct-message privacy was not saved', privacyUpdate.body);

const privacyRead = await request('/users/me/privacy', {
  headers: bearer(accessToken),
});
assert(privacyRead.response.status === 200, 'Privacy read failed', privacyRead);
assert(privacyRead.body?.data?.showCity === false, 'Privacy read did not persist values', privacyRead.body);

const invalidTimezone = await request('/users/me/preferences', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({ timezone: 'Mars/Al-Saad' }),
});
assert(invalidTimezone.response.status === 400, 'Invalid timezone was accepted', invalidTimezone);

const preferencesUpdate = await request('/users/me/preferences', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({
    preferredLanguage: 'ar',
    timezone: 'Asia/Baghdad',
    personalizationEnabled: true,
    nearbyMosqueSuggestions: true,
    lightModeEnabled: true,
    contentSuggestionsEnabled: false,
  }),
});
assert(preferencesUpdate.response.status === 200, 'Preferences update failed', preferencesUpdate);
assert(preferencesUpdate.body?.data?.lightModeEnabled === true, 'Light data mode was not saved', preferencesUpdate.body);
assert(preferencesUpdate.body?.data?.nearbyMosqueSuggestions === true, 'Nearby mosque preference was not saved', preferencesUpdate.body);
assert(preferencesUpdate.body?.data?.contentSuggestionsEnabled === false, 'Content suggestions preference was not saved', preferencesUpdate.body);

const preferencesRead = await request('/users/me/preferences', {
  headers: bearer(accessToken),
});
assert(preferencesRead.response.status === 200, 'Preferences read failed', preferencesRead);
assert(preferencesRead.body?.data?.timezone === 'Asia/Baghdad', 'Timezone did not persist', preferencesRead.body);

const clearOptionalProfile = await request('/users/me/profile', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({ displayName: null, biography: null }),
});
assert(clearOptionalProfile.response.status === 200, 'Optional profile clearing failed', clearOptionalProfile);
assert(clearOptionalProfile.body?.data?.profile?.displayName === null, 'Display name was not cleared', clearOptionalProfile.body);
assert(clearOptionalProfile.body?.data?.profile?.biography === null, 'Biography was not cleared', clearOptionalProfile.body);

console.log('Al-Saad profile, privacy, language, timezone, and personalization smoke test passed.');
