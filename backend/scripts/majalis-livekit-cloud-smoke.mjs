import { randomUUID } from 'node:crypto';
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import {
  AudioFrame,
  AudioSource,
  AudioStream,
  LocalAudioTrack,
  Room,
  RoomEvent,
  TrackPublishOptions,
  TrackSource,
  dispose,
} from '@livekit/rtc-node';

const serverUrl = process.env.MAJALIS_SFU_URL?.trim();
const apiKey = process.env.MAJALIS_SFU_API_KEY?.trim();
const apiSecret = process.env.MAJALIS_SFU_API_SECRET?.trim();
const explicitApiUrl = process.env.MAJALIS_SFU_API_URL?.trim();

function assert(value, message) {
  if (!value) throw new Error(message);
}

function apiUrlFrom(server) {
  if (explicitApiUrl) return explicitApiUrl;
  if (server.startsWith('wss://')) return `https://${server.slice('wss://'.length)}`;
  if (server.startsWith('ws://')) return `http://${server.slice('ws://'.length)}`;
  return server;
}

function timeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Timed out waiting for ${label}`)), ms),
    ),
  ]);
}

async function token(identity, roomName, canPublish) {
  const access = new AccessToken(apiKey, apiSecret, {
    identity,
    ttl: '2m',
  });
  access.addGrant({
    roomJoin: true,
    room: roomName,
    canSubscribe: true,
    canPublish,
    canPublishData: false,
  });
  return access.toJwt();
}

async function readAudibleFrame(reader) {
  for (let index = 0; index < 200; index += 1) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value?.data?.some((sample) => sample !== 0)) return value;
  }
  throw new Error('Subscriber received no non-silent audio frame');
}

assert(serverUrl, 'MAJALIS_SFU_URL is required');
assert(apiKey, 'MAJALIS_SFU_API_KEY is required');
assert(apiSecret, 'MAJALIS_SFU_API_SECRET is required');
assert(serverUrl.startsWith('wss://'), 'MAJALIS_SFU_URL must use wss:// for the cloud smoke test');

const runId = randomUUID().replaceAll('-', '').slice(0, 16);
const roomName = `saad-majalis-ci-${runId}`;
const publisherIdentity = `publisher-${runId}`;
const subscriberIdentity = `listener-${runId}`;
const roomService = new RoomServiceClient(apiUrlFrom(serverUrl), apiKey, apiSecret);
const publisher = new Room();
const subscriber = new Room();
let localTrack;
let audioReader;

try {
  await roomService.createRoom({ name: roomName, emptyTimeout: 60, maxParticipants: 4 });

  const remoteTrackPromise = timeout(
    new Promise((resolve) => {
      subscriber.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
        if (participant.identity === publisherIdentity) resolve(track);
      });
    }),
    20_000,
    'subscriber track subscription',
  );

  await subscriber.connect(
    serverUrl,
    await token(subscriberIdentity, roomName, false),
    { autoSubscribe: true, dynacast: true },
  );
  await publisher.connect(
    serverUrl,
    await token(publisherIdentity, roomName, true),
    { autoSubscribe: true, dynacast: true },
  );

  const participants = await roomService.listParticipants(roomName);
  assert(
    participants.some((participant) => participant.identity === publisherIdentity),
    'Publisher is missing from LiveKit room state',
  );
  assert(
    participants.some((participant) => participant.identity === subscriberIdentity),
    'Subscriber is missing from LiveKit room state',
  );

  const sampleRate = 16_000;
  const channels = 1;
  const samplesPer10ms = sampleRate / 100;
  const source = new AudioSource(sampleRate, channels);
  localTrack = LocalAudioTrack.createAudioTrack('saad-ci-tone', source);
  const publishOptions = new TrackPublishOptions();
  publishOptions.source = TrackSource.SOURCE_MICROPHONE;
  const publication = await publisher.localParticipant.publishTrack(localTrack, publishOptions);

  const remoteTrack = await remoteTrackPromise;
  const stream = new AudioStream(remoteTrack, { sampleRate, numChannels: channels });
  audioReader = stream.getReader();
  const audibleFramePromise = timeout(readAudibleFrame(audioReader), 20_000, 'non-silent audio');

  let phase = 0;
  const frequencyHz = 440;
  const amplitude = Math.round(0.45 * 32767);
  for (let frameIndex = 0; frameIndex < 160; frameIndex += 1) {
    const frame = AudioFrame.create(sampleRate, channels, samplesPer10ms);
    for (let sample = 0; sample < samplesPer10ms; sample += 1) {
      frame.data[sample] = Math.round(
        amplitude * Math.sin((2 * Math.PI * frequencyHz * phase) / sampleRate),
      );
      phase += 1;
    }
    await source.captureFrame(frame);
  }

  const audibleFrame = await audibleFramePromise;
  assert(audibleFrame.data.some((sample) => sample !== 0), 'Audio frame was silent');
  assert(publication.sid?.startsWith('TR_'), 'Published LiveKit track SID is missing');

  console.log(
    `Majalis LiveKit Cloud media smoke passed: room=${roomName}, publisher=${publisherIdentity}, subscriber=${subscriberIdentity}`,
  );
} finally {
  try {
    audioReader?.releaseLock();
  } catch {}
  try {
    await localTrack?.close();
  } catch {}
  await Promise.allSettled([publisher.disconnect(), subscriber.disconnect()]);
  try {
    await roomService.deleteRoom(roomName);
  } catch {}
  await dispose();
}
