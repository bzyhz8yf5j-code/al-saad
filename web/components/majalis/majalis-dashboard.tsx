'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type MemberGroupSummary = {
  publicId: string;
  name: string;
  description: string | null;
  status: 'ACTIVE' | 'ARCHIVED';
  myRole: 'OWNER' | 'MODERATOR' | 'MEMBER';
  memberCount: number;
  owner?: {
    publicId: string;
    displayName: string;
  } | null;
  joinedAt?: string | null;
  createdAt: string;
};

export type GroupInvitation = {
  publicId: string;
  status: 'PENDING';
  message: string | null;
  expiresAt: string;
  createdAt: string;
  group: {
    publicId: string;
    name: string;
    description: string | null;
    memberCount: number;
  };
  inviter: {
    publicId: string;
    displayName: string;
    avatarUrl: string | null;
  };
};

type Props = {
  initialGroups: MemberGroupSummary[];
  initialInvitations: GroupInvitation[];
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

function roleLabel(role: MemberGroupSummary['myRole']): string {
  if (role === 'OWNER') return 'مؤسس المجلس';
  if (role === 'MODERATOR') return 'مشرف';
  return 'عضو';
}

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

function expiryLabel(value: string): string {
  return new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    day: 'numeric',
    month: 'long',
  }).format(new Date(value));
}

