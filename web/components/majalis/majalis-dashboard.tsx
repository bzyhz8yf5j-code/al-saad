'use client';

import Image from 'next/image';
import type { Route } from 'next';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type GroupKind =
  | 'QURAN_MEMORIZATION'
  | 'QURAN_RECITATION'
  | 'QURAN_TAFSIR';
export type GroupAudience = 'MEN' | 'WOMEN' | 'MIXED';
export type ProfileGender = 'MALE' | 'FEMALE';
export type GroupJoinMode = 'INVITE_ONLY' | 'OPEN';

type CouncilFields = {
  publicId: string;
  name: string;
  description: string | null;
  kind: GroupKind;
  audience: GroupAudience;
  joinMode: GroupJoinMode;
  capacity: number;
  scheduleLabel: string | null;
  memberCount: number;
  recitationCount?: number;
  owner?: {
    publicId: string;
    displayName: string;
  } | null;
  createdAt: string;
};

export type MemberGroupSummary = CouncilFields & {
  status: 'ACTIVE' | 'ARCHIVED';
  myRole: 'OWNER' | 'MODERATOR' | 'MEMBER';
  joinedAt?: string | null;
};

export type DiscoverableGroup = CouncilFields;

export type GroupInvitation = {
  publicId: string;
  status: 'PENDING';
  message: string | null;
  expiresAt: string;
  createdAt: string;
  group: Omit<CouncilFields, 'owner' | 'createdAt' | 'recitationCount'>;
  inviter: {
    publicId: string;
    displayName: string;
    avatarUrl: string | null;
  };
};

type Props = {
  initialGroups: MemberGroupSummary[];
  initialInvitations: GroupInvitation[];
  initialDiscoverable: DiscoverableGroup[];
  initialGender: ProfileGender | null;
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
  const direct = (value as { message?: unknown }).message;
  const nested = (value as { error?: { message?: unknown } }).error?.message;
  const message = direct ?? nested;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string').join('، ');
  }
  if (message === 'Set the account gender before creating a Quran council') {
    return 'اختر فئة المجلس لتثبيت بيانات الحساب ثم أعد المحاولة.';
  }
  if (message === 'This council is not available to this account') {
    return 'فئة المجلس لا تطابق بيانات الحساب.';
  }
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

function roleLabel(role: MemberGroupSummary['myRole']): string {
  if (role === 'OWNER') return 'مؤسس المجلس';
  if (role === 'MODERATOR') return 'مشرف';
  return 'عضو';
}

export function kindLabel(kind: GroupKind): string {
  if (kind === 'QURAN_RECITATION') return 'مجلس تسميع';
  if (kind === 'QURAN_TAFSIR') return 'مجلس تفسير';
  return 'مجلس حفظ';
}

export function audienceLabel(audience: GroupAudience): string {
  if (audience === 'MIXED') return 'مختلط';
  return audience === 'WOMEN' ? 'للنساء' : 'للرجال';
}

function audienceForGender(gender: ProfileGender): GroupAudience {
  return gender === 'FEMALE' ? 'WOMEN' : 'MEN';
}

function genderForAudience(audience: Exclude<GroupAudience, 'MIXED'>): ProfileGender {
  return audience === 'WOMEN' ? 'FEMALE' : 'MALE';
}

