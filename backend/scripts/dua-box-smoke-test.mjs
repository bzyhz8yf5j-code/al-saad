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
      email: `dua-${label}-${suffix}@example.com`,
      password: `Saad-${suffix}-${label}-Secure!`,
      fullName: `عضو الدعاء ${label}`,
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
const authorToken = await register('author', suffix);
const memberToken = await register('member', suffix);
const outsiderToken = await register('outsider', suffix);
assert(authorToken && memberToken && outsiderToken, 'Dua Box test tokens are missing');

const publicRequest = await request('/dua-requests', {
  method: 'POST',
  headers: bearer(authorToken),
  body: JSON.stringify({
    body: 'اللهم فرّج عن كل مكروب واشفِ كل مريض.',
    category: 'RELIEF',
    visibility: 'MEMBERS',
    isAnonymous: true,
  }),
});
assert(publicRequest.response.status === 201, 'Public dua request creation failed', publicRequest);
const requestPublicId = publicRequest.body?.data?.publicId;
assert(/^dua_[0-9a-f]{16}$/i.test(requestPublicId), 'Dua request public id is invalid', publicRequest.body);

const privateRequest = await request('/dua-requests', {
  method: 'POST',
  headers: bearer(authorToken),
  body: JSON.stringify({
    body: 'دعاء خاص يبقى محفوظاً لصاحب الحساب فقط.',
    category: 'GENERAL',
    visibility: 'PRIVATE',
    isAnonymous: true,
  }),
});
assert(privateRequest.response.status === 201, 'Private dua request creation failed', privateRequest);
const privatePublicId = privateRequest.body?.data?.publicId;
assert(
  privateRequest.body?.data?.isAnonymous === false,
  'Private request retained an irrelevant anonymous flag',
  privateRequest.body,
);

const feed = await request('/dua-requests/feed', {
  headers: bearer(memberToken),
});
assert(feed.response.status === 200, 'Dua feed failed', feed);
const visible = feed.body?.data?.find((item) => item.publicId === requestPublicId);
assert(visible, 'Member-visible request is missing from feed', feed.body);
assert(visible.author?.anonymous === true && visible.author?.displayName === 'فاعل خير', 'Anonymous author leaked', visible);
assert(visible.saved === false, 'Unsaved request was marked saved', visible);
assert(
  !feed.body?.data?.some((item) => item.publicId === privatePublicId),
  'Private dua request leaked into member feed',
  feed.body,
);

const ownRequests = await request('/dua-requests/me', {
  headers: bearer(authorToken),
});
assert(ownRequests.response.status === 200, 'Own dua requests failed', ownRequests);
assert(
  ownRequests.body?.data?.some((item) => item.publicId === privatePublicId),
  'Private dua request is missing from owner view',
  ownRequests.body,
);

const firstPrayer = await request(`/dua-requests/${requestPublicId}/prayers`, {
  method: 'POST',
  headers: bearer(memberToken),
  body: JSON.stringify({}),
});
assert(firstPrayer.response.status === 201, 'Prayer interaction failed', firstPrayer);
assert(firstPrayer.body?.data?.prayerCount === 1, 'First prayer count is incorrect', firstPrayer.body);

const repeatedPrayer = await request(`/dua-requests/${requestPublicId}/prayers`, {
  method: 'POST',
  headers: bearer(memberToken),
  body: JSON.stringify({}),
});
assert(repeatedPrayer.response.status === 201, 'Repeated prayer request failed', repeatedPrayer);
assert(
  repeatedPrayer.body?.data?.duplicate === true &&
    repeatedPrayer.body?.data?.prayerCount === 1,
  'Repeated prayer was not idempotent',
  repeatedPrayer.body,
);

const firstSave = await request(`/dua-requests/${requestPublicId}/saves`, {
  method: 'POST',
  headers: bearer(memberToken),
});
assert(firstSave.response.status === 201, 'Dua Cloud save failed', firstSave);
assert(
  firstSave.body?.data?.saved === true && firstSave.body?.data?.duplicate === false,
  'First Dua Cloud save result is incorrect',
  firstSave.body,
);

