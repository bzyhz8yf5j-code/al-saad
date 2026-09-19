'use client';

import { useEffect, useMemo, useState } from 'react';
import type { QuranSurah } from '@/app/(member)/quran/page';
import type { QuranAyah } from '@/components/quran/quran-reader';

export type MajlisResourceKind = 'QURAN' | 'BOOK';

type QuranDetail = { surah: QuranSurah; ayahs: QuranAyah[] };

type StudyResource =
  | { kind: 'QURAN'; label: string }
  | { kind: 'BOOK'; label: string; books: Array<{ id: string; title: string }> };

function unwrapData<T>(value: unknown): T | null {
  if (!value || typeof value !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(value, 'data')) {
    return (value as { data: T }).data;
  }
  return value as T;
}

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

const resources: StudyResource[] = [
  { kind: 'QURAN', label: 'القرآن الكريم' },
  { kind: 'BOOK', label: 'كتب المجلس', books: [] },
];

export function MajlisResourceReader() {
  const [activeKind, setActiveKind] = useState<MajlisResourceKind>('QURAN');
  const [surahs, setSurahs] = useState<QuranSurah[]>([]);
  const [surahNumber, setSurahNumber] = useState(1);
  const [detail, setDetail] = useState<QuranDetail | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/quran/surahs', { cache: 'force-cache', credentials: 'same-origin' })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as unknown;
        if (!response.ok) throw new Error('تعذر تحميل فهرس القرآن');
        if (!cancelled) setSurahs(unwrapData<QuranSurah[]>(payload) ?? []);
      })
      .catch((error: unknown) => {
        if (!cancelled) setMessage(error instanceof Error ? error.message : 'تعذر تحميل القرآن');
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (activeKind !== 'QURAN') return;
    let cancelled = false;
    void fetch('/api/quran/surahs/' + surahNumber, {
      cache: 'force-cache',
      credentials: 'same-origin',
    })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as unknown;
        if (!response.ok) throw new Error('تعذر فتح السورة');
        if (!cancelled) setDetail(unwrapData<QuranDetail>(payload));
      })
      .catch((error: unknown) => {
        if (!cancelled) setMessage(error instanceof Error ? error.message : 'تعذر فتح السورة');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [activeKind, surahNumber]);

  const filteredSurahs = useMemo(() => {
    const clean = query.trim();
    if (!clean) return surahs;
    return surahs.filter((surah) =>
      surah.nameAr.includes(clean) || String(surah.surahNumber).includes(clean),
    );
  }, [query, surahs]);

  return (
    <section className="majlis-resource-reader" aria-labelledby="majlis-reader-title">
      <div className="majalis-section-heading">
        <div>
          <span className="eyebrow">داخل الدورة</span>
          <h2 id="majlis-reader-title">مكتبة المجلس</h2>
          <p>تصفح المادة وأنت باقٍ داخل المجلس الصوتي.</p>
        </div>
      </div>

      <div className="majlis-resource-tabs" role="tablist" aria-label="مواد المجلس">
        {resources.map((resource) => (
          <button
            key={resource.kind}
            type="button"
            role="tab"
            aria-selected={activeKind === resource.kind}
            className={activeKind === resource.kind ? 'is-active' : undefined}
            onClick={() => {
              setActiveKind(resource.kind);
              if (resource.kind === 'QURAN') {
                setLoading(true);
                setMessage('');
              }
            }}
          >
            {resource.label}
            {resource.kind === 'BOOK' ? <small>جاهز للإضافة</small> : null}
          </button>
        ))}
      </div>

      {activeKind === 'QURAN' ? (
        <>
          <div className="majlis-quran-tools">
            <label>
              ابحث عن سورة
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="الاسم أو الرقم"
              />
            </label>
            <label>
              السورة
              <select
                value={surahNumber}
                onChange={(event) => {
                  setLoading(true);
                  setMessage('');
                  setSurahNumber(Number(event.target.value));
                }}
              >
                {filteredSurahs.map((surah) => (
                  <option key={surah.surahNumber} value={surah.surahNumber}>
                    {arabicNumber(surah.surahNumber)} — {surah.nameAr}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="majlis-quran-page" aria-live="polite">
            {loading ? <p className="majlis-reader-state">جارٍ فتح السورة…</p> : null}
            {!loading && message ? <p className="majlis-reader-state">{message}</p> : null}
            {!loading && detail ? (
              <>
                <header>
                  <span>{detail.surah.revelationPlace === 'Meccan' ? 'مكية' : 'مدنية'}</span>
                  <h3>سورة {detail.surah.nameAr}</h3>
                  <small>{arabicNumber(detail.surah.versesCount)} آية</small>
                </header>
                {detail.surah.hasBismillah && detail.surah.surahNumber !== 1 ? (
                  <p className="majlis-bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>
                ) : null}
                <div className="majlis-ayahs">
                  {detail.ayahs.map((ayah) => (
                    <span id={'majlis-ayah-' + ayah.ayahNumber} key={ayah.globalNumber}>
                      {ayah.uthmaniText}
                      <b aria-label={'الآية ' + ayah.ayahNumber}>﴿{arabicNumber(ayah.ayahNumber)}﴾</b>
                    </span>
                  ))}
                </div>
              </>
            ) : null}
          </div>
          <details className="majlis-quran-source">
            <summary>مصدر النص</summary>
            <span>
              النص العثماني من <a href="https://tanzil.net" target="_blank" rel="noreferrer">Tanzil Project</a>، الإصدار 1.1.
            </span>
          </details>
        </>
      ) : (
        <div className="majlis-books-empty">
          <strong>قارئ الكتب مهيأ ضمن المجلس</strong>
          <p>عند إضافة أي كتاب للدورة سيظهر هنا كصفحات قابلة للتصفح، من دون تغيير تجربة الصوت أو مغادرة المجلس.</p>
        </div>
      )}
    </section>
  );
}
