import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SaadIcon } from '@/components/brand/saad-icon';
import { QuranReader, type QuranAyah } from '@/components/quran/quran-reader';
import { authenticatedJson } from '@/lib/authenticated-api';
import type { QuranBookmark, QuranProgress, QuranSurah } from '../page';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ surahNumber: string }> };
type QuranSurahDetail = { surah: QuranSurah; ayahs: QuranAyah[] };

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

export async function generateMetadata({ params }: Context): Promise<Metadata> {
  const { surahNumber } = await params;
  return { title: `سورة رقم ${surahNumber}` };
}

export default async function QuranSurahPage({ params }: Context) {
  const { surahNumber: rawNumber } = await params;
  const surahNumber = Number(rawNumber);
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) notFound();

  const [detail, progress, bookmarks] = await Promise.all([
    authenticatedJson<QuranSurahDetail>(`/quran/surahs/${surahNumber}`),
    authenticatedJson<QuranProgress>('/quran/me/progress'),
    authenticatedJson<QuranBookmark[]>('/quran/me/bookmarks'),
  ]);
  if (!detail) notFound();

  const isCurrentSurah = progress?.surahNumber === surahNumber;

  return (
    <>
      <section className="quran-reader-heading quran-reader-heading--release">
        <div className="quran-reader-heading__topline">
          <Link href="/quran" className="quran-back-link">
            <SaadIcon name="quran" size={18} />
            فهرس السور
          </Link>
          <span className="quran-reader-heading__number">السورة {arabicNumber(surahNumber)}</span>
        </div>

        <div className="quran-reader-heading__main">
          <div>
            <span className="eyebrow">{detail.surah.revelationPlace === 'Meccan' ? 'سورة مكية' : 'سورة مدنية'}</span>
            <h1>سورة {detail.surah.nameAr}</h1>
            <p>قراءة هادئة للنص العثماني مع حفظ موضعك وعلاماتك داخل حساب السعد.</p>
          </div>
          <div className="quran-reader-heading__stats" aria-label="معلومات السورة">
            <span><strong>{arabicNumber(detail.surah.versesCount)}</strong><small>آية</small></span>
            <span><strong>{detail.surah.revelationOrder ? arabicNumber(detail.surah.revelationOrder) : '—'}</strong><small>ترتيب النزول</small></span>
            <span><strong>{isCurrentSurah ? arabicNumber(progress.ayahNumber) : '—'}</strong><small>موضعك</small></span>
          </div>
        </div>

        <div className="quran-reader-heading__nav">
          {surahNumber > 1 ? (
            <Link href={`/quran/${surahNumber - 1}` as Route} aria-label="فتح السورة السابقة">
              <span>→</span>
              السورة السابقة
            </Link>
          ) : <span />}
          {surahNumber < 114 ? (
            <Link href={`/quran/${surahNumber + 1}` as Route} aria-label="فتح السورة التالية">
              السورة التالية
              <span>←</span>
            </Link>
          ) : <span />}
        </div>
      </section>

      {detail.surah.hasBismillah && surahNumber !== 1 ? (
        <p className="quran-bismillah quran-bismillah--release">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>
      ) : null}

      <QuranReader
        surah={detail.surah}
        ayahs={detail.ayahs}
        initialProgress={progress}
        initialBookmarks={bookmarks ?? []}
      />

      <details className="quran-reader-source quran-reader-source--compact">
        <summary>مصدر النص</summary>
        <span>
          النص العثماني من <a href="https://tanzil.net" target="_blank" rel="noreferrer">Tanzil Project</a>، الإصدار 1.1.
        </span>
      </details>
    </>
  );
}
