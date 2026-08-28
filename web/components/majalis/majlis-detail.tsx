'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type MemberGroupDetail = {
  publicId: string;
  name: string;
  description: string | null;
  status: 'ACTIVE' | 'ARCHIVED';
  myRole: 'OWNER' | 'MODERATOR' | 'MEMBER';
  joinedAt: string;
  createdAt: string;
  members: Array<{
    publicId: string;
    displayName: string;
    avatarUrl: string | null;
    role: 'OWNER' | 'MODERATOR' | 'MEMBER';
    joinedAt: string;
  }>;
};

type MemberSearchResult = {
  publicId: string;
  displayName: string;
  fullName: string | null;
  city: string | null;
  avatarUrl: string | null;
  canInviteToGroup: boolean;
};

type MemberSearchPage = {
  results: MemberSearchResult[];
  nextCursor: string | null;
};

function unwrapData<T>(value: unknown): T | null {
  if (!value || typeof value !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(value, 'data')) {
    return (value as { data: T }).data;
  }
  return value as T;
}

function safeMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const message = (value as { message?: unknown }).message;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string').join('، ');
  }
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

function roleLabel(role: MemberGroupDetail['myRole']): string {
  if (role === 'OWNER') return 'مؤسس المجلس';
  if (role === 'MODERATOR') return 'مشرف';
  return 'عضو';
}

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

function dateLabel(value: string): string {
  return new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));
}

