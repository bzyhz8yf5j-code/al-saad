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

async function requestForm(path, form, headers = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers,
    body: form,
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

function bearer(token) {
  return { authorization: `Bearer ${token}` };
}

async function register(label, suffix) {
  const registration = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: `lasting-${label}-${suffix}@example.com`,
      password: `Saad-${suffix}-${label}-Secure!`,
      fullName: `عضو نور باق ${label}`,
      gender: 'UNSPECIFIED',
      birthDate: '1991-01-01',
      countryCode: 'IQ',
      city: 'Baghdad',
    }),
  });
  assert(registration.response.status === 201, `${label} registration failed`, registration);
  return registration.body?.data?.accessToken;
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const ownerToken = await register('owner', suffix);
const readerToken = await register('reader', suffix);
assert(ownerToken && readerToken, 'Lasting Light test tokens are missing');

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQmcAAAAASUVORK5CYII=',
  'base64',
);
const form = new FormData();
form.append('file', new Blob([png], { type: 'image/png' }), 'memorial.png');
form.append('visibility', 'PROTECTED');
const upload = await requestForm('/media', form, bearer(ownerToken));
assert(upload.response.status === 201, 'Memorial photo upload failed', upload);
const photoPublicId = upload.body?.data?.publicId;
assert(/^fil_[0-9a-f]{16}$/i.test(photoPublicId), 'Memorial photo public id is invalid', upload.body);

const memorial = await request('/memorials', {
  method: 'POST',
  headers: bearer(ownerToken),
  body: JSON.stringify({
    fullName: 'عبد الرحمن مثال',
    deathDate: '2024-01-10',
    relationship: 'قريب',
    city: 'Baghdad',
    biography: 'كان محباً للخير، نسأل الله أن يرحمه ويغفر له.',
    photoPublicId,
  }),
});
assert(memorial.response.status === 201, 'Memorial creation failed', memorial);
const memorialPublicId = memorial.body?.data?.publicId;
assert(/^mem_[0-9a-f]{16}$/i.test(memorialPublicId), 'Memorial public id is invalid', memorial.body);
assert(memorial.body?.data?.photoPublicId === photoPublicId, 'Memorial photo was not linked', memorial.body);
assert(memorial.body?.data?.fatihaCount === 0, 'New memorial has an unexpected Fatiha count', memorial.body);

const genericPhotoRead = await fetch(`${baseUrl}/media/${photoPublicId}`, {
  headers: bearer(readerToken),
});
assert(
  genericPhotoRead.status === 404,
  'Protected memorial photo leaked through the generic media endpoint',
  genericPhotoRead.status,
);

const activePhotoRead = await fetch(`${baseUrl}/memorials/photos/${photoPublicId}`, {
  headers: bearer(readerToken),
});
assert(activePhotoRead.status === 200, 'Active memorial photo is not readable by another member', activePhotoRead.status);
assert(
  activePhotoRead.headers.get('content-type') === 'image/png',
  'Memorial photo content type is wrong',
  activePhotoRead.headers.get('content-type'),
);

const feed = await request('/memorials/feed', {
  headers: bearer(readerToken),
});
assert(feed.response.status === 200, 'Lasting Light feed failed', feed);
const visible = feed.body?.data?.find((item) => item.publicId === memorialPublicId);
assert(visible, 'Memorial is missing from Lasting Light feed', feed.body);
assert(visible.photoPublicId === photoPublicId, 'Feed lost memorial photo', visible);
assert(visible.fatihaRead === false, 'Unread memorial was marked read', visible);

const firstFatiha = await request(`/memorials/${memorialPublicId}/fatiha`, {
  method: 'POST',
  headers: bearer(readerToken),
  body: JSON.stringify({}),
});
assert(firstFatiha.response.status === 201, 'First Fatiha interaction failed', firstFatiha);
assert(
  firstFatiha.body?.data?.read === true &&
    firstFatiha.body?.data?.duplicate === false &&
    firstFatiha.body?.data?.fatihaCount === 1,
  'First Fatiha result is incorrect',
  firstFatiha.body,
);

const repeatedFatiha = await request(`/memorials/${memorialPublicId}/fatiha`, {
  method: 'POST',
  headers: bearer(readerToken),
  body: JSON.stringify({}),
});
assert(repeatedFatiha.response.status === 201, 'Repeated Fatiha interaction failed', repeatedFatiha);
assert(
  repeatedFatiha.body?.data?.duplicate === true &&
    repeatedFatiha.body?.data?.fatihaCount === 1,
  'Repeated Fatiha interaction was not idempotent',
  repeatedFatiha.body,
);

const unauthorizedHide = await request(`/memorials/${memorialPublicId}/status`, {
  method: 'PATCH',
  headers: bearer(readerToken),
  body: JSON.stringify({ status: 'HIDDEN' }),
});
assert(unauthorizedHide.response.status === 404, 'Non-owner changed memorial visibility', unauthorizedHide);

