'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { MajlisLiveAudioRoom } from '@/components/majalis/majlis-live-audio-room';
import { MajlisResourceReader } from '@/components/majalis/majlis-resource-reader';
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

function MemberAvatar({
  displayName,
  avatarUrl,
}: Readonly<{ displayName: string; avatarUrl: string | null }>) {
  return (
    <span className="majalis-avatar">
      {avatarUrl ? (
        <Image alt={`صورة ${displayName}`} height={46} src={avatarUrl} unoptimized width={46} />
      ) : (
        <Image alt="السعد" height={46} src="/brand/al-saad-app-icon-192.png" width={46} />
      )}
    </span>
  );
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

export function MajlisDetail({ initialGroup }: Readonly<{ initialGroup: MemberGroupDetail }>) {
  const router = useRouter();
  const [members, setMembers] = useState(initialGroup.members);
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

  async function updateMemberRole(memberPublicId: string, role: 'MODERATOR' | 'MEMBER') {
    setBusy('role-' + memberPublicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/majalis/groups/' + initialGroup.publicId + '/members/' + memberPublicId,
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ role }),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      setMembers((current) => current.map((member) =>
        member.publicId === memberPublicId ? { ...member, role } : member,
      ));
      setMessage(role === 'MODERATOR' ? 'تم تعيين العضو مشرفاً على المجلس.' : 'تمت إعادة العضو إلى عضوية المجلس.');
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
      setResults((page?.results ?? []).filter((member) => !memberIds.has(member.publicId)));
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
        '/api/majalis/groups/' + initialGroup.publicId + '/invitations/' + member.publicId,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ message: invitationMessage.trim() || null }),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      setResults((current) => current.filter((item) => item.publicId !== member.publicId));
      setMessage('تم إرسال الدعوة إلى ' + member.displayName + '.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إرسال الدعوة');
    } finally {
      setBusy(null);
    }
  }

  async function deleteCouncil() {
    const confirmed = window.confirm(
      'حذف المجلس؟ سيُغلق البث الحالي ويختفي المجلس من القوائم. لا يمكن التراجع من الواجهة.',
    );
    if (!confirmed) return;

    setBusy('delete-council');
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/majalis/groups/' + initialGroup.publicId,
        { method: 'DELETE' },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      router.push('/majalis');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حذف المجلس');
      setBusy(null);
    }
  }

  return (
    <div className="majlis-detail">
      <section className="majlis-detail__hero">
        <div>
          <Link className="majlis-back-link" href="/majalis">مجالس السعد ←</Link>
          <div className="council-tags council-tags--hero">
            <span>{kindLabel(initialGroup.kind)}</span>
            <span>{audienceLabel(initialGroup.audience)}</span>
            <span>{initialGroup.joinMode === 'OPEN' ? 'مفتوح' : 'بالدعوة'}</span>
          </div>
          <h1>{initialGroup.name}</h1>
          <p>{initialGroup.description || 'دورة صوتية مباشرة لأعضاء السعد.'}</p>
          <div className="majlis-detail__meta">
            <span>{roleLabel(initialGroup.myRole)}</span>
            <span>{arabicNumber(members.length)}/{arabicNumber(initialGroup.capacity)} عضو</span>
            {initialGroup.scheduleLabel ? <span>{initialGroup.scheduleLabel}</span> : null}
          </div>
          {isOwner ? (
            <button
              className="button button--ghost"
              type="button"
              disabled={busy !== null}
              onClick={deleteCouncil}
            >
              {busy === 'delete-council' ? 'جارٍ حذف المجلس…' : 'حذف المجلس'}
            </button>
          ) : null}
        </div>
        <div className="majlis-detail__mark" aria-hidden="true">
          <SaadIcon name="quran" size={44} />
        </div>
      </section>

      <div className="majlis-learning-grid">
        <MajlisLiveAudioRoom groupPublicId={initialGroup.publicId} canManage={canManage} />
        <MajlisResourceReader />
      </div>

      <div className="majlis-detail__grid">
        <section className="majlis-members">
          <div className="majalis-section-heading">
            <div><span className="eyebrow">أهل المجلس</span><h2>الأعضاء</h2></div>
            <span>{arabicNumber(members.length)} عضو</span>
          </div>
          <div className="majlis-member-list">
            {members.map((member) => (
              <article key={member.publicId}>
                <MemberAvatar avatarUrl={member.avatarUrl} displayName={member.displayName} />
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
          <h2>خصوصية المجلس</h2>
          <ul>
            <li>الصوت مباشر بين الحاضرين ولا يُحفظ كتسجيل.</li>
            <li>الميكروفون لا يفتح إلا بموافقة العضو.</li>
            <li>بدء المجلس وإنهاؤه للمشرفين فقط.</li>
            <li>القرآن يبقى مفتوحاً داخل الدورة أثناء الاستماع.</li>
          </ul>
        </aside>
      </div>

      {canManage ? (
        <section className="majlis-invite">
          <div>
            <span className="eyebrow">إدارة المجلس</span>
            <h2>{initialGroup.audience === 'MIXED' ? 'دعوة عضو للمجلس المختلط' : 'دعوة عضو من الفئة نفسها'}</h2>
            <p>{initialGroup.audience === 'MIXED' ? 'المجلس المختلط يقبل الرجال والنساء مع بقاء قواعد الخصوصية والحظر.' : 'البحث يحترم الخصوصية والحظر، والخادم يرفض أي دعوة لا تطابق فئة المجلس.'}</p>
          </div>
          <form className="majlis-search" onSubmit={searchMembers}>
            <label htmlFor="member-query">ابحث عن عضو</label>
            <div>
              <input id="member-query" maxLength={80} placeholder="اكتب الاسم أو معرّف العضو" value={query} onChange={(event) => setQuery(event.target.value)} />
              <button type="submit" disabled={busy === 'search'}>{busy === 'search' ? 'جارٍ البحث…' : 'بحث'}</button>
            </div>
            <label htmlFor="invitation-message">رسالة اختيارية</label>
            <textarea id="invitation-message" maxLength={500} rows={2} value={invitationMessage} onChange={(event) => setInvitationMessage(event.target.value)} />
          </form>
          {searched ? (
            <div className="majlis-search-results">
              {results.length ? results.map((member) => (
                <article key={member.publicId}>
                  <MemberAvatar avatarUrl={member.avatarUrl} displayName={member.displayName} />
                  <div><strong>{member.displayName}</strong><small>{member.city || 'عضو السعد'}</small></div>
                  <button type="button" disabled={busy === 'invite-' + member.publicId || !member.canInviteToGroup} onClick={() => invite(member)}>
                    {member.canInviteToGroup ? 'إرسال دعوة' : 'غير متاح'}
                  </button>
                </article>
              )) : <p>لا توجد نتائج قابلة للدعوة.</p>}
            </div>
          ) : null}
        </section>
      ) : null}

      <p className="majalis-message" aria-live="polite">{message}</p>
    </div>
  );
}
