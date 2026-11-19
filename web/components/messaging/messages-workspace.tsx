'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { MemberAvatar } from '@/components/member/member-avatar';
import { csrfFetch } from '@/lib/csrf-fetch';
import { appendThreadMessage, acceptsThreadSnapshot } from '@/lib/message-thread';

export type ConversationParticipant = {
  publicId: string;
  displayName: string;
  avatarUrl?: string | null;
  isOnline?: boolean | null;
  lastSeenAt?: string | null;
};

export type ConversationLastMessage = {
  publicId: string;
  sentByMe: boolean;
  kind?: 'TEXT' | 'VOICE' | string | null;
  body?: string | null;
  audioDurationMs?: number | null;
  readAt?: string | null;
  createdAt: string;
};

export type DirectConversation = {
  publicId: string;
  status: string;
  participant: ConversationParticipant;
  canSend?: boolean | null;
  relationshipBlocked?: boolean | null;
  unreadCount?: number | null;
  lastMessage?: ConversationLastMessage | null;
  lastMessageAt?: string | null;
  createdAt: string;
};

export type ConversationPage = {
  results: DirectConversation[];
  nextCursor?: string | null;
};

type DirectMessage = {
  publicId: string;
  conversationPublicId?: string | null;
  sentByMe: boolean;
  kind?: 'TEXT' | 'VOICE' | string | null;
  body?: string | null;
  audioDurationMs?: number | null;
  audioUrl?: string | null;
  isDeleted?: boolean | null;
  readAt?: string | null;
  editedAt?: string | null;
  createdAt: string;
};

type MessagePage = {
  conversationPublicId: string;
  messages: DirectMessage[];
  nextCursor?: string | null;
};

type MemberResult = {
  publicId: string;
  displayName: string;
  fullName?: string | null;
  city?: string | null;
  countryCode?: string | null;
  canDirectMessage: boolean;
};

type MemberSearchPage = {
  results: MemberResult[];
  nextCursor?: string | null;
};

type PresenceResponse = {
  publicId: string;
  isOnline?: boolean | null;
  lastSeenAt?: string | null;
};

type VoiceDraft = {
  blob: Blob;
  url: string;
  durationMs: number;
  mimeType: string;
};

function unwrap<T>(value: unknown): T {
  if (value && typeof value === 'object' && !Array.isArray(value) && 'data' in value) {
    return (value as { data: T }).data;
  }
  return value as T;
}

async function readJson<T>(response: Response): Promise<T | null> {
  try {
    return unwrap<T>((await response.json()) as unknown);
  } catch {
    return null;
  }
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (Array.isArray(body.message)) {
      return body.message.filter((item) => typeof item === 'string').join('، ');
    }
    return typeof body.message === 'string' ? body.message : 'تعذر إكمال العملية حالياً';
  } catch {
    return 'تعذر إكمال العملية حالياً';
  }
}

function displayTime(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return new Intl.DateTimeFormat(
    'ar-IQ',
    sameDay
      ? { hour: 'numeric', minute: '2-digit' }
      : { month: 'short', day: 'numeric' },
  ).format(date);
}

