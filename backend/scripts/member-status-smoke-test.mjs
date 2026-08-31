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

async function multipartRequest(path, token, fields, file) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  form.set('file', file.blob, file.name);
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: bearer(token),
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
      email: `status-${label}-${suffix}@example.com`,
      password: `Saad-${suffix}-${label}-Secure!`,
      fullName: `عضو الحالة ${label}`,
      gender: 'UNSPECIFIED',
      birthDate: '1991-01-01',
      countryCode: 'IQ',
      city: 'Baghdad',
    }),
  });
  assert(registration.response.status === 201, `${label} registration failed`, registration);
  const accessToken = registration.body?.data?.accessToken;
  assert(accessToken, `${label} access token is missing`, registration.body);

  const me = await request('/auth/me', { headers: bearer(accessToken) });
  assert(me.response.status === 200, `${label} profile lookup failed`, me);
  const publicId = me.body?.data?.publicId;
  assert(publicId, `${label} public id is missing`, me.body);
  return { accessToken, publicId };
}

async function setVisibility(member, profileVisibility) {
  const privacy = await request('/users/me/privacy', {
    method: 'PATCH',
    headers: bearer(member.accessToken),
    body: JSON.stringify({ profileVisibility }),
  });
  assert(privacy.response.status === 200, `Privacy update to ${profileVisibility} failed`, privacy);
}

function assertTwentyFourHours(item) {
  const createdAt = Date.parse(item?.createdAt ?? '');
  const expiresAt = Date.parse(item?.expiresAt ?? '');
  const duration = expiresAt - createdAt;
  assert(Number.isFinite(createdAt) && Number.isFinite(expiresAt), 'Status timestamps are invalid', item);
  assert(
    Math.abs(duration - 24 * 60 * 60 * 1000) < 2_000,
    'Status does not expire approximately 24 hours after creation',
    item,
  );
}

const jpeg = {
  name: 'story.jpg',
  blob: new Blob([Uint8Array.from([0xff, 0xd8, 0xff, 0xd9])], { type: 'image/jpeg' }),
};
const mp4 = {
  name: 'story.mp4',
  blob: new Blob(
    [Uint8Array.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 0])],
    { type: 'video/mp4' },
  ),
};

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const author = await register('author', suffix);
const viewer = await register('viewer', suffix);
const privateAuthor = await register('private', suffix);
await setVisibility(author, 'MEMBERS');
await setVisibility(privateAuthor, 'PRIVATE');

const post = await request('/statuses', {
  method: 'POST',
  headers: bearer(author.accessToken),
  body: JSON.stringify({ kind: 'POST', body: 'حالة اختبار قصيرة وآمنة.' }),
});
assert(post.response.status === 201, 'POST status creation failed', post);
assert(/^sts_[0-9a-f]{16}$/i.test(post.body?.data?.publicId), 'POST status public id is invalid', post.body);
assert(post.body?.data?.kind === 'POST', 'POST status kind changed', post.body);
assert(post.body?.data?.ownedByViewer === true, 'Owner did not receive ownedByViewer=true', post.body);
assertTwentyFourHours(post.body?.data);

const prayer = await request('/statuses', {
  method: 'POST',
  headers: bearer(author.accessToken),
  body: JSON.stringify({ kind: 'PRAYER', body: 'اللهم بارك لأهل السعد واحفظهم.' }),
});
assert(prayer.response.status === 201, 'PRAYER status creation failed', prayer);
assert(prayer.body?.data?.kind === 'PRAYER', 'PRAYER status kind changed', prayer.body);
assertTwentyFourHours(prayer.body?.data);

const privateStatus = await request('/statuses', {
  method: 'POST',
  headers: bearer(privateAuthor.accessToken),
  body: JSON.stringify({ kind: 'POST', body: 'هذه الحالة يجب ألا تظهر خارج الحساب الخاص.' }),
});
assert(privateStatus.response.status === 201, 'Private-author status creation failed', privateStatus);

const privateMine = await request('/statuses/me', {
  headers: bearer(privateAuthor.accessToken),
});
assert(privateMine.response.status === 200, 'Private owner status list failed', privateMine);
const privateMineItem = (privateMine.body?.data ?? []).find(
  (item) => item.publicId === privateStatus.body?.data?.publicId,
);
assert(privateMineItem, 'PRIVATE-profile owner lost their own status', privateMine.body);
assert(
  privateMineItem.ownedByViewer === true,
  'PRIVATE-profile owner status was not marked as owned',
  privateMineItem,
);

const invalidKind = await request('/statuses', {
  method: 'POST',
  headers: bearer(author.accessToken),
  body: JSON.stringify({ kind: 'OTHER', body: 'غير مسموح' }),
});
assert(invalidKind.response.status === 400, 'Unknown member status kind was accepted', invalidKind);

