import type { Metadata } from 'next';
import {
  NotificationsWorkspace,
  type SaadNotification,
} from '@/components/notifications/notifications-workspace';
import { authenticatedJson } from '@/lib/authenticated-api';
import './notifications.css';

export const metadata: Metadata = { title: 'إشعارات السعد' };
export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const [notifications, unread] = await Promise.all([
    authenticatedJson<SaadNotification[]>('/notifications'),
    authenticatedJson<{ count: number }>('/notifications/unread-count'),
  ]);

  const initialNotifications = notifications ?? [];
  const fallbackUnread = initialNotifications.filter((item) => !item.isRead).length;

  return (
    <NotificationsWorkspace
      initialNotifications={initialNotifications}
      initialUnreadCount={unread?.count ?? fallbackUnread}
    />
  );
}
