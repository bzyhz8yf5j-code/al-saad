import type { Metadata } from 'next';
import Link from 'next/link';
import {
  SavedVersesLibrary,
  type SavedVerse,
} from '@/components/quran/saved-verses-library';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'آية رافقتني' };
export const dynamic = 'force-dynamic';

export default async function SavedVersesPage() {
  const verses = await authenticatedJson<SavedVerse[]>('/quran/me/bookmarks');

  if (!verses) {
    return (
      <section className="verse-unavailable">
        <span className="eyebrow">آية رافقتني</span>
        <h1>تعذر تحميل الآيات المحفوظة حالياً</h1>
        <p>علاماتك وملاحظاتك محفوظة. انتظر لحظات ثم أعد المحاولة.</p>
        <Link className="button button--primary" href="/verse">
          إعادة المحاولة
        </Link>
      </section>
    );
  }

  return <SavedVersesLibrary initialVerses={verses} />;
}