const emptyBody = await request('/statuses', {
  method: 'POST',
  headers: bearer(author.accessToken),
  body: JSON.stringify({ kind: 'POST', body: '   ' }),
});
assert(emptyBody.response.status === 400, 'Blank member status body was accepted', emptyBody);

const imageStatus = await multipartRequest(
  '/statuses/media',
  author.accessToken,
  { kind: 'POST', body: 'صورة من حالة السعد.' },
  jpeg,
);
assert(imageStatus.response.status === 201, 'Image story creation failed', imageStatus);
assert(imageStatus.body?.data?.mediaKind === 'IMAGE', 'Image story media kind is wrong', imageStatus.body);
assert(imageStatus.body?.data?.mediaUrl?.endsWith('/media'), 'Image story media URL is missing', imageStatus.body);
assert(imageStatus.body?.data?.viewCount === 0, 'New image story view count must start at zero', imageStatus.body);
assertTwentyFourHours(imageStatus.body?.data);

const videoStatus = await multipartRequest(
  '/statuses/media',
  author.accessToken,
  { kind: 'POST', body: '' },
  mp4,
);
assert(videoStatus.response.status === 201, 'Video story creation failed', videoStatus);
assert(videoStatus.body?.data?.mediaKind === 'VIDEO', 'Video story media kind is wrong', videoStatus.body);
assertTwentyFourHours(videoStatus.body?.data);

const privateMedia = await multipartRequest(
  '/statuses/media',
  privateAuthor.accessToken,
  { kind: 'POST', body: 'صورة خاصة.' },
  jpeg,
);
assert(privateMedia.response.status === 201, 'Private media story creation failed', privateMedia);

const mine = await request('/statuses/me', { headers: bearer(author.accessToken) });
assert(mine.response.status === 200, 'Owner status list failed', mine);
const mineItems = mine.body?.data ?? [];
assert(mineItems.some((item) => item.publicId === post.body?.data?.publicId), 'POST status missing from owner list', mineItems);
assert(mineItems.some((item) => item.publicId === prayer.body?.data?.publicId), 'PRAYER status missing from owner list', mineItems);
assert(mineItems.some((item) => item.publicId === imageStatus.body?.data?.publicId), 'Image story missing from owner list', mineItems);
assert(mineItems.some((item) => item.publicId === videoStatus.body?.data?.publicId), 'Video story missing from owner list', mineItems);
assert(mineItems.every((item) => item.ownedByViewer === true), 'Owner list returned a non-owned status', mineItems);

const viewerFeed = await request('/statuses/feed', { headers: bearer(viewer.accessToken) });
assert(viewerFeed.response.status === 200, 'Member status feed failed', viewerFeed);
const visibleItems = viewerFeed.body?.data ?? [];
assert(visibleItems.some((item) => item.publicId === post.body?.data?.publicId), 'Member-visible POST is missing from feed', visibleItems);
assert(visibleItems.some((item) => item.publicId === prayer.body?.data?.publicId), 'Member-visible PRAYER is missing from feed', visibleItems);
assert(visibleItems.some((item) => item.publicId === imageStatus.body?.data?.publicId), 'Member-visible image story is missing from feed', visibleItems);
assert(visibleItems.some((item) => item.publicId === videoStatus.body?.data?.publicId), 'Member-visible video story is missing from feed', visibleItems);
assert(
  !visibleItems.some((item) => item.publicId === privateStatus.body?.data?.publicId),
  'PRIVATE-profile status leaked into feed',
  visibleItems,
);
assert(
  !visibleItems.some((item) => item.publicId === privateMedia.body?.data?.publicId),
  'PRIVATE-profile media story leaked into feed',
  visibleItems,
);
assert(
  visibleItems.filter((item) => item.author?.publicId === author.publicId).every((item) => item.ownedByViewer === false),
  'Viewer feed incorrectly marked another member status as owned',
  visibleItems,
);

const mediaRead = await fetch(`${baseUrl}/statuses/${imageStatus.body.data.publicId}/media`, {
  headers: bearer(viewer.accessToken),
});
assert(mediaRead.status === 200, 'Authorized viewer could not read story media', mediaRead.status);
assert(mediaRead.headers.get('content-type') === 'image/jpeg', 'Story media content type changed', mediaRead.headers.get('content-type'));
assert((await mediaRead.arrayBuffer()).byteLength === 4, 'Story media payload changed');

const privateMediaRead = await fetch(`${baseUrl}/statuses/${privateMedia.body.data.publicId}/media`, {
  headers: bearer(viewer.accessToken),
});
assert(privateMediaRead.status === 404, 'Private story media leaked to another member', privateMediaRead.status);

