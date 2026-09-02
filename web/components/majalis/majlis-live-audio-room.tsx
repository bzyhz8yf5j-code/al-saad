'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

type LiveParticipant = {
  publicId: string;
  displayName: string;
  joinedAt: string;
  isHost: boolean;
};

type LiveSession = {
  publicId: string;
  status: 'LIVE' | 'ENDED';
  startedAt: string;
  hostMemberPublicId: string | null;
  selfMemberPublicId: string | null;
  participants: LiveParticipant[];
};

type LiveSignal = {
  publicId: string;
  kind: 'OFFER' | 'ANSWER' | 'ICE_CANDIDATE';
  payload: Record<string, unknown>;
  senderMemberPublicId?: string;
  createdAt: string;
};

function unwrapData<T>(value: unknown): T | null {
  if (!value || typeof value !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(value, 'data')) {
    return (value as { data: T }).data;
  }
  return value as T;
}

function messageOf(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const message = (value as { message?: unknown }).message;
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

export function MajlisLiveAudioRoom({
  groupPublicId,
  canManage,
}: Readonly<{
  groupPublicId: string;
  canManage: boolean;
}>) {
  const [session, setSession] = useState<LiveSession | null>(null);
  const [joined, setJoined] = useState(false);
  const [muted, setMuted] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [remoteStreams, setRemoteStreams] = useState<Array<{ id: string; stream: MediaStream }>>([]);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef(new Map<string, RTCPeerConnection>());
  const processedSignalsRef = useRef(new Set<string>());
  const cursorRef = useRef('');
  const selfIdRef = useRef<string | null>(null);

  const sendSignal = useCallback(async (
    targetMemberPublicId: string,
    kind: LiveSignal['kind'],
    payload: Record<string, unknown>,
  ) => {
    const response = await csrfFetch(
      '/api/majalis/groups/' + groupPublicId + '/live-session/signals',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ targetMemberPublicId, kind, payload }),
      },
    );
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as unknown;
      throw new Error(messageOf(body));
    }
  }, [groupPublicId]);

  const removePeer = useCallback((memberPublicId: string) => {
    peersRef.current.get(memberPublicId)?.close();
    peersRef.current.delete(memberPublicId);
    setRemoteStreams((current) => current.filter((item) => item.id !== memberPublicId));
  }, []);

  const createPeer = useCallback((memberPublicId: string) => {
    const existing = peersRef.current.get(memberPublicId);
    if (existing) return existing;

    const peer = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }],
    });
    const stream = localStreamRef.current;
    stream?.getTracks().forEach((track) => peer.addTrack(track, stream));
    peer.onicecandidate = (event) => {
      if (!event.candidate) return;
      void sendSignal(memberPublicId, 'ICE_CANDIDATE', event.candidate.toJSON() as unknown as Record<string, unknown>)
        .catch(() => setMessage('تعذر تثبيت الاتصال الصوتي مع أحد أعضاء المجلس.'));
    };
    peer.ontrack = (event) => {
      const remote = event.streams[0];
      if (!remote) return;
      setRemoteStreams((current) => [
        ...current.filter((item) => item.id !== memberPublicId),
        { id: memberPublicId, stream: remote },
      ]);
    };
    peer.onconnectionstatechange = () => {
      if (['failed', 'closed', 'disconnected'].includes(peer.connectionState)) {
        removePeer(memberPublicId);
      }
    };
    peersRef.current.set(memberPublicId, peer);
    return peer;
  }, [removePeer, sendSignal]);

  const offerPeer = useCallback(async (memberPublicId: string) => {
    if (peersRef.current.has(memberPublicId)) return;
    const peer = createPeer(memberPublicId);
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    await sendSignal(memberPublicId, 'OFFER', offer as unknown as Record<string, unknown>);
  }, [createPeer, sendSignal]);

  const syncConnections = useCallback((next: LiveSession) => {
    const selfId = next.selfMemberPublicId;
    if (!joined || !selfId || !localStreamRef.current) return;
    for (const participant of next.participants) {
      if (participant.publicId !== selfId && selfId.localeCompare(participant.publicId) < 0) {
        void offerPeer(participant.publicId).catch(() => {
          setMessage('تعذر بدء الصوت مع أحد أعضاء المجلس. حاول إعادة الدخول.');
        });
      }
    }
    const activeIds = new Set(next.participants.map((item) => item.publicId));
    for (const peerId of peersRef.current.keys()) {
      if (!activeIds.has(peerId)) removePeer(peerId);
    }
  }, [joined, offerPeer, removePeer]);

  const loadSession = useCallback(async () => {
    const response = await fetch(
      '/api/majalis/groups/' + groupPublicId + '/live-session',
      { cache: 'no-store', credentials: 'same-origin' },
    );
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(messageOf(payload));
    const next = unwrapData<LiveSession>(payload);
    setSession(next);
    if (next) {
      selfIdRef.current = next.selfMemberPublicId;
      syncConnections(next);
    } else if (joined) {
      setJoined(false);
      setMessage('انتهى المجلس الصوتي.');
    }
  }, [groupPublicId, joined, syncConnections]);

  const processSignal = useCallback(async (signal: LiveSignal) => {
    if (processedSignalsRef.current.has(signal.publicId)) return;
    processedSignalsRef.current.add(signal.publicId);
    const sender = signal.senderMemberPublicId;
    if (!sender) return;
    if (signal.kind === 'OFFER') {
      const peer = createPeer(sender);
      await peer.setRemoteDescription(signal.payload as unknown as RTCSessionDescriptionInit);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      await sendSignal(sender, 'ANSWER', answer as unknown as Record<string, unknown>);
      return;
    }
    const peer = peersRef.current.get(sender);
    if (!peer) return;
    if (signal.kind === 'ANSWER') {
      await peer.setRemoteDescription(signal.payload as unknown as RTCSessionDescriptionInit);
      return;
    }
    await peer.addIceCandidate(signal.payload as unknown as RTCIceCandidateInit);
  }, [createPeer, sendSignal]);

  const pollSignals = useCallback(async () => {
    const query = cursorRef.current ? '?after=' + encodeURIComponent(cursorRef.current) : '';
    const response = await fetch(
      '/api/majalis/groups/' + groupPublicId + '/live-session/signals' + query,
      { cache: 'no-store', credentials: 'same-origin' },
    );
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(messageOf(payload));
    const page = unwrapData<{ signals: LiveSignal[]; cursor: string }>(payload);
    if (!page) return;
    for (const signal of page.signals) await processSignal(signal);
    cursorRef.current = page.cursor;
  }, [groupPublicId, processSignal]);

  const cleanAudio = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    for (const peer of peersRef.current.values()) peer.close();
    peersRef.current.clear();
    setRemoteStreams([]);
    setJoined(false);
    setMuted(false);
    selfIdRef.current = null;
    cursorRef.current = '';
    processedSignalsRef.current.clear();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSession().catch((error: unknown) => {
        setMessage(error instanceof Error ? error.message : 'تعذر تحميل المجلس الصوتي');
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSession]);

  useEffect(() => {
    if (!joined) return;
    const sessionTimer = window.setInterval(() => {
      void loadSession().catch(() => setMessage('انقطع تحديث المجلس مؤقتاً.'));
    }, 4_000);
    const signalTimer = window.setInterval(() => {
      void pollSignals().catch(() => setMessage('انقطع الاتصال الصوتي مؤقتاً.'));
    }, 1_200);
    return () => {
      window.clearInterval(sessionTimer);
      window.clearInterval(signalTimer);
    };
  }, [joined, loadSession, pollSignals]);

  useEffect(() => () => cleanAudio(), [cleanAudio]);

  async function startSession() {
    setBusy('start');
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/majalis/groups/' + groupPublicId + '/live-session/start',
        { method: 'POST' },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(messageOf(payload));
      setSession(unwrapData<LiveSession>(payload));
      setMessage('بدأ المجلس الصوتي. ادخل الآن لفتح الميكروفون.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر بدء المجلس');
    } finally {
      setBusy(null);
    }
  }

  async function joinSession() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage('هذا المتصفح لا يدعم دخول الصوت المباشر.');
      return;
    }
    setBusy('join');
    setMessage('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      localStreamRef.current = stream;
      const response = await csrfFetch(
        '/api/majalis/groups/' + groupPublicId + '/live-session/join',
        { method: 'POST' },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(messageOf(payload));
      const next = unwrapData<LiveSession>(payload);
      if (!next) throw new Error('تعذر فتح المجلس الصوتي');
      selfIdRef.current = next.selfMemberPublicId;
      setSession(next);
      setJoined(true);
      setMessage('أنت داخل المجلس الآن. الصوت مباشر ولا يتم تسجيله.');
      window.setTimeout(() => syncConnections(next), 0);
    } catch (error) {
      cleanAudio();
      setMessage(
        error instanceof DOMException && error.name === 'NotAllowedError'
          ? 'نحتاج إذن الميكروفون حتى تدخل المجلس الصوتي.'
          : error instanceof Error ? error.message : 'تعذر دخول المجلس',
      );
    } finally {
      setBusy(null);
    }
  }

  async function leaveSession() {
    setBusy('leave');
    try {
      await csrfFetch(
        '/api/majalis/groups/' + groupPublicId + '/live-session/leave',
        { method: 'POST' },
      );
    } finally {
      cleanAudio();
      setBusy(null);
      setMessage('خرجت من المجلس الصوتي.');
      void loadSession();
    }
  }

  async function endSession() {
    setBusy('end');
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/majalis/groups/' + groupPublicId + '/live-session/end',
        { method: 'POST' },
      );
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as unknown;
        throw new Error(messageOf(payload));
      }
      cleanAudio();
      setSession(null);
      setMessage('تم إنهاء المجلس الصوتي للجميع.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إنهاء المجلس');
    } finally {
      setBusy(null);
    }
  }

  function toggleMute() {
    const next = !muted;
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
    setMuted(next);
    setMessage(next ? 'الميكروفون مكتوم.' : 'الميكروفون مفتوح.');
  }

  return (
    <section className="majlis-live-room" aria-labelledby="live-majlis-title">
      <div className="majalis-section-heading">
        <div>
          <span className="eyebrow">صوت مباشر</span>
          <h2 id="live-majlis-title">المجلس الحي</h2>
          <p>تسميع وتعليم لحظي بين المشرف والطلاب، من دون رفع أو حفظ تسجيلات.</p>
        </div>
        <span className={session ? 'live-room-badge is-live' : 'live-room-badge'}>
          {session ? 'مباشر الآن' : 'غير مباشر'}
        </span>
      </div>

      <div className="majlis-live-room__stage">
        <div className="majlis-live-room__signal" aria-hidden="true">
          <SaadIcon name="community" size={38} />
          <span className={joined && !muted ? 'is-speaking' : undefined} />
        </div>
        <div>
          <strong>{session ? 'المجلس مفتوح الآن' : 'بانتظار أن يبدأ المشرف المجلس'}</strong>
          <p>
            {joined
              ? 'أنت حاضر بالصوت المباشر. يمكنك فتح القرآن من اللوحة المجاورة أثناء التسميع.'
              : 'الميكروفون لا يعمل إلا بعد ضغط زر الدخول وموافقتك الصريحة.'}
          </p>
        </div>
      </div>

      {session?.participants.length ? (
        <div className="live-participant-list" aria-label="الحاضرون الآن">
          {session.participants.map((participant) => (
            <span key={participant.publicId}>
              <i aria-hidden="true">{participant.displayName.trim().charAt(0) || 'س'}</i>
              {participant.displayName}
              {participant.isHost ? <small>المشرف</small> : null}
            </span>
          ))}
        </div>
      ) : null}

      <div className="majlis-live-room__controls">
        {!session && canManage ? (
          <button className="button button--primary" type="button" disabled={busy !== null} onClick={startSession}>
            {busy === 'start' ? 'جارٍ البدء…' : 'بدء المجلس الصوتي'}
          </button>
        ) : null}
        {session && !joined ? (
          <button className="button button--primary" type="button" disabled={busy !== null} onClick={joinSession}>
            {busy === 'join' ? 'جارٍ فتح الميكروفون…' : 'دخول بالصوت'}
          </button>
        ) : null}
        {joined ? (
          <>
            <button className={muted ? 'is-muted' : ''} type="button" onClick={toggleMute}>
              {muted ? 'فتح الميكروفون' : 'كتم الميكروفون'}
            </button>
            <button className="is-danger" type="button" disabled={busy !== null} onClick={leaveSession}>
              خروج من المجلس
            </button>
          </>
        ) : null}
        {session && canManage ? (
          <button className="is-quiet" type="button" disabled={busy !== null} onClick={endSession}>
            {busy === 'end' ? 'جارٍ الإنهاء…' : 'إنهاء المجلس للجميع'}
          </button>
        ) : null}
      </div>

      <p className="majalis-message" aria-live="polite">{message}</p>
      <div className="majlis-live-room__remote-audio" aria-hidden="true">
        {remoteStreams.map(({ id, stream }) => (
          <audio
            autoPlay
            key={id}
            ref={(element) => {
              if (element && element.srcObject !== stream) {
                element.srcObject = stream;
                void element.play().catch(() => undefined);
              }
            }}
          />
        ))}
      </div>
    </section>
  );
}
