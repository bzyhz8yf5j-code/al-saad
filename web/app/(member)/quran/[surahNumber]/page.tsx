import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { QuranReader, type QuranAyah } from '@/components/quran/quran-reader';
import { authenticatedJson } from '@/lib/authenticated-api';
import type { QuranBookmark, QuranProgress, QuranSurah } from '../page';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ surahNumber: string }> };
type QuranSurahDetail = { surah: QuranSurah; ayahs: QuranAyah[] };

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

  return (
    <>
      <section className="quran-reader-heading">
        <Link href="/quran" className="quran-back-link">العودة إلى فهرس السور</Link>
        <span className="eyebrow">{detail.surah.revelationPlace === 'Meccan' ? 'سورة مكية' : 'سورة مدنية'}</span>
        <h1>سورة {detail.surah.nameAr}</h1>
        <p>{detail.surah.versesCount} آية · ترتيب النزول {detail.surah.revelationOrder}</p>
        <div className="quran-reader-heading__nav">
          {surahNumber > 1 ? <Link href={`/quran/${surahNumber - 1}` as Route}>السورة السابقة</Link> : <span />}
          {surahNumber < 114 ? <Link href={`/quran/${surahNumber + 1}` as Route}>السورة التالية</Link> : <span />}
        </div>
      </section>

      {detail.surah.hasBismillah && surahNumber !== 1 ? (
        <p className="quran-bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>
      ) : null}

      <QuranReader
        surah={detail.surah}
        ayahs={detail.ayahs}
        initialProgress={progress}
        initialBookmarks={bookmarks ?? []}
      />

      <footer className="quran-reader-source">
        نُقل النص العثماني كما هو من <a href="https://tanzil.net" target="_blank" rel="noreferrer">Tanzil Project</a>، الإصدار 1.1.
      </footer>
    </>
  );
}