const repeatedSave = await request(`/dua-requests/${requestPublicId}/saves`, {
  method: 'POST',
  headers: bearer(memberToken),
});
assert(repeatedSave.response.status === 201, 'Repeated Dua Cloud save failed', repeatedSave);
assert(
  repeatedSave.body?.data?.saved === true && repeatedSave.body?.data?.duplicate === true,
  'Repeated Dua Cloud save was not idempotent',
  repeatedSave.body,
);

const savedRequests = await request('/dua-requests/saved', {
  headers: bearer(memberToken),
});
assert(savedRequests.response.status === 200, 'Saved Dua Cloud list failed', savedRequests);
const savedVisible = savedRequests.body?.data?.find((item) => item.publicId === requestPublicId);
assert(savedVisible?.saved === true, 'Saved request is missing from Dua Cloud saved list', savedRequests.body);
assert(
  savedVisible?.author?.anonymous === true && savedVisible?.author?.displayName === 'فاعل خير',
  'Saved list leaked anonymous author',
  savedVisible,
);

const removedSave = await request(`/dua-requests/${requestPublicId}/saves`, {
  method: 'DELETE',
  headers: bearer(memberToken),
});
assert(removedSave.response.status === 200, 'Dua Cloud unsave failed', removedSave);
assert(
  removedSave.body?.data?.saved === false && removedSave.body?.data?.removed === true,
  'Dua Cloud unsave result is incorrect',
  removedSave.body,
);

const savedAfterRemoval = await request('/dua-requests/saved', {
  headers: bearer(memberToken),
});
assert(savedAfterRemoval.response.status === 200, 'Saved Dua Cloud list after removal failed', savedAfterRemoval);
assert(
  !savedAfterRemoval.body?.data?.some((item) => item.publicId === requestPublicId),
  'Unsaved request remained in saved Dua Cloud list',
  savedAfterRemoval.body,
);

const selfPrayer = await request(`/dua-requests/${requestPublicId}/prayers`, {
  method: 'POST',
  headers: bearer(authorToken),
  body: JSON.stringify({}),
});
assert(selfPrayer.response.status === 400, 'Author prayed on their own request', selfPrayer);

const unauthorizedStatus = await request(`/dua-requests/${requestPublicId}/status`, {
  method: 'PATCH',
  headers: bearer(memberToken),
  body: JSON.stringify({ status: 'CLOSED' }),
});
assert(unauthorizedStatus.response.status === 404, 'Non-owner changed dua status', unauthorizedStatus);

const answered = await request(`/dua-requests/${requestPublicId}/status`, {
  method: 'PATCH',
  headers: bearer(authorToken),
  body: JSON.stringify({ status: 'ANSWERED' }),
});
assert(answered.response.status === 200, 'Owner could not mark dua answered', answered);
assert(answered.body?.data?.status === 'ANSWERED', 'Answered status was not persisted', answered.body);

const report = await request(`/reports/dua-requests/${requestPublicId}`, {
  method: 'POST',
  headers: bearer(outsiderToken),
  body: JSON.stringify({
    reason: 'INAPPROPRIATE_CONTENT',
    details: 'فحص ربط طلب الدعاء بطابور الإشراف.',
  }),
});
assert(report.response.status === 201, 'Dua moderation report failed', report);
assert(report.body?.data?.targetType === 'DUA_REQUEST', 'Dua report target is incorrect', report.body);

const duplicateReport = await request(`/reports/dua-requests/${requestPublicId}`, {
  method: 'POST',
  headers: bearer(outsiderToken),
  body: JSON.stringify({ reason: 'INAPPROPRIATE_CONTENT' }),
});
assert(duplicateReport.response.status === 201, 'Duplicate dua report request failed', duplicateReport);
assert(duplicateReport.body?.data?.duplicate === true, 'Duplicate dua report was not coalesced', duplicateReport.body);

console.log('Al-Saad Dua Box and Dua Cloud privacy, prayer, save, ownership, and moderation smoke test passed.');
