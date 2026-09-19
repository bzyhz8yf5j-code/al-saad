import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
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
  const mushafHref = `/quran/mushaf/${progress?.pageNumber ?? 1}` as Route;

  return (
    <>
      <section className="quran-hero quran-hero--release">
        <div className="quran-hero__copy">
          <div className="quran-hero__identity">
            <span className="quran-hero__seal" aria-hidden="true">
              <SaadIcon name="quran" size={27} />
            </span>
            <div>
              <span className="eyebrow">المصحف الهادئ</span>
              <small>قراءة موثقة • موضع محفوظ • علاماتك معك</small>
            </div>
          </div>
          <h1>القرآن الكريم</h1>
          <p>
            اقرأ النص العثماني الموثّق بهدوء، واختر بين صفحة المصحف الكاملة أو وضع الآيات، واحفظ موضعك لتعود إليه من أي جهاز.
          </p>
          <div className="quran-hero__actions">
            <Link className="button button--gold" href={mushafHref}>
              <SaadIcon name="quran" size={19} />
              {progress ? 'متابعة بالمصحف الكامل' : 'فتح المصحف الكامل'}
            </Link>
            <Link className="button button--glass" href={resumeHref}>
              قراءة الآيات
            </Link>
            <a className="button button--glass" href="#quran-surahs">فهرس السور</a>
            <Link className="button button--glass" href="/verse">آية رافقتني</Link>
          </div>
        </div>

        <aside className="quran-resume quran-resume--release" aria-label="موضع القراءة المحفوظ">
          <span className="quran-resume__kicker">موضعك المحفوظ</span>
          <strong>{currentSurah ? `سورة ${currentSurah.nameAr}` : 'ابدأ رحلتك'}</strong>
          <p>{progress ? `الآية ${progress.ayahNumber} · الصفحة ${progress.pageNumber}` : 'لم تحفظ موضع قراءة بعد'}</p>
          <div className="quran-resume__footer">
            <small>{bookmarks?.length ?? 0} علامة محفوظة</small>
            <Link href={mushafHref}>{progress ? 'فتح الصفحة في المصحف ←' : 'ابدأ بالمصحف ←'}</Link>
          </div>
        </aside>
      </section>

      <section className="quran-overview-strip" aria-label="ملخص المصحف">
        <article>
          <span>فهرس المصحف</span>
          <strong>{availableSurahs.length || 114}</strong>
          <small>سورة</small>
        </article>
        <article>
          <span>علاماتك</span>
          <strong>{bookmarks?.length ?? 0}</strong>
          <small>موضع محفوظ</small>
        </article>
        <article>
          <span>آخر قراءة</span>
          <strong>{progress ? `ص ${progress.pageNumber}` : '—'}</strong>
          <small>{currentSurah ? `سورة ${currentSurah.nameAr}` : 'ابدأ اليوم'}</small>
        </article>
      </section>

      <details className="quran-source-note quran-source-note--compact">
        <summary>مصدر النص</summary>
        <span>
          النص العثماني من <a href="https://tanzil.net" target="_blank" rel="noreferrer">Tanzil Project</a>، الإصدار 1.1.
        </span>
      </details>

      <section id="quran-surahs" className="quran-directory-section quran-directory-section--release">
        <div className="member-card__heading quran-directory-heading">
          <div>
            <span className="eyebrow">114 سورة</span>
            <h2>فهرس السور</h2>
            <p>ابحث باسم السورة أو رقمها، وصفِّ النتائج إلى مكية أو مدنية، ثم افتح القراءة مباشرة.</p>
          </div>
          {progress ? (
            <div className="quran-current-shortcuts">
              <Link className="quran-current-shortcut" href={mushafHref}>
                صفحة المصحف
                <span aria-hidden="true">←</span>
              </Link>
              <Link className="quran-current-shortcut" href={resumeHref}>
                موضع الآيات
                <span aria-hidden="true">←</span>
              </Link>
            </div>
          ) : null}
        </div>
        <QuranSurahDirectory surahs={availableSurahs} progress={progress} />
      </section>
    </>
  );
}
