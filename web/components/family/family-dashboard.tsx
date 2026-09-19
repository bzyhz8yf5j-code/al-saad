'use client';

import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { MemberAvatar } from '@/components/member/member-avatar';
import { csrfFetch } from '@/lib/csrf-fetch';
import styles from './family-dashboard.module.css';

export type FamilySummary = {
  publicId: string;
  name: string;
  description: string | null;
  myRole: 'OWNER' | 'MEMBER';
  memberCount: number;
  reminderEnabled: boolean;
  reminderTime: string | null;
  joinedAt: string;
};

export type FamilyInvitation = {
  publicId: string;
  family: { publicId: string; name: string };
  inviter: { publicId: string | null; displayName: string };
  expiresAt: string;
  createdAt: string;
};

export type FamilyDetail = {
  publicId: string;
  name: string;
  description: string | null;
  myRole: 'OWNER' | 'MEMBER';
  memberLimit: number;
  reminderEnabled: boolean;
  reminderTime: string | null;
  members: Array<{
    publicId: string | null;
    displayName: string;
    role: 'OWNER' | 'MEMBER';
    joinedAt: string;
    completedToday: boolean;
    completedAt: string | null;
  }>;
  todayWird: {
    publicId: string;
    title: string;
    body: string;
    dateKey: string;
    completionCount: number;
    completedByViewer: boolean;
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

type Props = {
  initialFamilies: FamilySummary[];
  initialInvitations: FamilyInvitation[];
  initialDetail: FamilyDetail | null;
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
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

function numberLabel(value: number): string {
  return new Intl.NumberFormat('ar-IQ').format(value);
}

function dateLabel(value: string): string {
  return new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    day: 'numeric',
    month: 'long',
  }).format(new Date(value));
}

export function FamilyDashboard({
  initialFamilies,
  initialInvitations,
  initialDetail,
}: Readonly<Props>) {
  const [families, setFamilies] = useState(initialFamilies);
  const [invitations, setInvitations] = useState(initialInvitations);
  const [detail, setDetail] = useState(initialDetail);
  const [selectedId, setSelectedId] = useState(
    initialDetail?.publicId ?? initialFamilies[0]?.publicId ?? null,
  );
  const [familyName, setFamilyName] = useState('');
  const [familyDescription, setFamilyDescription] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MemberSearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [wirdTitle, setWirdTitle] = useState(initialDetail?.todayWird?.title ?? 'ورد الأسرة اليوم');
  const [wirdBody, setWirdBody] = useState(initialDetail?.todayWird?.body ?? '');
  const [reminderEnabled, setReminderEnabled] = useState(initialDetail?.reminderEnabled ?? false);
  const [reminderTime, setReminderTime] = useState(initialDetail?.reminderTime ?? '20:30');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const isOwner = detail?.myRole === 'OWNER';
  const memberIds = useMemo(
    () => new Set((detail?.members ?? []).map((member) => member.publicId).filter(Boolean)),
    [detail],
  );
  const completedCount = detail?.members.filter((member) => member.completedToday).length ?? 0;

  async function json<T>(response: Response): Promise<T> {
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(safeMessage(payload));
    const result = unwrapData<T>(payload);
    if (result === null) throw new Error('تعذر قراءة النتيجة');
    return result;
  }

  async function loadFamilies() {
    const response = await fetch('/api/family/families', {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const next = await json<FamilySummary[]>(response);
    setFamilies(next);
    return next;
  }

  async function loadInvitations() {
    const response = await fetch('/api/family/invitations', {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const next = await json<FamilyInvitation[]>(response);
    setInvitations(next);
    return next;
  }

  async function loadDetail(publicId: string) {
    const response = await fetch('/api/family/families/' + publicId, {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const next = await json<FamilyDetail>(response);
    setSelectedId(publicId);
    setDetail(next);
    setWirdTitle(next.todayWird?.title ?? 'ورد الأسرة اليوم');
    setWirdBody(next.todayWird?.body ?? '');
    setReminderEnabled(next.reminderEnabled);
    setReminderTime(next.reminderTime ?? '20:30');
    setResults([]);
    setSearched(false);
    return next;
  }

  async function createFamily(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (familyName.trim().length < 2) {
      setMessage('اكتب اسماً واضحاً لمساحة الأسرة.');
      return;
    }
    setBusy('create-family');
    setMessage('');
    try {
      const response = await csrfFetch('/api/family/families', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: familyName.trim(),
          description: familyDescription.trim() || undefined,
        }),
      });
      const created = await json<FamilyDetail>(response);
      await loadFamilies();
      setSelectedId(created.publicId);
      setDetail(created);
      setFamilyName('');
      setFamilyDescription('');
      setMessage('تم إنشاء مساحة الأسرة الخاصة. يمكنك الآن دعوة أفرادها.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إنشاء مساحة الأسرة');
    } finally {
      setBusy(null);
    }
  }

  async function respond(invitation: FamilyInvitation, action: 'accept' | 'decline') {
    setBusy(action + '-' + invitation.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/family/invitations/' + invitation.publicId + '/' + action,
        { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' },
      );
      const result = await json<{ accepted: boolean; familyPublicId?: string }>(response);
      await Promise.all([loadFamilies(), loadInvitations()]);
      if (result.accepted && result.familyPublicId) {
        await loadDetail(result.familyPublicId);
        setMessage('انضممت إلى مساحة الأسرة بنجاح.');
      } else {
        setMessage('تم رفض دعوة الأسرة.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث الدعوة');
    } finally {
      setBusy(null);
    }
  }

  async function searchMembers(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = query.trim();
    if (clean.length < 2) {
      setMessage('اكتب حرفين على الأقل للبحث عن عضو.');
      return;
    }
    setBusy('search');
    setMessage('');
    try {
      const response = await fetch('/api/family/members/search?q=' + encodeURIComponent(clean), {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const page = await json<MemberSearchPage>(response);
      setResults(page.results);
      setSearched(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر البحث عن الأعضاء');
    } finally {
      setBusy(null);
    }
  }

  async function invite(member: MemberSearchResult) {
    if (!detail) return;
    setBusy('invite-' + member.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/family/families/' + detail.publicId + '/invitations/' + member.publicId,
        { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' },
      );
      const result = await json<{ duplicate: boolean }>(response);
      setMessage(
        result.duplicate
          ? 'الدعوة مرسلة لهذا العضو مسبقاً وما زالت فعالة.'
          : 'تم إرسال دعوة الأسرة بأمان.',
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إرسال الدعوة');
    } finally {
      setBusy(null);
    }
  }

  async function saveWird(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || wirdTitle.trim().length < 2 || wirdBody.trim().length < 2) {
      setMessage('اكتب عنوان الورد ومحتواه.');
      return;
    }
    setBusy('wird');
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/family/families/' + detail.publicId + '/wird/today',
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ title: wirdTitle.trim(), body: wirdBody.trim() }),
        },
      );
      await json(response);
      await loadDetail(detail.publicId);
      setMessage('تم حفظ ورد الأسرة لهذا اليوم.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ ورد الأسرة');
    } finally {
      setBusy(null);
    }
  }

  async function completeWird() {
    if (!detail?.todayWird) return;
    setBusy('complete-wird');
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/family/families/' +
          detail.publicId +
          '/wird/' +
          detail.todayWird.publicId +
          '/complete',
        { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' },
      );
      await json(response);
      await loadDetail(detail.publicId);
      setMessage('تقبّل الله وردك وكتب لكم الأجر.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تسجيل إنجاز الورد');
    } finally {
      setBusy(null);
    }
  }

  async function saveReminder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail) return;
    setBusy('reminder');
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/family/families/' + detail.publicId + '/reminder',
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            enabled: reminderEnabled,
            time: reminderEnabled ? reminderTime : undefined,
          }),
        },
      );
      await json(response);
      await Promise.all([loadDetail(detail.publicId), loadFamilies()]);
      setMessage(reminderEnabled ? 'تم حفظ موعد تذكير الأسرة.' : 'تم إيقاف تذكير الأسرة.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ إعداد التذكير');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={styles.dashboard}>
      <section className={styles.hero}>
        <div>
          <span className="eyebrow">بيت خاص للعبادة المشتركة</span>
          <h1>سعد الأسرة</h1>
          <p>
            مساحة عائلية هادئة لا تظهر لغير أعضائها، تجمع ورد اليوم والتشجيع
            اللطيف والتذكير دون تحويل العبادة إلى منافسة.
          </p>
          <a className="button button--gold" href="#family-space">
            افتح مساحة الأسرة
          </a>
        </div>
        <div className={styles.seal} aria-hidden="true">
          <SaadIcon name="family" size={54} />
          <strong>بيتٌ على خير</strong>
        </div>
      </section>

      <section className={styles.stats}>
        <div><span>مساحاتك</span><strong>{numberLabel(families.length)}</strong></div>
        <div><span>دعوات جديدة</span><strong>{numberLabel(invitations.length)}</strong></div>
        <div><span>أنجزوا اليوم</span><strong>{numberLabel(completedCount)}</strong></div>
      </section>

      {invitations.length ? (
        <section className={styles.invites}>
          <div className={styles.heading}>
            <div><span className="eyebrow">دعوات الأسرة</span><h2>أهلٌ يدعونك لمساحتهم</h2></div>
          </div>
          <div className={styles.inviteGrid}>
            {invitations.map((invitation) => (
              <article key={invitation.publicId}>
                <SaadIcon name="family" size={28} />
                <div>
                  <strong>{invitation.family.name}</strong>
                  <p>دعوة من {invitation.inviter.displayName} · تنتهي {dateLabel(invitation.expiresAt)}</p>
                </div>
                <div className={styles.inlineActions}>
                  <button
                    disabled={busy === 'accept-' + invitation.publicId}
                    onClick={() => respond(invitation, 'accept')}
                    type="button"
                  >
                    قبول
                  </button>
                  <button
                    className={styles.quietButton}
                    disabled={busy === 'decline-' + invitation.publicId}
                    onClick={() => respond(invitation, 'decline')}
                    type="button"
                  >
                    اعتذار
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className={styles.workspace} id="family-space">
        <aside className={styles.sidebar}>
          <div className={styles.heading}>
            <div><span className="eyebrow">مساحات الأسرة</span><h2>اختر البيت</h2></div>
          </div>
          <div className={styles.familyList}>
            {families.map((family) => (
              <button
                className={selectedId === family.publicId ? styles.familyActive : ''}
                key={family.publicId}
                onClick={() => loadDetail(family.publicId)}
                type="button"
              >
                <span><strong>{family.name}</strong><small>{numberLabel(family.memberCount)} أفراد</small></span>
                <em>{family.myRole === 'OWNER' ? 'المؤسس' : 'عضو'}</em>
              </button>
            ))}
            {!families.length ? <p className={styles.emptySmall}>لم تنضم إلى مساحة أسرة بعد.</p> : null}
          </div>

          <form className={styles.createForm} onSubmit={createFamily}>
            <strong>إنشاء مساحة جديدة</strong>
            <input
              maxLength={120}
              onChange={(event) => setFamilyName(event.target.value)}
              placeholder="مثال: أسرة الفهد"
              value={familyName}
            />
            <textarea
              maxLength={1000}
              onChange={(event) => setFamilyDescription(event.target.value)}
              placeholder="وصف قصير اختياري"
              rows={3}
              value={familyDescription}
            />
            <button disabled={busy === 'create-family'} type="submit">إنشاء الأسرة</button>
          </form>
        </aside>

        <main className={styles.mainPanel}>
          {detail ? (
            <>
              <header className={styles.familyHeader}>
                <div>
                  <span className="eyebrow">مساحة خاصة بالأعضاء</span>
                  <h2>{detail.name}</h2>
                  <p>{detail.description ?? 'مساحة عائلية للورد والتشجيع الهادئ.'}</p>
                </div>
                <span className={styles.memberBadge}>
                  {numberLabel(detail.members.length)} / {numberLabel(detail.memberLimit)} أفراد
                </span>
              </header>

              <section className={styles.wirdCard}>
                <div className={styles.wirdTop}>
                  <div>
                    <span className="eyebrow">ورد اليوم</span>
                    <h3>{detail.todayWird?.title ?? 'لم يُحدد ورد الأسرة بعد'}</h3>
                  </div>
                  {detail.todayWird ? (
                    <span>{numberLabel(detail.todayWird.completionCount)} أنجزوه</span>
                  ) : null}
                </div>
                {detail.todayWird ? (
                  <>
                    <p className={styles.wirdText}>{detail.todayWird.body}</p>
                    <button
                      className={detail.todayWird.completedByViewer ? styles.completedButton : styles.primaryButton}
                      disabled={detail.todayWird.completedByViewer || busy === 'complete-wird'}
                      onClick={completeWird}
                      type="button"
                    >
                      {detail.todayWird.completedByViewer ? 'أكملت ورد اليوم ✓' : 'أكملت ورد اليوم'}
                    </button>
                  </>
                ) : (
                  <p className={styles.emptySmall}>ينشئ مؤسس الأسرة ورداً بسيطاً لهذا اليوم.</p>
                )}

                {isOwner ? (
                  <form className={styles.wirdForm} onSubmit={saveWird}>
                    <strong>تعديل ورد اليوم</strong>
                    <input
                      maxLength={150}
                      onChange={(event) => setWirdTitle(event.target.value)}
                      placeholder="عنوان الورد"
                      value={wirdTitle}
                    />
                    <textarea
                      maxLength={1000}
                      onChange={(event) => setWirdBody(event.target.value)}
                      placeholder="مثال: سورة الملك + أذكار المساء"
                      rows={3}
                      value={wirdBody}
                    />
                    <button disabled={busy === 'wird'} type="submit">حفظ ورد اليوم</button>
                  </form>
                ) : null}
              </section>

              <section className={styles.membersSection}>
                <div className={styles.heading}>
                  <div><span className="eyebrow">أهل البيت</span><h3>تقدم اليوم بهدوء</h3></div>
                </div>
                <div className={styles.memberGrid}>
                  {detail.members.map((member, index) => (
                    <article key={member.publicId ?? index}>
                      <MemberAvatar
                        className={styles.avatar}
                        displayName={member.displayName}
                        publicId={member.publicId}
                        size={38}
                      />
                      <div><strong>{member.displayName}</strong><small>{member.role === 'OWNER' ? 'مؤسس الأسرة' : 'عضو الأسرة'}</small></div>
                      <span className={member.completedToday ? styles.done : styles.pending}>
                        {member.completedToday ? 'أكمل اليوم' : 'لم يسجل بعد'}
                      </span>
                    </article>
                  ))}
                </div>
              </section>

              {isOwner ? (
                <section className={styles.ownerTools}>
                  <div className={styles.toolCard}>
                    <span className="eyebrow">دعوة فرد</span>
                    <h3>أضف من تثق بهم فقط</h3>
                    <form className={styles.searchForm} onSubmit={searchMembers}>
                      <input
                        maxLength={80}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="ابحث بالاسم"
                        value={query}
                      />
                      <button disabled={busy === 'search'} type="submit">بحث</button>
                    </form>
                    {searched ? (
                      <div className={styles.searchResults}>
                        {results
                          .filter((member) => !memberIds.has(member.publicId))
                          .map((member) => (
                            <article key={member.publicId}>
                              <div><strong>{member.displayName}</strong><small>{member.city ?? 'عضو السعد'}</small></div>
                              <button
                                disabled={!member.canInviteToGroup || busy === 'invite-' + member.publicId}
                                onClick={() => invite(member)}
                                type="button"
                              >
                                دعوة
                              </button>
                            </article>
                          ))}
                        {!results.length ? <p className={styles.emptySmall}>لم يظهر عضو مطابق.</p> : null}
                      </div>
                    ) : null}
                  </div>

                  <div className={styles.toolCard}>
                    <span className="eyebrow">تذكير الأسرة</span>
                    <h3>موعد هادئ كل يوم</h3>
                    <form className={styles.reminderForm} onSubmit={saveReminder}>
                      <label className={styles.toggleRow}>
                        <input
                          checked={reminderEnabled}
                          onChange={(event) => setReminderEnabled(event.target.checked)}
                          type="checkbox"
                        />
                        <span>حفظ موعد تذكير يومي للأسرة</span>
                      </label>
                      <input
                        disabled={!reminderEnabled}
                        onChange={(event) => setReminderTime(event.target.value)}
                        type="time"
                        value={reminderTime}
                      />
                      <button disabled={busy === 'reminder'} type="submit">حفظ التذكير</button>
                    </form>
                  </div>
                </section>
              ) : null}
            </>
          ) : (
            <div className={styles.emptyMain}>
              <SaadIcon name="family" size={48} />
              <h2>ابدأ مساحة أسرتك</h2>
              <p>أنشئ مساحة خاصة أو اقبل دعوة من أحد أفراد الأسرة.</p>
            </div>
          )}
        </main>
      </section>

      <p className={styles.message} aria-live="polite">{message}</p>
    </div>
  );
}
