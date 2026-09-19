import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

function read(relativePath) {
  return readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), 'utf8');
}

function assert(condition, message) {
  if (!condition) throw new Error(`Messaging release gate failed: ${message}`);
}

const route = read('../app/api/messages/[...path]/route.ts');
const workspace = read('../components/messaging/messages-workspace.tsx');
const settings = read('../components/settings/settings-workspace.tsx');

assert(
  route.includes('const CONVERSATION_ID = /^conv_[0-9a-f]{15}$/i;'),
  'the Web proxy no longer accepts the backend conv_ identifier format',
);
assert(
  route.includes('const MESSAGE_ID = /^msg_[0-9a-f]{16}$/i;'),
  'the Web proxy no longer accepts message identifiers',
);
assert(
  route.includes("path[2] === 'voice'") && route.includes('multipart/form-data'),
  'voice-message multipart forwarding is missing',
);
assert(
  route.includes("path[2] === 'presence'") && route.includes("path[1] === 'heartbeat'"),
  'presence or heartbeat forwarding is missing',
);
assert(
  route.includes('authenticatedRawRequest') && route.includes("path[4] === 'audio'"),
  'protected voice audio is not forwarded as a raw authenticated response',
);
assert(
  !route.includes('المسار غير متاح'),
  'raw technical route errors have returned to the messaging proxy',
);

for (const marker of [
  'MediaRecorder',
  'navigator.mediaDevices.getUserMedia',
  '🎙️ رسالة صوتية',
  'متصل الآن',
  'آخر ظهور',
  '/api/messages/presence/heartbeat',
  'messageAudioUrl',
]) {
  assert(workspace.includes(marker), `messages workspace is missing ${marker}`);
}
for (const visibleIdentifierPattern of [
  '<strong>{selected.participant.publicId}</strong>',
  '<span>{selected.participant.publicId}</span>',
  '<p>{selected.participant.publicId}</p>',
]) {
  assert(
    !workspace.includes(visibleIdentifierPattern),
    'the selected member public identifier is being used as visible chat identity again',
  );
}
assert(
  workspace.includes('publicId={selected.participant.publicId}'),
  'selected member avatar is not keyed to the protected member avatar route',
);
assert(
  settings.includes('privacy.showOnlineStatus') &&
    settings.includes('setPrivacy({ ...privacy, showOnlineStatus: value })') &&
    settings.includes('حالة الاتصال وآخر ظهور'),
  'online-status privacy control is missing from settings',
);

console.log(
  'Al-Saad messaging Web release gate passed: proxy identifiers, voice, protected audio, presence, friendly errors, and privacy controls are locked.',
);
