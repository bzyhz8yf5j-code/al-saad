import type { Metadata } from 'next';
import Link from 'next/link';
import {
  DailyWirdCard,
  type DailyWird,
} from '@/components/quran/daily-wird-card';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'ورد اليوم' };
export const dynamic = 'force-dynamic';

export default async function DailyWirdPage() {
  const wird = await authenticatedJson<DailyWird>('/quran/me/wird/today');

  if (!wird) {
    return (
      <section className="wird-unavailable">
        <span className="eyebrow">وردك اليومي</span>
        <h1>تعذر تحميل ورد اليوم حالياً</h1>
        <p>بيانات حسابك محفوظة. انتظر لحظات ثم أعد المحاولة.</p>
        <Link className="button button--primary" href="/wird">
          إعادة المحاولة
        </Link>
      </section>
    );
  }

  return <DailyWirdCard initialWird={wird} />;
}
