'use client';

import type { Route } from 'next';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type SaadNotification = {
  id: string;
  publicId: string;
  type: string;
  priority: string;
  title: string;
  body: string;
  icon?: string | null;
  imageUrl?: string | null;
  actionUrl?: string | null;
  isRead: boolean;
  readAt?: string | null;
  isArchived: boolean;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

type Filter = 'all' | 'unread';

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
    return typeof body.message === 'string' ? body.message : 'تعذر إكمال العملية حالياً';
  } catch {
    return 'تعذر إكمال العملية حالياً';
  }
}

function displayDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ar-IQ', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function safeActionHref(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;

  if (trimmed === '/messages' || trimmed.startsWith('/messages?')) return '/messages';
  if (trimmed === '/mihrab' || trimmed.startsWith('/mihrab/')) return '/mihrab';
  if (trimmed === '/groups' || trimmed.startsWith('/groups/')) return '/majalis';
  if (trimmed === '/moderation' || trimmed.startsWith('/moderation/')) return '/supervision';
  if (trimmed.startsWith('/members/')) return '/messages';
  if (trimmed === '/community' || trimmed.startsWith('/community/')) return '/community';
  if (trimmed === '/noor' || trimmed.startsWith('/noor/')) return '/dashboard';

  const allowed = [
    '/community',
    '/majalis',
    '/settings',
    '/quran',
    '/nearby',
    '/dua-box',
    '/lasting-light',
    '/family',
    '/today',
    '/saad-card',
  ];
  return allowed.some((prefix) => trimmed === prefix || trimmed.startsWith(`${prefix}/`))
    ? trimmed
    : null;
}

