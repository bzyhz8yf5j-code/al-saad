import { readFile } from 'node:fs/promises';

const room = await readFile(
  'components/majalis/majlis-live-audio-room-v2.tsx',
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
  'sfu.prepared',
  "api('/signals')",
  'pendingIceRef',
  'pendingCandidates',
]) {
  if (!room.includes(required)) {
    throw new Error(`Majalis V2 room is missing: ${required}`);
  }
}

const joinStart = room.indexOf('async function joinAsListener()');
const joinEnd = room.indexOf('async function leaveSession()', joinStart);
const joinBody = room.slice(joinStart, joinEnd);
if (joinStart < 0 || joinBody.includes('getUserMedia')) {
  throw new Error('Listener join must never request microphone permission');
}

const micStart = room.indexOf('async function enableMicrophone()');
const micEnd = room.indexOf('async function muteSelf()', micStart);
const micBody = room.slice(micStart, micEnd);
if (!micBody.includes('getUserMedia') || !micBody.includes('speakingRoles')) {
  throw new Error(
    'Microphone permission must be deferred to an allowed speaking role',
  );
}

for (const required of [
  'requireCsrf',
  'GROUP_ID.test',
  'MEMBER_ID.test',
  "'raise-hand'",
  "'ban'",
  "'role'",
  "'signals'",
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

if (!policy.includes("RAISE_HAND: ['LISTENER']")) {
  throw new Error('Only listeners should enter the speaking queue');
}

if (service.includes("status: 'ARCHIVED'")) {
  throw new Error(
    'Archive must preserve V1 status compatibility with ENDED + archivedAt',
  );
}

console.log('Majalis live V2 gate passed');
