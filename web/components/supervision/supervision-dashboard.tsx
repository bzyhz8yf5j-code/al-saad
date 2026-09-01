'use client';

import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';
import type {
  SupervisionAudit,
  SupervisionRole,
  SupervisionRoleCode,
  SupervisionSummary,
  SupervisionUser,
  SupervisionUsersPage,
} from './types';
import styles from './supervision-dashboard.module.css';

type Props = Readonly<{
  initialSummary: SupervisionSummary;
  initialUsers: SupervisionUsersPage;
  initialAudits: SupervisionAudit[];
  initialRoles: SupervisionRole[];
}>;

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

function statusLabel(status: SupervisionUser['status']) {
  const labels: Record<SupervisionUser['status'], string> = {
    PENDING: 'بانتظار التفعيل',
    ACTIVE: 'نشط',
    SUSPENDED: 'معلّق مؤقتاً',
    BLOCKED: 'محظور',
    DEACTIVATED: 'معطّل',
  };
  return labels[status];
}

function dateLabel(value: string | null) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function userName(user: SupervisionUser) {
  return user.profile?.displayName ?? user.profile?.fullName ?? user.username ?? user.email ?? 'عضو السعد';
}

function userIdentity(user: SupervisionUser) {
  if (user.username) return `@${user.username}`;
  return user.email ?? user.phone ?? user.publicId;
}

function auditTitle(entry: SupervisionAudit) {
  if (entry.action === 'status.update') return 'تغيير حالة حساب';
  if (entry.action === 'role.assign') return 'إسناد صلاحية إشراف';
  if (entry.action === 'role.remove') return 'إزالة صلاحية إشراف';
  return `${entry.module} · ${entry.action}`;
}

function hasRole(user: SupervisionUser, roleCode: SupervisionRoleCode) {
  return user.roles.some((role) => role.code === roleCode);
}

