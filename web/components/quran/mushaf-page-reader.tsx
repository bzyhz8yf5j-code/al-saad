'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useMemo, useState } from 'react';
import type { QuranProgress } from '@/app/(member)/quran/page';
import type { QuranAyah } from '@/components/quran/quran-reader';
import { csrfFetch } from '@/lib/csrf-fetch';

export type MushafSurahSection = {
  surahNumber: number;
  nameAr: string;
  hasBismillah: boolean;
  startsAtFirstAyah: boolean;
  ayahs: QuranAyah[];
};

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

function errorMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const message = (value as { message?: unknown }).message;
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

export function MushafPageReader({
  pageNumber,
  sections,
  initialProgress,
}: Readonly<{
  pageNumber: number;
  sections: MushafSurahSection[];
  initialProgress: QuranProgress | null;
}>) {
  const router = useRouter();
  const [busy, setBusy] = useState<'progress' | 'bookmark' | null>(null);
  const [message, setMessage] = useState('');
  const [jumpPage, setJumpPage] = useState(String(pageNumber));

  const lastAyah = useMemo(() => {
    const finalSection = sections.at(-1);
    return finalSection?.ayahs.at(-1) ?? null;
  }, [sections]);

  async function savePosition() {
    if (!lastAyah) return;
    setBusy('progress');
    setMessage('');
    try {
      const response = await csrfFetch('/api/quran/progress', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          surahNumber: lastAyah.surahNumber,
          ayahNumber: lastAyah.ayahNumber,
          pageNumber,
        }),
      });
      const payload = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(errorMessage(payload));
      setMessage(`حُفظت الصفحة ${arabicNumber(pageNumber)} كآخر موضع قراءة.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ موضع القراءة');
    } finally {
      setBusy(null);
    }
  }

  async function bookmarkPage() {
    if (!lastAyah) return;
    setBusy('bookmark');
    setMessage('');
    try {
      const response = await csrfFetch('/api/quran/bookmarks', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          surahNumber: lastAyah.surahNumber,
          ayahNumber: lastAyah.ayahNumber,
        }),
      });
      const payload = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(errorMessage(payload));
      setMessage(`أضيفت علامة للصفحة ${arabicNumber(pageNumber)}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إضافة العلامة');
    } finally {
      setBusy(null);
    }
  }

  function jump(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const requested = Number(jumpPage);
    if (!Number.isInteger(requested) || requested < 1 || requested > 604) {
      setMessage('رقم الصفحة يجب أن يكون بين 1 و604.');
      return;
    }
    router.push(`/quran/mushaf/${requested}`);
  }

  const isSavedPage = initialProgress?.pageNumber === pageNumber;

  return (
    <section className="mushaf-reader" aria-label={`صفحة المصحف ${pageNumber}`}>
      <div className="mushaf-toolbar">
        <div>
          <span>وضع المصحف</span>
          <strong>صفحة {arabicNumber(pageNumber)} من 604</strong>
        </div>
        <form className="mushaf-jump" onSubmit={jump}>
          <label htmlFor="mushaf-page-jump">انتقل إلى صفحة</label>
          <input
            id="mushaf-page-jump"
            inputMode="numeric"
            min={1}
            max={604}
            value={jumpPage}
            onChange={(event) => setJumpPage(event.target.value.replace(/[^0-9]/g, ''))}
          />
          <button type="submit">انتقال</button>
        </form>
      </div>

      <article className="mushaf-sheet" lang="ar" dir="rtl">
        <div className="mushaf-sheet__ornament" aria-hidden="true">۞</div>
        {sections.map((section, sectionIndex) => (
          <div className="mushaf-surah" key={section.surahNumber}>
            {(sectionIndex === 0 || section.startsAtFirstAyah) ? (
              <div className="mushaf-surah__heading">
                <span aria-hidden="true">۞</span>
                <strong>سورة {section.nameAr}</strong>
                <span aria-hidden="true">۞</span>
              </div>
            ) : null}

            {section.startsAtFirstAyah && section.hasBismillah && section.surahNumber !== 1 ? (
              <p className="mushaf-bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>
            ) : null}

            <p className="mushaf-text">
              {section.ayahs.map((ayah) => (
                <span className="mushaf-ayah" key={ayah.globalNumber}>
                  {ayah.uthmaniText}{' '}
                  <span className="mushaf-ayah__number" aria-label={`الآية ${ayah.ayahNumber}`}>
                    ﴿{arabicNumber(ayah.ayahNumber)}﴾
                  </span>{' '}
                </span>
              ))}
            </p>
          </div>
        ))}
        <footer className="mushaf-sheet__footer">
          <span>{sections[0] ? `سورة ${sections[0].nameAr}` : ''}</span>
          <strong>{arabicNumber(pageNumber)}</strong>
          <span>{lastAyah ? `الجزء ${arabicNumber(lastAyah.juzNumber)}` : ''}</span>
        </footer>
      </article>

      <div className="mushaf-actions">
        <button type="button" onClick={savePosition} disabled={busy !== null}>
          {busy === 'progress' ? 'جارٍ الحفظ…' : isSavedPage ? 'موضعك محفوظ في هذه الصفحة' : 'حفظ موضع الصفحة'}
        </button>
        <button type="button" onClick={bookmarkPage} disabled={busy !== null}>
          {busy === 'bookmark' ? 'جارٍ الإضافة…' : 'إضافة علامة للصفحة'}
        </button>
      </div>

      <div className="mushaf-message" aria-live="polite">{message}</div>
    </section>
  );
}
