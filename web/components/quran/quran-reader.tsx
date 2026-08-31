'use client';

import { useEffect, useMemo, useState } from 'react';
import type { QuranBookmark, QuranProgress, QuranSurah } from '@/app/(member)/quran/page';
import { csrfFetch } from '@/lib/csrf-fetch';

export type QuranAyah = {
  surahNumber: number;
  ayahNumber: number;
  globalNumber: number;
  uthmaniText: string;
  textHash: string;
  juzNumber: number;
  hizbNumber: number;
  pageNumber: number;
  sajdahType: 'recommended' | 'obligatory' | null;
};

type ReaderSize = 'calm' | 'comfortable' | 'large';

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

function errorMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const message = (value as { message?: unknown }).message;
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

export function QuranReader({
  surah,
  ayahs,
  initialProgress,
  initialBookmarks,
}: Readonly<{
  surah: QuranSurah;
  ayahs: QuranAyah[];
  initialProgress: QuranProgress | null;
  initialBookmarks: QuranBookmark[];
}>) {
  const [progress, setProgress] = useState(initialProgress);
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [readerSize, setReaderSize] = useState<ReaderSize>('comfortable');
  const bookmarkByAyah = useMemo(
    () => new Map(bookmarks.filter((bookmark) => bookmark.surahNumber === surah.surahNumber).map((bookmark) => [bookmark.ayahNumber, bookmark])),
    [bookmarks, surah.surahNumber],
  );

  useEffect(() => {
    const requested = Number(new URLSearchParams(window.location.search).get('ayah'));
    if (!Number.isInteger(requested)) return;
    document.getElementById(`ayah-${requested}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  async function saveProgress(ayah: QuranAyah) {
    setBusy(`progress-${ayah.ayahNumber}`);
    setMessage('');
    try {
      const response = await csrfFetch('/api/quran/progress', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ surahNumber: ayah.surahNumber, ayahNumber: ayah.ayahNumber, pageNumber: ayah.pageNumber }),
      });
      const payload = (await response.json()) as { data?: QuranProgress; message?: string };
      if (!response.ok) throw new Error(errorMessage(payload));
      setProgress(payload.data ?? { surahNumber: ayah.surahNumber, ayahNumber: ayah.ayahNumber, pageNumber: ayah.pageNumber, lastReadAt: new Date().toISOString() });
      setMessage(`تم حفظ سورة ${surah.nameAr}، الآية ${ayah.ayahNumber}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ موضع القراءة');
    } finally {
      setBusy(null);
    }
  }

  async function toggleBookmark(ayah: QuranAyah) {
    const existing = bookmarkByAyah.get(ayah.ayahNumber);
    setBusy(`bookmark-${ayah.ayahNumber}`);
    setMessage('');
    try {
      const response = await csrfFetch(existing ? `/api/quran/bookmarks/${existing.id}` : '/api/quran/bookmarks', {
        method: existing ? 'DELETE' : 'POST',
        headers: existing ? undefined : { 'content-type': 'application/json' },
        body: existing ? undefined : JSON.stringify({ surahNumber: ayah.surahNumber, ayahNumber: ayah.ayahNumber }),
      });
      const payload = response.status === 204 ? null : await response.json() as { data?: QuranBookmark; message?: string };
      if (!response.ok) throw new Error(errorMessage(payload));
      if (existing) {
        setBookmarks((current) => current.filter((bookmark) => bookmark.id !== existing.id));
        setMessage(`أزيلت علامة الآية ${ayah.ayahNumber}`);
      } else {
        const created = payload?.data;
        if (!created) throw new Error('لم تعد الخدمة بالعلامة المحفوظة');
        setBookmarks((current) => [created, ...current]);
        setMessage(`حُفظت علامة الآية ${ayah.ayahNumber}`);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث العلامة');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className={`quran-reader quran-reader--${readerSize}`} aria-label={`آيات سورة ${surah.nameAr}`}>
      <div className="quran-reader__toolbar">
        <div>
          <span>وضع القراءة</span>
          <strong>اضبط حجم النص بما يناسبك</strong>
        </div>
        <div className="quran-reader__sizes" aria-label="حجم نص القرآن">
          {([
            ['calm', 'هادئ'],
            ['comfortable', 'متوسط'],
            ['large', 'كبير'],
          ] as const).map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={readerSize === value ? 'is-active' : undefined}
              aria-pressed={readerSize === value}
              onClick={() => setReaderSize(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="quran-reader__status" aria-live="polite">
        {message || (progress?.surahNumber === surah.surahNumber ? `موضعك الحالي: الآية ${progress.ayahNumber}` : 'اضغط حفظ الموضع عند الآية التي وصلت إليها')}
      </div>
      <div className="quran-ayah-list">
        {ayahs.map((ayah) => {
          const isProgress = progress?.surahNumber === ayah.surahNumber && progress.ayahNumber === ayah.ayahNumber;
          const isBookmarked = bookmarkByAyah.has(ayah.ayahNumber);
          return (
            <article className={`quran-ayah${isProgress ? ' is-progress' : ''}${isBookmarked ? ' is-bookmarked' : ''}`} id={`ayah-${ayah.ayahNumber}`} key={ayah.globalNumber}>
              <div className="quran-ayah__meta">
                <span>الآية {arabicNumber(ayah.ayahNumber)}</span>
                <span>الجزء {arabicNumber(ayah.juzNumber)}</span>
                <span>الصفحة {arabicNumber(ayah.pageNumber)}</span>
                {ayah.sajdahType ? <span className="quran-ayah__sajdah">سجدة</span> : null}
              </div>
              <p className="quran-ayah__text" lang="ar" dir="rtl">
                {ayah.uthmaniText}
                <span className="quran-ayah__number" aria-label={`نهاية الآية ${ayah.ayahNumber}`}>﴿{arabicNumber(ayah.ayahNumber)}﴾</span>
              </p>
              <div className="quran-ayah__actions">
                <button type="button" disabled={busy !== null} onClick={() => saveProgress(ayah)}>
                  {busy === `progress-${ayah.ayahNumber}` ? 'جارٍ الحفظ…' : isProgress ? 'موضعك محفوظ هنا' : 'حفظ موضع القراءة'}
                </button>
                <button type="button" className={isBookmarked ? 'is-active' : ''} disabled={busy !== null} onClick={() => toggleBookmark(ayah)}>
                  {busy === `bookmark-${ayah.ayahNumber}` ? 'جارٍ التحديث…' : isBookmarked ? 'إزالة العلامة' : 'إضافة علامة'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