export function SupervisionDashboard({
  initialSummary,
  initialUsers,
  initialAudits,
  initialRoles,
}: Props) {
  const [summary, setSummary] = useState(initialSummary);
  const [usersPage, setUsersPage] = useState(initialUsers);
  const [audits, setAudits] = useState(initialAudits);
  const [roles, setRoles] = useState(initialRoles);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const summaryCards = useMemo(
    () => [
      { label: 'كل الحسابات', value: summary.users, icon: 'supervision' },
      { label: 'الحسابات النشطة', value: summary.activeUsers, icon: 'security' },
      { label: 'بانتظار التفعيل', value: summary.pendingUsers, icon: 'today' },
      { label: 'المعلّقة', value: summary.suspendedUsers, icon: 'pause' },
      { label: 'إدارة السعد', value: summary.platformAdmins, icon: 'supervision' },
      { label: 'مراجعو السعد', value: summary.moderationReviewers, icon: 'security' },
      { label: 'الجلسات النشطة', value: summary.activeSessions, icon: 'community' },
      { label: 'آثار المراجعة', value: summary.auditLogs, icon: 'today' },
    ],
    [summary],
  );

  async function readJson(response: Response) {
    return (await response.json().catch(() => null)) as unknown;
  }

  async function refreshSummary() {
    const response = await fetch('/api/supervision/dashboard', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = await readJson(response);
    if (!response.ok) throw new Error(safeMessage(payload));
    const next = unwrapData<SupervisionSummary>(payload);
    if (next) setSummary(next);
  }

  async function refreshRoles() {
    const response = await fetch('/api/supervision/roles', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = await readJson(response);
    if (!response.ok) throw new Error(safeMessage(payload));
    setRoles(unwrapData<SupervisionRole[]>(payload) ?? []);
  }

  async function loadUsers(page = 1) {
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);
    const response = await fetch(`/api/supervision/users?${params.toString()}`, {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = await readJson(response);
    if (!response.ok) throw new Error(safeMessage(payload));
    const next = unwrapData<SupervisionUsersPage>(payload);
    if (next) setUsersPage(next);
  }

  async function refreshAudits() {
    const response = await fetch('/api/supervision/audit-logs?limit=40', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = await readJson(response);
    if (!response.ok) throw new Error(safeMessage(payload));
    setAudits(unwrapData<SupervisionAudit[]>(payload) ?? []);
  }

  async function refreshAll() {
    if (busy) return;
    setBusy('refresh-all');
    setMessage('');
    try {
      await Promise.all([
        refreshSummary(),
        refreshRoles(),
        loadUsers(usersPage.pagination.page),
        refreshAudits(),
      ]);
      setMessage('تم تحديث مركز إدارة السعد.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث مركز الإدارة');
    } finally {
      setBusy(null);
    }
  }

  async function searchUsers(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy('search');
    setMessage('');
    try {
      await loadUsers(1);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر البحث');
    } finally {
      setBusy(null);
    }
  }

  async function changeStatus(user: SupervisionUser) {
    const nextStatus = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    if (!['ACTIVE', 'SUSPENDED'].includes(user.status)) return;
    const reason = reasons[user.id]?.trim() ?? '';
    if (nextStatus === 'SUSPENDED' && reason.length < 4) {
      setMessage('اكتب سبباً واضحاً قبل تعليق الحساب مؤقتاً.');
      return;
    }

    setBusy(`status:${user.id}`);
    setMessage('');
    try {
      const response = await csrfFetch(`/api/supervision/users/${user.id}/status`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          reason: reason || (nextStatus === 'ACTIVE' ? 'إعادة تفعيل من لوحة الإشراف' : undefined),
        }),
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(safeMessage(payload));
      setReasons((current) => ({ ...current, [user.id]: '' }));
      await Promise.all([loadUsers(usersPage.pagination.page), refreshSummary(), refreshAudits()]);
      setMessage(nextStatus === 'ACTIVE' ? 'تمت إعادة تفعيل الحساب.' : 'تم تعليق الحساب مؤقتاً.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث حالة الحساب');
    } finally {
      setBusy(null);
    }
  }

  async function changeRole(user: SupervisionUser, role: SupervisionRole) {
    const assigned = hasRole(user, role.code);
    const nextAssigned = !assigned;
    const reason = reasons[user.id]?.trim() ?? '';
    if (reason.length < 4) {
      setMessage('اكتب سبباً واضحاً قبل تغيير صلاحيات الإشراف.');
      return;
    }
    if (nextAssigned && user.status !== 'ACTIVE') {
      setMessage('يجب أن يكون الحساب نشطاً قبل إسناد صلاحية إشراف.');
      return;
    }

    setBusy(`role:${user.id}:${role.code}`);
    setMessage('');
    try {
      const response = await csrfFetch(`/api/supervision/users/${user.id}/role`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          roleCode: role.code,
          assigned: nextAssigned,
          reason,
        }),
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(safeMessage(payload));
      const snapshot = unwrapData<{ roles: SupervisionUser['roles'] }>(payload);
      if (snapshot) {
        setUsersPage((current) => ({
          ...current,
          items: current.items.map((item) =>
            item.id === user.id ? { ...item, roles: snapshot.roles } : item,
          ),
        }));
      }
      setReasons((current) => ({ ...current, [user.id]: '' }));
      await Promise.all([refreshSummary(), refreshRoles(), refreshAudits()]);
      setMessage(nextAssigned ? `تم إسناد «${role.nameAr}».` : `تمت إزالة «${role.nameAr}».`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث صلاحية الإشراف');
    } finally {
      setBusy(null);
    }
  }

  async function movePage(page: number) {
    if (page < 1 || page > Math.max(usersPage.pagination.pages, 1)) return;
    setBusy('page');
    setMessage('');
    try {
      await loadUsers(page);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحميل الصفحة');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className={styles.shell} aria-labelledby="supervision-title">
      <header className={styles.hero}>
        <div className={styles.heroCopy}>
          <span className={styles.kicker}>إدارة السعد · صلاحيات محمية ومسجلة</span>
          <h1 id="supervision-title">مركز إدارة السعد</h1>
          <p>
            الحسابات والصلاحيات والجلسات وآثار المراجعة في مساحة تشغيل واحدة. كل إجراء حساس يمر عبر الخادم ويُسجل في سجل العمليات، ولا يمكن للحساب الإداري إغلاق وصوله بنفسه.
          </p>
          <div className={styles.heroBadges}>
            <span><SaadIcon name="security" size={16} /> حماية الصلاحيات مفعّلة</span>
            <span><SaadIcon name="today" size={16} /> سجل العمليات مفعّل</span>
          </div>
        </div>
        <div className={styles.heroActions}>
          <div className={styles.heroSeal} aria-hidden="true">
            <SaadIcon name="supervision" size={34} />
          </div>
          <button disabled={Boolean(busy)} onClick={() => void refreshAll()} type="button">
            {busy === 'refresh-all' ? 'جارٍ التحديث…' : 'تحديث المركز'}
          </button>
        </div>
      </header>

      <div className={styles.stats}>
        {summaryCards.map((card) => (
          <article className={styles.statCard} key={card.label}>
            <span><SaadIcon name={card.icon} size={20} />{card.label}</span>
            <strong>{new Intl.NumberFormat('ar-IQ').format(card.value)}</strong>
          </article>
        ))}
      </div>

      <section className={styles.rolesPanel} aria-labelledby="roles-title">
        <div className={styles.panelHeading}>
          <div>
            <span>الأدوار المحمية</span>
            <h2 id="roles-title">صلاحيات إدارة السعد</h2>
          </div>
          <strong>{new Intl.NumberFormat('ar-IQ').format(roles.length)} أدوار تشغيلية</strong>
        </div>
        <div className={styles.roleCatalog}>
          {roles.map((role) => (
            <article className={styles.roleCatalogCard} key={role.code}>
              <div className={styles.roleIcon}><SaadIcon name="supervision" size={22} /></div>
              <div>
                <strong>{role.nameAr}</strong>
                <p>{role.description ?? (role.code === 'PLATFORM_ADMIN'
                  ? 'إدارة المنصة والصلاحيات والمراجعة العامة.'
                  : 'مراجعة البلاغات والاعتراضات وبذور السعد دون صلاحيات الإدارة العامة.')}</p>
              </div>
              <dl>
                <div><dt>الحسابات</dt><dd>{new Intl.NumberFormat('ar-IQ').format(role.users)}</dd></div>
                <div><dt>الصلاحيات</dt><dd>{new Intl.NumberFormat('ar-IQ').format(role.permissions)}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      {message ? <div className={styles.notice} role="status">{message}</div> : null}

      <div className={styles.grid}>
        <section className={styles.panel} aria-labelledby="accounts-title">
          <div className={styles.panelHeading}>
            <div>
              <span>الحسابات</span>
              <h2 id="accounts-title">المراجعة والإجراء</h2>
            </div>
            <strong>{new Intl.NumberFormat('ar-IQ').format(usersPage.pagination.total)} حساب</strong>
          </div>

          <form className={styles.filters} onSubmit={searchUsers}>
            <input
              aria-label="ابحث بالاسم أو اسم المستخدم أو البريد أو الهاتف"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="الاسم، اسم المستخدم، البريد أو الهاتف"
              value={search}
            />
            <select aria-label="حالة الحساب" onChange={(event) => setStatus(event.target.value)} value={status}>
              <option value="">كل الحالات</option>
              <option value="ACTIVE">نشط</option>
              <option value="SUSPENDED">معلّق</option>
              <option value="PENDING">بانتظار التفعيل</option>
              <option value="BLOCKED">محظور</option>
              <option value="DEACTIVATED">معطّل</option>
            </select>
            <button disabled={busy === 'search'} type="submit">
              {busy === 'search' ? 'جارٍ البحث…' : 'بحث'}
            </button>
          </form>

          <div className={styles.userList}>
            {usersPage.items.length === 0 ? (
              <p className={styles.empty}>لا توجد حسابات مطابقة.</p>
            ) : usersPage.items.map((user) => {
              const canToggle = user.status === 'ACTIVE' || user.status === 'SUSPENDED';
              const isPrimaryAdmin = user.username === 'm.s' && hasRole(user, 'PLATFORM_ADMIN');
              return (
                <article className={`${styles.userCard} ${isPrimaryAdmin ? styles.primaryAdminCard : ''}`} key={user.id}>
                  <div className={styles.userMain}>
                    <div>
                      <div className={styles.userTitleRow}>
                        <strong>{userName(user)}</strong>
                        {isPrimaryAdmin ? <span className={styles.primaryAdminBadge}>إدارة السعد الرئيسية</span> : null}
                      </div>
                      <span>{userIdentity(user)}</span>
                    </div>
                    <span className={`${styles.status} ${styles[`status_${user.status.toLowerCase()}`]}`}>
                      {statusLabel(user.status)}
                    </span>
                  </div>
                  <div className={styles.userMeta}>
                    <span>المدينة: {user.profile?.city ?? '—'}</span>
                    <span>آخر دخول: {dateLabel(user.lastLoginAt)}</span>
                    <span>الأدوار: {user.roles.map((role) => role.nameAr).join('، ') || 'عضو'}</span>
                  </div>

                  <div className={styles.reasonRow}>
                    <input
                      aria-label={`سبب الإجراء على ${userName(user)}`}
                      onChange={(event) => setReasons((current) => ({ ...current, [user.id]: event.target.value }))}
                      placeholder="سبب الإجراء — مطلوب للتعليق أو تغيير الصلاحيات"
                      value={reasons[user.id] ?? ''}
                    />
                  </div>

                  <div className={styles.roleControls}>
                    <span className={styles.controlLabel}>صلاحيات الإشراف</span>
                    <div>
                      {roles.map((role) => {
                        const assigned = hasRole(user, role.code);
                        const roleBusy = busy === `role:${user.id}:${role.code}`;
                        return (
                          <button
                            className={assigned ? styles.roleButtonActive : styles.roleButton}
                            disabled={Boolean(busy) || (!assigned && user.status !== 'ACTIVE')}
                            key={role.code}
                            onClick={() => void changeRole(user, role)}
                            type="button"
                          >
                            {roleBusy
                              ? 'جارٍ الحفظ…'
                              : assigned
                                ? `إزالة ${role.nameAr}`
                                : `إسناد ${role.nameAr}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {canToggle ? (
                    <div className={styles.userAction}>
                      <span className={styles.controlLabel}>حالة الحساب</span>
                      <button
                        className={user.status === 'ACTIVE' ? styles.dangerButton : styles.primaryButton}
                        disabled={Boolean(busy)}
                        onClick={() => void changeStatus(user)}
                        type="button"
                      >
                        {busy === `status:${user.id}`
                          ? 'جارٍ الحفظ…'
                          : user.status === 'ACTIVE'
                            ? 'تعليق مؤقت'
                            : 'إعادة تفعيل'}
                      </button>
                    </div>
                  ) : (
                    <p className={styles.restricted}>هذه الحالة تتطلب مسار مراجعة متخصص ولا يظهر لها إجراء سريع.</p>
                  )}
                </article>
              );
            })}
          </div>

          <div className={styles.pagination}>
            <button
              disabled={busy === 'page' || usersPage.pagination.page <= 1}
              onClick={() => void movePage(usersPage.pagination.page - 1)}
              type="button"
            >
              السابق
            </button>
            <span>
              صفحة {new Intl.NumberFormat('ar-IQ').format(usersPage.pagination.page)} من{' '}
              {new Intl.NumberFormat('ar-IQ').format(Math.max(usersPage.pagination.pages, 1))}
            </span>
            <button
              disabled={busy === 'page' || usersPage.pagination.page >= usersPage.pagination.pages}
              onClick={() => void movePage(usersPage.pagination.page + 1)}
              type="button"
            >
              التالي
            </button>
          </div>
        </section>

        <aside className={styles.panel} aria-labelledby="audit-title">
          <div className={styles.panelHeading}>
            <div>
              <span>الأثر المحفوظ</span>
              <h2 id="audit-title">آخر العمليات</h2>
            </div>
          </div>
          <div className={styles.auditList}>
            {audits.length === 0 ? <p className={styles.empty}>لا توجد عمليات بعد.</p> : audits.map((entry) => (
              <article className={styles.auditItem} key={entry.id}>
                <div>
                  <strong>{auditTitle(entry)}</strong>
                  <span>{entry.actor?.profile?.fullName ?? entry.actor?.email ?? 'النظام'}</span>
                </div>
                <time dateTime={entry.occurredAt}>{dateLabel(entry.occurredAt)}</time>
              </article>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
