'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MajalisLiveKitClient,
  type MajalisSfuCredentials,
} from '@/components/majalis/majalis-livekit-client';
import { csrfFetch } from '@/lib/csrf-fetch';

type LiveRole =
  | 'LISTENER'
  | 'SPEAKER'
  | 'MODERATOR'
  | 'HOST'
  | 'SAAD_ADMIN';
type MicState = 'MUTED' | 'UNMUTED' | 'FORCED_MUTED';

type LiveParticipant = {
  publicId: string;
  displayName: string;
  avatarUrl: string | null;
  role: LiveRole;
  micState: MicState;
  handRaisedAt: string | null;
  queuePosition: number | null;
  joinedAt: string;
  isHost: boolean;
};

type LiveSession = {
  publicId: string;
  status: 'LIVE';
  startedAt: string;
  hostMemberPublicId: string | null;
  selfMemberPublicId: string | null;
  selfRole: LiveRole | null;
  joined: boolean;
  queueLength: number;
  participants: LiveParticipant[];
};

type TransportConfig = {
  mode: 'MESH' | 'SFU';
  targetMode: 'MESH' | 'SFU';
  iceServers: RTCIceServer[];
  turnConfigured: boolean;
  turnCredentialMode: 'NONE' | 'STATIC' | 'EPHEMERAL';
  turnCredentialExpiresAt: string | null;
  sfu: {
    provider?: 'LIVEKIT' | 'NONE';
    prepared: boolean;
    active: boolean;
    endpoint: string | null;
  };
};

type LiveSignal = {
  publicId: string;
  kind: 'OFFER' | 'ANSWER' | 'ICE_CANDIDATE';
  payload: Record<string, unknown>;
  senderMemberPublicId?: string;
  createdAt: string;
};

const speakingRoles: LiveRole[] = [
  'SPEAKER',
  'MODERATOR',
  'HOST',
  'SAAD_ADMIN',
];

function unwrapData<T>(value: unknown): T | null {
  if (!value || typeof value !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(value, 'data')) {
    return (value as { data: T }).data;
  }
  return value as T;
}

function messageOf(value: unknown): string {
  if (!value || typeof value !== 'object') {
    return 'تعذر إكمال الطلب حالياً';
  }
  const envelope = value as { message?: unknown; error?: { message?: unknown } };
  const message = envelope.message ?? envelope.error?.message;
  if (Array.isArray(message)) {
    return message
      .filter((item): item is string => typeof item === 'string')
      .join('، ');
  }
  return typeof message === 'string'
    ? message
    : 'تعذر إكمال الطلب حالياً';
}

function roleLabel(role: LiveRole) {
  if (role === 'HOST') return 'مضيف المجلس';
  if (role === 'SAAD_ADMIN') return 'إدارة السعد';
  if (role === 'MODERATOR') return 'مشرف';
  if (role === 'SPEAKER') return 'متحدث';
  return 'مستمع';
}

function canModerate(role: LiveRole | null) {
  return (
    role === 'MODERATOR' ||
    role === 'HOST' ||
    role === 'SAAD_ADMIN'
  );
}

function canManageModerators(role: LiveRole | null) {
  return role === 'HOST' || role === 'SAAD_ADMIN';
}

