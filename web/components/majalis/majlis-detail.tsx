'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import {
  audienceLabel,
  kindLabel,
  type GroupAudience,
  type GroupJoinMode,
  type GroupKind,
} from '@/components/majalis/majalis-dashboard';
import { csrfFetch } from '@/lib/csrf-fetch';

export type MemberGroupDetail = {
  publicId: string;
  name: string;
  description: string | null;
  kind: GroupKind;
  audience: GroupAudience;
  joinMode: GroupJoinMode;
  capacity: number;
  scheduleLabel: string | null;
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

export type GroupRecitation = {
  publicId: string;
  title: string;
  surahNumber: number | null;
  fromAyah: number | null;
  toAyah: number | null;
  status: 'SUBMITTED' | 'APPROVED' | 'NEEDS_RETRY';
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  audioUrl: string;
  submitter: {
    publicId: string;
    displayName: string;
  };
  supervisor: {
    publicId: string;
    displayName: string;
  } | null;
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

function statusLabel(status: GroupRecitation['status']): string {
  if (status === 'APPROVED') return 'مُجاز';
  if (status === 'NEEDS_RETRY') return 'يحتاج إعادة';
  return 'بانتظار المشرف';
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
  initialRecitations,
}: Readonly<{
  initialGroup: MemberGroupDetail;
  initialRecitations: GroupRecitation[];
}>) {
  const [members, setMembers] = useState(initialGroup.members);
  const [recitations, setRecitations] = useState(initialRecitations);
  const [title, setTitle] = useState('');
  const [surahNumber, setSurahNumber] = useState('');
  const [fromAyah, setFromAyah] = useState('');
  const [toAyah, setToAyah] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [query, setQuery] = useState('');
  const [invitationMessage, setInvitationMessage] = useState('');
  const [results, setResults] = useState<MemberSearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const canManage = ['OWNER', 'MODERATOR'].includes(initialGroup.myRole);
  const isOwner = initialGroup.myRole === 'OWNER';
  const memberIds = useMemo(
    () => new Set(members.map((member) => member.publicId)),
    [members],
  );

  async function refreshRecitations() {
    const response = await fetch(
      '/api/majalis/groups/' + initialGroup.publicId + '/recitations',
      { cache: 'no-store', credentials: 'same-origin' },
    );
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(safeMessage(payload));
    setRecitations(unwrapData<GroupRecitation[]>(payload) ?? []);
  }

  async function submitRecitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!audioFile || title.trim().length < 2) {
      setMessage('اكتب عنوان التسميع واختر ملفاً صوتياً.');
      return;
    }

    const data = new FormData();
    data.set('title', title.trim());
    if (surahNumber) data.set('surahNumber', surahNumber);
    if (fromAyah) data.set('fromAyah', fromAyah);
    if (toAyah) data.set('toAyah', toAyah);
    data.set('audio', audioFile);

    setBusy('submit-recitation');
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/majalis/groups/' + initialGroup.publicId + '/recitations',
        { method: 'POST', body: data },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      await refreshRecitations();
      setTitle('');
      setSurahNumber('');
      setFromAyah('');
      setToAyah('');
      setAudioFile(null);
      const input = document.getElementById('recitation-audio') as HTMLInputElement | null;
      if (input) input.value = '';
      setMessage('تم رفع التسميع بأمان وإرساله إلى المشرف.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر رفع التسميع');
    } finally {
      setBusy(null);
    }
  }

  async function reviewRecitation(
    recitation: GroupRecitation,
    status: 'APPROVED' | 'NEEDS_RETRY',
  ) {
    setBusy('review-' + recitation.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/majalis/groups/' +
          initialGroup.publicId +
          '/recitations/' +
          recitation.publicId,
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            status,
            reviewNote: reviewNotes[recitation.publicId]?.trim() || null,
          }),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      await refreshRecitations();
      setMessage(status === 'APPROVED' ? 'تم اعتماد التسميع.' : 'تم طلب إعادة التسميع.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ المراجعة');
    } finally {
      setBusy(null);
    }
  }

  async function updateMemberRole(
    memberPublicId: string,
    role: 'MODERATOR' | 'MEMBER',
  ) {
    setBusy('role-' + memberPublicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/majalis/groups/' +
          initialGroup.publicId +
          '/members/' +
          memberPublicId,
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ role }),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      setMembers((current) =>
        current.map((member) =>
          member.publicId === memberPublicId ? { ...member, role } : member,
        ),
      );
      setMessage(
        role === 'MODERATOR'
          ? 'تم تعيين العضو مشرفاً على التسميع.'
          : 'تمت إعادة العضو إلى عضوية المجلس.',
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث دور العضو');
    } finally {
      setBusy(null);
    }
  }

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
          body: JSON.stringify({ message: invitationMessage.trim() || null }),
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
          <Link className="majlis-back-link" href="/majalis">مجالس القرآن ←</Link>
          <div className="council-tags council-tags--hero">
            <span>{kindLabel(initialGroup.kind)}</span>
            <span>{audienceLabel(initialGroup.audience)}</span>
            <span>{initialGroup.joinMode === 'OPEN' ? 'مفتوح' : 'بالدعوة'}</span>
          </div>
          <h1>{initialGroup.name}</h1>
          <p>{initialGroup.description || 'مجلس قرآن لأعضاء السعد.'}</p>
          <div className="majlis-detail__meta">
            <span>{roleLabel(initialGroup.myRole)}</span>
            <span>{arabicNumber(members.length)}/{arabicNumber(initialGroup.capacity)} عضو</span>
            {initialGroup.scheduleLabel ? <span>{initialGroup.scheduleLabel}</span> : null}
          </div>
        </div>
        <div className="majlis-detail__mark" aria-hidden="true">
          <SaadIcon name="quran" size={44} />
        </div>
      </section>

      <section className="recitation-studio">
        <div className="majalis-section-heading">
          <div>
            <span className="eyebrow">التسميع الصوتي</span>
            <h2>أرسل وردك للمشرف</h2>
          </div>
          <span>{arabicNumber(recitations.length)} تسميع</span>
        </div>
        <form className="recitation-form" onSubmit={submitRecitation}>
          <label>
            عنوان التسميع
            <input
              maxLength={150}
              placeholder="مثال: سورة الفاتحة"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <div className="recitation-range">
            <label>
              رقم السورة
              <input type="number" min={1} max={114} value={surahNumber} onChange={(event) => setSurahNumber(event.target.value)} />
            </label>
            <label>
              من آية
              <input type="number" min={1} value={fromAyah} onChange={(event) => setFromAyah(event.target.value)} />
            </label>
            <label>
              إلى آية
              <input type="number" min={1} value={toAyah} onChange={(event) => setToAyah(event.target.value)} />
            </label>
          </div>
          <label className="recitation-file">
            التسجيل الصوتي
            <input
              id="recitation-audio"
              type="file"
              accept="audio/mpeg,audio/mp4,audio/ogg,.mp3,.m4a,.ogg"
              onChange={(event) => setAudioFile(event.target.files?.[0] ?? null)}
            />
            <small>MP3 أو M4A أو OGG، بحد أقصى ١٥ ميغابايت.</small>
          </label>
          <button className="button button--primary" type="submit" disabled={busy === 'submit-recitation' || !audioFile}>
            {busy === 'submit-recitation' ? 'جارٍ رفع التسميع…' : 'إرسال التسميع'}
          </button>
        </form>

        <div className="recitation-list">
          {recitations.length ? recitations.map((recitation) => (
            <article className={'recitation-card recitation-card--' + recitation.status.toLowerCase()} key={recitation.publicId}>
              <div className="recitation-card__heading">
                <div>
                  <span className="recitation-status">{statusLabel(recitation.status)}</span>
                  <h3>{recitation.title}</h3>
                  <p>
                    بصوت {recitation.submitter.displayName}
                    {recitation.surahNumber ? ' · سورة ' + arabicNumber(recitation.surahNumber) : ''}
                    {recitation.fromAyah && recitation.toAyah ? ' · الآيات ' + arabicNumber(recitation.fromAyah) + '–' + arabicNumber(recitation.toAyah) : ''}
                  </p>
                </div>
                <small>{dateLabel(recitation.createdAt)}</small>
              </div>
              <audio
                controls
                preload="none"
                src={
                  '/api/majalis/groups/' +
                  initialGroup.publicId +
                  '/recitations/' +
                  recitation.publicId +
                  '/audio'
                }
              >
                المتصفح لا يدعم تشغيل الصوت.
              </audio>
              {recitation.reviewNote ? (
                <blockquote>
                  <strong>{recitation.supervisor?.displayName || 'المشرف'}:</strong>{' '}
                  {recitation.reviewNote}
                </blockquote>
              ) : null}
              {canManage ? (
                <div className="recitation-review">
                  <textarea
                    maxLength={1000}
                    rows={2}
                    placeholder="ملاحظة المشرف الاختيارية"
                    value={reviewNotes[recitation.publicId] ?? ''}
                    onChange={(event) => setReviewNotes((current) => ({
                      ...current,
                      [recitation.publicId]: event.target.value,
                    }))}
                  />
                  <div>
                    <button type="button" disabled={busy === 'review-' + recitation.publicId} onClick={() => reviewRecitation(recitation, 'APPROVED')}>
                      اعتماد
                    </button>
                    <button className="is-quiet" type="button" disabled={busy === 'review-' + recitation.publicId} onClick={() => reviewRecitation(recitation, 'NEEDS_RETRY')}>
                      طلب إعادة
                    </button>
                  </div>
                </div>
              ) : null}
            </article>
          )) : (
            <div className="majalis-empty majalis-empty--compact">
              <strong>لا توجد تسميعات بعد</strong>
              <p>ارفع أول تسجيل ليظهر للمشرف وأعضاء المجلس فقط.</p>
            </div>
          )}
        </div>
      </section>

      <div className="majlis-detail__grid">
        <section className="majlis-members">
          <div className="majalis-section-heading">
            <div><span className="eyebrow">أهل المجلس</span><h2>الأعضاء</h2></div>
            <span>{arabicNumber(members.length)} عضو</span>
          </div>
          <div className="majlis-member-list">
            {members.map((member) => (
              <article key={member.publicId}>
                <span className="majalis-avatar" aria-hidden="true">{member.displayName.trim().charAt(0) || 'س'}</span>
                <div><strong>{member.displayName}</strong><small>{roleLabel(member.role)}</small></div>
                <div className="council-role-actions">
                  <span>انضم {dateLabel(member.joinedAt)}</span>
                  {isOwner && member.role !== 'OWNER' ? (
                    <button
                      type="button"
                      disabled={busy === 'role-' + member.publicId}
                      onClick={() => updateMemberRole(
                        member.publicId,
                        member.role === 'MODERATOR' ? 'MEMBER' : 'MODERATOR',
                      )}
                    >
                      {member.role === 'MODERATOR' ? 'إلغاء الإشراف' : 'تعيين مشرف'}
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
        <aside className="majlis-guidance">
          <SaadIcon name="security" size={26} />
          <h2>حماية الحلقة</h2>
          <ul>
            <li>المجلس متاح لفئته المحددة فقط.</li>
            <li>الصوت لا يخرج خارج عضوية المجلس.</li>
            <li>الاعتماد أو طلب الإعادة للمشرفين فقط.</li>
            <li>الحظر وإعدادات الدعوات تبقى نافذة.</li>
          </ul>
        </aside>
      </div>

      {canManage ? (
        <section className="majlis-invite">
          <div>
            <span className="eyebrow">إدارة المجلس</span>
            <h2>دعوة عضو من الفئة نفسها</h2>
            <p>البحث يحترم الخصوصية والحظر، والخادم يرفض أي دعوة لا تطابق فئة المجلس.</p>
          </div>
          <form className="majlis-search" onSubmit={searchMembers}>
            <label htmlFor="member-query">ابحث عن عضو</label>
            <div>
              <input id="member-query" maxLength={80} placeholder="اكتب الاسم أو معرّف العضو" value={query} onChange={(event) => setQuery(event.target.value)} />
              <button type="submit" disabled={busy === 'search' || query.trim().length < 2}>
                {busy === 'search' ? 'جارٍ البحث…' : 'بحث'}
              </button>
            </div>
            <label htmlFor="invitation-message">رسالة الدعوة الاختيارية</label>
            <textarea id="invitation-message" maxLength={500} placeholder="مثال: نلتقي لمراجعة الورد كل جمعة" rows={3} value={invitationMessage} onChange={(event) => setInvitationMessage(event.target.value)} />
          </form>
          {results.length ? (
            <div className="majlis-search-results">
              {results.map((member) => (
                <article key={member.publicId}>
                  <span className="majalis-avatar" aria-hidden="true">{member.displayName.trim().charAt(0) || 'س'}</span>
                  <div><strong>{member.displayName}</strong><small>{member.city || 'عضو السعد'}</small></div>
                  <button
                    type="button"
                    disabled={busy === 'invite-' + member.publicId || !member.canInviteToGroup}
                    onClick={() => invite(member)}
                  >
                    {busy === 'invite-' + member.publicId ? 'جارٍ الإرسال…' : member.canInviteToGroup ? 'إرسال دعوة' : 'الدعوات مغلقة'}
                  </button>
                </article>
              ))}
            </div>
          ) : searched ? (
            <div className="majlis-search-empty">
              <strong>لا توجد نتيجة متاحة للدعوة</strong>
              <p>قد يكون العضو موجوداً أو لا يسمح بالدعوات أو لا يطابق فئة المجلس.</p>
            </div>
          ) : null}
        </section>
      ) : null}

      <p className="majalis-message" aria-live="polite">{message}</p>
    </div>
  );
}