export function MajlisDetail({
  initialGroup,
}: Readonly<{ initialGroup: MemberGroupDetail }>) {
  const [query, setQuery] = useState('');
  const [invitationMessage, setInvitationMessage] = useState('');
  const [results, setResults] = useState<MemberSearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const canManage = ['OWNER', 'MODERATOR'].includes(initialGroup.myRole);
  const memberIds = useMemo(
    () => new Set(initialGroup.members.map((member) => member.publicId)),
    [initialGroup.members],
  );

  async function searchMembers(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = query.trim();
    if (clean.length < 2) {
      setMessage('اكتب حرفين على الأقل للبحث.');
      return;
    }

    setBusy('search');
    setMessage('');
    try {
      const response = await fetch(
        '/api/majalis/members/search?q=' + encodeURIComponent(clean),
        { cache: 'no-store', credentials: 'same-origin' },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      const page = unwrapData<MemberSearchPage>(payload);
      setResults(
        (page?.results ?? []).filter((member) => !memberIds.has(member.publicId)),
      );
      setSearched(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر البحث عن الأعضاء');
    } finally {
      setBusy(null);
    }
  }

  async function invite(member: MemberSearchResult) {
    setBusy('invite-' + member.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/majalis/groups/' +
          initialGroup.publicId +
          '/invitations/' +
          member.publicId,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            message: invitationMessage.trim() || null,
          }),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      setResults((current) =>
        current.filter((item) => item.publicId !== member.publicId),
      );
      setMessage('تم إرسال الدعوة إلى ' + member.displayName + '.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إرسال الدعوة');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="majlis-detail">
      <section className="majlis-detail__hero">
        <div>
          <Link className="majlis-back-link" href="/majalis">مجالس السعد ←</Link>
          <span className="eyebrow">مجلس خاص</span>
          <h1>{initialGroup.name}</h1>
          <p>{initialGroup.description || 'مجلس خاص بأعضاء السعد.'}</p>
          <div className="majlis-detail__meta">
            <span>{roleLabel(initialGroup.myRole)}</span>
            <span>{arabicNumber(initialGroup.members.length)} عضو</span>
            <span>منذ {dateLabel(initialGroup.createdAt)}</span>
          </div>
        </div>
        <div className="majlis-detail__mark" aria-hidden="true">
          <SaadIcon name="majalis" size={44} />
        </div>
      </section>

      <div className="majlis-detail__grid">
        <section className="majlis-members">
          <div className="majalis-section-heading">
            <div>
              <span className="eyebrow">أهل المجلس</span>
              <h2>الأعضاء</h2>
            </div>
            <span>{arabicNumber(initialGroup.members.length)} عضو</span>
          </div>
          <div className="majlis-member-list">
            {initialGroup.members.map((member) => (
              <article key={member.publicId}>
                <span className="majalis-avatar" aria-hidden="true">
                  {member.displayName.trim().charAt(0) || 'س'}
                </span>
                <div>
                  <strong>{member.displayName}</strong>
                  <small>{roleLabel(member.role)}</small>
                </div>
                <span>انضم {dateLabel(member.joinedAt)}</span>
              </article>
            ))}
          </div>
        </section>

        <aside className="majlis-guidance">
          <SaadIcon name="security" size={26} />
          <h2>ميثاق المجلس</h2>
          <ul>
            <li>صحبة نافعة وكلام واضح ومحترم.</li>
            <li>لا تظهر بيانات العضو إلا وفق اختياراته.</li>
            <li>الحظر وإعدادات الدعوات تُطبّق قبل أي انضمام.</li>
            <li>العضوية لا تتم إلا بعد قبول الدعوة.</li>
          </ul>
        </aside>
      </div>

      {canManage ? (
        <section className="majlis-invite">
          <div>
            <span className="eyebrow">إدارة المجلس</span>
            <h2>دعوة عضو</h2>
            <p>
              ابحث بالاسم الظاهر أو المعرّف. لن يظهر من يمنع البحث أو الدعوات
              وفق إعدادات الخصوصية والحظر.
            </p>
          </div>

          <form className="majlis-search" onSubmit={searchMembers}>
            <label htmlFor="member-query">ابحث عن عضو</label>
            <div>
              <input
                id="member-query"
                maxLength={80}
                placeholder="اكتب الاسم أو معرّف العضو"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button
                type="submit"
                disabled={busy === 'search' || query.trim().length < 2}
              >
                {busy === 'search' ? 'جارٍ البحث…' : 'بحث'}
              </button>
            </div>
            <label htmlFor="invitation-message">رسالة الدعوة الاختيارية</label>
            <textarea
              id="invitation-message"
              maxLength={500}
              placeholder="مثال: نلتقي لمراجعة الورد كل جمعة"
              rows={3}
              value={invitationMessage}
              onChange={(event) => setInvitationMessage(event.target.value)}
            />
          </form>

          {results.length ? (
            <div className="majlis-search-results">
              {results.map((member) => (
                <article key={member.publicId}>
                  <span className="majalis-avatar" aria-hidden="true">
                    {member.displayName.trim().charAt(0) || 'س'}
                  </span>
                  <div>
                    <strong>{member.displayName}</strong>
                    <small>{member.city || 'عضو السعد'}</small>
                  </div>
                  <button
                    type="button"
                    disabled={
                      busy === 'invite-' + member.publicId ||
                      !member.canInviteToGroup
                    }
                    onClick={() => invite(member)}
                  >
                    {busy === 'invite-' + member.publicId
                      ? 'جارٍ الإرسال…'
                      : member.canInviteToGroup
                        ? 'إرسال دعوة'
                        : 'الدعوات مغلقة'}
                  </button>
                </article>
              ))}
            </div>
          ) : searched ? (
            <div className="majlis-search-empty">
              <strong>لا توجد نتيجة متاحة للدعوة</strong>
              <p>قد يكون العضو موجوداً في المجلس أو لا يسمح بدعوات المجموعات.</p>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="majlis-stage-note">
        <SaadIcon name="pause" size={24} />
        <div>
          <strong>هذه المرحلة تركّز على المجلس الآمن</strong>
          <p>
            إنشاء المجلس والعضوية والدعوات تعمل الآن. أدوات الحلقة المتخصصة
            تُضاف بعد اعتماد إشرافها واختبارها، حتى لا نخلطها بمحادثات عامة.
          </p>
        </div>
      </section>

      <p className="majalis-message" aria-live="polite">{message}</p>
    </div>
  );
}