export function NotificationsWorkspace({
  initialNotifications,
  initialUnreadCount,
}: {
  initialNotifications: SaadNotification[];
  initialUnreadCount: number;
}) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [filter, setFilter] = useState<Filter>('all');
  const [busyKey, setBusyKey] = useState('');
  const [status, setStatus] = useState('');

  const visible = useMemo(
    () => notifications.filter((item) => filter === 'all' || !item.isRead),
    [filter, notifications],
  );

  async function refresh() {
    if (busyKey) return;
    setBusyKey('refresh');
    setStatus('');
    try {
      const [itemsResponse, countResponse] = await Promise.all([
        fetch('/api/notifications/list', { cache: 'no-store' }),
        fetch('/api/notifications/unread-count', { cache: 'no-store' }),
      ]);
      if (!itemsResponse.ok) throw new Error(await errorMessage(itemsResponse));
      if (!countResponse.ok) throw new Error(await errorMessage(countResponse));
      const items = await readJson<SaadNotification[]>(itemsResponse);
      const count = await readJson<{ count: number }>(countResponse);
      setNotifications(items ?? []);
      setUnreadCount(count?.count ?? 0);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'تعذر تحديث الإشعارات');
    } finally {
      setBusyKey('');
    }
  }

  async function markRead(item: SaadNotification): Promise<boolean> {
    if (item.isRead) return true;
    setBusyKey(`read:${item.id}`);
    setStatus('');
    try {
      const response = await csrfFetch(`/api/notifications/${encodeURIComponent(item.id)}/read`, {
        method: 'PATCH',
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      setNotifications((current) =>
        current.map((candidate) =>
          candidate.id === item.id ? { ...candidate, isRead: true } : candidate,
        ),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
      return true;
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'تعذر تحديث الإشعار');
      return false;
    } finally {
      setBusyKey('');
    }
  }

  async function open(item: SaadNotification) {
    const ok = await markRead(item);
    if (!ok) return;
    const href = safeActionHref(item.actionUrl);
    if (href) router.push(href as Route);
  }

  async function markAllRead() {
    if (busyKey || unreadCount === 0) return;
    setBusyKey('read-all');
    setStatus('');
    try {
      const response = await csrfFetch('/api/notifications/read-all', { method: 'PATCH' });
      if (!response.ok) throw new Error(await errorMessage(response));
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'تعذر تعليم الإشعارات كمقروءة');
    } finally {
      setBusyKey('');
    }
  }

  async function archive(item: SaadNotification) {
    if (busyKey) return;
    setBusyKey(`archive:${item.id}`);
    setStatus('');
    try {
      const response = await csrfFetch(`/api/notifications/${encodeURIComponent(item.id)}/archive`, {
        method: 'PATCH',
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      setNotifications((current) => current.filter((candidate) => candidate.id !== item.id));
      if (!item.isRead) setUnreadCount((current) => Math.max(0, current - 1));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'تعذر أرشفة الإشعار');
    } finally {
      setBusyKey('');
    }
  }

  return (
    <section className="notifications-shell" aria-label="مركز إشعارات السعد">
      <header className="notifications-hero">
        <div className="notifications-hero__copy">
          <span className="eyebrow">نبض السعد</span>
          <h1>إشعاراتك، مرتبة بهدوء</h1>
          <p>
            تابع التنبيهات المهمة للمجالس والمجتمع والحساب من مساحة واحدة، واقرأ أو
            أرشف ما انتهيت منه بدون تشتيت.
          </p>
        </div>
        <div className="notifications-hero__summary" aria-label="ملخص الإشعارات">
          <div><strong>{unreadCount}</strong><span>غير مقروء</span></div>
          <div><strong>{notifications.length}</strong><span>في المركز</span></div>
        </div>
      </header>

      <div className="notifications-toolbar">
        <div className="notifications-filter" aria-label="تصفية الإشعارات">
          <button
            className={filter === 'all' ? 'is-active' : undefined}
            onClick={() => setFilter('all')}
            type="button"
          >
            الكل
          </button>
          <button
            className={filter === 'unread' ? 'is-active' : undefined}
            onClick={() => setFilter('unread')}
            type="button"
          >
            غير المقروءة {unreadCount > 0 ? `(${unreadCount})` : ''}
          </button>
        </div>

        <div className="notifications-actions">
          <button disabled={Boolean(busyKey)} onClick={() => void refresh()} type="button">
            {busyKey === 'refresh' ? 'جارٍ التحديث…' : 'تحديث'}
          </button>
          <button
            disabled={Boolean(busyKey) || unreadCount === 0}
            onClick={() => void markAllRead()}
            type="button"
          >
            قراءة الكل
          </button>
        </div>
      </div>

      {status ? <p className="notifications-status" role="status">{status}</p> : null}

      <div className="notifications-list">
        {visible.length ? visible.map((item) => (
          <article className={`notification-card ${item.isRead ? '' : 'is-unread'}`} key={item.id}>
            <button className="notification-card__main" onClick={() => void open(item)} type="button">
              <span className="notification-card__icon"><SaadIcon name="noor" size={23} /></span>
              <span className="notification-card__copy">
                <strong>{item.title}</strong>
                <p>{item.body}</p>
                <small>{displayDate(item.createdAt)}</small>
              </span>
              {!item.isRead ? <span className="notification-card__dot" aria-label="غير مقروء" /> : <span />}
            </button>

            <div className="notification-card__actions">
              {!item.isRead ? (
                <button
                  disabled={Boolean(busyKey)}
                  onClick={() => void markRead(item)}
                  type="button"
                >
                  قراءة
                </button>
              ) : null}
              <button
                className="is-danger"
                disabled={Boolean(busyKey)}
                onClick={() => void archive(item)}
                type="button"
              >
                أرشفة
              </button>
            </div>
          </article>
        )) : (
          <div className="notifications-empty">
            <span className="notifications-empty__icon"><SaadIcon name="noor" size={28} /></span>
            <h2>{filter === 'unread' ? 'كل إشعاراتك مقروءة' : 'لا توجد إشعارات الآن'}</h2>
            <p>ستظهر هنا تنبيهات السعد عندما يصل شيء يحتاج انتباهك.</p>
          </div>
        )}
      </div>
    </section>
  );
}
