import type { Metadata } from 'next';
import Link from 'next/link';
import {
  DuaCloudDashboard,
  type DuaCloudRequest,
} from '@/components/dua/dua-cloud-dashboard';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'سحابة الدعاء' };
export const dynamic = 'force-dynamic';

export default async function DuaCloudPage() {
  const [feed, saved] = await Promise.all([
    authenticatedJson<DuaCloudRequest[]>('/dua-requests/feed'),
    authenticatedJson<DuaCloudRequest[]>('/dua-requests/saved'),
  ]);

  if (!feed && !saved) {
    return (
      <section className="dua-box-unavailable">
        <span className="eyebrow">سحابة الدعاء</span>
        <h1>تعذر الوصول إلى سحابة الدعاء حالياً</h1>
        <p>المحفوظات آمنة في حسابك. أعد المحاولة للوصول إلى الدعوات.</p>
        <Link className="button button--primary" href="/dua-cloud">
          إعادة المحاولة
        </Link>
      </section>
    );
  }

  return (
    <DuaCloudDashboard
      initialFeed={feed ?? []}
      initialSaved={saved ?? []}
    />
  );
}
