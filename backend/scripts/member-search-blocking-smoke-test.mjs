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
  const email = `${label}-${suffix}@example.com`;
  const password = `Saad-${suffix}-${label}-Secure!`;
  const registration = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      fullName: `مستخدم ${label}`,
      gender: 'MALE',
      birthDate: '1990-01-01',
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

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const requester = await register('searcher', suffix);
const target = await register('visible', suffix);
const privateTarget = await register('private', suffix);

const targetProfile = await request('/users/me/profile', {
  method: 'PATCH',
  headers: bearer(target.accessToken),
  body: JSON.stringify({
    fullName: `الاسم المخفي ${suffix}`,
    displayName: `Directory-${suffix}-visible`,
    countryCode: 'IQ',
    city: 'الرمادي',
    biography: 'ملف ظاهر للاختبار الآمن.',
  }),
});
assert(targetProfile.response.status === 200, 'Visible target profile update failed', targetProfile);

const targetPrivacy = await request('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(target.accessToken),
  body: JSON.stringify({
    profileVisibility: 'PUBLIC',
    showFullName: false,
    showCountry: true,
    showCity: true,
    showBiography: true,
    allowDirectMessages: true,
    allowGroupInvites: true,
  }),
});
assert(targetPrivacy.response.status === 200, 'Visible target privacy update failed', targetPrivacy);

const privateProfile = await request('/users/me/profile', {
  method: 'PATCH',
  headers: bearer(privateTarget.accessToken),
  body: JSON.stringify({
    fullName: `خاص ${suffix}`,
    displayName: `Directory-${suffix}-private`,
    countryCode: 'IQ',
    city: 'بغداد',
  }),
});
assert(privateProfile.response.status === 200, 'Private target profile update failed', privateProfile);

const privatePrivacy = await request('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(privateTarget.accessToken),
  body: JSON.stringify({ profileVisibility: 'PRIVATE' }),
});
assert(privatePrivacy.response.status === 200, 'Private target privacy update failed', privatePrivacy);

const anonymousSearch = await request(`/members/search?q=${encodeURIComponent(`Directory-${suffix}`)}`);
assert(anonymousSearch.response.status === 401, 'Anonymous member search was accepted', anonymousSearch);

const shortQuery = await request('/members/search?q=x', {
  headers: bearer(requester.accessToken),
});
assert(shortQuery.response.status === 400, 'One-character member search was accepted', shortQuery);

const initialSearch = await request(
  `/members/search?q=${encodeURIComponent(`Directory-${suffix}`)}`,
  { headers: bearer(requester.accessToken) },
);
assert(initialSearch.response.status === 200, 'Member search failed', initialSearch);
const initialResults = initialSearch.body?.data?.results ?? [];
const visibleResult = initialResults.find((item) => item.publicId === target.publicId);
assert(visibleResult, 'Visible member is missing from search', initialResults);
assert(!initialResults.some((item) => item.publicId === privateTarget.publicId), 'Private member leaked into search', initialResults);
assert(visibleResult.fullName === null, 'Hidden full name leaked into search', visibleResult);
assert(visibleResult.city === 'الرمادي', 'Visible city is missing from search', visibleResult);
assert(!('email' in visibleResult) && !('phone' in visibleResult), 'Contact information leaked into search', visibleResult);

const initialCapabilities = await request(`/members/${target.publicId}/capabilities`, {
  headers: bearer(requester.accessToken),
});
assert(initialCapabilities.response.status === 200, 'Initial capabilities failed', initialCapabilities);
assert(initialCapabilities.body?.data?.canDirectMessage === true, 'Direct messages should initially be allowed', initialCapabilities.body);
assert(initialCapabilities.body?.data?.canInviteToGroup === true, 'Group invites should initially be allowed', initialCapabilities.body);

const directAllowed = await request(`/members/${target.publicId}/interactions/direct-message/check`, {
  method: 'POST',
  headers: bearer(requester.accessToken),
});
assert(directAllowed.response.status === 201, 'Allowed direct-message check failed', directAllowed);

const inviteAllowed = await request(`/members/${target.publicId}/interactions/group-invite/check`, {
  method: 'POST',
  headers: bearer(requester.accessToken),
});
assert(inviteAllowed.response.status === 201, 'Allowed group-invite check failed', inviteAllowed);

const selfBlock = await request(`/users/me/blocks/${requester.publicId}`, {
  method: 'POST',
  headers: bearer(requester.accessToken),
  body: JSON.stringify({ reason: 'self' }),
});
assert(selfBlock.response.status === 400, 'Self blocking was accepted', selfBlock);