for (let index = 0; index < 2; index += 1) {
  const viewed = await request(`/statuses/${imageStatus.body.data.publicId}/view`, {
    method: 'POST',
    headers: bearer(viewer.accessToken),
    body: JSON.stringify({}),
  });
  assert(viewed.response.status === 201, 'Story view receipt failed', viewed);
}

const ownerAfterView = await request('/statuses/me', { headers: bearer(author.accessToken) });
const viewedImage = (ownerAfterView.body?.data ?? []).find(
  (item) => item.publicId === imageStatus.body.data.publicId,
);
assert(viewedImage?.viewCount === 1, 'Repeated view was counted more than once', viewedImage);

const viewers = await request(`/statuses/${imageStatus.body.data.publicId}/viewers`, {
  headers: bearer(author.accessToken),
});
assert(viewers.response.status === 200, 'Owner could not load story viewers', viewers);
assert(viewers.body?.data?.count === 1, 'Story viewers count is wrong', viewers.body);
assert(
  viewers.body?.data?.viewers?.some((item) => item.publicId === viewer.publicId),
  'Actual viewer missing from owner viewer list',
  viewers.body,
);

const unauthorizedViewers = await request(`/statuses/${imageStatus.body.data.publicId}/viewers`, {
  headers: bearer(viewer.accessToken),
});
assert(unauthorizedViewers.response.status === 404, 'Non-owner could read story viewer list', unauthorizedViewers);

const privateView = await request(`/statuses/${privateMedia.body.data.publicId}/view`, {
  method: 'POST',
  headers: bearer(viewer.accessToken),
  body: JSON.stringify({}),
});
assert(privateView.response.status === 404, 'Private story accepted an external view receipt', privateView);

const ownFeed = await request('/statuses/feed', { headers: bearer(author.accessToken) });
assert(ownFeed.response.status === 200, 'Owner feed failed', ownFeed);
assert(
  !(ownFeed.body?.data ?? []).some((item) => item.author?.publicId === author.publicId),
  'Owner statuses leaked into general feed instead of /me',
  ownFeed.body,
);

const block = await request(`/users/me/blocks/${author.publicId}`, {
  method: 'POST',
  headers: bearer(viewer.accessToken),
  body: JSON.stringify({ reason: 'member-status-smoke-test' }),
});
assert(block.response.status === 201, 'Blocking status author failed', block);

const feedAfterBlock = await request('/statuses/feed', { headers: bearer(viewer.accessToken) });
assert(feedAfterBlock.response.status === 200, 'Status feed after block failed', feedAfterBlock);
assert(
  !(feedAfterBlock.body?.data ?? []).some((item) => item.author?.publicId === author.publicId),
  'Blocked author remained visible in status feed',
  feedAfterBlock.body,
);

const mediaAfterBlock = await fetch(`${baseUrl}/statuses/${imageStatus.body.data.publicId}/media`, {
  headers: bearer(viewer.accessToken),
});
assert(mediaAfterBlock.status === 404, 'Blocked viewer retained story media access', mediaAfterBlock.status);

const unauthorizedDelete = await request(`/statuses/${post.body?.data?.publicId}`, {
  method: 'DELETE',
  headers: bearer(viewer.accessToken),
});
assert(unauthorizedDelete.response.status === 404, 'Non-owner deleted another member status', unauthorizedDelete);

for (const item of [post.body?.data, prayer.body?.data, imageStatus.body?.data, videoStatus.body?.data]) {
  const removed = await request(`/statuses/${item.publicId}`, {
    method: 'DELETE',
    headers: bearer(author.accessToken),
  });
  assert(removed.response.status === 200, 'Owner could not delete status', removed);
  assert(removed.body?.data?.deleted === true, 'Status deletion response is incorrect', removed.body);
}

for (const item of [privateStatus.body?.data, privateMedia.body?.data]) {
  const removed = await request(`/statuses/${item.publicId}`, {
    method: 'DELETE',
    headers: bearer(privateAuthor.accessToken),
  });
  assert(removed.response.status === 200, 'Private owner could not delete status', removed);
}

const mineAfterDelete = await request('/statuses/me', { headers: bearer(author.accessToken) });
assert(mineAfterDelete.response.status === 200, 'Owner status list after deletion failed', mineAfterDelete);
assert(
  !(mineAfterDelete.body?.data ?? []).some((item) =>
    [post.body?.data?.publicId, prayer.body?.data?.publicId, imageStatus.body?.data?.publicId, videoStatus.body?.data?.publicId].includes(item.publicId),
  ),
  'Deleted status remained in owner list',
  mineAfterDelete.body,
);

console.log('Al-Saad story text, prayer, photo/video media, unique viewers, privacy, blocking, and deletion smoke test passed.');
