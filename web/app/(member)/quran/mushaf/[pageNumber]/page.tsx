import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MushafPageReader, type MushafSurahSection } from '@/components/quran/mushaf-page-reader';
import type { QuranAyah } from '@/components/quran/quran-reader';
import { authenticatedJson } from '@/lib/authenticated-api';
import type { QuranProgress, QuranSurah } from '../../../page';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ pageNumber: string }> };

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

export async function generateMetadata({ params }: Context): Promise<Metadata> {
  const { pageNumber } = await params;
  return { title: `المصحف — الصفحة ${pageNumber}` };
}

export default async function MushafPage({ params }: Context) {
  const { pageNumber: rawPageNumber } = await params;
  const pageNumber = Number(rawPageNumber);
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 604) notFound();

  const [ayahs, surahs, progress] = await Promise.all([
    authenticatedJson<QuranAyah[]>(`/quran/pages/${pageNumber}`),
    authenticatedJson<QuranSurah[]>('/quran/surahs'),
    authenticatedJson<QuranProgress>('/quran/me/progress'),
  ]);

  if (!ayahs?.length) notFound();

  const surahMap = new Map((surahs ?? []).map((surah) => [surah.surahNumber, surah]));
  const grouped = new Map<number, QuranAyah[]>();
  for (const ayah of ayahs) {
    const current = grouped.get(ayah.surahNumber) ?? [];
    current.push(ayah);
    grouped.set(ayah.surahNumber, current);
  }

  const sections: MushafSurahSection[] = Array.from(grouped.entries()).map(([surahNumber, pageAyahs]) => {
    const surah = surahMap.get(surahNumber);
    return {
      surahNumber,
      nameAr: surah?.nameAr ?? String(surahNumber),
      hasBismillah: surah?.hasBismillah ?? surahNumber !== 9,
      startsAtFirstAyah: pageAyahs[0]?.ayahNumber === 1,
      ayahs: pageAyahs,
    };
  });

  const previousHref = pageNumber > 1 ? (`/quran/mushaf/${pageNumber - 1}` as Route) : null;
  const nextHref = pageNumber < 604 ? (`/quran/mushaf/${pageNumber + 1}` as Route) : null;

  return (
    <>
      <section className="mushaf-heading">
        <div>
          <span className="eyebrow">المصحف الكامل</span>
          <h1>الصفحة {arabicNumber(pageNumber)}</h1>
          <p>قراءة صفحة متصلة بالنص العثماني، مع بقاء وضع الآيات المنفصلة متاحًا من فهرس السور.</p>
        </div>
        <div className="mushaf-heading__actions">
          <Link className="button button--ghost" href="/quran">فهرس القرآن</Link>
          <Link className="button button--ghost" href={`/quran/${ayahs[0].surahNumber}` as Route}>وضع الآيات</Link>
        </div>
      </section>

      <MushafPageReader pageNumber={pageNumber} sections={sections} initialProgress={progress} />

      <nav className="mushaf-pagination" aria-label="التنقل بين صفحات المصحف">
        {nextHref ? <Link href={nextHref}>الصفحة التالية ←</Link> : <span />}
        <span>صفحة {arabicNumber(pageNumber)} / ٦٠٤</span>
        {previousHref ? <Link href={previousHref}>→ الصفحة السابقة</Link> : <span />}
      </nav>
    </>
  );
}
