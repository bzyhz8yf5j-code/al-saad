'use client';

import Link from 'next/link';
import { FormEvent, useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type CommunityGroup = {
  publicId: string;
  name: string;
  description?: string | null;
  status: string;
  myRole?: string | null;
  memberCount: number;
  owner?: { publicId: string; displayName: string } | null;
  joinedAt?: string | null;
  createdAt: string;
  kind?: 'QURAN_MEMORIZATION' | 'QURAN_RECITATION' | 'QURAN_TAFSIR' | null;
  audience?: 'MEN' | 'WOMEN' | 'MIXED' | null;
  joinMode?: 'INVITE_ONLY' | 'OPEN' | null;
  capacity?: number | null;
  scheduleLabel?: string | null;
};

export type CommunityInvitation = {
  publicId: string;
  status: string;
  message?: string | null;
  expiresAt: string;
  createdAt: string;
  group: {
    publicId: string;
    name: string;
    description?: string | null;
    memberCount: number;
  };
  inviter: {
    publicId: string;
    displayName: string;
    avatarUrl?: string | null;
  };
};

type Props = {
  initialGroups: CommunityGroup[];
  initialDiscover: CommunityGroup[];
  initialInvitations: CommunityInvitation[];
};

type NewGroup = {
  name: string;
  description: string;
  kind: 'QURAN_MEMORIZATION' | 'QURAN_RECITATION' | 'QURAN_TAFSIR';
  audience: 'MEN' | 'WOMEN' | 'MIXED';
  joinMode: 'INVITE_ONLY' | 'OPEN';
  capacity: number;
  scheduleLabel: string;
};

const initialNewGroup: NewGroup = {
  name: '',
  description: '',
  kind: 'QURAN_RECITATION',
  audience: 'MEN',
  joinMode: 'OPEN',
  capacity: 20,
  scheduleLabel: '',
};

function unwrap<T>(value: unknown): T {
  if (value && typeof value === 'object' && !Array.isArray(value) && 'data' in value) {
    return (value as { data: T }).data;
  }
  return value as T;
}

async function jsonMessage(response: Response): Promise<string> {
  try {
    const value = (await response.json()) as { message?: unknown };
    if (Array.isArray(value.message)) {
      return value.message.filter((item) => typeof item === 'string').join('، ');
    }
    return typeof value.message === 'string' ? value.message : 'تعذر إكمال الطلب حالياً';
  } catch {
    return 'تعذر إكمال الطلب حالياً';
  }
}

const kindLabels: Record<string, string> = {
  QURAN_MEMORIZATION: 'حفظ القرآن',
  QURAN_RECITATION: 'تلاوة وتسميع',
  QURAN_TAFSIR: 'تدبر وتفسير',
};

const roleLabels: Record<string, string> = {
  OWNER: 'المؤسس',
  SUPERVISOR: 'مشرف',
  TEACHER: 'معلّم',
  MEMBER: 'عضو',
};

export function CommunityWorkspace({
  initialGroups,
  initialDiscover,
  initialInvitations,
}: Props) {
  const [groups, setGroups] = useState(initialGroups);
  const [discover, setDiscover] = useState(initialDiscover);
  const [invitations, setInvitations] = useState(initialInvitations);
  const [draft, setDraft] = useState<NewGroup>(initialNewGroup);
  const [composerOpen, setComposerOpen] = useState(false);
  const [busyKey, setBusyKey] = useState('');
  const [message, setMessage] = useState('');

  const joinedIds = useMemo(() => new Set(groups.map((group) => group.publicId)), [groups]);
  const available = useMemo(
    () => discover.filter((group) => !joinedIds.has(group.publicId)),
    [discover, joinedIds],
  );

  async function refresh() {
    const [groupsResponse, discoverResponse, invitationsResponse] = await Promise.all([
      fetch('/api/majalis/groups', { cache: 'no-store' }),
      fetch('/api/majalis/groups/discover', { cache: 'no-store' }),
      fetch('/api/majalis/invitations', { cache: 'no-store' }),
    ]);
    if (!groupsResponse.ok || !discoverResponse.ok || !invitationsResponse.ok) {
      throw new Error('تعذر تحديث مجتمع السعد حالياً');
    }
    const [groupsBody, discoverBody, invitationsBody] = await Promise.all([
      groupsResponse.json(),
      discoverResponse.json(),
      invitationsResponse.json(),
    ]);
    setGroups(unwrap<CommunityGroup[]>(groupsBody));
    setDiscover(unwrap<CommunityGroup[]>(discoverBody));
    setInvitations(unwrap<CommunityInvitation[]>(invitationsBody));
  }

  async function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyKey || draft.name.trim().length < 2) return;
    setBusyKey('create');
    setMessage('');
    try {
      const response = await csrfFetch('/api/majalis/groups', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: draft.name.trim(),
          description: draft.description.trim() || null,
          kind: draft.kind,
          audience: draft.audience,
          joinMode: draft.joinMode,
          capacity: draft.capacity,
          scheduleLabel: draft.scheduleLabel.trim() || null,
        }),
      });
      if (!response.ok) throw new Error(await jsonMessage(response));
      setDraft(initialNewGroup);
      setComposerOpen(false);
      await refresh();
      setMessage('تم إنشاء المجموعة وإضافتها إلى مجتمع السعد.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إنشاء المجموعة');
    } finally {
      setBusyKey('');
    }
  }

  async function join(group: CommunityGroup) {
    if (busyKey) return;
    setBusyKey(`join:${group.publicId}`);
    setMessage('');
    try {
      const response = await csrfFetch(
        `/api/majalis/groups/${encodeURIComponent(group.publicId)}/join`,
        { method: 'POST' },
      );
      if (!response.ok) throw new Error(await jsonMessage(response));
      await refresh();
      setMessage(`تم الانضمام إلى «${group.name}».`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر الانضمام للمجموعة');
    } finally {
      setBusyKey('');
    }
  }

  async function answerInvitation(invitation: CommunityInvitation, action: 'accept' | 'decline') {
    if (busyKey) return;
    setBusyKey(`${action}:${invitation.publicId}`);
    setMessage('');
    try {
      const response = await csrfFetch(
        `/api/majalis/invitations/${encodeURIComponent(invitation.publicId)}/${action}`,
        { method: 'POST' },
      );
      if (!response.ok) throw new Error(await jsonMessage(response));
      await refresh();
      setMessage(action === 'accept' ? `تم قبول دعوة «${invitation.group.name}».` : 'تم رفض الدعوة.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث الدعوة');
    } finally {
      setBusyKey('');
    }
  }

  return (
    <section className="community-workspace" aria-label="مجموعات مجتمع السعد">
      <header className="community-workspace__heading">
        <div>
          <span className="eyebrow">الصحبة والمجموعات</span>
          <h2>دوائرك في مجتمع السعد</h2>
          <p>اختر مجموعة مناسبة، أو أنشئ مجموعتك وحدد نوعها وجمهورها وطريقة الانضمام.</p>
        </div>
        <button className="button button--primary" onClick={() => setComposerOpen((value) => !value)} type="button">
          <SaadIcon name="community" size={19} />
          {composerOpen ? 'إغلاق' : 'إنشاء مجموعة'}
        </button>
      </header>

      {composerOpen ? (
        <form className="community-create" onSubmit={createGroup}>
          <div className="community-create__heading">
            <span className="community-create__icon"><SaadIcon name="majalis" size={23} /></span>
            <div><strong>مجموعة جديدة</strong><small>البيانات قابلة للتعديل لاحقاً من مساحة المجلس.</small></div>
          </div>
          <label><span>اسم المجموعة</span><input maxLength={150} minLength={2} required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
          <label className="community-create__wide"><span>وصف مختصر</span><textarea maxLength={2000} rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
          <label><span>نوع المجموعة</span><select value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value as NewGroup['kind'] })}><option value="QURAN_RECITATION">تلاوة وتسميع</option><option value="QURAN_MEMORIZATION">حفظ القرآن</option><option value="QURAN_TAFSIR">تدبر وتفسير</option></select></label>
          <label><span>المجموعة</span><select value={draft.audience} onChange={(event) => setDraft({ ...draft, audience: event.target.value as NewGroup['audience'] })}><option value="MEN">رجال</option><option value="WOMEN">نساء</option><option value="MIXED">مختلط</option></select></label>
          <label><span>طريقة الانضمام</span><select value={draft.joinMode} onChange={(event) => setDraft({ ...draft, joinMode: event.target.value as NewGroup['joinMode'] })}><option value="OPEN">مفتوحة</option><option value="INVITE_ONLY">بالدعوة فقط</option></select></label>
          <label><span>السعة</span><input min={2} max={100} type="number" value={draft.capacity} onChange={(event) => setDraft({ ...draft, capacity: Number(event.target.value) || 2 })} /></label>
          <label className="community-create__wide"><span>موعد مختصر — اختياري</span><input maxLength={150} placeholder="مثال: بعد المغرب أيام الأحد والثلاثاء" value={draft.scheduleLabel} onChange={(event) => setDraft({ ...draft, scheduleLabel: event.target.value })} /></label>
          <div className="community-create__actions"><button className="button button--primary" disabled={busyKey === 'create'} type="submit">{busyKey === 'create' ? 'جارٍ الإنشاء…' : 'إنشاء المجموعة'}</button></div>
        </form>
      ) : null}

      {invitations.length > 0 ? (
        <section className="community-panel community-panel--invites">
          <div className="community-panel__title"><span><SaadIcon name="noor" size={20} /></span><div><strong>دعوات بانتظارك</strong><small>{invitations.length} دعوة</small></div></div>
          <div className="community-invite-grid">
            {invitations.map((invitation) => (
              <article key={invitation.publicId}>
                <div><strong>{invitation.group.name}</strong><p>بدعوة من {invitation.inviter.displayName} · {invitation.group.memberCount} عضو</p>{invitation.message ? <small>{invitation.message}</small> : null}</div>
                <div className="community-inline-actions"><button disabled={Boolean(busyKey)} onClick={() => void answerInvitation(invitation, 'accept')} type="button">قبول</button><button className="is-quiet" disabled={Boolean(busyKey)} onClick={() => void answerInvitation(invitation, 'decline')} type="button">رفض</button></div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <div className="community-columns">
        <section className="community-panel">
          <div className="community-panel__title"><span><SaadIcon name="community" size={20} /></span><div><strong>مجموعاتي</strong><small>{groups.length} مجموعة</small></div></div>
          <div className="community-group-list">
            {groups.length ? groups.map((group) => <GroupCard group={group} joined key={group.publicId} />) : <EmptyState title="لم تنضم إلى مجموعة بعد" body="استكشف المجموعات المفتوحة أو أنشئ مجموعتك الأولى." />}
          </div>
        </section>

        <section className="community-panel">
          <div className="community-panel__title"><span><SaadIcon name="quran" size={20} /></span><div><strong>مجموعات مناسبة للانضمام</strong><small>{available.length} متاحة</small></div></div>
          <div className="community-group-list">
            {available.length ? available.map((group) => <GroupCard group={group} joined={false} key={group.publicId} onJoin={() => void join(group)} busy={busyKey === `join:${group.publicId}`} />) : <EmptyState title="لا توجد مجموعات مفتوحة جديدة الآن" body="ستظهر هنا المجموعات المناسبة لحسابك فور توفرها." />}
          </div>
        </section>
      </div>

      <div className="community-footer-card">
        <div><span className="community-footer-card__icon"><SaadIcon name="majalis" size={23} /></span><div><strong>التسميع والإشراف الصوتي في مجالس السعد</strong><p>إذا كانت مجموعتك للقرآن، انتقل إلى مجالس السعد للتسميع الصوتي المباشر وفتح المصحف داخل الدورة.</p></div></div>
        <Link className="button button--ghost" href="/majalis">فتح مجالس السعد</Link>
      </div>

      {message ? <p className="community-message" role="status">{message}</p> : null}
    </section>
  );
}

function GroupCard({ group, joined, onJoin, busy = false }: { group: CommunityGroup; joined: boolean; onJoin?: () => void; busy?: boolean }) {
  return (
    <article className="community-group-card">
      <div className="community-group-card__top"><span className="community-group-card__mark"><SaadIcon name="community" size={20} /></span><div><strong>{group.name}</strong><small>{kindLabels[group.kind ?? ''] ?? 'مجموعة قرآنية'} · {group.memberCount} عضو</small></div><span className="community-group-card__role">{joined ? roleLabels[group.myRole ?? 'MEMBER'] ?? 'عضو' : group.joinMode === 'INVITE_ONLY' ? 'بالدعوة' : 'مفتوحة'}</span></div>
      {group.description ? <p>{group.description}</p> : <p>مساحة هادئة للصحبة والقرآن داخل السعد.</p>}
      <div className="community-group-card__meta"><span>{group.audience === 'WOMEN' ? 'نساء' : group.audience === 'MEN' ? 'رجال' : group.audience === 'MIXED' ? 'مختلط' : 'مجموعة مخصصة'}</span>{group.scheduleLabel ? <span>{group.scheduleLabel}</span> : null}{group.owner?.displayName ? <span>بإشراف {group.owner.displayName}</span> : null}</div>
      <div className="community-group-card__actions">{joined ? <Link href="/majalis">متابعة في المجالس</Link> : group.joinMode === 'INVITE_ONLY' ? <span>تحتاج دعوة للانضمام</span> : <button disabled={busy} onClick={onJoin} type="button">{busy ? 'جارٍ الانضمام…' : 'انضم للمجموعة'}</button>}</div>
    </article>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return <div className="community-empty"><span><SaadIcon name="noor" size={25} /></span><strong>{title}</strong><p>{body}</p></div>;
}
