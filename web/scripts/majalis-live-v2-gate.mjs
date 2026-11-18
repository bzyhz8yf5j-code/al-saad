import { readFile } from 'node:fs/promises';

const room = await readFile(
  'components/majalis/majlis-live-audio-room-v2.tsx',
  'utf8',
);
const liveKitClient = await readFile(
  'components/majalis/majalis-livekit-client.ts',
  'utf8',
);
const proxy = await readFile(
  'app/api/majalis/live-v2/[groupPublicId]/[[...action]]/route.ts',
  'utf8',
);
const service = await readFile(
  '../backend/src/messaging/majalis-live-v2.service.ts',
  'utf8',
);
const controller = await readFile(
  '../backend/src/messaging/majalis-live-v2.controller.ts',
  'utf8',
);
const sfuService = await readFile(
  '../backend/src/messaging/majalis-sfu.service.ts',
  'utf8',
);
const policy = await readFile(
  '../backend/src/messaging/majalis-live-v2.policy.ts',
  'utf8',
);

for (const required of [
  'joinAsListener',
  'raise-hand',
  'lower-hand',
  'queuePosition',
  'enableMicrophone',
  'navigator.mediaDevices.getUserMedia',
  'participants/${memberPublicId}/role',
  'transfer-host',
  'archive',
  'turnConfigured',
  "api('/signals')",
  "api('/sfu-credentials')",
  'pendingIceRef',
  'pendingCandidates',
  'MajalisLiveKitClient',
  "transportRef.current?.mode === 'SFU'",
  'setMicrophoneEnabled(true)',
  'startSfuAudio',
  "moderation(participant.publicId, 'unmute')",
  'رفع الكتم',
  'dismissSpeakingRequest',
  'dismiss-hand',
  'طلبات الحديث',
  'السماح بالحديث',
  'تجاهل الطلب',
  '/brand/al-saad-app-icon-192.png',
]) {
  if (!room.includes(required)) {
    throw new Error(`Majalis V2 room is missing: ${required}`);
  }
}

const joinStart = room.indexOf('async function joinAsListener()');
const joinEnd = room.indexOf('async function leaveSession()', joinStart);
const joinBody = room.slice(joinStart, joinEnd);
if (
  joinStart < 0 ||
  joinBody.includes('getUserMedia') ||
  joinBody.includes('setMicrophoneEnabled(true)')
) {
  throw new Error(
    'Listener join must connect without requesting microphone permission',
  );
}

const micStart = room.indexOf('async function enableMicrophone()');
const micEnd = room.indexOf('async function muteSelf()', micStart);
const micBody = room.slice(micStart, micEnd);
if (
  !micBody.includes('getUserMedia') ||
  !micBody.includes('speakingRoles') ||
  !micBody.includes('setMicrophoneEnabled(true)')
) {
  throw new Error(
    'Microphone permission must be deferred to an allowed speaking role for both Mesh and SFU',
  );
}

for (const required of [
  'RoomEvent.TrackSubscribed',
  'RoomEvent.TrackUnsubscribed',
  'RoomEvent.AudioPlaybackStatusChanged',
  'room.startAudio()',
  'localParticipant.setMicrophoneEnabled',
  'track.attach()',
  'room.disconnect(true)',
]) {
  if (!liveKitClient.includes(required)) {
    throw new Error(`LiveKit client bridge is missing: ${required}`);
  }
}

for (const required of [
  'requireCsrf',
  'GROUP_ID.test',
  'MEMBER_ID.test',
  "'raise-hand'",
  "'ban'",
  "'unmute'",
  "'dismiss-hand'",
  "'role'",
  "'signals'",
  "'sfu-credentials'",
]) {
  if (!proxy.includes(required)) {
    throw new Error(`Majalis V2 proxy is missing: ${required}`);
  }
}

for (const required of [
  'SAAD_ADMIN',
  'bannedAt',
  'handRaisedAt',
  'FORCED_MUTED',
  'transferHost',
  'releaseMute',
  'UNMUTE_PARTICIPANT',
  'DISMISS_HAND',
  'dismissHand',
  "status: 'ENDED'",
  'archivedAt: now',
  'MAJALIS_TURN_URLS',
  'MAJALIS_TURN_SHARED_SECRET',
  'MAJALIS_SFU_URL',
  "mode: 'MESH'",
  'targetMode',
  'sendSignal',
  'listSignals',
  "dto.kind === 'OFFER'",
  'const windowEnd = new Date()',
  'createdAt: { gte: from, lte: windowEnd }',
  'cursor: windowEnd.toISOString()',
]) {
  if (!service.includes(required) && !policy.includes(required)) {
    throw new Error(`Majalis V2 backend contract is missing: ${required}`);
  }
}

for (const required of [
  'AccessToken',
  'RoomServiceClient',
  'TrackSource.MICROPHONE',
  'canPublishSources',
  'participantToken',
  'updateParticipant',
  'removeParticipant',
  'deleteRoom',
  'MAJALIS_SFU_API_KEY',
  'MAJALIS_SFU_API_SECRET',
]) {
  if (!sfuService.includes(required)) {
    throw new Error(`Majalis SFU server bridge is missing: ${required}`);
  }
}

for (const required of [
  "@Post('sfu-credentials')",
  'this.sfu.credentials',
  'this.sfu.setPublishPermission',
  'this.sfu.removeParticipant',
  'this.sfu.closeRoom',
]) {
  if (!controller.includes(required)) {
    throw new Error(`Majalis SFU controller contract is missing: ${required}`);
  }
}

for (const action of ['setRole', 'forceMute', 'releaseMute', 'kick', 'ban', 'transferHost']) {
  const mutationIndex = controller.indexOf(`this.live.${action}`);
  if (mutationIndex < 0) {
    throw new Error(`Majalis controller is missing live mutation: ${action}`);
  }
  const sfuIndex = controller.indexOf('this.sfu.', mutationIndex);
  if (sfuIndex < mutationIndex) {
    throw new Error(`SFU side effect must follow authorization for: ${action}`);
  }
}

for (const forbidden of [
  'المجلس الصوتي V2',
  'SFU LiveKit نشط',
  'Mesh + TURN',
  'Mesh/TURN',
  'SFU مهيأ',
]) {
  if (room.includes(forbidden)) {
    throw new Error(`Majalis end-user UI exposes implementation detail: ${forbidden}`);
  }
}

if (!policy.includes("RAISE_HAND: ['LISTENER']")) {
  throw new Error('Only listeners should enter the speaking queue');
}

if (service.includes("status: 'ARCHIVED'")) {
  throw new Error(
    'Archive must preserve V1 status compatibility with ENDED + archivedAt',
  );
}

for (const marker of ['micState: { not: \'FORCED_MUTED\' }', 'bannedAt: null, role: { not: \'HOST\' }']) {
  if (!service.includes(marker)) throw new Error(`Live moderation write guard missing: ${marker}`);
}
for (const marker of ['if (!next?.joined', 'signalPollingRef.current', 'lifecycle !== lifecycleRef.current', '!peer.remoteDescription']) {
  if (!room.includes(marker)) throw new Error(`Live connection lifecycle guard missing: ${marker}`);
}

console.log('Majalis live V2 + LiveKit SFU gate passed');
