'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type ConversationParticipant = {
  publicId: string;
  displayName: string;
  avatarUrl?: string | null;
};

export type ConversationLastMessage = {
  publicId: string;
  sentByMe: boolean;
  body?: string | null;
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
  body?: string | null;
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

function initial(value: string): string {
  return value.trim().slice(0, 1) || 'س';
}

export function MessagesWorkspace({ initialPage }: { initialPage: ConversationPage }) {
  const [conversations, setConversations] = useState(initialPage.results);
  const [selectedId, setSelectedId] = useState(initialPage.results[0]?.publicId ?? '');
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [filter, setFilter] = useState('');
  const [draft, setDraft] = useState('');
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [status, setStatus] = useState('');
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [memberQuery, setMemberQuery] = useState('');
  const [memberResults, setMemberResults] = useState<MemberResult[]>([]);
  const [memberSearching, setMemberSearching] = useState(false);
  const [openingMember, setOpeningMember] = useState('');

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
    async function loadThread() {
      setLoadingThread(true);
      setStatus('');
      try {
        const response = await fetch(
          `/api/messages/conversations/${encodeURIComponent(selectedId)}/messages?limit=50`,
          { cache: 'no-store' },
        );
        if (!response.ok) throw new Error(await errorMessage(response));
        const page = await readJson<MessagePage>(response);
        if (!cancelled) {
          setMessages(page?.messages ?? []);
          setConversations((current) =>
            current.map((conversation) =>
              conversation.publicId === selectedId
                ? { ...conversation, unreadCount: 0 }
                : conversation,
            ),
          );
        }
        void csrfFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}/read`, {
          method: 'PATCH',
        });
      } catch (error) {
        if (!cancelled) {
          setMessages([]);
          setStatus(error instanceof Error ? error.message : 'تعذر تحميل المحادثة');
        }
      } finally {
        if (!cancelled) setLoadingThread(false);
      }
    }

    void loadThread();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  async function refreshInbox() {
    if (refreshing) return;
    setRefreshing(true);
    setStatus('');
    try {
      const response = await fetch('/api/messages/conversations?limit=50', { cache: 'no-store' });
      if (!response.ok) throw new Error(await errorMessage(response));
      const page = await readJson<ConversationPage>(response);
      const next = page?.results ?? [];
      setConversations(next);
      if (selectedId && !next.some((conversation) => conversation.publicId === selectedId)) {
        setSelectedId(next[0]?.publicId ?? '');
      } else if (!selectedId && next.length) {
        setSelectedId(next[0].publicId);
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'تعذر تحديث الرسائل');
    } finally {
      setRefreshing(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || sending) return;
    const body = draft.trim();
    if (!body || body.length > 4000) return;
    setSending(true);
    setStatus('');
    try {
      const response = await csrfFetch(
        `/api/messages/conversations/${encodeURIComponent(selected.publicId)}/messages`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ body }),
        },
      );
      if (!response.ok) throw new Error(await errorMessage(response));
      const message = await readJson<DirectMessage>(response);
      if (message) setMessages((current) => [...current, message]);
      setDraft('');
      void refreshInbox();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'تعذر إرسال الرسالة');
    } finally {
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
    if (openingMember || !member.canDirectMessage) return;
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
      setSelectedId(conversation.publicId);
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
                placeholder="اسم العضو أو المعرّف"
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
              {memberResults.map((member) => (
                <article className="messages-member-result" key={member.publicId}>
                  <span className="messages-avatar" aria-hidden="true">
                    {initial(member.displayName)}
                  </span>
                  <div>
                    <strong>{member.displayName}</strong>
                    <small>
                      {[member.city, member.countryCode].filter(Boolean).join(' · ') ||
                        member.publicId}
                    </small>
                  </div>
                  <button
                    type="button"
                    disabled={!member.canDirectMessage || Boolean(openingMember)}
                    onClick={() => void openDirect(member)}
                  >
                    {openingMember === member.publicId
                      ? 'جارٍ…'
                      : member.canDirectMessage
                        ? 'مراسلة'
                        : 'خاص'}
                  </button>
                </article>
              ))}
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
                onClick={() => setSelectedId(conversation.publicId)}
              >
                <span className="messages-avatar" aria-hidden="true">
                  {initial(conversation.participant.displayName)}
                </span>
                <span className="messages-conversation__copy">
                  <strong>{conversation.participant.displayName}</strong>
                  <span>
                    {conversation.relationshipBlocked
                      ? 'التواصل متوقف بسبب الحظر'
                      : conversation.lastMessage?.body ?? 'ابدأ المحادثة'}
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
              <span className="messages-avatar" aria-hidden="true">
                {initial(selected.participant.displayName)}
              </span>
              <div>
                <strong>{selected.participant.displayName}</strong>
                <small>{selected.participant.publicId}</small>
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
                  <p>{message.body ?? 'تم حذف الرسالة'}</p>
                  <small>
                    {displayTime(message.createdAt)}
                    {message.sentByMe && message.readAt ? ' · قُرئت' : ''}
                  </small>
                </article>
              </div>
            ))}
          </div>

          {canSend ? (
            <form className="messages-composer" onSubmit={send}>
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={4000}
                rows={1}
                placeholder="اكتب رسالة…"
                aria-label="نص الرسالة"
              />
              <button
                className="messages-send"
                type="submit"
                disabled={sending || !draft.trim()}
              >
                {sending ? 'جارٍ الإرسال…' : 'إرسال'}
              </button>
            </form>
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