export function MajalisDashboard({
  initialGroups,
  initialInvitations,
}: Readonly<Props>) {
  const [groups, setGroups] = useState(initialGroups);
  const [invitations, setInvitations] = useState(initialInvitations);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const managedCount = useMemo(
    () => groups.filter((group) => ['OWNER', 'MODERATOR'].includes(group.myRole)).length,
    [groups],
  );
  const memberTotal = useMemo(
    () => groups.reduce((total, group) => total + group.memberCount, 0),
    [groups],
  );

  async function refreshGroups() {
    const response = await fetch('/api/majalis/groups', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(safeMessage(payload));
    const next = unwrapData<MemberGroupSummary[]>(payload);
    if (next) setGroups(next);
  }

  async function createMajlis(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setMessage('اكتب اسماً واضحاً للمجلس.');
      return;
    }

    setBusy('create');
    setMessage('');
    try {
      const response = await csrfFetch('/api/majalis/groups', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          description: description.trim() || null,
        }),
      });
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      await refreshGroups();
      setName('');
      setDescription('');
      setShowCreate(false);
      setMessage('تم إنشاء المجلس الخاص. يمكنك فتحه ودعوة الأعضاء.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إنشاء المجلس');
    } finally {
      setBusy(null);
    }
  }

  async function respondToInvitation(
    invitation: GroupInvitation,
    action: 'accept' | 'decline',
  ) {
    setBusy(action + '-' + invitation.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/majalis/invitations/' + invitation.publicId + '/' + action,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({}),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      setInvitations((current) =>
        current.filter((item) => item.publicId !== invitation.publicId),
      );
      if (action === 'accept') {
        await refreshGroups();
        setMessage('تم قبول الدعوة وإضافة المجلس إلى قائمتك.');
      } else {
        setMessage('تم رفض الدعوة بهدوء.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث الدعوة');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="majalis-dashboard">
      <section className="majalis-hero">
        <div>
          <span className="eyebrow">صحبة نافعة بإشراف واضح</span>
          <h1>مجالس السعد</h1>
          <p>
            مجالس خاصة للقرآن والعلم والذكر. العضوية بالدعوة فقط، وإعدادات
            الخصوصية والحظر تبقى نافذة على كل تفاعل.
          </p>
          <div className="majalis-hero__actions">
            <button
              className="button button--gold"
              type="button"
              onClick={() => setShowCreate((current) => !current)}
            >
              <SaadIcon name="majalis" size={20} />
              {showCreate ? 'إغلاق النموذج' : 'إنشاء مجلس خاص'}
            </button>
            <a className="button button--glass" href="#my-majalis">
              عرض مجالسي
            </a>
          </div>
        </div>
        <div className="majalis-hero__seal" aria-hidden="true">
          <SaadIcon name="majalis" size={48} />
          <span>مجالس خاصة</span>
        </div>
      </section>

      <section className="majalis-stats" aria-label="ملخص مجالس السعد">
        <div>
          <span>مجالسك</span>
          <strong>{arabicNumber(groups.length)}</strong>
        </div>
        <div>
          <span>تدير أو تشرف</span>
          <strong>{arabicNumber(managedCount)}</strong>
        </div>
        <div>
          <span>إجمالي الأعضاء</span>
          <strong>{arabicNumber(memberTotal)}</strong>
        </div>
        <div>
          <span>دعوات بانتظارك</span>
          <strong>{arabicNumber(invitations.length)}</strong>
        </div>
      </section>

      {showCreate ? (
        <section className="majalis-create">
          <div>
            <span className="eyebrow">مجلس جديد</span>
            <h2>ابدأ دائرة صغيرة وواضحة</h2>
            <p>
              اذكر نوع المجلس وهدفه في الوصف. يبقى مغلقاً ولا ينضم إليه أحد
              إلا بعد دعوة وقبول.
            </p>
          </div>
          <form onSubmit={createMajlis}>
            <label htmlFor="majlis-name">اسم المجلس</label>
            <input
              id="majlis-name"
              maxLength={150}
              placeholder="مثال: مجلس مراجعة سورة البقرة"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <label htmlFor="majlis-description">وصف المجلس</label>
            <textarea
              id="majlis-description"
              maxLength={2000}
              placeholder="الهدف، الموعد المقترح، وطريقة المتابعة"
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
            <button
              className="button button--primary"
              type="submit"
              disabled={busy === 'create' || name.trim().length < 2}
            >
              {busy === 'create' ? 'جارٍ إنشاء المجلس…' : 'إنشاء المجلس'}
            </button>
          </form>
        </section>
      ) : null}

      {invitations.length ? (
        <section className="majalis-invitations">
          <div className="majalis-section-heading">
            <div>
              <span className="eyebrow">دعوات خاصة</span>
              <h2>مجالس دُعيت إليها</h2>
            </div>
            <span>{arabicNumber(invitations.length)} دعوة</span>
          </div>
          <div className="majalis-invitation-grid">
            {invitations.map((invitation) => {
              const itemBusy = busy?.endsWith(invitation.publicId) ?? false;
              return (
                <article key={invitation.publicId}>
                  <div className="majalis-invitation__heading">
                    <span className="majalis-avatar" aria-hidden="true">
                      {invitation.inviter.displayName.trim().charAt(0) || 'س'}
                    </span>
                    <div>
                      <h3>{invitation.group.name}</h3>
                      <p>دعوة من {invitation.inviter.displayName}</p>
                    </div>
                  </div>
                  {invitation.group.description ? (
                    <p>{invitation.group.description}</p>
                  ) : null}
                  {invitation.message ? (
                    <blockquote>{invitation.message}</blockquote>
                  ) : null}
                  <div className="majalis-invitation__meta">
                    <span>{arabicNumber(invitation.group.memberCount)} عضو</span>
                    <span>تنتهي {expiryLabel(invitation.expiresAt)}</span>
                  </div>
                  <div className="majalis-invitation__actions">
                    <button
                      type="button"
                      disabled={itemBusy}
                      onClick={() => respondToInvitation(invitation, 'accept')}
                    >
                      قبول والانضمام
                    </button>
                    <button
                      className="is-quiet"
                      type="button"
                      disabled={itemBusy}
                      onClick={() => respondToInvitation(invitation, 'decline')}
                    >
                      رفض
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="my-majalis" id="my-majalis">
        <div className="majalis-section-heading">
          <div>
            <span className="eyebrow">مساحتك الخاصة</span>
            <h2>مجالسي</h2>
          </div>
          <span>{arabicNumber(groups.length)} مجلس</span>
        </div>

        {groups.length ? (
          <div className="majalis-list">
            {groups.map((group) => (
              <Link
                className="majlis-card"
                href={('/majalis/' + group.publicId) as Route}
                key={group.publicId}
              >
                <div className="majlis-card__icon">
                  <SaadIcon name="majalis" size={28} />
                </div>
                <div className="majlis-card__copy">
                  <div>
                    <span>{roleLabel(group.myRole)}</span>
                    <small>{arabicNumber(group.memberCount)} عضو</small>
                  </div>
                  <h3>{group.name}</h3>
                  <p>{group.description || 'مجلس خاص بأعضاء السعد.'}</p>
                </div>
                <span className="majlis-card__arrow" aria-hidden="true">←</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="majalis-empty">
            <SaadIcon name="majalis" size={42} />
            <h3>لم تنضم إلى مجلس بعد</h3>
            <p>أنشئ مجلساً خاصاً أو انتظر دعوة من مشرف مجلس تثق به.</p>
            <button
              className="button button--primary"
              type="button"
              onClick={() => setShowCreate(true)}
            >
              إنشاء أول مجلس
            </button>
          </div>
        )}
      </section>

      <section className="majalis-safety">
        <SaadIcon name="security" size={25} />
        <div>
          <strong>الخصوصية قبل التوسّع</strong>
          <p>
            المجالس في هذه المرحلة خاصة بالدعوات. البحث يحترم إظهار الملف،
            والحظر، والسماح بدعوات المجموعات.
          </p>
        </div>
      </section>

      <p className="majalis-message" aria-live="polite">{message}</p>
    </div>
  );
}