const block = await request(`/users/me/blocks/${target.publicId}`, {
  method: 'POST',
  headers: bearer(requester.accessToken),
  body: JSON.stringify({ reason: 'اختبار الحظر' }),
});
assert(block.response.status === 201, 'Member block failed', block);
assert(block.body?.data?.blocked === true, 'Block response is incorrect', block.body);

const blockedList = await request('/users/me/blocks', {
  headers: bearer(requester.accessToken),
});
assert(blockedList.response.status === 200, 'Blocked-member list failed', blockedList);
assert(blockedList.body?.data?.some((item) => item.publicId === target.publicId), 'Blocked member is missing from list', blockedList.body);

const searchAfterBlock = await request(
  `/members/search?q=${encodeURIComponent(`Directory-${suffix}`)}`,
  { headers: bearer(requester.accessToken) },
);
assert(searchAfterBlock.response.status === 200, 'Search after block failed', searchAfterBlock);
assert(!searchAfterBlock.body?.data?.results?.some((item) => item.publicId === target.publicId), 'Blocked member remained discoverable', searchAfterBlock.body);

const requesterViewsBlocked = await request(`/members/${target.publicId}`, {
  headers: bearer(requester.accessToken),
});
assert(requesterViewsBlocked.response.status === 404, 'Blocker could still view blocked profile', requesterViewsBlocked);

const blockedViewsRequester = await request(`/members/${requester.publicId}`, {
  headers: bearer(target.accessToken),
});
assert(blockedViewsRequester.response.status === 404, 'Blocked member could still view blocker profile', blockedViewsRequester);

const blockedCapabilities = await request(`/members/${target.publicId}/capabilities`, {
  headers: bearer(requester.accessToken),
});
assert(blockedCapabilities.response.status === 200, 'Blocked capabilities lookup failed', blockedCapabilities);
assert(blockedCapabilities.body?.data?.relationshipBlocked === true, 'Blocked relationship was not reported', blockedCapabilities.body);
assert(blockedCapabilities.body?.data?.canDirectMessage === false, 'Blocked direct message remained enabled', blockedCapabilities.body);
assert(blockedCapabilities.body?.data?.canInviteToGroup === false, 'Blocked group invite remained enabled', blockedCapabilities.body);

const blockedDirect = await request(`/members/${target.publicId}/interactions/direct-message/check`, {
  method: 'POST',
  headers: bearer(requester.accessToken),
});
assert(blockedDirect.response.status === 403, 'Blocked direct message was authorized', blockedDirect);

const blockedInvite = await request(`/members/${target.publicId}/interactions/group-invite/check`, {
  method: 'POST',
  headers: bearer(requester.accessToken),
});
assert(blockedInvite.response.status === 403, 'Blocked group invite was authorized', blockedInvite);

const unblock = await request(`/users/me/blocks/${target.publicId}`, {
  method: 'DELETE',
  headers: bearer(requester.accessToken),
});
assert(unblock.response.status === 200, 'Member unblock failed', unblock);
assert(unblock.body?.data?.blocked === false, 'Unblock response is incorrect', unblock.body);

const targetRestrictsMessages = await request('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(target.accessToken),
  body: JSON.stringify({ allowDirectMessages: false, allowGroupInvites: true }),
});
assert(targetRestrictsMessages.response.status === 200, 'Interaction preference update failed', targetRestrictsMessages);

const preferenceCapabilities = await request(`/members/${target.publicId}/capabilities`, {
  headers: bearer(requester.accessToken),
});
assert(preferenceCapabilities.response.status === 200, 'Preference capabilities lookup failed', preferenceCapabilities);
assert(preferenceCapabilities.body?.data?.canDirectMessage === false, 'Disabled direct messages were ignored', preferenceCapabilities.body);
assert(preferenceCapabilities.body?.data?.canInviteToGroup === true, 'Enabled group invites were ignored', preferenceCapabilities.body);

const preferenceDirect = await request(`/members/${target.publicId}/interactions/direct-message/check`, {
  method: 'POST',
  headers: bearer(requester.accessToken),
});
assert(preferenceDirect.response.status === 403, 'Disabled direct messages were authorized', preferenceDirect);

const preferenceInvite = await request(`/members/${target.publicId}/interactions/group-invite/check`, {
  method: 'POST',
  headers: bearer(requester.accessToken),
});
assert(preferenceInvite.response.status === 201, 'Enabled group invite was rejected', preferenceInvite);

console.log('Al-Saad member search, blocking, and interaction restriction smoke test passed.');
