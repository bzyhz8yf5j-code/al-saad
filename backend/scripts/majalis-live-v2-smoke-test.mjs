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
      email: `majalis-v2-${label}-${suffix}@example.com`,
      password: `Saad-${suffix}-${label}-Secure!`,
      fullName: `مجلس ${label}`,
      gender: 'MALE',
      birthDate: '1991-01-01',
      countryCode: 'IQ',
      city: 'Ramadi',
    }),
  });
  assert(
    registration.response.status === 201,
    `${label} registration failed`,
    registration,
  );
  const accessToken = registration.body?.data?.accessToken;
  assert(accessToken, `${label} access token is missing`, registration.body);

  const me = await request('/auth/me', { headers: bearer(accessToken) });
  assert(me.response.status === 200, `${label} identity lookup failed`, me);
  const publicId = me.body?.data?.publicId;
  assert(publicId, `${label} public id is missing`, me.body);
  return { accessToken, publicId };
}

async function inviteAndAccept(groupPublicId, owner, member) {
  const invitation = await request(
    `/groups/${groupPublicId}/invitations/${member.publicId}`,
    {
      method: 'POST',
      headers: bearer(owner.accessToken),
      body: JSON.stringify({ message: 'دعوة لاختبار المجلس الصوتي V2' }),
    },
  );
  assert(
    invitation.response.status === 201,
    'Majalis V2 group invitation failed',
    invitation,
  );
  const invitationId = invitation.body?.data?.publicId;
  assert(invitationId, 'Majalis V2 invitation id is missing', invitation.body);

  const accepted = await request(`/group-invitations/${invitationId}/accept`, {
    method: 'POST',
    headers: bearer(member.accessToken),
  });
  assert(
    accepted.response.status === 201 && accepted.body?.data?.accepted === true,
    'Majalis V2 invitation acceptance failed',
    accepted,
  );
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const host = await register('host', suffix);
const listener = await register('listener', suffix);
const moderator = await register('moderator', suffix);

const createGroup = await request('/groups', {
  method: 'POST',
  headers: bearer(host.accessToken),
  body: JSON.stringify({
    name: `مجلس صوتي V2 ${suffix}`,
    description: 'اختبار صلاحيات المجلس الصوتي V2.',
    kind: 'QURAN_MEMORIZATION',
    audience: 'MEN',
    joinMode: 'INVITE_ONLY',
    capacity: 30,
  }),
});
assert(createGroup.response.status === 201, 'Majalis V2 group creation failed', createGroup);
const groupPublicId = createGroup.body?.data?.publicId;
assert(groupPublicId, 'Majalis V2 group public id is missing', createGroup.body);

await inviteAndAccept(groupPublicId, host, listener);
await inviteAndAccept(groupPublicId, host, moderator);

const start = await request(`/groups/${groupPublicId}/live-session/v2/start`, {
  method: 'POST',
  headers: bearer(host.accessToken),
});
assert(start.response.status === 201, 'Majalis V2 start failed', start);
assert(start.body?.data?.selfRole === 'HOST', 'Starter was not assigned HOST role', start.body);
assert(start.body?.data?.joined === true, 'Host was not joined automatically', start.body);

const hostCannotLeave = await request(`/groups/${groupPublicId}/live-session/v2/leave`, {
  method: 'POST',
  headers: bearer(host.accessToken),
});
assert(
  hostCannotLeave.response.status === 400,
  'Host left without transferring hosting or archiving',
  hostCannotLeave,
);

const joinListener = await request(`/groups/${groupPublicId}/live-session/v2/join`, {
  method: 'POST',
  headers: bearer(listener.accessToken),
});
assert(joinListener.response.status === 201, 'Listener join failed', joinListener);
assert(
  joinListener.body?.data?.selfRole === 'LISTENER',
  'Regular member did not join as LISTENER',
  joinListener.body,
);

const joinModeratorCandidate = await request(`/groups/${groupPublicId}/live-session/v2/join`, {
  method: 'POST',
  headers: bearer(moderator.accessToken),
});
assert(
  joinModeratorCandidate.response.status === 201,
  'Second listener join failed',
  joinModeratorCandidate,
);
assert(
  joinModeratorCandidate.body?.data?.selfRole === 'LISTENER',
  'Second regular member did not join as LISTENER',
  joinModeratorCandidate.body,
);

const transport = await request(`/groups/${groupPublicId}/live-session/v2/transport`, {
  headers: bearer(listener.accessToken),
});
assert(transport.response.status === 200, 'Majalis V2 transport lookup failed', transport);
assert(
  ['MESH', 'SFU'].includes(transport.body?.data?.mode),
  'Majalis V2 transport mode is invalid',
  transport.body,
);

if (transport.body?.data?.mode === 'MESH') {
  const disabledSfuCredentials = await request(
    `/groups/${groupPublicId}/live-session/v2/sfu-credentials`,
    {
      method: 'POST',
      headers: bearer(listener.accessToken),
    },
  );
  assert(
    disabledSfuCredentials.response.status === 503,
    'SFU credentials were issued while the provider was inactive',
    disabledSfuCredentials,
  );
}

const listenerMicDenied = await request(`/groups/${groupPublicId}/live-session/v2/mic`, {
  method: 'PATCH',
  headers: bearer(listener.accessToken),
  body: JSON.stringify({ enabled: true }),
});
assert(
  listenerMicDenied.response.status === 403,
  'Listener opened the microphone without promotion',
  listenerMicDenied,
);

const listenerOfferDenied = await request(`/groups/${groupPublicId}/live-session/v2/signals`, {
  method: 'POST',
  headers: bearer(listener.accessToken),
  body: JSON.stringify({
    targetMemberPublicId: host.publicId,
    kind: 'OFFER',
    payload: { type: 'offer', sdp: 'unauthorized-smoke-offer' },
  }),
});
assert(
  listenerOfferDenied.response.status === 403,
  'Listener published an audio offer without speaking permission',
  listenerOfferDenied,
);

const raiseHand = await request(`/groups/${groupPublicId}/live-session/v2/raise-hand`, {
  method: 'POST',
  headers: bearer(listener.accessToken),
});
assert(
  raiseHand.response.status === 201 && raiseHand.body?.data?.raised === true,
  'Listener hand raise failed',
  raiseHand,
);

const queuedState = await request(`/groups/${groupPublicId}/live-session/v2`, {
  headers: bearer(host.accessToken),
});
assert(queuedState.response.status === 200, 'Majalis V2 state lookup failed', queuedState);
const queuedListener = queuedState.body?.data?.participants?.find(
  (participant) => participant.publicId === listener.publicId,
);
assert(
  queuedListener?.queuePosition === 1,
  'Raised listener was not placed first in the speaking queue',
  queuedState.body,
);

const dismissHand = await request(
  `/groups/${groupPublicId}/live-session/v2/participants/${listener.publicId}/dismiss-hand`,
  {
    method: 'POST',
    headers: bearer(host.accessToken),
  },
);
assert(
  dismissHand.response.status === 201 &&
    dismissHand.body?.data?.dismissed === true &&
    dismissHand.body?.data?.raised === false,
  'Host failed to dismiss speaking request',
  dismissHand,
);

const stateAfterDismiss = await request(
  `/groups/${groupPublicId}/live-session/v2`,
  { headers: bearer(host.accessToken) },
);
const dismissedListener = stateAfterDismiss.body?.data?.participants?.find(
  (participant) => participant.publicId === listener.publicId,
);
assert(
  stateAfterDismiss.response.status === 200 &&
    dismissedListener?.queuePosition === null,
  'Dismissed speaking request remained in queue',
  stateAfterDismiss.body,
);

const raiseHandAgain = await request(
  `/groups/${groupPublicId}/live-session/v2/raise-hand`,
  {
    method: 'POST',
    headers: bearer(listener.accessToken),
  },
);
assert(
  raiseHandAgain.response.status === 201 &&
    raiseHandAgain.body?.data?.raised === true,
  'Listener could not raise hand again after dismissal',
  raiseHandAgain,
);

const listenerCannotPromote = await request(
  `/groups/${groupPublicId}/live-session/v2/participants/${moderator.publicId}/role`,
  {
    method: 'PATCH',
    headers: bearer(listener.accessToken),
    body: JSON.stringify({ role: 'SPEAKER' }),
  },
);
assert(
  listenerCannotPromote.response.status === 403,
  'Listener changed another participant role',
  listenerCannotPromote,
);

const promoteSpeaker = await request(
  `/groups/${groupPublicId}/live-session/v2/participants/${listener.publicId}/role`,
  {
    method: 'PATCH',
    headers: bearer(host.accessToken),
    body: JSON.stringify({ role: 'SPEAKER' }),
  },
);
assert(
  promoteSpeaker.response.status === 200 && promoteSpeaker.body?.data?.role === 'SPEAKER',
  'Host failed to promote listener to speaker',
  promoteSpeaker,
);

const speakerMic = await request(`/groups/${groupPublicId}/live-session/v2/mic`, {
  method: 'PATCH',
  headers: bearer(listener.accessToken),
  body: JSON.stringify({ enabled: true }),
});
assert(
  speakerMic.response.status === 200 && speakerMic.body?.data?.enabled === true,
  'Promoted speaker could not open microphone',
  speakerMic,
);

const forceMute = await request(
  `/groups/${groupPublicId}/live-session/v2/participants/${listener.publicId}/mute`,
  {
    method: 'POST',
    headers: bearer(host.accessToken),
  },
);
assert(
  forceMute.response.status === 201 && forceMute.body?.data?.muted === true,
  'Host force mute failed',
  forceMute,
);

const forcedMutedMicDenied = await request(`/groups/${groupPublicId}/live-session/v2/mic`, {
  method: 'PATCH',
  headers: bearer(listener.accessToken),
  body: JSON.stringify({ enabled: true }),
});
assert(
  forcedMutedMicDenied.response.status === 403,
  'Force-muted participant reopened microphone',
  forcedMutedMicDenied,
);

// A self-mute or leaving and rejoining must not clear the supervisor's mute.
const selfMute = await request(`/groups/${groupPublicId}/live-session/v2/mic`, {
  method: 'PATCH',
  headers: bearer(listener.accessToken),
  body: JSON.stringify({ enabled: false }),
});
assert(selfMute.response.status === 200, 'Forced-muted participant could not self-mute safely', selfMute);
const legacyOfferWhileMuted = await request(`/groups/${groupPublicId}/live-session/signals`, {
  method: 'POST',
  headers: bearer(listener.accessToken),
  body: JSON.stringify({
    targetMemberPublicId: host.publicId,
    kind: 'OFFER',
    payload: { type: 'offer', sdp: 'unauthorized-smoke-offer' },
  }),
});
assert(legacyOfferWhileMuted.response.status === 403, 'Forced mute bypassed via legacy offer', legacyOfferWhileMuted);
const leaveWhileMuted = await request(`/groups/${groupPublicId}/live-session/v2/leave`, {
  method: 'POST',
  headers: bearer(listener.accessToken),
});
assert(leaveWhileMuted.response.status === 201, 'Forced-muted speaker could not leave', leaveWhileMuted);
const rejoinWhileMuted = await request(`/groups/${groupPublicId}/live-session/v2/join`, {
  method: 'POST',
  headers: bearer(listener.accessToken),
});
assert(rejoinWhileMuted.response.status === 201, 'Forced-muted speaker could not rejoin', rejoinWhileMuted);
const reopenWhileMuted = await request(`/groups/${groupPublicId}/live-session/v2/mic`, {
  method: 'PATCH',
  headers: bearer(listener.accessToken),
  body: JSON.stringify({ enabled: true }),
});
assert(reopenWhileMuted.response.status === 403, 'Forced mute bypassed by self-mute or rejoin', reopenWhileMuted);

const releaseMute = await request(
  `/groups/${groupPublicId}/live-session/v2/participants/${listener.publicId}/unmute`,
  {
    method: 'POST',
    headers: bearer(host.accessToken),
  },
);
assert(
  releaseMute.response.status === 201 &&
    releaseMute.body?.data?.released === true &&
    releaseMute.body?.data?.muted === false,
  'Host failed to release forced mute',
  releaseMute,
);

const reopenedAfterRelease = await request(
  `/groups/${groupPublicId}/live-session/v2/mic`,
  {
    method: 'PATCH',
    headers: bearer(listener.accessToken),
    body: JSON.stringify({ enabled: true }),
  },
);
assert(
  reopenedAfterRelease.response.status === 200 &&
    reopenedAfterRelease.body?.data?.enabled === true,
  'Speaker could not reopen microphone after forced mute was released',
  reopenedAfterRelease,
);

const demoteListener = await request(
  `/groups/${groupPublicId}/live-session/v2/participants/${listener.publicId}/role`,
  {
    method: 'PATCH',
    headers: bearer(host.accessToken),
    body: JSON.stringify({ role: 'LISTENER' }),
  },
);
assert(
  demoteListener.response.status === 200 && demoteListener.body?.data?.role === 'LISTENER',
  'Host failed to demote speaker',
  demoteListener,
);

const addModerator = await request(
  `/groups/${groupPublicId}/live-session/v2/participants/${moderator.publicId}/role`,
  {
    method: 'PATCH',
    headers: bearer(host.accessToken),
    body: JSON.stringify({ role: 'MODERATOR' }),
  },
);
assert(
  addModerator.response.status === 200 && addModerator.body?.data?.role === 'MODERATOR',
  'Host failed to assign an additional moderator',
  addModerator,
);

const moderatorPromotes = await request(
  `/groups/${groupPublicId}/live-session/v2/participants/${listener.publicId}/role`,
  {
    method: 'PATCH',
    headers: bearer(moderator.accessToken),
    body: JSON.stringify({ role: 'SPEAKER' }),
  },
);
assert(
  moderatorPromotes.response.status === 200 && moderatorPromotes.body?.data?.role === 'SPEAKER',
  'Additional moderator could not promote a speaker',
  moderatorPromotes,
);

const moderatorCannotTransferHost = await request(
  `/groups/${groupPublicId}/live-session/v2/transfer-host/${moderator.publicId}`,
  {
    method: 'POST',
    headers: bearer(moderator.accessToken),
  },
);
assert(
  moderatorCannotTransferHost.response.status === 403,
  'Moderator transferred hosting without host permission',
  moderatorCannotTransferHost,
);

const transferHost = await request(
  `/groups/${groupPublicId}/live-session/v2/transfer-host/${moderator.publicId}`,
  {
    method: 'POST',
    headers: bearer(host.accessToken),
  },
);
assert(
  transferHost.response.status === 201 &&
    transferHost.body?.data?.hostMemberPublicId === moderator.publicId,
  'Host transfer failed',
  transferHost,
);

const transferredState = await request(`/groups/${groupPublicId}/live-session/v2`, {
  headers: bearer(host.accessToken),
});
assert(transferredState.response.status === 200, 'Transferred state lookup failed', transferredState);
assert(
  transferredState.body?.data?.hostMemberPublicId === moderator.publicId,
  'New host was not persisted in session state',
  transferredState.body,
);
const oldHostParticipant = transferredState.body?.data?.participants?.find(
  (participant) => participant.publicId === host.publicId,
);
assert(
  oldHostParticipant?.role === 'MODERATOR',
  'Previous host was not demoted to moderator after transfer',
  transferredState.body,
);

const oldHostLeave = await request(`/groups/${groupPublicId}/live-session/v2/leave`, {
  method: 'POST',
  headers: bearer(host.accessToken),
});
assert(
  oldHostLeave.response.status === 201 && oldHostLeave.body?.data?.left === true,
  'Previous host could not leave after transfer',
  oldHostLeave,
);

const kickSpeaker = await request(
  `/groups/${groupPublicId}/live-session/v2/participants/${listener.publicId}/kick`,
  {
    method: 'POST',
    headers: bearer(moderator.accessToken),
    body: JSON.stringify({ reason: 'smoke kick' }),
  },
);
assert(
  kickSpeaker.response.status === 201 && kickSpeaker.body?.data?.kicked === true,
  'New host could not kick participant',
  kickSpeaker,
);

const rejoinAfterKick = await request(`/groups/${groupPublicId}/live-session/v2/join`, {
  method: 'POST',
  headers: bearer(listener.accessToken),
});
assert(
  rejoinAfterKick.response.status === 201,
  'Kicked participant could not rejoin the same session',
  rejoinAfterKick,
);

const banListener = await request(
  `/groups/${groupPublicId}/live-session/v2/participants/${listener.publicId}/ban`,
  {
    method: 'POST',
    headers: bearer(moderator.accessToken),
    body: JSON.stringify({ reason: 'smoke session ban' }),
  },
);
assert(
  banListener.response.status === 201 && banListener.body?.data?.banned === true,
  'New host could not ban participant from session',
  banListener,
);

const bannedRejoin = await request(`/groups/${groupPublicId}/live-session/v2/join`, {
  method: 'POST',
  headers: bearer(listener.accessToken),
});
assert(
  bannedRejoin.response.status === 403,
  'Session-banned participant rejoined the live session',
  bannedRejoin,
);

// The older endpoint shares the same participant table and must not bypass a V2 ban.
const bannedLegacyRejoin = await request(`/groups/${groupPublicId}/live-session/join`, {
  method: 'POST',
  headers: bearer(listener.accessToken),
});
assert(
  bannedLegacyRejoin.response.status === 403,
  'Session-banned participant bypassed moderation via legacy join',
  bannedLegacyRejoin,
);
const bannedLegacySignals = await request(`/groups/${groupPublicId}/live-session/signals`, {
  headers: bearer(listener.accessToken),
});
assert(
  bannedLegacySignals.response.status === 403,
  'Session-banned participant accessed legacy signals',
  bannedLegacySignals,
);

const archive = await request(`/groups/${groupPublicId}/live-session/v2/archive`, {
  method: 'POST',
  headers: bearer(moderator.accessToken),
  body: JSON.stringify({ reason: 'Majalis V2 smoke complete' }),
});
assert(
  archive.response.status === 201 && archive.body?.data?.archived === true,
  'New host failed to archive session',
  archive,
);

const archivedState = await request(`/groups/${groupPublicId}/live-session/v2`, {
  headers: bearer(moderator.accessToken),
});
assert(archivedState.response.status === 200, 'Archived state lookup failed', archivedState);
assert(
  archivedState.body?.data === null,
  'Archived session still appeared as live',
  archivedState.body,
);

console.log('Al-Saad Majalis live V2 roles, queue, moderation, host transfer, and archive smoke test passed.');