function presenceLabel(participant: ConversationParticipant): string {
  if (participant.isOnline) return 'متصل الآن';
  if (!participant.lastSeenAt) return 'محادثة خاصة';
  const date = new Date(participant.lastSeenAt);
  if (Number.isNaN(date.getTime())) return 'محادثة خاصة';
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  const formatted = new Intl.DateTimeFormat(
    'ar-IQ',
    sameDay
      ? { hour: 'numeric', minute: '2-digit' }
      : { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' },
  ).format(date);
  return `آخر ظهور ${formatted}`;
}

function memberDisplayName(member: MemberResult): string {
  const shown = member.displayName.trim();
  if (shown && shown !== 'عضو السعد') return shown;
  return member.fullName?.trim() || shown || 'عضو السعد';
}

function memberMeta(member: MemberResult): string {
  const location = [member.city, member.countryCode].filter(Boolean).join(' · ');
  if (location) return location;
  const fullName = member.fullName?.trim();
  if (fullName && fullName !== memberDisplayName(member)) return fullName;
  return 'عضو في السعد';
}

function voicePreview(message: ConversationLastMessage | null | undefined): string {
  if (!message) return 'ابدأ المحادثة';
  return message.kind === 'VOICE' ? '🎙️ رسالة صوتية' : message.body ?? 'ابدأ المحادثة';
}

function voiceFilename(mimeType: string): string {
  if (mimeType.includes('mp4') || mimeType.includes('m4a')) return 'saad-voice.m4a';
  if (mimeType.includes('ogg')) return 'saad-voice.ogg';
  if (mimeType.includes('mpeg')) return 'saad-voice.mp3';
  return 'saad-voice.webm';
}

function messageAudioUrl(conversationId: string, messageId: string): string {
  return `/api/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/audio`;
}

// Re-read visibility on every call: an awaited request can outlive a tab change.
function isDocumentHidden(): boolean {
  return document.visibilityState === 'hidden';
}

export function MessagesWorkspace({ initialPage }: { initialPage: ConversationPage }) {
  const [conversations, setConversations] = useState(initialPage.results);
  const [selectedId, setSelectedId] = useState(initialPage.results[0]?.publicId ?? '');
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [filter, setFilter] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draft = drafts[selectedId] ?? '';
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [status, setStatus] = useState('');
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [memberQuery, setMemberQuery] = useState('');
  const [memberResults, setMemberResults] = useState<MemberResult[]>([]);
  const [memberSearching, setMemberSearching] = useState(false);
  const [openingMember, setOpeningMember] = useState('');
  const [recording, setRecording] = useState(false);
  const [startingRecording, setStartingRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceDraft, setVoiceDraft] = useState<VoiceDraft | null>(null);

  const selectedIdRef = useRef(selectedId);
  const sendingRef = useRef(false);
  const messageRevisionRef = useRef(0);
  const microphoneRequestRef = useRef(false);
  const mountedRef = useRef(true);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelRecordingRef = useRef(false);
  const startedAtRef = useRef(0);

  const selected = useMemo(
    () => conversations.find((conversation) => conversation.publicId === selectedId) ?? null,
    [conversations, selectedId],
  );

  const filtered = useMemo(() => {
    const query = filter.trim().toLocaleLowerCase('ar');
    if (!query) return conversations;
    return conversations.filter((conversation) => {
      const body = conversation.lastMessage?.body ?? '';
      return `${conversation.participant.displayName} ${body}`.toLocaleLowerCase('ar').includes(query);
    });
  }, [conversations, filter]);

  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;
    let inFlight = false;
    const abort = new AbortController();

    async function loadThread(initial = false) {
      if (cancelled || inFlight || sendingRef.current || isDocumentHidden()) return;
      if (!navigator.onLine) {
        if (initial) setStatus('أنت دون اتصال؛ ستظهر المحادثة عند عودة الإنترنت.');
        return;
      }
      inFlight = true;
      const revision = messageRevisionRef.current;
      if (initial) {
        setLoadingThread(true);
        setStatus('');
      }
      try {
        const response = await fetch(
          `/api/messages/conversations/${encodeURIComponent(selectedId)}/messages?limit=50`,
          { cache: 'no-store', signal: abort.signal },
        );
        if (!response.ok) throw new Error(await errorMessage(response));
        const page = await readJson<MessagePage>(response);
        if (cancelled || !page || sendingRef.current || isDocumentHidden() ||
            !acceptsThreadSnapshot(selectedIdRef.current, selectedId, messageRevisionRef.current, revision, page)) return;
        setMessages(page.messages);
        setStatus((current) => current === 'أنت دون اتصال؛ ستظهر المحادثة عند عودة الإنترنت.' ? '' : current);
        if (initial || page.messages.some((message) => !message.sentByMe && !message.readAt && !message.isDeleted)) {
          if (isDocumentHidden() || selectedIdRef.current !== selectedId) return;
          const read = await csrfFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}/read`, {
            method: 'PATCH',
            signal: abort.signal,
          });
          if (read.ok && !cancelled && selectedIdRef.current === selectedId) {
            setConversations((current) =>
              current.map((conversation) =>
                conversation.publicId === selectedId
                  ? { ...conversation, unreadCount: 0 }
                  : conversation,
              ),
            );
          }
        }
      } catch (error) {
        if (!cancelled && initial && selectedIdRef.current === selectedId) {
          setStatus(error instanceof Error ? error.message : 'تعذر تحميل المحادثة');
        }
      } finally {
        inFlight = false;
        if (!cancelled && selectedIdRef.current === selectedId) setLoadingThread(false);
      }
    }

    void loadThread(true);
    // Reuse the existing REST API; no paid realtime service or background polling.
    const timer = window.setInterval(() => void loadThread(), 30_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void loadThread();
    };
    const onOnline = () => { if (!isDocumentHidden()) void loadThread(); };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      abort.abort();
      window.clearInterval(timer);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    let inFlight = false;
    const abort = new AbortController();

    async function updatePresence() {
      if (cancelled || inFlight || isDocumentHidden() || !navigator.onLine) return;
      inFlight = true;
      try {
        // Await both requests so a rejected heartbeat cannot become an unhandled rejection.
        const [, response] = await Promise.all([
          csrfFetch('/api/messages/presence/heartbeat', { method: 'PATCH', signal: abort.signal }),
          fetch(
            `/api/messages/conversations/${encodeURIComponent(selectedId)}/presence`,
            { cache: 'no-store', signal: abort.signal },
          ),
        ]);
        if (!response.ok) return;
        const presence = await readJson<PresenceResponse>(response);
        if (!presence || cancelled || isDocumentHidden() || selectedIdRef.current !== selectedId) return;
        setConversations((current) =>
          current.map((conversation) =>
            conversation.publicId === selectedId
              ? {
                  ...conversation,
                  participant: {
                    ...conversation.participant,
                    isOnline: presence.isOnline,
                    lastSeenAt: presence.lastSeenAt,
                  },
                }
              : conversation,
          ),
        );
      } catch {
        // Presence is supplementary and must never interrupt messaging.
      } finally {
        inFlight = false;
      }
    }

    void updatePresence();
    const timer = window.setInterval(() => void updatePresence(), 30_000);
    const onOnline = () => void updatePresence();
    window.addEventListener('online', onOnline);
    return () => {
      cancelled = true;
      abort.abort();
      window.clearInterval(timer);
      window.removeEventListener('online', onOnline);
    };
  }, [selectedId]);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setRecordSeconds(elapsed);
      if (elapsed >= 300 && recorderRef.current?.state === 'recording') {
        recorderRef.current.stop();
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    return () => {
      if (voiceDraft) URL.revokeObjectURL(voiceDraft.url);
    };
  }, [voiceDraft]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelRecordingRef.current = true;
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function selectConversation(id: string) {
    if (id === selectedIdRef.current || sendingRef.current ||
        microphoneRequestRef.current || recorderRef.current) return;
    selectedIdRef.current = id;
    messageRevisionRef.current += 1;
    setMessages([]);
    setLoadingThread(Boolean(id));
    setStatus('');
    setVoiceDraft(null);
    setSelectedId(id);
  }

  async function refreshInbox() {
    if (refreshing) return;
    setRefreshing(true);
    setStatus('');
    try {
      const response = await fetch('/api/messages/conversations?limit=50', { cache: 'no-store' });
      if (!response.ok) throw new Error(await errorMessage(response));
      const page = await readJson<ConversationPage>(response);
      const next = page?.results ?? [];
      const active = selectedIdRef.current;
      setConversations((current) => {
        const retained = current.find((conversation) => conversation.publicId === active);
        return retained && !next.some((conversation) => conversation.publicId === active)
          ? [...next, retained]
          : next;
      });
      if (!active && next.length) selectConversation(next[0].publicId);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'تعذر تحديث الرسائل');
    } finally {
      setRefreshing(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || sendingRef.current || microphoneRequestRef.current || recorderRef.current) return;
    const conversationId = selected.publicId;
    const body = draft.trim();
    if (conversationId !== selectedIdRef.current || !body || body.length > 4000) return;
    sendingRef.current = true;
    messageRevisionRef.current += 1;
    setSending(true);
    setStatus('');
    try {
      const response = await csrfFetch(
        `/api/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ body }),
        },
      );
      if (!response.ok) throw new Error(await errorMessage(response));
      const message = await readJson<DirectMessage>(response);
      if (!message || message.conversationPublicId !== conversationId) throw new Error('تعذر تأكيد إرسال الرسالة');
      if (selectedIdRef.current === conversationId) {
        setMessages((current) => appendThreadMessage(current, message, conversationId));
        setDrafts((current) => current[conversationId] === draft ? { ...current, [conversationId]: '' } : current);
      }
      void refreshInbox();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'تعذر إرسال الرسالة');
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  function clearVoiceDraft() {
    setVoiceDraft(null);
  }

  async function startRecording() {
    if (recorderRef.current || sendingRef.current || microphoneRequestRef.current || !selected) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setStatus('التسجيل الصوتي غير مدعوم في هذا المتصفح.');
      return;
    }
    const conversationId = selected.publicId;
    microphoneRequestRef.current = true;
    setStartingRecording(true);
    clearVoiceDraft();
    setStatus('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current || selectedIdRef.current !== conversationId) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const candidates = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
      const mimeType = candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      cancelRecordingRef.current = false;
      startedAtRef.current = Date.now();
      setRecordSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const cancelled = cancelRecordingRef.current;
        const durationMs = Math.min(Date.now() - startedAtRef.current, 300_000);
        const actualMimeType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: actualMimeType });
        chunksRef.current = [];
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        setRecording(false);
        setRecordSeconds(0);
        if (!mountedRef.current || selectedIdRef.current !== conversationId || cancelled || blob.size === 0) return;
        setVoiceDraft({
          blob,
          url: URL.createObjectURL(blob),
          durationMs,
          mimeType: actualMimeType,
        });
      };
      recorder.start(250);
      setRecording(true);
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;
      if (mountedRef.current) setStatus('تعذر تشغيل الميكروفون. تأكد من السماح للسعد باستخدامه.');
    } finally {
      microphoneRequestRef.current = false;
      if (mountedRef.current) setStartingRecording(false);
    }
  }

  function stopRecording(cancel = false) {
    cancelRecordingRef.current = cancel;
    const recorder = recorderRef.current;
    if (recorder?.state === 'recording') recorder.stop();
  }

  async function sendVoice() {
    if (!selected || !voiceDraft || sendingRef.current) return;
    const conversationId = selected.publicId;
    if (conversationId !== selectedIdRef.current) return;
    sendingRef.current = true;
    messageRevisionRef.current += 1;
    setSending(true);
    setStatus('');
    try {
      const form = new FormData();
      form.append('audio', voiceDraft.blob, voiceFilename(voiceDraft.mimeType));
      form.append('durationMs', String(voiceDraft.durationMs));
      const response = await csrfFetch(
        `/api/messages/conversations/${encodeURIComponent(conversationId)}/voice`,
        { method: 'POST', body: form },
      );
      if (!response.ok) throw new Error(await errorMessage(response));
      const message = await readJson<DirectMessage>(response);
      if (!message || message.conversationPublicId !== conversationId) throw new Error('تعذر تأكيد إرسال التسجيل');
      if (selectedIdRef.current === conversationId) {
        setMessages((current) => appendThreadMessage(current, message, conversationId));
        clearVoiceDraft();
      }
      void refreshInbox();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'تعذر إرسال الرسالة الصوتية');
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  async function searchMembers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = memberQuery.trim();
    if (query.length < 2 || memberSearching) return;
    setMemberSearching(true);
    setStatus('');
    try {
      const response = await fetch(`/api/messages/members/search?q=${encodeURIComponent(query)}`, {
        cache: 'no-store',
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      const page = await readJson<MemberSearchPage>(response);
      setMemberResults(page?.results ?? []);
    } catch (error) {
      setMemberResults([]);
      setStatus(error instanceof Error ? error.message : 'تعذر البحث عن الأعضاء');
    } finally {
      setMemberSearching(false);
    }
  }

  async function openDirect(member: MemberResult) {
    if (openingMember || !member.canDirectMessage || sendingRef.current || microphoneRequestRef.current || recorderRef.current) return;
    setOpeningMember(member.publicId);
    setStatus('');
    try {
      const response = await csrfFetch(
        `/api/messages/conversations/direct/${encodeURIComponent(member.publicId)}`,
        { method: 'POST' },
      );
      if (!response.ok) throw new Error(await errorMessage(response));
      const conversation = await readJson<DirectConversation>(response);
      if (!conversation) throw new Error('تعذر فتح المحادثة');
      setConversations((current) => {
        const exists = current.some((item) => item.publicId === conversation.publicId);
        return exists
          ? current.map((item) => (item.publicId === conversation.publicId ? conversation : item))
          : [conversation, ...current];
      });
      selectConversation(conversation.publicId);
      setNewChatOpen(false);
      setMemberQuery('');
      setMemberResults([]);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'تعذر بدء المحادثة');
    } finally {
      setOpeningMember('');
    }
  }

  const canSend =
    selected && selected.canSend !== false && selected.relationshipBlocked !== true;

  return (
    <section className="messages-workspace" aria-label="مساحة رسائل السعد">
      <aside className="messages-sidebar">
        <header className="messages-sidebar__head">
          <div className="messages-sidebar__title">
            <div>
              <strong>المحادثات</strong>
              <small>{conversations.length} محفوظة في حسابك</small>
            </div>
            <div style={{ display: 'flex', gap: 7 }}>
              <button
                className="messages-icon-button"
                type="button"
                aria-label="تحديث المحادثات"
                disabled={refreshing}
                onClick={() => void refreshInbox()}
              >
                ↻
              </button>
              <button
                className="messages-icon-button"
                type="button"
                aria-label="بدء محادثة جديدة"
                aria-expanded={newChatOpen}
                onClick={() => setNewChatOpen((value) => !value)}
              >
                +
              </button>
            </div>
          </div>
          <label className="messages-filter">
            <span className="sr-only">ابحث في المحادثات</span>
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="ابحث في المحادثات…"
            />
          </label>
        </header>

        {newChatOpen ? (
          <div className="messages-new-panel">
            <strong>ابدأ محادثة جديدة</strong>
            <form className="messages-member-search" onSubmit={searchMembers}>
              <input
                value={memberQuery}
                onChange={(event) => setMemberQuery(event.target.value)}
                minLength={2}
                maxLength={80}
                placeholder="اسم العضو"
                aria-label="البحث عن عضو"
              />
              <button
                type="submit"
                disabled={memberSearching || memberQuery.trim().length < 2}
              >
                {memberSearching ? '…' : 'بحث'}
              </button>
            </form>
            <div className="messages-member-results">
              {memberResults.map((member) => {
                const name = memberDisplayName(member);
                return (
                  <article className="messages-member-result" key={member.publicId}>
                    <MemberAvatar
                      className="messages-avatar"
                      displayName={name}
                      publicId={member.publicId}
                      size={44}
                    />
                    <div>
                      <strong>{name}</strong>
                      <small>{memberMeta(member)}</small>
                    </div>
                    <button
                      type="button"
                      disabled={!member.canDirectMessage || Boolean(openingMember) || sending || recording || startingRecording}
                      onClick={() => void openDirect(member)}
                    >
                      {openingMember === member.publicId
                        ? 'جارٍ…'
                        : member.canDirectMessage
                          ? 'مراسلة'
                          : 'خاص'}
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="messages-conversation-list">
          {filtered.length ? (
            filtered.map((conversation) => (
              <button
                className={`messages-conversation${selectedId === conversation.publicId ? ' is-active' : ''}`}
                key={conversation.publicId}
                type="button"
                disabled={sending || recording || startingRecording}
                onClick={() => selectConversation(conversation.publicId)}
              >
                <span className="messages-avatar-wrap">
                  <MemberAvatar
                    className="messages-avatar"
                    displayName={conversation.participant.displayName}
                    publicId={conversation.participant.publicId}
                    size={44}
                  />
                  {conversation.participant.isOnline ? (
                    <span className="messages-online-dot" aria-label="متصل الآن" />
                  ) : null}
                </span>
                <span className="messages-conversation__copy">
                  <strong>{conversation.participant.displayName}</strong>
                  <span>
                    {conversation.relationshipBlocked
                      ? 'التواصل متوقف بسبب الحظر'
                      : voicePreview(conversation.lastMessage)}
                  </span>
                </span>
                <span className="messages-conversation__meta">
                  <span>
                    {displayTime(
                      conversation.lastMessageAt ?? conversation.lastMessage?.createdAt,
                    )}
                  </span>
                  {(conversation.unreadCount ?? 0) > 0 ? (
                    <b className="messages-unread">{conversation.unreadCount}</b>
                  ) : null}
                </span>
              </button>
            ))
          ) : (
            <p className="messages-empty-list">
              {filter
                ? 'لا توجد محادثة تطابق البحث.'
                : 'لا توجد محادثات بعد. ابدأ محادثة جديدة من زر +.'}
            </p>
          )}
        </div>
      </aside>

      {selected ? (
        <div className="messages-chat">
          <header className="messages-chat__head">
            <div className="messages-chat__person">
              <span className="messages-avatar-wrap">
                <MemberAvatar
                  className="messages-avatar"
                  displayName={selected.participant.displayName}
                  publicId={selected.participant.publicId}
                  size={44}
                />
                {selected.participant.isOnline ? (
                  <span className="messages-online-dot" aria-label="متصل الآن" />
                ) : null}
              </span>
              <div>
                <strong>{selected.participant.displayName}</strong>
                <small className={selected.participant.isOnline ? 'is-online' : undefined}>
                  {presenceLabel(selected.participant)}
                </small>
              </div>
            </div>
            <span className={`messages-chat__status${canSend ? '' : ' is-blocked'}`}>
              {canSend ? 'التواصل متاح' : 'الإرسال متوقف'}
            </span>
          </header>

          <div className="messages-thread" aria-live="polite">
            {loadingThread ? (
              <p className="messages-loading">جارٍ تحميل الرسائل…</p>
            ) : null}
            {!loadingThread && messages.length === 0 ? (
              <div className="messages-thread__empty">
                <strong>ابدأ الحديث بكلمة طيبة</strong>
                <p>ستظهر رسائلك هنا فور إرسالها.</p>
              </div>
            ) : null}
            {messages.map((message) => (
              <div
                className={`messages-bubble-row ${message.sentByMe ? 'is-mine' : 'is-theirs'}`}
                key={message.publicId}
              >
                <article className="messages-bubble">
                  {message.kind === 'VOICE' && !message.isDeleted ? (
                    <div className="messages-voice-player">
                      <span aria-hidden="true">🎙️</span>
                      <audio
                        controls
                        preload="none"
                        src={messageAudioUrl(selected.publicId, message.publicId)}
                      />
                    </div>
                  ) : (
                    <p>{message.body ?? 'تم حذف الرسالة'}</p>
                  )}
                  <small>
                    {displayTime(message.createdAt)}
                    {message.sentByMe && message.readAt ? ' · قُرئت' : ''}
                  </small>
                </article>
              </div>
            ))}
          </div>

          {canSend ? (
            voiceDraft ? (
              <div className="messages-voice-draft">
                <audio controls src={voiceDraft.url} preload="metadata" />
                <div className="messages-voice-actions">
                  <button type="button" className="messages-voice-cancel" onClick={clearVoiceDraft} disabled={sending}>
                    إلغاء
                  </button>
                  <button type="button" className="messages-send" onClick={() => void sendVoice()} disabled={sending}>
                    {sending ? 'جارٍ الإرسال…' : 'إرسال الصوت'}
                  </button>
                </div>
              </div>
            ) : recording ? (
              <div className="messages-recorder" role="status">
                <span className="messages-recording-dot" aria-hidden="true" />
                <strong>جارٍ التسجيل</strong>
                <span>{String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:{String(recordSeconds % 60).padStart(2, '0')}</span>
                <div className="messages-voice-actions">
                  <button type="button" className="messages-voice-cancel" onClick={() => stopRecording(true)}>
                    إلغاء
                  </button>
                  <button type="button" className="messages-send" onClick={() => stopRecording(false)}>
                    إيقاف واستماع
                  </button>
                </div>
              </div>
            ) : (
              <form className="messages-composer messages-composer--voice" onSubmit={send}>
                <textarea
                  value={draft}
                  onChange={(event) => setDrafts((current) => ({ ...current, [selectedId]: event.target.value }))}
                  maxLength={4000}
                  rows={1}
                  placeholder="اكتب رسالة…"
                  aria-label="نص الرسالة"
                />
                <button
                  className="messages-mic"
                  type="button"
                  onClick={() => void startRecording()}
                  disabled={sending || startingRecording}
                  aria-label="تسجيل رسالة صوتية"
                >
                  🎙️
                </button>
                <button
                  className="messages-send"
                  type="submit"
                  disabled={sending || startingRecording || !draft.trim()}
                >
                  {sending ? 'جارٍ الإرسال…' : 'إرسال'}
                </button>
              </form>
            )
          ) : (
            <p className="messages-alert">إرسال الرسائل غير متاح لهذه المحادثة حالياً.</p>
          )}

          {status ? (
            <p className="messages-alert" role="status">
              {status}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="messages-placeholder">
          <div>
            <span className="messages-placeholder__icon">
              <SaadIcon name="community" size={28} />
            </span>
            <h2>اختر محادثة أو ابدأ واحدة جديدة</h2>
            <p>ابحث عن عضو يسمح بالرسائل، ثم افتح المحادثة مباشرة من القائمة.</p>
          </div>
        </div>
      )}
    </section>
  );
}
