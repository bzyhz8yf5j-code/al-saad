import { randomUUID } from 'node:crypto';

const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';

function assert(condition, message, context) {
  if (condition) return;
  console.error(message);
  if (context !== undefined) console.error(context);
  process.exit(1);
}

async function request(path, options = {}) {
  const headers = { ...(options.headers ?? {}) };
  if (options.body && !(options.body instanceof FormData)) {
    headers['content-type'] = headers['content-type'] ?? 'application/json';
  }
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const contentType = response.headers.get('content-type') ?? '';
  let body;
  if (contentType.includes('application/json')) {
    body = await response.json();
  } else {
    body = await response.arrayBuffer();
  }
  return { response, body };
}

function bearer(token) {
  return { authorization: `Bearer ${token}` };
}

async function register(label) {
  const suffix = randomUUID().replaceAll('-', '').slice(0, 12);
  const result = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: `${label}-${suffix}@example.com`,
      password: `Saad-${suffix}-Secure!`,
      fullName: `مستخدم ${label}`,
      gender: 'MALE',
      birthDate: '1990-01-01',
      countryCode: 'IQ',
      city: 'Baghdad',
    }),
  });
  assert(result.response.status === 201, `Registration failed for ${label}`, result);
  return result.body.data.accessToken;
}

async function uploadAvatar(token, bytes, filename = 'avatar.png') {
  const form = new FormData();
  form.append('avatar', new Blob([bytes], { type: 'image/png' }), filename);
  return request('/users/me/avatar', {
    method: 'POST',
    headers: bearer(token),
    body: form,
  });
}

const ownerToken = await register('profile-owner');
const viewerToken = await register('profile-viewer');

const owner = await request('/auth/me', { headers: bearer(ownerToken) });
assert(owner.response.status === 200, 'Owner profile lookup failed', owner);
const ownerPublicId = owner.body.data.publicId;
assert(ownerPublicId, 'Owner public id is missing', owner.body);

const profileUpdate = await request('/users/me/profile', {
  method: 'PATCH',
  headers: bearer(ownerToken),
  body: JSON.stringify({
    fullName: 'محمد عضو السعد',
    displayName: 'محمد',
    gender: 'MALE',
    birthDate: '1990-01-01',
    countryCode: 'IQ',
    city: 'Baghdad',
    biography: 'سيرة خاصة باختبار الخصوصية.',
  }),
});
assert(profileUpdate.response.status === 200, 'Profile update failed', profileUpdate);

const publicPrivacy = await request('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(ownerToken),
  body: JSON.stringify({
    profileVisibility: 'PUBLIC',
    showFullName: false,
    showBirthDate: false,
    showGender: false,
    showCountry: true,
    showCity: true,
    showBiography: true,
    allowDirectMessages: true,
    allowGroupInvites: false,
  }),
});
assert(publicPrivacy.response.status === 200, 'Public privacy update failed', publicPrivacy);

const anonymousPublic = await request(`/members/${ownerPublicId}`);
assert(anonymousPublic.response.status === 200, 'Public profile was not visible anonymously', anonymousPublic);
const publicData = anonymousPublic.body.data;
assert(publicData.fullName === null, 'Hidden full name leaked', publicData);
assert(publicData.birthDate === null, 'Hidden birth date leaked', publicData);
assert(publicData.gender === null, 'Hidden gender leaked', publicData);
assert(publicData.countryCode === 'IQ' && publicData.city === 'Baghdad', 'Visible location was missing', publicData);
assert(!Object.hasOwn(publicData, 'email') && !Object.hasOwn(publicData, 'phone'), 'Contact information leaked', publicData);
assert(publicData.canDirectMessage === false, 'Anonymous visitor received message permission', publicData);