export function MajlisLiveAudioRoomV2({
  groupPublicId,
  canManage,
}: Readonly<{
  groupPublicId: string;
  canManage: boolean;
}>) {
  const [session, setSession] = useState<LiveSession | null>(null);
  const [transport, setTransport] = useState<TransportConfig | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState<
    Array<{ id: string; stream: MediaStream }>
  >([]);

  const sessionRef = useRef<LiveSession | null>(null);
  const transportRef = useRef<TransportConfig | null>(null);
  const liveKitRef = useRef<MajalisLiveKitClient | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef(new Map<string, RTCPeerConnection>());
  const pendingIceRef = useRef(
    new Map<string, RTCIceCandidateInit[]>(),
  );
  const processedSignalsRef = useRef(new Set<string>());
  const cursorRef = useRef('');
  const previousQueueLengthRef = useRef(0);
  const mountedRef = useRef(true);
  const lifecycleRef = useRef(0);
  const stateRequestRef = useRef(0);
  const statePollingRef = useRef(false);
  const signalPollingRef = useRef(false);

  const joined = Boolean(session?.joined);
  const selfRole = session?.selfRole ?? null;
  const selfParticipant = useMemo(
    () =>
      session?.participants.find(
        (participant) =>
          participant.publicId === session.selfMemberPublicId,
      ) ?? null,
    [session],
  );
  const queue = useMemo(
    () =>
      (session?.participants ?? [])
        .filter((participant) => participant.queuePosition !== null)
        .sort(
          (a, b) =>
            (a.queuePosition ?? 0) - (b.queuePosition ?? 0),
        ),
    [session],
  );
  const speakingCount = useMemo(
    () =>
      (session?.participants ?? []).filter(
        (participant) => participant.micState === 'UNMUTED',
      ).length,
    [session],
  );

  const api = useCallback(
    (suffix = '') => `/api/majalis/live-v2/${groupPublicId}${suffix}`,
    [groupPublicId],
  );

  const getLiveKit = useCallback(() => {
    if (!liveKitRef.current) {
      liveKitRef.current = new MajalisLiveKitClient(setAudioBlocked);
    }
    return liveKitRef.current;
  }, []);

  const disconnectSfu = useCallback(async () => {
    const client = liveKitRef.current;
    liveKitRef.current = null;
    if (client) await client.disconnect();
  }, []);

  const stopMic = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
  }, []);

  const removePeer = useCallback((memberPublicId: string) => {
    peersRef.current.get(memberPublicId)?.close();
    peersRef.current.delete(memberPublicId);
    pendingIceRef.current.delete(memberPublicId);
    setRemoteStreams((current) =>
      current.filter((item) => item.id !== memberPublicId),
    );
  }, []);

  const resetPeers = useCallback(() => {
    for (const peer of peersRef.current.values()) peer.close();
    peersRef.current.clear();
    pendingIceRef.current.clear();
    setRemoteStreams([]);
    cursorRef.current = '';
    processedSignalsRef.current.clear();
  }, []);

  const fetchSfuCredentials = useCallback(async () => {
    const response = await csrfFetch(api('/sfu-credentials'), {
      method: 'POST',
    });
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(messageOf(payload));
    const credentials = unwrapData<MajalisSfuCredentials>(payload);
    if (!credentials) throw new Error('تعذر تجهيز الاتصال الصوتي المركزي');
    return credentials;
  }, [api]);

  const connectSfu = useCallback(
    async (
      nextSession: LiveSession | null,
      nextTransport: TransportConfig | null,
    ) => {
      if (
        !nextSession?.joined ||
        nextTransport?.mode !== 'SFU' ||
        !nextTransport.sfu.active
      ) {
        return;
      }
      const lifecycle = lifecycleRef.current;
      const client = getLiveKit();
      if (client.connected) return;
      const credentials = await fetchSfuCredentials();
      if (!mountedRef.current || lifecycle !== lifecycleRef.current ||
          sessionRef.current?.publicId !== nextSession.publicId || !sessionRef.current.joined ||
          liveKitRef.current !== client) return;
      await client.connect(credentials);
      if (!mountedRef.current || lifecycle !== lifecycleRef.current || liveKitRef.current !== client) {
        await client.disconnect();
      }
    },
    [fetchSfuCredentials, getLiveKit],
  );

  const sendSignal = useCallback(
    async (
      targetMemberPublicId: string,
      kind: LiveSignal['kind'],
      payload: Record<string, unknown>,
    ) => {
      const response = await csrfFetch(api('/signals'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ targetMemberPublicId, kind, payload }),
      });
      if (!response.ok) {
        throw new Error(
          messageOf(await response.json().catch(() => null)),
        );
      }
    },
    [api],
  );

  const createPeer = useCallback(
    (memberPublicId: string) => {
      const current = peersRef.current.get(memberPublicId);
      if (current) return current;

      const peer = new RTCPeerConnection({
        iceServers: transportRef.current?.iceServers ?? [
          { urls: 'stun:stun.cloudflare.com:3478' },
        ],
      });
      const stream = localStreamRef.current;
      if (stream?.getAudioTracks().length) {
        stream
          .getAudioTracks()
          .forEach((track) => peer.addTrack(track, stream));
      } else {
        peer.addTransceiver('audio', { direction: 'recvonly' });
      }

      peer.onicecandidate = (event) => {
        if (!event.candidate) return;
        void sendSignal(
          memberPublicId,
          'ICE_CANDIDATE',
          event.candidate.toJSON() as unknown as Record<string, unknown>,
        ).catch(() =>
          setMessage(
            'تعذر تثبيت الاتصال الصوتي مع أحد الحاضرين.',
          ),
        );
      };
      peer.ontrack = (event) => {
        const remote = event.streams[0];
        if (!remote) return;
        setRemoteStreams((currentStreams) => [
          ...currentStreams.filter(
            (item) => item.id !== memberPublicId,
          ),
          { id: memberPublicId, stream: remote },
        ]);
      };
      peer.onconnectionstatechange = () => {
        if (['failed', 'closed'].includes(peer.connectionState)) {
          removePeer(memberPublicId);
        }
      };
      peersRef.current.set(memberPublicId, peer);
      return peer;
    },
    [removePeer, sendSignal],
  );

  const offerPeer = useCallback(
    async (memberPublicId: string) => {
      if (peersRef.current.has(memberPublicId)) return;
      const peer = createPeer(memberPublicId);
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      await sendSignal(
        memberPublicId,
        'OFFER',
        offer as unknown as Record<string, unknown>,
      );
    },
    [createPeer, sendSignal],
  );

  const syncConnections = useCallback(
    (next: LiveSession) => {
      const selfId = next.selfMemberPublicId;
      if (
        !next.joined ||
        !selfId ||
        transportRef.current?.mode !== 'MESH'
      ) {
        return;
      }

      const activeIds = new Set(
        next.participants.map((participant) => participant.publicId),
      );
      for (const peerId of peersRef.current.keys()) {
        if (!activeIds.has(peerId)) removePeer(peerId);
      }

      const self = next.participants.find(
        (participant) => participant.publicId === selfId,
      );
      const canPublish = Boolean(
        self &&
          speakingRoles.includes(self.role) &&
          self.micState === 'UNMUTED' &&
          localStreamRef.current,
      );
      if (!canPublish) return;

      for (const participant of next.participants) {
        if (participant.publicId === selfId) continue;
        const targetIsPublishing =
          speakingRoles.includes(participant.role) &&
          participant.micState === 'UNMUTED';
        const shouldOffer =
          !targetIsPublishing ||
          selfId.localeCompare(participant.publicId) < 0;
        if (shouldOffer) {
          void offerPeer(participant.publicId).catch(() =>
            setMessage('تعذر بدء الصوت مع أحد الحاضرين.'),
          );
        }
      }
    },
    [offerPeer, removePeer],
  );

  const processSignal = useCallback(
    async (signal: LiveSignal) => {
      if (processedSignalsRef.current.has(signal.publicId)) return;
      processedSignalsRef.current.add(signal.publicId);
      const sender = signal.senderMemberPublicId;
      if (!sender) return;

      if (signal.kind === 'OFFER') {
        const peer = createPeer(sender);
        await peer.setRemoteDescription(
          signal.payload as unknown as RTCSessionDescriptionInit,
        );
        const pendingCandidates = pendingIceRef.current.get(sender) ?? [];
        for (const candidate of pendingCandidates) {
          await peer.addIceCandidate(candidate);
        }
        pendingIceRef.current.delete(sender);
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        await sendSignal(
          sender,
          'ANSWER',
          answer as unknown as Record<string, unknown>,
        );
        return;
      }

      const peer = peersRef.current.get(sender);
      if (signal.kind === 'ICE_CANDIDATE' && (!peer || !peer.remoteDescription)) {
        const pending = pendingIceRef.current.get(sender) ?? [];
        pending.push(signal.payload as unknown as RTCIceCandidateInit);
        pendingIceRef.current.set(sender, pending.slice(-64));
        return;
      }
      if (!peer) return;

      if (signal.kind === 'ANSWER') {
        await peer.setRemoteDescription(
          signal.payload as unknown as RTCSessionDescriptionInit,
        );
        const pendingCandidates = pendingIceRef.current.get(sender) ?? [];
        for (const candidate of pendingCandidates) {
          await peer.addIceCandidate(candidate);
        }
        pendingIceRef.current.delete(sender);
      } else {
        await peer.addIceCandidate(
          signal.payload as unknown as RTCIceCandidateInit,
        );
      }
    },
    [createPeer, sendSignal],
  );

  const pollSignals = useCallback(async () => {
    if (transportRef.current?.mode !== 'MESH' || !sessionRef.current?.joined || signalPollingRef.current) return;
    const lifecycle = lifecycleRef.current;
    const sessionId = sessionRef.current.publicId;
    signalPollingRef.current = true;
    try {
    const query = cursorRef.current
      ? `?after=${encodeURIComponent(cursorRef.current)}`
      : '';
    const response = await fetch(api(`/signals${query}`), {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(messageOf(payload));
    const page = unwrapData<{
      signals: LiveSignal[];
      cursor: string;
    }>(payload);
    if (!page || !mountedRef.current || lifecycle !== lifecycleRef.current ||
        sessionRef.current?.publicId !== sessionId || !sessionRef.current.joined) return;
    for (const signal of page.signals) {
      if (!mountedRef.current || lifecycle !== lifecycleRef.current) return;
      await processSignal(signal);
    }
    cursorRef.current = page.cursor;
    } finally {
      signalPollingRef.current = false;
    }
  }, [api, processSignal]);

  const loadTransport = useCallback(async () => {
    const response = await fetch(api('/transport'), {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(messageOf(payload));
    const next = unwrapData<TransportConfig>(payload);
    transportRef.current = next;
    setTransport(next);
    if (next?.mode === 'SFU') resetPeers();
    else await disconnectSfu();
    return next;
  }, [api, disconnectSfu, resetPeers]);

  const loadSession = useCallback(async () => {
    const lifecycle = lifecycleRef.current;
    const requestId = ++stateRequestRef.current;
    const response = await fetch(api(), {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(messageOf(payload));
    if (!mountedRef.current || lifecycle !== lifecycleRef.current || requestId !== stateRequestRef.current) return sessionRef.current;
    const next = unwrapData<LiveSession>(payload);
    const previous = sessionRef.current;
    sessionRef.current = next;
    setSession(next);

    if (!next?.joined || (previous && previous.publicId !== next.publicId)) {
      stopMic();
      resetPeers();
      await disconnectSfu();
      if (!next?.joined) return next;
    }

    const self = next.participants.find(
      (participant) =>
        participant.publicId === next.selfMemberPublicId,
    );
    const shouldPublish = Boolean(
      self &&
        speakingRoles.includes(self.role) &&
        self.micState === 'UNMUTED',
    );

    if (transportRef.current?.mode === 'SFU') {
      stopMic();
      resetPeers();
      if (next.joined) {
        await connectSfu(next, transportRef.current);
        if (!shouldPublish && liveKitRef.current?.connected) {
          await liveKitRef.current
            .setMicrophoneEnabled(false)
            .catch(() => undefined);
        }
      }
    } else {
      await disconnectSfu();
      if (localStreamRef.current && !shouldPublish) stopMic();
      syncConnections(next);
    }
    return next;
  }, [
    api,
    connectSfu,
    disconnectSfu,
    resetPeers,
    stopMic,
    syncConnections,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          await loadTransport();
          await loadSession();
        } catch (error) {
          setMessage(
            error instanceof Error
              ? error.message
              : 'تعذر تحميل المجلس الصوتي',
          );
        }
      })();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSession, loadTransport]);

  useEffect(() => {
    if (!joined || busy) return;
    const stateTimer = window.setInterval(() => {
      if (statePollingRef.current) return;
      statePollingRef.current = true;
      void loadSession().catch(() => {
        setMessage('انقطع تحديث المجلس مؤقتاً.');
      }).finally(() => { statePollingRef.current = false; });
    }, 3000);
    const signalTimer = window.setInterval(
      () =>
        void pollSignals().catch(() =>
          setMessage('انقطع الاتصال الصوتي مؤقتاً.'),
        ),
      1000,
    );
    return () => {
      window.clearInterval(stateTimer);
      window.clearInterval(signalTimer);
    };
  }, [joined, busy, loadSession, pollSignals]);

  useEffect(() => {
    if (!canModerate(selfRole)) {
      previousQueueLengthRef.current = queue.length;
      return;
    }
    if (queue.length > previousQueueLengthRef.current && queue[0]) {
      setMessage(`${queue[0].displayName} يريد التحدث.`);
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate?.(80);
      }
    }
    previousQueueLengthRef.current = queue.length;
  }, [queue, selfRole]);

  useEffect(() => {
    // These maps are stable for the lifetime of this mounted room.
    const peers = peersRef.current;
    const pendingIce = pendingIceRef.current;
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      lifecycleRef.current += 1;
      stopMic();
      for (const peer of peers.values()) peer.close();
      peers.clear();
      pendingIce.clear();
      const client = liveKitRef.current;
      liveKitRef.current = null;
      if (client) void client.disconnect();
    };
  }, [stopMic]);

  async function mutate(suffix: string, options: RequestInit = {}) {
    const response = await csrfFetch(api(suffix), options);
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(messageOf(payload));
    return payload;
  }

  async function startSession() {
    setBusy('start');
    setMessage('');
    try {
      const payload = await mutate('/start', { method: 'POST' });
      const next = unwrapData<LiveSession>(payload);
      sessionRef.current = next;
      setSession(next);
      await connectSfu(next, transportRef.current);
      setMessage(
        'بدأ المجلس الصوتي. يمكن للحاضرين الدخول كمستمعين بلا طلب للميكروفون.',
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'تعذر بدء المجلس',
      );
    } finally {
      setBusy(null);
    }
  }

  async function joinAsListener() {
    setBusy('join');
    setMessage('');
    try {
      const payload = await mutate('/join', { method: 'POST' });
      const next = unwrapData<LiveSession>(payload);
      sessionRef.current = next;
      setSession(next);
      await connectSfu(next, transportRef.current);
      if (transportRef.current?.mode === 'SFU') {
        await liveKitRef.current?.startAudio().catch(() => undefined);
      }
      setMessage('دخلت كمستمع. لم نطلب إذن الميكروفون.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'تعذر دخول المجلس',
      );
    } finally {
      setBusy(null);
    }
  }

  async function leaveSession() {
    setBusy('leave');
    lifecycleRef.current += 1;
    stopMic();
    resetPeers();
    await disconnectSfu();
    try {
      await mutate('/leave', { method: 'POST' });
      sessionRef.current = sessionRef.current
        ? { ...sessionRef.current, joined: false }
        : null;
      setSession((current) =>
        current ? { ...current, joined: false } : current,
      );
      setMessage('خرجت من المجلس الصوتي.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'تعذر الخروج',
      );
    } finally {
      setBusy(null);
    }
  }

  async function toggleHand() {
    const raised = Boolean(selfParticipant?.handRaisedAt);
    setBusy('hand');
    try {
      await mutate(raised ? '/lower-hand' : '/raise-hand', {
        method: 'POST',
      });
      await loadSession();
      setMessage(
        raised
          ? 'تم سحب طلب الكلام.'
          : 'تم رفع يدك وإضافتك لطابور التسميع.',
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'تعذر تحديث طلب الكلام',
      );
    } finally {
      setBusy(null);
    }
  }

  async function enableMicrophone() {
    if (!speakingRoles.includes(selfRole ?? 'LISTENER')) {
      setMessage(
        'ارفع يدك أولاً، وبعد أن يرفعك المشرف لمتحدث يمكنك فتح الميكروفون.',
      );
      return;
    }
    if (selfParticipant?.micState === 'FORCED_MUTED') {
      setMessage('الميكروفون مكتوم من المشرف حالياً.');
      return;
    }

    setBusy('mic');
    const lifecycle = lifecycleRef.current;
    const sessionId = sessionRef.current?.publicId;
    try {
      if (transportRef.current?.mode === 'SFU') {
        await connectSfu(sessionRef.current, transportRef.current);
        await mutate('/mic', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ enabled: true }),
        });
        try {
          await getLiveKit().setMicrophoneEnabled(true);
        } catch (error) {
          await mutate('/mic', {
            method: 'PATCH',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabled: false }),
          }).catch(() => undefined);
          throw error;
        }
      } else {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('هذا المتصفح لا يدعم الميكروفون المباشر.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });
        if (!mountedRef.current || lifecycle !== lifecycleRef.current ||
            sessionRef.current?.publicId !== sessionId || !sessionRef.current?.joined) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        localStreamRef.current = stream;
        await mutate('/mic', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ enabled: true }),
        });
        resetPeers();
      }
      await loadSession();
      setMessage('الميكروفون مفتوح الآن.');
    } catch (error) {
      stopMic();
      setMessage(
        error instanceof DOMException && error.name === 'NotAllowedError'
          ? 'لم يتم منح إذن الميكروفون.'
          : error instanceof Error
            ? error.message
            : 'تعذر فتح الميكروفون',
      );
    } finally {
      setBusy(null);
    }
  }

  async function muteSelf() {
    setBusy('mic');
    try {
      if (transportRef.current?.mode === 'SFU') {
        await liveKitRef.current
          ?.setMicrophoneEnabled(false)
          .catch(() => undefined);
      } else {
        stopMic();
        resetPeers();
      }
      await mutate('/mic', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ enabled: false }),
      });
      await loadSession();
      setMessage('الميكروفون مكتوم.');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'تعذر كتم الميكروفون',
      );
    } finally {
      setBusy(null);
    }
  }

  async function startSfuAudio() {
    setBusy('audio');
    try {
      await liveKitRef.current?.startAudio();
      setMessage('تم تشغيل صوت المجلس.');
    } catch {
      setMessage('تعذر تشغيل الصوت تلقائياً. اضغط مرة أخرى.');
    } finally {
      setBusy(null);
    }
  }

  async function moderation(
    memberPublicId: string,
    action: 'mute' | 'unmute' | 'kick' | 'ban',
  ) {
    setBusy(`${action}-${memberPublicId}`);
    try {
      await mutate(`/participants/${memberPublicId}/${action}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      await loadSession();
      setMessage(
        action === 'mute'
          ? 'تم كتم المتحدث.'
          : action === 'unmute'
            ? 'تم رفع الكتم الإجباري. المتحدث يفتح الميكروفون بنفسه.'
            : action === 'kick'
              ? 'تم إخراج العضو من الجلسة.'
              : 'تم حظر العضو من هذه الجلسة.',
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'تعذر تنفيذ الإجراء',
      );
    } finally {
      setBusy(null);
    }
  }

  async function dismissSpeakingRequest(memberPublicId: string) {
    setBusy(`dismiss-${memberPublicId}`);
    try {
      await mutate(`/participants/${memberPublicId}/dismiss-hand`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      await loadSession();
      setMessage('تم تجاهل طلب الحديث.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'تعذر تجاهل طلب الحديث',
      );
    } finally {
      setBusy(null);
    }
  }

  async function setRole(
    memberPublicId: string,
    role: 'LISTENER' | 'SPEAKER' | 'MODERATOR',
  ) {
    setBusy(`role-${memberPublicId}`);
    try {
      await mutate(`/participants/${memberPublicId}/role`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      await loadSession();
      setMessage(
        role === 'SPEAKER'
          ? 'تمت ترقية العضو لمتحدث.'
          : role === 'MODERATOR'
            ? 'تم تعيين مشرف إضافي.'
            : 'تمت إعادة العضو إلى مستمع.',
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'تعذر تغيير الدور',
      );
    } finally {
      setBusy(null);
    }
  }

  async function transferHost(memberPublicId: string) {
    setBusy(`host-${memberPublicId}`);
    try {
      await mutate(`/transfer-host/${memberPublicId}`, {
        method: 'POST',
      });
      await loadSession();
      setMessage('تم نقل استضافة المجلس.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'تعذر نقل الاستضافة',
      );
    } finally {
      setBusy(null);
    }
  }

  async function archiveSession() {
    setBusy('archive');
    lifecycleRef.current += 1;
    try {
      await mutate('/archive', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      stopMic();
      resetPeers();
      await disconnectSfu();
      sessionRef.current = null;
      setSession(null);
      setMessage('تمت أرشفة المجلس الصوتي بأمان.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'تعذر أرشفة المجلس',
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <section
      className="majlis-live-room"
      aria-labelledby="live-majlis-title"
    >
      <div className="majalis-section-heading">
        <div>
          <span className="eyebrow">مباشر الآن</span>
          <h2 id="live-majlis-title">مجلس السعد</h2>
          <p>استمع وشارك بوضوح وسهولة. كل شخص يرى الإجراء المناسب لدوره فقط.</p>
        </div>
        <span
          className={
            session ? 'live-room-badge is-live' : 'live-room-badge'
          }
        >
          {session ? 'مباشر الآن' : 'غير مباشر'}
        </span>
      </div>

      <div className="majlis-live-room__stage">
        <div className="majlis-live-room__signal" aria-label="صورتك في المجلس">
          {selfParticipant?.avatarUrl ? (
            <Image
              alt=""
              height={58}
              src={selfParticipant.avatarUrl}
              unoptimized
              width={58}
            />
          ) : (
            <Image
              alt="السعد"
              height={58}
              src="/brand/al-saad-app-icon-192.png"
              width={58}
            />
          )}
          <span
            className={
              selfParticipant?.micState === 'UNMUTED'
                ? 'is-speaking'
                : undefined
            }
          />
        </div>
        <div>
          <strong>
            {session
              ? `أنت: ${selfRole ? roleLabel(selfRole) : 'خارج المجلس'}`
              : 'بانتظار بدء المجلس'}
          </strong>
          <p>
            {joined
              ? `الحضور ${session?.participants.length ?? 0} • المتحدثون ${speakingCount} • بانتظار الدور ${session?.queueLength ?? 0}`
              : 'الدخول كمستمع لا يحتاج إذن الميكروفون.'}
          </p>
          {joined ? <small>{audioBlocked ? 'اضغط تشغيل صوت المجلس للاستماع.' : 'أنت داخل المجلس.'}</small> : null}
        </div>
      </div>

      {joined && selfParticipant?.micState === 'FORCED_MUTED' ? (
        <p className="majlis-live-room__mic-note" role="status">الميكروفون مكتوم من المشرف. يمكنك الاستماع حتى يسمح لك بالحديث.</p>
      ) : null}
      <div className="majlis-live-room__controls">
        {!session && canManage ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={startSession}
          >
            بدء المجلس
          </button>
        ) : null}
        {session && !joined ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={joinAsListener}
          >
            دخول كمستمع
          </button>
        ) : null}
        {audioBlocked && joined && transport?.mode === 'SFU' ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={startSfuAudio}
          >
            تشغيل صوت المجلس
          </button>
        ) : null}
        {joined && selfRole === 'LISTENER' ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={toggleHand}
          >
            {selfParticipant?.handRaisedAt
              ? 'سحب اليد'
              : 'رفع اليد'}
          </button>
        ) : null}
        {joined && speakingRoles.includes(selfRole ?? 'LISTENER') ? (
          selfParticipant?.micState === 'UNMUTED' ? (
            <button
              type="button"
              disabled={busy !== null}
              className="live-primary"
              onClick={muteSelf}
            >
              كتم الميكروفون
            </button>
          ) : (
            <button
              type="button"
              disabled={
                busy !== null ||
                selfParticipant?.micState === 'FORCED_MUTED'
              }
              className="live-primary"
              onClick={enableMicrophone}
            >
              فتح الميكروفون
            </button>
          )
        ) : null}
        {joined && session?.selfMemberPublicId !== session?.hostMemberPublicId ? (
          <button
            type="button"
            disabled={busy !== null}
            className="live-leave"
            onClick={leaveSession}
          >
            مغادرة المجلس
          </button>
        ) : null}

      </div>

      {queue.length ? (
        <section className="majlis-speaking-requests" aria-live="assertive">
          <div className="majalis-section-heading">
            <div>
              <span className="eyebrow">طلبات الحديث</span>
              <strong>{queue.length} طلب حديث</strong>
            </div>
          </div>
          {queue.map((participant) => (
            <article key={participant.publicId}>
              <span className="majalis-avatar">
                {participant.avatarUrl ? (
                  <Image
                    alt={`صورة ${participant.displayName}`}
                    height={46}
                    src={participant.avatarUrl}
                    unoptimized
                    width={46}
                  />
                ) : (
                  <Image
                    alt="السعد"
                    height={46}
                    src="/brand/al-saad-app-icon-192.png"
                    width={46}
                  />
                )}
              </span>
              <div>
                <strong>{participant.displayName}</strong>
                <small>رقم {participant.queuePosition} في الانتظار</small>
              </div>
              {canModerate(selfRole) ? (
                <div className="majlis-speaking-request__actions">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => setRole(participant.publicId, 'SPEAKER')}
                  >
                    السماح بالحديث
                  </button>
                  <button
                    className="is-quiet"
                    type="button"
                    disabled={busy !== null}
                    onClick={() => dismissSpeakingRequest(participant.publicId)}
                  >
                    تجاهل الطلب
                  </button>
                </div>
              ) : (
                <span className="majlis-speaking-request__status">طلبك وصل للمشرف</span>
              )}
            </article>
          ))}
        </section>
      ) : null}

      {session?.participants.length ? (
        <section className="majlis-live-room__participants" aria-label="أهل المجلس">
          <div className="majalis-section-heading">
            <div>
              <span className="eyebrow">أهل المجلس</span>
              <strong>{session.participants.length} حاضر</strong>
            </div>
          </div>
          {session.participants.map((participant) => (
            <article key={participant.publicId}>
              <span className="majalis-avatar">
                {participant.avatarUrl ? (
                  <Image
                    alt={`صورة ${participant.displayName}`}
                    height={46}
                    src={participant.avatarUrl}
                    unoptimized
                    width={46}
                  />
                ) : (
                  <Image
                    alt="السعد"
                    height={46}
                    src="/brand/al-saad-app-icon-192.png"
                    width={46}
                  />
                )}
              </span>
              <div>
                <strong>{participant.displayName}</strong>
                <small>
                  {roleLabel(participant.role)}
                  {participant.micState === 'UNMUTED'
                    ? ' • يتحدث'
                    : participant.micState === 'FORCED_MUTED'
                      ? ' • مكتوم من الإشراف'
                      : ''}
                </small>
              </div>
              {canModerate(selfRole) &&
              participant.publicId !== session.selfMemberPublicId &&
              participant.role !== 'HOST' &&
              participant.role !== 'SAAD_ADMIN' ? (
                <details className="council-member-manage">
                  <summary>إدارة العضو</summary>
                  <div className="council-role-actions">
                    {participant.role === 'LISTENER' ? (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => setRole(participant.publicId, 'SPEAKER')}
                      >
                        السماح بالحديث
                      </button>
                    ) : null}
                    {participant.role === 'SPEAKER' ? (
                      <>
                        {participant.micState === 'FORCED_MUTED' ? (
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => moderation(participant.publicId, 'unmute')}
                          >
                            رفع الكتم
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => moderation(participant.publicId, 'mute')}
                          >
                            كتم
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => setRole(participant.publicId, 'LISTENER')}
                        >
                          إعادته مستمعاً
                        </button>
                      </>
                    ) : null}
                    {canManageModerators(selfRole) &&
                    participant.role !== 'MODERATOR' ? (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => setRole(participant.publicId, 'MODERATOR')}
                      >
                        تعيين مشرف
                      </button>
                    ) : null}
                    {canManageModerators(selfRole) &&
                    participant.role === 'MODERATOR' ? (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => setRole(participant.publicId, 'LISTENER')}
                      >
                        إلغاء الإشراف
                      </button>
                    ) : null}
                    {selfRole === 'HOST' || selfRole === 'SAAD_ADMIN' ? (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => transferHost(participant.publicId)}
                      >
                        نقل الاستضافة
                      </button>
                    ) : null}
                    <button
                      className="is-danger"
                      type="button"
                      disabled={busy !== null}
                      onClick={() => moderation(participant.publicId, 'kick')}
                    >
                      إخراج
                    </button>
                    <button
                      className="is-danger"
                      type="button"
                      disabled={busy !== null}
                      onClick={() => moderation(participant.publicId, 'ban')}
                    >
                      حظر الجلسة
                    </button>
                  </div>
                </details>
              ) : null}
            </article>
          ))}
        </section>
      ) : null}

      {transport?.mode === 'MESH'
        ? remoteStreams.map(({ id, stream }) => (
            <RemoteAudio key={id} stream={stream} />
          ))
        : null}
      {session && (selfRole === 'HOST' || selfRole === 'SAAD_ADMIN') ? (
        <details className="majlis-live-room__management">
          <summary>إدارة المجلس</summary>
          <button
            type="button"
            disabled={busy !== null}
            onClick={archiveSession}
          >
            أرشفة المجلس
          </button>
        </details>
      ) : null}

      <p className="majalis-message" aria-live="polite">
        {message}
      </p>
    </section>
  );
}

function RemoteAudio({
  stream,
}: Readonly<{ stream: MediaStream }>) {
  const ref = useCallback(
    (element: HTMLAudioElement | null) => {
      if (element && element.srcObject !== stream) {
        element.srcObject = stream;
      }
    },
    [stream],
  );
  return <audio ref={ref} autoPlay playsInline className="sr-only" />;
}