const hidden = await request(`/memorials/${memorialPublicId}/status`, {
  method: 'PATCH',
  headers: bearer(ownerToken),
  body: JSON.stringify({ status: 'HIDDEN' }),
});
assert(hidden.response.status === 200, 'Owner could not hide memorial', hidden);
assert(hidden.body?.data?.status === 'HIDDEN', 'Hidden status was not persisted', hidden.body);

const feedAfterHide = await request('/memorials/feed', {
  headers: bearer(readerToken),
});
assert(feedAfterHide.response.status === 200, 'Lasting Light feed after hide failed', feedAfterHide);
assert(
  !feedAfterHide.body?.data?.some((item) => item.publicId === memorialPublicId),
  'Hidden memorial remained in public member feed',
  feedAfterHide.body,
);

const hiddenPhotoForReader = await fetch(`${baseUrl}/memorials/photos/${photoPublicId}`, {
  headers: bearer(readerToken),
});
assert(
  hiddenPhotoForReader.status === 404,
  'Hidden memorial photo remained readable by another member',
  hiddenPhotoForReader.status,
);

const hiddenPhotoForOwner = await fetch(`${baseUrl}/memorials/photos/${photoPublicId}`, {
  headers: bearer(ownerToken),
});
assert(
  hiddenPhotoForOwner.status === 200,
  'Owner lost access to their hidden memorial photo',
  hiddenPhotoForOwner.status,
);

const mine = await request('/memorials/me', {
  headers: bearer(ownerToken),
});
assert(mine.response.status === 200, 'Owner memorial list failed', mine);
const owned = mine.body?.data?.find((item) => item.publicId === memorialPublicId);
assert(owned?.status === 'HIDDEN', 'Hidden memorial is missing from owner list', mine.body);
assert(owned?.fatihaCount === 1, 'Owner view lost Fatiha count', owned);

const restored = await request(`/memorials/${memorialPublicId}/status`, {
  method: 'PATCH',
  headers: bearer(ownerToken),
  body: JSON.stringify({ status: 'ACTIVE' }),
});
assert(restored.response.status === 200, 'Owner could not restore memorial', restored);
assert(restored.body?.data?.status === 'ACTIVE', 'Restored memorial did not become active', restored.body);

const restoredPhoto = await fetch(`${baseUrl}/memorials/photos/${photoPublicId}`, {
  headers: bearer(readerToken),
});
assert(restoredPhoto.status === 200, 'Restored memorial photo did not become readable again', restoredPhoto.status);

const unauthorizedEdit = await request(`/memorials/${memorialPublicId}`, {
  method: 'PATCH',
  headers: bearer(readerToken),
  body: JSON.stringify({ fullName: 'تعديل غير مسموح' }),
});
assert(unauthorizedEdit.response.status === 404, 'Non-owner edited memorial', unauthorizedEdit);

const edited = await request(`/memorials/${memorialPublicId}`, {
  method: 'PATCH',
  headers: bearer(ownerToken),
  body: JSON.stringify({
    fullName: 'عبد الرحمن مثال المحدث',
    deathDate: null,
    relationship: 'والدي',
    city: 'Ramadi',
    biography: 'ذكرى طيبة محدثة.',
  }),
});
assert(edited.response.status === 200, 'Owner could not edit memorial', edited);
assert(
  edited.body?.data?.fullName === 'عبد الرحمن مثال المحدث' &&
    edited.body?.data?.relationship === 'والدي' &&
    edited.body?.data?.city === 'Ramadi' &&
    edited.body?.data?.deathDate === null,
  'Edited memorial fields were not persisted',
  edited.body,
);

const unauthorizedDelete = await request(`/memorials/${memorialPublicId}`, {
  method: 'DELETE',
  headers: bearer(readerToken),
});
assert(unauthorizedDelete.response.status === 404, 'Non-owner deleted memorial', unauthorizedDelete);

const deleted = await request(`/memorials/${memorialPublicId}`, {
  method: 'DELETE',
  headers: bearer(ownerToken),
});
assert(
  deleted.response.status === 200 && deleted.body?.data?.deleted === true,
  'Owner could not delete memorial',
  deleted,
);

const mineAfterDelete = await request('/memorials/me', {
  headers: bearer(ownerToken),
});
assert(
  mineAfterDelete.response.status === 200 &&
    !mineAfterDelete.body?.data?.some((item) => item.publicId === memorialPublicId),
  'Deleted memorial remained in owner list',
  mineAfterDelete.body,
);

const deletedPhotoForReader = await fetch(`${baseUrl}/memorials/photos/${photoPublicId}`, {
  headers: bearer(readerToken),
});
assert(
  deletedPhotoForReader.status === 404,
  'Deleted memorial photo remained exposed through memorial access',
  deletedPhotoForReader.status,
);

console.log('Al-Saad Lasting Light photo, Fatiha, ownership, edit, delete, and visibility smoke test passed.');
