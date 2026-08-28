import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { QuranSurahDirectory } from '@/components/quran/quran-surah-directory';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'القرآن الكريم' };
export const dynamic = 'force-dynamic';

export type QuranSurah = {
  surahNumber: number;
  nameAr: string;
  nameEn: string | null;
  revelationPlace: 'Meccan' | 'Medinan';
  versesCount: number;
  revelationOrder: number | null;
  hasBismillah: boolean;
};

export type QuranProgress = {
  surahNumber: number;
  ayahNumber: number;
  pageNumber: number;
  lastReadAt: string;
};

export type QuranBookmark = {
  id: string;
  publicId: string;
  surahNumber: number;
  ayahNumber: number;
  note: string | null;
  createdAt: string;
};

export default async function QuranPage() {
  const [surahs, progress, bookmarks] = await Promise.all([
    authenticatedJson<QuranSurah[]>('/quran/surahs'),
    authenticatedJson<QuranProgress>('/quran/me/progress'),
    authenticatedJson<QuranBookmark[]>('/quran/me/bookmarks'),
  ]);
  const availableSurahs = surahs ?? [];
  const currentSurah = progress
    ? availableSurahs.find((surah) => surah.surahNumber === progress.surahNumber)
    : null;
  const resumeHref = (progress
    ? `/quran/${progress.surahNumber}?ayah=${progress.ayahNumber}#ayah-${progress.ayahNumber}`
    : '/quran/1') as Route;

  return (
    <>
      <section className="quran-hero">
        <div>
          <span className="eyebrow">المصحف الهادئ</span>
          <h1>القرآن الكريم</h1>
          <p>
            اقرأ النص العثماني الموثّق، واحفظ آخر موضع وعلاماتك لتعود إليها من أي جهاز.
          </p>
          <div className="quran-hero__actions">
            <Link
              className="button button--primary"
              href={resumeHref}
            >
              {progress ? 'متابعة القراءة' : 'ابدأ بسورة الفاتحة'}
            </Link>
            <a className="button button--secondary" href="#quran-surahs">فهرس السور</a>
            <Link className="button button--secondary" href="/verse">آية رافقتني</Link>
          </div>
        </div>
        <aside className="quran-resume" aria-label="موضع القراءة المحفوظ">
          <span>موضعك المحفوظ</span>
          <strong>{currentSurah ? `سورة ${currentSurah.nameAr}` : 'ابدأ رحلتك'}</strong>
          <p>{progress ? `الآية ${progress.ayahNumber} · الصفحة ${progress.pageNumber}` : 'لم تحفظ موضع قراءة بعد'}</p>
          <small>{bookmarks?.length ?? 0} علامة محفوظة</small>
        </aside>
      </section>

      <section className="quran-source-note" aria-label="مصدر النص القرآني">
        <span>النص العثماني: Tanzil Project، الإصدار 1.1</span>
        <a href="https://tanzil.net" target="_blank" rel="noreferrer">المصدر والتحديثات</a>
      </section>

      <section id="quran-surahs" className="quran-directory-section">
        <div className="member-card__heading">
          <div>
            <span className="eyebrow">114 سورة</span>
            <h2>فهرس السور</h2>
            <p>ابحث باسم السورة أو رقمها، ثم افتح صفحة القراءة مباشرة.</p>
          </div>
        </div>
        <QuranSurahDirectory surahs={availableSurahs} progress={progress} />
      </section>
    </>
  );
}
