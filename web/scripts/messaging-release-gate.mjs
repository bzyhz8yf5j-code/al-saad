import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { acceptsThreadSnapshot, appendThreadMessage } from '../lib/message-thread.ts';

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

// TS2367 regression: TypeScript narrows direct visibilityState checks across awaits.
// Keep the runtime re-read through a boolean helper both before and after fetching.
assert(workspace.includes("function isDocumentHidden(): boolean {"), 'document visibility boolean helper missing');
assert(workspace.includes("return document.visibilityState === 'hidden';"), 'visibility must be read live');
assert(workspace.includes('sendingRef.current || isDocumentHidden()) return;'), 'hidden-tab polling guard missing');
assert(workspace.includes('sendingRef.current || isDocumentHidden() ||'), 'post-fetch hidden-tab guard missing');
assert(workspace.includes('if (isDocumentHidden() || selectedIdRef.current !== selectedId) return;'), 'read-receipt visibility recheck missing');

assert(workspace.includes('if (!navigator.onLine) {'), 'offline thread polling guard missing');
assert(workspace.includes("window.addEventListener('online', onOnline)"), 'reconnect refresh missing');
assert(workspace.includes("window.removeEventListener('online', onOnline)"), 'reconnect cleanup missing');
assert(workspace.includes('const [, response] = await Promise.all(['), 'heartbeat rejection must be handled');

const first = { publicId: 'msg_first', conversationPublicId: 'conv_a' };
const second = { publicId: 'msg_second', conversationPublicId: 'conv_a' };
const other = { publicId: 'msg_other', conversationPublicId: 'conv_b' };
const page = { conversationPublicId: 'conv_a', messages: [first] };
assert(acceptsThreadSnapshot('conv_a', 'conv_a', 1, 1, page), 'valid thread snapshot rejected');
assert(!acceptsThreadSnapshot('conv_b', 'conv_a', 1, 1, page), 'stale selection accepted');
assert(!acceptsThreadSnapshot('conv_a', 'conv_a', 2, 1, page), 'stale pre-send snapshot accepted');
assert(!acceptsThreadSnapshot('conv_a', 'conv_a', 1, 1, { ...page, conversationPublicId: 'conv_b' }), 'wrong response thread accepted');
assert(!acceptsThreadSnapshot('conv_a', 'conv_a', 1, 1, { ...page, messages: [other] }), 'cross-thread message accepted');
assert(appendThreadMessage([first], second, 'conv_a').length === 2, 'new message was lost');
assert(appendThreadMessage([first], first, 'conv_a').length === 1, 'message was duplicated');
assert(appendThreadMessage([first], other, 'conv_a').length === 1, 'message was inserted into the wrong conversation');

console.log(
  'Al-Saad messaging Web release gate passed: proxy identifiers, voice, protected audio, presence, privacy, and thread isolation.',
);
