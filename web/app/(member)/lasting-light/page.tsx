import type { Metadata } from 'next';
import Link from 'next/link';
import {
  LastingLightDashboard,
  type Memorial,
} from '@/components/lasting-light/lasting-light-dashboard';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'نور باقٍ' };
export const dynamic = 'force-dynamic';

export default async function LastingLightPage() {
  const [feed, mine] = await Promise.all([
    authenticatedJson<Memorial[]>('/memorials/feed'),
    authenticatedJson<Memorial[]>('/memorials/me'),
  ]);

  if (!feed && !mine) {
    return (
      <section className="dua-box-unavailable">
        <span className="eyebrow">نور باقٍ</span>
        <h1>تعذر الوصول إلى بطاقات الذكرى حالياً</h1>
        <p>بطاقاتك محفوظة. أعد المحاولة للوصول إلى «نور باقٍ».</p>
        <Link className="button button--primary" href="/lasting-light">
          إعادة المحاولة
        </Link>
      </section>
    );
  }

  return (
    <LastingLightDashboard
      initialFeed={feed ?? []}
      initialMine={mine ?? []}
    />
  );
}
