import type { Metadata } from 'next';
import Link from 'next/link';
import {
  KhatmahDashboard,
  type MemberKhatmah,
} from '@/components/quran/khatmah-dashboard';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'ختمة السعد' };
export const dynamic = 'force-dynamic';

export default async function KhatmahPage() {
  const khatmahs = await authenticatedJson<MemberKhatmah[]>('/quran/me/khatmahs');

  if (!khatmahs) {
    return (
      <section className="khatmah-unavailable">
        <span className="eyebrow">ختمة السعد</span>
        <h1>تعذر تحميل الختمات حالياً</h1>
        <p>تقدمك محفوظ. انتظر لحظات ثم أعد المحاولة.</p>
        <Link className="button button--primary" href="/khatma">
          إعادة المحاولة
        </Link>
      </section>
    );
  }

  return <KhatmahDashboard initialKhatmahs={khatmahs} />;
}
