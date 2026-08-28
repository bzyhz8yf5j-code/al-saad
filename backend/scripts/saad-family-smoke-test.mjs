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

function auth(value) {
  return { authorization: `Bearer ${value}` };
}

async function register(label, suffix) {
  const result = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: `family-${label}-${suffix}@example.com`,
      password: 'Family-Test-Password-2026!',
      fullName: `عضو الأسرة ${label}`,
      gender: 'UNSPECIFIED',
      birthDate: '1991-01-01',
      countryCode: 'IQ',
      city: 'Baghdad',
    }),
  });
  assert(result.response.status === 201, `${label} registration failed`, result);
  const session = result.body?.data?.accessToken;
  const me = await request('/auth/me', { headers: auth(session) });
  assert(me.response.status === 200, `${label} identity failed`, me);
  return { session, publicId: me.body?.data?.publicId };
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const owner = await register('owner', suffix);
const member = await register('member', suffix);
const outsider = await register('outsider', suffix);

const created = await request('/families', {
  method: 'POST',
  headers: auth(owner.session),
  body: JSON.stringify({
    name: `أسرة السعد ${suffix}`,
    description: 'مساحة خاصة لورد الأسرة اليومي.',
  }),
});
assert(created.response.status === 201, 'Family creation failed', created);
const familyPublicId = created.body?.data?.publicId;
assert(/^fam_[0-9a-f]{16}$/i.test(familyPublicId), 'Family public id is invalid', created.body);
assert(created.body?.data?.myRole === 'OWNER', 'Family owner role is missing', created.body);
assert(created.body?.data?.members?.length === 1, 'New family should start with one member', created.body);

const outsiderDetail = await request(`/families/${familyPublicId}`, {
  headers: auth(outsider.session),
});
assert(outsiderDetail.response.status === 404, 'Private family leaked to outsider', outsiderDetail);

const invitation = await request(`/families/${familyPublicId}/invitations/${member.publicId}`, {
  method: 'POST',
  headers: auth(owner.session),
  body: JSON.stringify({}),
});
assert(invitation.response.status === 201, 'Family invitation failed', invitation);
const invitationPublicId = invitation.body?.data?.publicId;
assert(/^fin_[0-9a-f]{16}$/i.test(invitationPublicId), 'Family invitation public id is invalid', invitation.body);

const duplicateInvitation = await request(`/families/${familyPublicId}/invitations/${member.publicId}`, {
  method: 'POST',
  headers: auth(owner.session),
  body: JSON.stringify({}),
});
assert(duplicateInvitation.response.status === 201, 'Duplicate invitation request failed', duplicateInvitation);
assert(duplicateInvitation.body?.data?.duplicate === true, 'Duplicate family invitation was not coalesced', duplicateInvitation.body);

const invitations = await request('/families/invitations', { headers: auth(member.session) });
assert(invitations.response.status === 200, 'Family invitation listing failed', invitations);
assert(
  invitations.body?.data?.some((item) => item.publicId === invitationPublicId),
  'Pending family invitation is missing',
  invitations.body,
);

const accepted = await request(`/families/invitations/${invitationPublicId}/accept`, {
  method: 'POST',
  headers: auth(member.session),
  body: JSON.stringify({}),
});
assert(accepted.response.status === 201, 'Family invitation acceptance failed', accepted);
assert(accepted.body?.data?.accepted === true, 'Family invitation was not accepted', accepted.body);

const memberDetail = await request(`/families/${familyPublicId}`, {
  headers: auth(member.session),
});
assert(memberDetail.response.status === 200, 'Family member could not open family', memberDetail);
assert(memberDetail.body?.data?.members?.length === 2, 'Accepted family member is missing', memberDetail.body);

const setWird = await request(`/families/${familyPublicId}/wird/today`, {
  method: 'PATCH',
  headers: auth(owner.session),
  body: JSON.stringify({
    title: 'ورد الأسرة اليوم',
    body: 'قراءة سورة الملك مع أذكار المساء.',
  }),
});
assert(setWird.response.status === 200, 'Family shared wird setup failed', setWird);
const wirdPublicId = setWird.body?.data?.publicId;
assert(/^fwd_[0-9a-f]{16}$/i.test(wirdPublicId), 'Family wird public id is invalid', setWird.body);

const beforeComplete = await request(`/families/${familyPublicId}`, {
  headers: auth(member.session),
});
assert(beforeComplete.body?.data?.todayWird?.publicId === wirdPublicId, 'Family shared wird is missing', beforeComplete.body);
assert(beforeComplete.body?.data?.todayWird?.completedByViewer === false, 'Family wird started completed', beforeComplete.body);

const complete = await request(`/families/${familyPublicId}/wird/${wirdPublicId}/complete`, {
  method: 'POST',
  headers: auth(member.session),
  body: JSON.stringify({}),
});
assert(complete.response.status === 201, 'Family wird completion failed', complete);
assert(complete.body?.data?.completionCount === 1, 'Family wird completion count is incorrect', complete.body);

const repeatComplete = await request(`/families/${familyPublicId}/wird/${wirdPublicId}/complete`, {
  method: 'POST',
  headers: auth(member.session),
  body: JSON.stringify({}),
});
assert(repeatComplete.response.status === 201, 'Repeated family wird completion failed', repeatComplete);
assert(
  repeatComplete.body?.data?.duplicate === true && repeatComplete.body?.data?.completionCount === 1,
  'Family wird completion was not idempotent',
  repeatComplete.body,
);

const memberReminder = await request(`/families/${familyPublicId}/reminder`, {
  method: 'PATCH',
  headers: auth(member.session),
  body: JSON.stringify({ enabled: true, time: '20:30' }),
});
assert(memberReminder.response.status === 403, 'Ordinary family member changed family reminder', memberReminder);

const reminder = await request(`/families/${familyPublicId}/reminder`, {
  method: 'PATCH',
  headers: auth(owner.session),
  body: JSON.stringify({ enabled: true, time: '20:30' }),
});
assert(reminder.response.status === 200, 'Family reminder setup failed', reminder);
assert(
  reminder.body?.data?.reminderEnabled === true && reminder.body?.data?.reminderTime === '20:30',
  'Family reminder was not persisted',
  reminder.body,
);

const finalDetail = await request(`/families/${familyPublicId}`, {
  headers: auth(owner.session),
});
assert(finalDetail.response.status === 200, 'Final family detail failed', finalDetail);
assert(finalDetail.body?.data?.todayWird?.completionCount === 1, 'Family progress was not shared', finalDetail.body);
assert(
  finalDetail.body?.data?.members?.some((item) => item.publicId === member.publicId && item.completedToday === true),
  'Member daily completion is missing from family progress',
  finalDetail.body,
);

console.log('Al-Saad Family privacy, invitations, shared wird, progress, and reminder smoke test passed.');
