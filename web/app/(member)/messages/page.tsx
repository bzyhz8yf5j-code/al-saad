import type { Metadata } from 'next';
import {
  MessagesWorkspace,
  type ConversationPage,
} from '@/components/messaging/messages-workspace';
import { authenticatedJson } from '@/lib/authenticated-api';
import './messages.css';
import './messages-enhancements.css';

export const metadata: Metadata = { title: 'رسائل السعد' };
export const dynamic = 'force-dynamic';

export default async function MessagesPage() {
  const page =
    (await authenticatedJson<ConversationPage>('/conversations?limit=50')) ?? {
      results: [],
      nextCursor: null,
    };
  const unread = page.results.reduce(
    (total, conversation) => total + (conversation.unreadCount ?? 0),
    0,
  );

  return (
    <div className="messages-experience">
      <section className="messages-hero">
        <div className="messages-hero__copy">
          <span className="eyebrow">رسائل السعد</span>
          <h1>تواصل هادئ، واضح، ومحفوظ</h1>
          <p>
            محادثاتك مع أعضاء السعد في مساحة واحدة؛ ابحث عن عضو، ابدأ الحديث،
            وتابع الرسائل غير المقروءة بدون مغادرة تجربتك.
          </p>
          <div className="messages-hero__chips" aria-label="خصائص الرسائل">
            <span>رسائل خاصة</span>
            <span>رسائل صوتية</span>
            <span>حالة اتصال باختيار العضو</span>
            <span>حظر وخصوصية محترمان</span>
            <span>حالة قراءة واضحة</span>
          </div>
        </div>
        <aside className="messages-hero__summary" aria-label="ملخص الرسائل">
          <div>
            <strong>{page.results.length}</strong>
            <span>محادثة</span>
          </div>
          <div>
            <strong>{unread}</strong>
            <span>غير مقروءة</span>
          </div>
          <small>يمكنك بدء محادثة جديدة من داخل هذه الصفحة.</small>
        </aside>
      </section>

      <MessagesWorkspace initialPage={page} />
    </div>
  );
}