function joinLabel(mode: GroupJoinMode): string {
  return mode === 'OPEN' ? 'انضمام مفتوح' : 'بالدعوة';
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
  initialDiscoverable,
  initialGender,
}: Readonly<Props>) {
  const [groups, setGroups] = useState(initialGroups);
  const [invitations, setInvitations] = useState(initialInvitations);
  const [discoverable, setDiscoverable] = useState(initialDiscoverable);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<GroupKind>('QURAN_MEMORIZATION');
  const [accountGender, setAccountGender] = useState<ProfileGender | null>(initialGender);
  const [audience, setAudience] = useState<GroupAudience>(
    initialGender === 'FEMALE' ? 'WOMEN' : 'MEN',
  );
  const [joinMode, setJoinMode] = useState<GroupJoinMode>('INVITE_ONLY');
  const [capacity, setCapacity] = useState(20);
  const [scheduleLabel, setScheduleLabel] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const managedCount = useMemo(
    () => groups.filter((group) => ['OWNER', 'MODERATOR'].includes(group.myRole)).length,
    [groups],
  );
  const recitationTotal = useMemo(
    () => groups.reduce((total, group) => total + (group.recitationCount ?? 0), 0),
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

  async function refreshDiscoverable() {
    const response = await fetch('/api/majalis/groups/discover', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(safeMessage(payload));
    setDiscoverable(unwrapData<DiscoverableGroup[]>(payload) ?? []);
  }

  async function createMajlis(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setMessage('اكتب اسماً واضحاً للمجلس.');
      return;
    }

    if (accountGender && audience !== 'MIXED' && audience !== audienceForGender(accountGender)) {
      setMessage('فئة المجلس لا تطابق بيانات الحساب.');
      return;
    }

    setBusy('create');
    setMessage('');
    try {
      if (!accountGender && audience !== 'MIXED') {
        const selectedGender = genderForAudience(audience);
        const profileResponse = await csrfFetch('/api/settings/profile', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ gender: selectedGender }),
        });
        const profilePayload = (await profileResponse.json().catch(() => null)) as unknown;
        if (!profileResponse.ok) throw new Error(safeMessage(profilePayload));
        setAccountGender(selectedGender);
      }

      const response = await csrfFetch('/api/majalis/groups', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          description: description.trim() || null,
          kind,
          audience,
          joinMode,
          capacity,
          scheduleLabel: scheduleLabel.trim() || null,
        }),
      });
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      await Promise.all([refreshGroups(), refreshDiscoverable()]);
      setName('');
      setDescription('');
      setScheduleLabel('');
      setShowCreate(false);
      setMessage('تم إنشاء مجلس القرآن ويمكنك الآن فتحه وإدارته.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إنشاء المجلس');
    } finally {
      setBusy(null);
    }
  }

  async function joinCouncil(group: DiscoverableGroup) {
    setBusy('join-' + group.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/majalis/groups/' + group.publicId + '/join',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({}),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      await Promise.all([refreshGroups(), refreshDiscoverable()]);
      setMessage('تم الانضمام إلى ' + group.name + '.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر الانضمام');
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
        setMessage('تم رفض الدعوة.');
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
          <span className="eyebrow">حفظ وتسميع بإشراف واضح</span>
          <h1>مجالس القرآن</h1>
          <p>
            حلقات للحفظ والتسميع والتفسير، للرجال أو النساء أو مختلطة حسب
            اختيار المؤسس. المجلس قد يكون مفتوحاً أو خاصاً بالدعوة، والتسجيلات لا يسمعها إلا أهله.
          </p>
          <div className="majalis-hero__actions">
            <button
              className="button button--gold"
              type="button"
              onClick={() => setShowCreate((current) => !current)}
            >
              <SaadIcon name="majalis" size={20} />
              {showCreate ? 'إغلاق النموذج' : 'إنشاء مجلس قرآن'}
            </button>
            <a className="button button--glass" href="#available-majalis">
              المجالس المتاحة
            </a>
          </div>
        </div>
        <div className="majalis-hero__seal" aria-hidden="true">
          <SaadIcon name="quran" size={48} />
          <span>صحبة القرآن</span>
        </div>
      </section>

      <section className="majalis-stats" aria-label="ملخص مجالس القرآن">
        <div><span>مجالسك</span><strong>{arabicNumber(groups.length)}</strong></div>
        <div><span>تدير أو تشرف</span><strong>{arabicNumber(managedCount)}</strong></div>
        <div><span>تسميعات محفوظة</span><strong>{arabicNumber(recitationTotal)}</strong></div>
        <div><span>دعوات بانتظارك</span><strong>{arabicNumber(invitations.length)}</strong></div>
      </section>

      {showCreate ? (
        <section className="majalis-create majalis-create--council">
          <div>
            <span className="eyebrow">حلقة جديدة</span>
            <h2>اضبط المجلس من البداية</h2>
            <p>
              اختر نوع المجلس وفئته وطريقة الانضمام. المجالس الخاصة بالرجال أو
              النساء تراعي بيانات الحساب، ويمكن اختيار مجلس مختلط للجميع.
            </p>
          </div>
          <form onSubmit={createMajlis}>
            <label htmlFor="majlis-name">اسم المجلس</label>
            <input
              id="majlis-name"
              maxLength={150}
              placeholder="مثال: حلقة مراجعة سورة البقرة"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <div className="majalis-form-grid">
              <label>
                نوع المجلس
                <select value={kind} onChange={(event) => setKind(event.target.value as GroupKind)}>
                  <option value="QURAN_MEMORIZATION">حفظ ومراجعة</option>
                  <option value="QURAN_RECITATION">تسميع وتجويد</option>
                  <option value="QURAN_TAFSIR">تفسير وتدبر</option>
                </select>
              </label>
              <label>
                الفئة
                <select
                  value={audience}
                  onChange={(event) => setAudience(event.target.value as GroupAudience)}
                >
                  <option value="MEN" disabled={accountGender === 'FEMALE'}>رجال</option>
                  <option value="WOMEN" disabled={accountGender === 'MALE'}>نساء</option>
                  <option value="MIXED">مختلط</option>
                </select>
                <small>
                  {audience === 'MIXED'
                    ? 'المجلس المختلط متاح للرجال والنساء.'
                    : accountGender
                      ? 'الفئة الخاصة تراعي بيانات الحساب حفاظاً على الخصوصية.'
                      : 'سيتم تثبيت الفئة المختارة في حسابك عند إنشاء أول مجلس خاص.'}
                </small>
              </label>
              <label>
                الانضمام
                <select value={joinMode} onChange={(event) => setJoinMode(event.target.value as GroupJoinMode)}>
                  <option value="INVITE_ONLY">خاص بالدعوة</option>
                  <option value="OPEN">مفتوح حسب فئة المجلس</option>
                </select>
              </label>
              <label>
                السعة
                <input
                  type="number"
                  min={2}
                  max={100}
                  value={capacity}
                  onChange={(event) => setCapacity(Number(event.target.value))}
                />
              </label>
            </div>
            <label htmlFor="majlis-schedule">موعد الحلقة</label>
            <input
              id="majlis-schedule"
              maxLength={150}
              placeholder="مثال: الجمعة بعد صلاة المغرب"
              value={scheduleLabel}
              onChange={(event) => setScheduleLabel(event.target.value)}
            />
            <label htmlFor="majlis-description">وصف المجلس</label>
            <textarea
              id="majlis-description"
              maxLength={2000}
              placeholder="الهدف وطريقة الحفظ والمتابعة"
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
            <div><span className="eyebrow">دعوات خاصة</span><h2>مجالس دُعيت إليها</h2></div>
            <span>{arabicNumber(invitations.length)} دعوة</span>
          </div>
          <div className="majalis-invitation-grid">
            {invitations.map((invitation) => {
              const itemBusy = busy?.endsWith(invitation.publicId) ?? false;
              return (
                <article key={invitation.publicId}>
                  <div className="majalis-invitation__heading">
                    <span className="majalis-avatar">
                      {invitation.inviter.avatarUrl ? (
                        <Image
                          alt={`صورة ${invitation.inviter.displayName}`}
                          height={46}
                          src={invitation.inviter.avatarUrl}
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
                      <h3>{invitation.group.name}</h3>
                      <p>دعوة من {invitation.inviter.displayName}</p>
                    </div>
                  </div>
                  <div className="council-tags">
                    <span>{kindLabel(invitation.group.kind)}</span>
                    <span>{audienceLabel(invitation.group.audience)}</span>
                  </div>
                  {invitation.message ? <blockquote>{invitation.message}</blockquote> : null}
                  <div className="majalis-invitation__meta">
                    <span>{arabicNumber(invitation.group.memberCount)} عضو</span>
                    <span>تنتهي {expiryLabel(invitation.expiresAt)}</span>
                  </div>
                  <div className="majalis-invitation__actions">
                    <button type="button" disabled={itemBusy} onClick={() => respondToInvitation(invitation, 'accept')}>
                      قبول والانضمام
                    </button>
                    <button className="is-quiet" type="button" disabled={itemBusy} onClick={() => respondToInvitation(invitation, 'decline')}>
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
          <div><span className="eyebrow">حلقاتك</span><h2>مجالسي</h2></div>
          <span>{arabicNumber(groups.length)} مجلس</span>
        </div>
        {groups.length ? (
          <div className="majalis-list">
            {groups.map((group) => (
              <Link className="majlis-card" href={('/majalis/' + group.publicId) as Route} key={group.publicId}>
                <div className="majlis-card__icon"><SaadIcon name="quran" size={28} /></div>
                <div className="majlis-card__copy">
                  <div>
                    <span>{kindLabel(group.kind)}</span>
                    <small>{audienceLabel(group.audience)} · {roleLabel(group.myRole)}</small>
                  </div>
                  <h3>{group.name}</h3>
                  <p>{group.description || 'مجلس قرآن لأعضاء السعد.'}</p>
                  <div className="council-card-meta">
                    <span>{arabicNumber(group.memberCount)}/{arabicNumber(group.capacity)} عضو</span>
                    <span>{joinLabel(group.joinMode)}</span>
                    {group.scheduleLabel ? <span>{group.scheduleLabel}</span> : null}
                  </div>
                </div>
                <span className="majlis-card__arrow" aria-hidden="true">←</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="majalis-empty">
            <SaadIcon name="quran" size={42} />
            <h3>لم تنضم إلى مجلس قرآن بعد</h3>
            <p>اختر مجلساً مفتوحاً مناسباً أو أنشئ حلقتك الخاصة.</p>
          </div>
        )}
      </section>

      <section className="available-majalis" id="available-majalis">
        <div className="majalis-section-heading">
          <div><span className="eyebrow">للفئة المطابقة</span><h2>مجالس متاحة</h2></div>
          <span>{arabicNumber(discoverable.length)} مجلس</span>
        </div>
        {discoverable.length ? (
          <div className="available-council-grid">
            {discoverable.map((group) => (
              <article key={group.publicId}>
                <div className="council-tags">
                  <span>{kindLabel(group.kind)}</span>
                  <span>{audienceLabel(group.audience)}</span>
                </div>
                <h3>{group.name}</h3>
                <p>{group.description || 'مجلس قرآن مفتوح للفئة المطابقة.'}</p>
                <div className="council-card-meta">
                  <span>{arabicNumber(group.memberCount)}/{arabicNumber(group.capacity)} عضو</span>
                  {group.scheduleLabel ? <span>{group.scheduleLabel}</span> : null}
                </div>
                <button
                  className="button button--primary"
                  type="button"
                  disabled={busy === 'join-' + group.publicId}
                  onClick={() => joinCouncil(group)}
                >
                  {busy === 'join-' + group.publicId ? 'جارٍ الانضمام…' : 'انضم إلى المجلس'}
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="majalis-empty majalis-empty--compact">
            <strong>لا توجد مجالس مفتوحة مناسبة حالياً</strong>
            <p>المجالس الخاصة تظهر لك عند وصول دعوة، والمفتوحة تظهر حسب فئة الحساب.</p>
          </div>
        )}
      </section>

      <section className="majalis-safety">
        <SaadIcon name="security" size={25} />
        <div>
          <strong>التسميع محمي داخل المجلس</strong>
          <p>فصل الرجال والنساء والانضمام والصلاحيات تُفرض من الخادم، والتسجيل الصوتي لا يُتاح لغير الأعضاء.</p>
        </div>
      </section>

      <p className="majalis-message" aria-live="polite">{message}</p>
    </div>
  );
}
