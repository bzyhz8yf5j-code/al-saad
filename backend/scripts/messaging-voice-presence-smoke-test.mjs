import { randomUUID } from 'node:crypto';

const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';

function assert(condition, message, context) {
  if (condition) return;
  console.error(message);
  if (context !== undefined) console.error(context);
  process.exit(1);
}

async function jsonRequest(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'content-type': 'application/json' }),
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

async function rawRequest(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const buffer = Buffer.from(await response.arrayBuffer());
  return { response, buffer };
}

function bearer(token) {
  return { authorization: `Bearer ${token}` };
}

async function register(label, suffix) {
  const registration = await jsonRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: `message-${label}-${suffix}@example.com`,
      username: `msg${label}${suffix}`.slice(0, 30),
      password: `Saad-${suffix}-${label}-Secure!`,
      fullName: `اختبار الرسائل ${label}`,
      gender: 'MALE',
      birthDate: '1991-01-01',
      countryCode: 'IQ',
      city: 'Baghdad',
    }),
  });
  assert(
    registration.response.status === 201,
    `${label} registration failed`,
    registration.body?.error?.message ?? registration,
  );
  const accessToken = registration.body?.data?.accessToken;
  assert(accessToken, `${label} access token is missing`, registration.body);

  const me = await jsonRequest('/auth/me', { headers: bearer(accessToken) });
  assert(me.response.status === 200, `${label} identity lookup failed`, me);
  const publicId = me.body?.data?.publicId;
  assert(publicId, `${label} public id is missing`, me.body);
  return { accessToken, publicId };
}

function tinyWebmBlob() {
  // The media gate deliberately validates the declared container signature.
  // This is a tiny deterministic WebM-shaped fixture, not user audio.
  return new Blob(
    [Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01])],
    { type: 'audio/webm' },
  );
}

function voiceForm(durationMs, valid = true) {
  const form = new FormData();
  form.append('durationMs', String(durationMs));
  form.append(
    'audio',
    valid ? tinyWebmBlob() : new Blob(['not-webm'], { type: 'audio/webm' }),
    valid ? 'voice.webm' : 'invalid.webm',
  );
  return form;
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 8);
const alice = await register('alice', suffix);
const bob = await register('bob', suffix);
const outsider = await register('outsider', suffix);

const openConversation = await jsonRequest(`/conversations/direct/${bob.publicId}`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
});
assert(openConversation.response.status === 201, 'Direct conversation creation failed', openConversation);
const conversationPublicId = openConversation.body?.data?.publicId;
assert(/^conv_[0-9a-f]{15}$/i.test(conversationPublicId ?? ''), 'Conversation public id is invalid', openConversation.body);

const heartbeat = await jsonRequest('/conversations/presence/heartbeat', {
  method: 'PATCH',
  headers: bearer(bob.accessToken),
});
assert(heartbeat.response.status === 200, 'Presence heartbeat failed', heartbeat);
assert(heartbeat.body?.data?.online === true, 'Heartbeat did not report online state', heartbeat.body);

const visiblePresence = await jsonRequest(`/conversations/${conversationPublicId}/presence`, {
  headers: bearer(alice.accessToken),
});
assert(visiblePresence.response.status === 200, 'Presence lookup failed', visiblePresence);
assert(visiblePresence.body?.data?.publicId === bob.publicId, 'Presence returned the wrong member', visiblePresence.body);
assert(visiblePresence.body?.data?.isOnline === true, 'Fresh heartbeat is not visible as online', visiblePresence.body);
assert(visiblePresence.body?.data?.lastSeenAt, 'Visible last-seen timestamp is missing', visiblePresence.body);

const hidePresence = await jsonRequest('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(bob.accessToken),
  body: JSON.stringify({ showOnlineStatus: false }),
});
assert(hidePresence.response.status === 200, 'Hiding online status failed', hidePresence);

const hiddenPresence = await jsonRequest(`/conversations/${conversationPublicId}/presence`, {
  headers: bearer(alice.accessToken),
});
assert(hiddenPresence.response.status === 200, 'Hidden presence lookup failed', hiddenPresence);
assert(hiddenPresence.body?.data?.isOnline === false, 'Hidden online status leaked', hiddenPresence.body);
assert(hiddenPresence.body?.data?.lastSeenAt === null, 'Hidden last-seen timestamp leaked', hiddenPresence.body);

const restorePresence = await jsonRequest('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(bob.accessToken),
  body: JSON.stringify({ showOnlineStatus: true }),
});
assert(restorePresence.response.status === 200, 'Restoring online status failed', restorePresence);

const invalidVoice = await jsonRequest(`/conversations/${conversationPublicId}/voice`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: voiceForm(900, false),
});
assert(invalidVoice.response.status === 415, 'Invalid voice container was accepted', invalidVoice);

