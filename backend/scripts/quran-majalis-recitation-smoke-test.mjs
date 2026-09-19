import { randomUUID } from 'node:crypto';

const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';

function assert(condition, message, context) {
  if (condition) return;
  console.error(message);
  if (context !== undefined) console.error(context);
  process.exit(1);
}

async function request(path, options = {}) {
  const isForm = options.body instanceof FormData;
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(isForm ? {} : { 'content-type': 'application/json' }),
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

async function register(label, suffix, gender) {
  const registration = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: `majalis-${label}-${suffix}@example.com`,
      password: `Saad-${suffix}-${label}-Secure!`,
      fullName: `عضو المجالس ${label}`,
      gender,
      birthDate: '1991-01-01',
      countryCode: 'IQ',
      city: 'Baghdad',
    }),
  });
  assert(registration.response.status === 201, `${label} registration failed`, registration);
  const accessToken = registration.body?.data?.accessToken;
  assert(accessToken, `${label} access token missing`, registration.body);
  const me = await request('/auth/me', { headers: bearer(accessToken) });
  assert(me.response.status === 200, `${label} identity failed`, me);
  return {
    accessToken,
    publicId: me.body?.data?.publicId,
  };
}

function councilPayload(suffix, overrides = {}) {
  return {
    name: `مجلس حفظ السعد ${suffix}`,
    description: 'مجلس قرآن آمن لاختبار التسميع والإشراف.',
    kind: 'QURAN_MEMORIZATION',
    audience: 'MEN',
    joinMode: 'OPEN',
    capacity: 12,
    scheduleLabel: 'الجمعة بعد المغرب',
    ...overrides,
  };
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const owner = await register('owner', suffix, 'MALE');
const member = await register('member', suffix, 'MALE');
const outsider = await register('outsider', suffix, 'MALE');
const woman = await register('woman', suffix, 'FEMALE');

const create = await request('/groups', {
  method: 'POST',
  headers: bearer(owner.accessToken),
  body: JSON.stringify(councilPayload(suffix)),
});
assert(create.response.status === 201, 'Open Quran council creation failed', create);
const groupPublicId = create.body?.data?.publicId;
assert(groupPublicId, 'Council public id missing', create.body);
assert(
  create.body?.data?.kind === 'QURAN_MEMORIZATION' &&
    create.body?.data?.audience === 'MEN' &&
    create.body?.data?.joinMode === 'OPEN',
  'Council specialization was not persisted',
  create.body,
);

const womanDiscovery = await request('/groups/discover', {
  headers: bearer(woman.accessToken),
});
assert(womanDiscovery.response.status === 200, 'Women discovery request failed', womanDiscovery);
assert(
  !womanDiscovery.body?.data?.some((group) => group.publicId === groupPublicId),
  'Men council leaked into women discovery',
  womanDiscovery.body,
);

const womanJoin = await request(`/groups/${groupPublicId}/join`, {
  method: 'POST',
  headers: bearer(woman.accessToken),
});
assert(womanJoin.response.status === 403, 'Cross-audience council join was accepted', womanJoin);

const mixedCouncil = await request('/groups', {
  method: 'POST',
  headers: bearer(owner.accessToken),
  body: JSON.stringify(
    councilPayload(`mixed-${suffix}`, {
      name: `مجلس مختلط ${suffix}`,
      audience: 'MIXED',
      joinMode: 'OPEN',
    }),
  ),
});
assert(
  mixedCouncil.response.status === 201 &&
    mixedCouncil.body?.data?.audience === 'MIXED',
  'Mixed Quran council creation failed',
  mixedCouncil,
);
const mixedGroupPublicId = mixedCouncil.body?.data?.publicId;

const womanMixedDiscovery = await request('/groups/discover', {
  headers: bearer(woman.accessToken),
});
assert(
  womanMixedDiscovery.response.status === 200 &&
    womanMixedDiscovery.body?.data?.some(
      (group) => group.publicId === mixedGroupPublicId,
    ),
  'Mixed council was not discoverable by a woman',
  womanMixedDiscovery.body,
);

const womanMixedJoin = await request(`/groups/${mixedGroupPublicId}/join`, {
  method: 'POST',
  headers: bearer(woman.accessToken),
});
assert(
  womanMixedJoin.response.status === 201 &&
    womanMixedJoin.body?.data?.joined === true,
  'Woman could not join a mixed council',
  womanMixedJoin,
);

const discovery = await request('/groups/discover', {
  headers: bearer(member.accessToken),
});
assert(discovery.response.status === 200, 'Open council discovery failed', discovery);
assert(
  discovery.body?.data?.some((group) => group.publicId === groupPublicId),
  'Matching open council missing from discovery',
  discovery.body,
);

const join = await request(`/groups/${groupPublicId}/join`, {
  method: 'POST',
  headers: bearer(member.accessToken),
});
assert(join.response.status === 201, 'Open council join failed', join);
assert(join.body?.data?.joined === true, 'Open council join response incorrect', join.body);

const privateCouncil = await request('/groups', {
  method: 'POST',
  headers: bearer(owner.accessToken),
  body: JSON.stringify(
    councilPayload(`private-${suffix}`, {
      name: `مجلس تفسير خاص ${suffix}`,
      kind: 'QURAN_TAFSIR',
      joinMode: 'INVITE_ONLY',
    }),
  ),
});
assert(privateCouncil.response.status === 201, 'Private Quran council creation failed', privateCouncil);

const outsiderDiscovery = await request('/groups/discover', {
  headers: bearer(outsider.accessToken),
});
assert(
  !outsiderDiscovery.body?.data?.some(
    (group) => group.publicId === privateCouncil.body?.data?.publicId,
  ),
  'Invite-only council appeared in public discovery',
  outsiderDiscovery.body,
);

const invalidForm = new FormData();
invalidForm.set('title', 'تسميع غير صالح');
invalidForm.set(
  'audio',
  new Blob([Buffer.from('not-real-audio')], { type: 'audio/mpeg' }),
  'invalid.mp3',
);
const invalidAudio = await request(`/groups/${groupPublicId}/recitations`, {
  method: 'POST',
  headers: bearer(member.accessToken),
  body: invalidForm,
});
assert(invalidAudio.response.status === 415, 'Forged audio content was accepted', invalidAudio);

const form = new FormData();
form.set('title', 'سورة الفاتحة');
form.set('surahNumber', '1');
form.set('fromAyah', '1');
form.set('toAyah', '7');
form.set(
  'audio',
  new Blob([Buffer.concat([Buffer.from('OggS'), Buffer.alloc(128)])], {
    type: 'audio/ogg',
  }),
  'alfatiha.ogg',
);
const submit = await request(`/groups/${groupPublicId}/recitations`, {
  method: 'POST',
  headers: bearer(member.accessToken),
  body: form,
});
assert(submit.response.status === 201, 'Council recitation submission failed', submit);
const recitationPublicId = submit.body?.data?.publicId;
assert(recitationPublicId, 'Recitation public id missing', submit.body);
assert(submit.body?.data?.status === 'SUBMITTED', 'Recitation did not start submitted', submit.body);

const outsiderAudio = await fetch(
  `${baseUrl}/groups/${groupPublicId}/recitations/${recitationPublicId}/audio`,
  { headers: bearer(outsider.accessToken) },
);
assert(outsiderAudio.status === 404, 'Recitation audio leaked to a non-member', {
  status: outsiderAudio.status,
});

const memberAudio = await fetch(
  `${baseUrl}/groups/${groupPublicId}/recitations/${recitationPublicId}/audio`,
  { headers: bearer(member.accessToken) },
);
assert(memberAudio.status === 200, 'Council member could not read recitation audio', {
  status: memberAudio.status,
});
assert(
  memberAudio.headers.get('content-type')?.startsWith('audio/ogg'),
  'Recitation audio content type is incorrect',
  Object.fromEntries(memberAudio.headers),
);

const memberReview = await request(
  `/groups/${groupPublicId}/recitations/${recitationPublicId}`,
  {
    method: 'PATCH',
    headers: bearer(member.accessToken),
    body: JSON.stringify({ status: 'APPROVED', reviewNote: 'لا يجوز للعضو' }),
  },
);
assert(memberReview.response.status === 403, 'Ordinary member reviewed recitation', memberReview);

const promote = await request(
  `/groups/${groupPublicId}/members/${member.publicId}`,
  {
    method: 'PATCH',
    headers: bearer(owner.accessToken),
    body: JSON.stringify({ role: 'MODERATOR' }),
  },
);
assert(promote.response.status === 200, 'Council supervisor appointment failed', promote);
assert(promote.body?.data?.role === 'MODERATOR', 'Supervisor role was not persisted', promote.body);

const supervisorReview = await request(
  `/groups/${groupPublicId}/recitations/${recitationPublicId}`,
  {
    method: 'PATCH',
    headers: bearer(member.accessToken),
    body: JSON.stringify({
      status: 'APPROVED',
      reviewNote: 'تلاوة طيبة، بارك الله فيك.',
    }),
  },
);
assert(supervisorReview.response.status === 200, 'Appointed supervisor review failed', supervisorReview);
assert(supervisorReview.body?.data?.status === 'APPROVED', 'Review status not persisted', supervisorReview.body);

const recitations = await request(`/groups/${groupPublicId}/recitations`, {
  headers: bearer(member.accessToken),
});
assert(recitations.response.status === 200, 'Recitation listing failed', recitations);
assert(
  recitations.body?.data?.some(
    (item) =>
      item.publicId === recitationPublicId &&
      item.status === 'APPROVED' &&
      item.supervisor?.publicId === member.publicId,
  ),
  'Reviewed recitation is missing from council history',
  recitations.body,
);

console.log('Al-Saad Quran councils and supervised recitation smoke test passed.');
