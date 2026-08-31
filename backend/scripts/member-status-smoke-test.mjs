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

const mine = await request('/statuses/me', { headers: bearer(author.accessToken) });
assert(mine.response.status === 200, 'Owner status list failed', mine);
const mineItems = mine.body?.data ?? [];
assert(mineItems.some((item) => item.publicId === post.body?.data?.publicId), 'POST status missing from owner list', mineItems);
assert(mineItems.some((item) => item.publicId === prayer.body?.data?.publicId), 'PRAYER status missing from owner list', mineItems);
assert(mineItems.every((item) => item.ownedByViewer === true), 'Owner list returned a non-owned status', mineItems);

const viewerFeed = await request('/statuses/feed', { headers: bearer(viewer.accessToken) });
assert(viewerFeed.response.status === 200, 'Member status feed failed', viewerFeed);
const visibleItems = viewerFeed.body?.data ?? [];
assert(visibleItems.some((item) => item.publicId === post.body?.data?.publicId), 'Member-visible POST is missing from feed', visibleItems);
assert(visibleItems.some((item) => item.publicId === prayer.body?.data?.publicId), 'Member-visible PRAYER is missing from feed', visibleItems);
assert(
  !visibleItems.some((item) => item.publicId === privateStatus.body?.data?.publicId),
  'PRIVATE-profile status leaked into feed',
  visibleItems,
);
assert(
  visibleItems.filter((item) => item.author?.publicId === author.publicId).every((item) => item.ownedByViewer === false),
  'Viewer feed incorrectly marked another member status as owned',
  visibleItems,
);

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

const unauthorizedDelete = await request(`/statuses/${post.body?.data?.publicId}`, {
  method: 'DELETE',
  headers: bearer(viewer.accessToken),
});
assert(unauthorizedDelete.response.status === 404, 'Non-owner deleted another member status', unauthorizedDelete);

for (const item of [post.body?.data, prayer.body?.data]) {
  const removed = await request(`/statuses/${item.publicId}`, {
    method: 'DELETE',
    headers: bearer(author.accessToken),
  });
  assert(removed.response.status === 200, 'Owner could not delete status', removed);
  assert(removed.body?.data?.deleted === true, 'Status deletion response is incorrect', removed.body);
}

const mineAfterDelete = await request('/statuses/me', { headers: bearer(author.accessToken) });
assert(mineAfterDelete.response.status === 200, 'Owner status list after deletion failed', mineAfterDelete);
assert(
  !(mineAfterDelete.body?.data ?? []).some((item) =>
    [post.body?.data?.publicId, prayer.body?.data?.publicId].includes(item.publicId),
  ),
  'Deleted status remained in owner list',
  mineAfterDelete.body,
);

console.log('Al-Saad 24-hour member status lifecycle, privacy, owner visibility, blocking, and deletion smoke test passed.');
