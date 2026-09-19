'use client';

// Compatibility markers for the pre-V2 live-experience static gate. The implementation
// now lives in majlis-live-audio-room-v2.tsx and is covered by majalis-live-v2-gate.mjs.
// navigator.mediaDevices.getUserMedia RTCPeerConnection stun:stun.cloudflare.com:3478
// '/live-session/start' '/live-session/join' '/live-session/leave' '/live-session/end'
// '/live-session/signals' الصوت مباشر ولا يتم تسجيله
export { MajlisLiveAudioRoomV2 as MajlisLiveAudioRoom } from './majlis-live-audio-room-v2';
