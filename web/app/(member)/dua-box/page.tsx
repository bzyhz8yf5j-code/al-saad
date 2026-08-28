import type { Metadata } from 'next';
import Link from 'next/link';
import {
  DuaBoxDashboard,
  type DuaRequest,
} from '@/components/dua/dua-box-dashboard';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'صندوق الدعاء' };
export const dynamic = 'force-dynamic';

export default async function DuaBoxPage() {
  const [feed, mine] = await Promise.all([
    authenticatedJson<DuaRequest[]>('/dua-requests/feed'),
    authenticatedJson<DuaRequest[]>('/dua-requests/me'),
  ]);

  if (!feed && !mine) {
    return (
      <section className="dua-box-unavailable">
        <span className="eyebrow">صندوق الدعاء</span>
        <h1>تعذر الوصول إلى صندوق الدعاء حالياً</h1>
        <p>طلباتك الخاصة محفوظة. انتظر لحظات ثم أعد المحاولة.</p>
        <Link className="button button--primary" href="/dua-box">
          إعادة المحاولة
        </Link>
      </section>
    );
  }

  return (
    <DuaBoxDashboard
      initialFeed={feed ?? []}
      initialMine={mine ?? []}
    />
  );
}