await request('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(ownerToken),
  body: JSON.stringify({ profileVisibility: 'MEMBERS' }),
});
const anonymousMembers = await request(`/members/${ownerPublicId}`);
assert(anonymousMembers.response.status === 404, 'Members-only profile was visible anonymously', anonymousMembers);
const authenticatedMembers = await request(`/members/${ownerPublicId}`, {
  headers: bearer(viewerToken),
});
assert(authenticatedMembers.response.status === 200, 'Members-only profile was hidden from a member', authenticatedMembers);
assert(authenticatedMembers.body.data.canDirectMessage === true, 'Direct-message permission was not exposed to a member', authenticatedMembers.body);
assert(authenticatedMembers.body.data.canInviteToGroup === false, 'Disabled group invitations were exposed', authenticatedMembers.body);

await request('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(ownerToken),
  body: JSON.stringify({ profileVisibility: 'PRIVATE' }),
});
const privateFromViewer = await request(`/members/${ownerPublicId}`, {
  headers: bearer(viewerToken),
});
assert(privateFromViewer.response.status === 404, 'Private profile was visible to another member', privateFromViewer);
const privateFromOwner = await request(`/members/${ownerPublicId}`, {
  headers: bearer(ownerToken),
});
assert(privateFromOwner.response.status === 200, 'Owner could not access the private profile', privateFromOwner);

await request('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(ownerToken),
  body: JSON.stringify({ profileVisibility: 'PUBLIC' }),
});

const fakeAvatar = await uploadAvatar(ownerToken, new TextEncoder().encode('not-a-png'), 'fake.png');
assert(fakeAvatar.response.status === 415, 'Fake PNG content was accepted', fakeAvatar);

const pngSignature = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const firstAvatar = await uploadAvatar(ownerToken, new Uint8Array([...pngSignature, 1, 2, 3, 4]), 'first.png');
assert(firstAvatar.response.status === 201, 'First avatar upload failed', firstAvatar);
assert(firstAvatar.body.data.profile.avatarUrl === `/api/v1/members/${ownerPublicId}/avatar`, 'Avatar URL was not generated from the member route', firstAvatar.body);

const avatarDownload = await request(`/members/${ownerPublicId}/avatar`);
assert(avatarDownload.response.status === 200, 'Public avatar download failed', avatarDownload.response.status);
assert(avatarDownload.response.headers.get('content-type') === 'image/png', 'Avatar MIME type is incorrect', avatarDownload.response.headers.get('content-type'));

const firstFiles = await request('/media/mine', { headers: bearer(ownerToken) });
assert(firstFiles.response.status === 200 && firstFiles.body.data.length === 1, 'Expected one active avatar file', firstFiles.body);
const firstFilePublicId = firstFiles.body.data[0].publicId;

const secondAvatar = await uploadAvatar(ownerToken, new Uint8Array([...pngSignature, 5, 6, 7, 8]), 'second.png');
assert(secondAvatar.response.status === 201, 'Avatar replacement failed', secondAvatar);
const secondFiles = await request('/media/mine', { headers: bearer(ownerToken) });
assert(secondFiles.body.data.length === 1, 'Old avatar remained active after replacement', secondFiles.body);
assert(secondFiles.body.data[0].publicId !== firstFilePublicId, 'Avatar replacement reused the old stored file', secondFiles.body);

const oldFile = await request(`/media/${firstFilePublicId}`, {
  headers: bearer(ownerToken),
});
assert(oldFile.response.status === 404, 'Replaced avatar file remained readable', oldFile.response.status);

const removed = await request('/users/me/avatar', {
  method: 'DELETE',
  headers: bearer(ownerToken),
});
assert(removed.response.status === 200 && removed.body.data.deleted === true, 'Avatar removal failed', removed);
const missingAvatar = await request(`/members/${ownerPublicId}/avatar`);
assert(missingAvatar.response.status === 404, 'Removed avatar remained publicly readable', missingAvatar.response.status);
const remainingFiles = await request('/media/mine', { headers: bearer(ownerToken) });
assert(remainingFiles.body.data.length === 0, 'Deleted avatar remained in active user files', remainingFiles.body);

console.log('Al-Saad member profile privacy and avatar lifecycle smoke test passed.');