const voice = await jsonRequest(`/conversations/${conversationPublicId}/voice`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: voiceForm(12_345),
});
assert(voice.response.status === 201, 'Voice message send failed', voice);
const voiceMessage = voice.body?.data;
assert(/^msg_[0-9a-f]{16}$/i.test(voiceMessage?.publicId ?? ''), 'Voice message public id is invalid', voice.body);
assert(voiceMessage?.kind === 'VOICE', 'Voice message kind is incorrect', voice.body);
assert(voiceMessage?.audioDurationMs === 12_345, 'Voice duration was not preserved', voice.body);
assert(typeof voiceMessage?.audioUrl === 'string' && voiceMessage.audioUrl.includes(voiceMessage.publicId), 'Voice audio URL is missing', voice.body);

const bobHistory = await jsonRequest(`/conversations/${conversationPublicId}/messages`, {
  headers: bearer(bob.accessToken),
});
assert(bobHistory.response.status === 200, 'Recipient message history failed', bobHistory);
const persistedVoice = bobHistory.body?.data?.messages?.find(
  (item) => item.publicId === voiceMessage.publicId,
);
assert(persistedVoice?.kind === 'VOICE', 'Recipient history lost voice kind', persistedVoice);
assert(persistedVoice?.sentByMe === false, 'Recipient history has wrong sender flag', persistedVoice);
assert(persistedVoice?.audioDurationMs === 12_345, 'Recipient history lost voice duration', persistedVoice);
assert(typeof persistedVoice?.audioUrl === 'string', 'Recipient history has no protected audio URL', persistedVoice);

const audio = await rawRequest(
  `/conversations/${conversationPublicId}/messages/${voiceMessage.publicId}/audio`,
  { headers: bearer(bob.accessToken) },
);
assert(audio.response.status === 200, 'Conversation participant could not read voice audio', audio.response.status);
assert((audio.response.headers.get('content-type') ?? '').startsWith('audio/webm'), 'Voice response has wrong content type', Object.fromEntries(audio.response.headers));
assert(audio.buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])), 'Voice response bytes do not match the stored WebM fixture');
assert((audio.response.headers.get('cache-control') ?? '').includes('no-store'), 'Voice response is missing private no-store cache policy', Object.fromEntries(audio.response.headers));

const outsiderAudio = await rawRequest(
  `/conversations/${conversationPublicId}/messages/${voiceMessage.publicId}/audio`,
  { headers: bearer(outsider.accessToken) },
);
assert(outsiderAudio.response.status === 404, 'Non-participant accessed private voice audio', outsiderAudio.response.status);

const disableMessages = await jsonRequest('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(bob.accessToken),
  body: JSON.stringify({ allowDirectMessages: false }),
});
assert(disableMessages.response.status === 200, 'Disabling direct messages failed', disableMessages);

const blockedText = await jsonRequest(`/conversations/${conversationPublicId}/messages`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({ body: 'يجب ألا تصل هذه الرسالة' }),
});
assert(blockedText.response.status === 403, 'Direct-message privacy did not block text', blockedText);

const blockedVoice = await jsonRequest(`/conversations/${conversationPublicId}/voice`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: voiceForm(1_000),
});
assert(blockedVoice.response.status === 403, 'Direct-message privacy did not block voice', blockedVoice);

const enableMessages = await jsonRequest('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(bob.accessToken),
  body: JSON.stringify({ allowDirectMessages: true }),
});
assert(enableMessages.response.status === 200, 'Re-enabling direct messages failed', enableMessages);

const deleteVoice = await jsonRequest(
  `/conversations/${conversationPublicId}/messages/${voiceMessage.publicId}`,
  {
    method: 'DELETE',
    headers: bearer(alice.accessToken),
  },
);
assert(deleteVoice.response.status === 200, 'Voice message deletion failed', deleteVoice);

const deletedAudio = await rawRequest(
  `/conversations/${conversationPublicId}/messages/${voiceMessage.publicId}/audio`,
  { headers: bearer(bob.accessToken) },
);
assert(deletedAudio.response.status === 404, 'Deleted voice audio remained readable', deletedAudio.response.status);

const deletedHistory = await jsonRequest(`/conversations/${conversationPublicId}/messages`, {
  headers: bearer(bob.accessToken),
});
const deletedVoice = deletedHistory.body?.data?.messages?.find(
  (item) => item.publicId === voiceMessage.publicId,
);
assert(deletedVoice?.isDeleted === true, 'Deleted voice is not marked deleted', deletedVoice);
assert(deletedVoice?.body === null, 'Deleted voice body leaked', deletedVoice);
assert(deletedVoice?.audioUrl === null, 'Deleted voice audio URL leaked', deletedVoice);

console.log(
  'Al-Saad messaging voice, protected audio, privacy, online presence, last-seen hiding, and deletion smoke test passed.',
);
