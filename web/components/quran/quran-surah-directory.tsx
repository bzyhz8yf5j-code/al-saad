'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { useMemo, useState } from 'react';
import type { QuranProgress, QuranSurah } from '@/app/(member)/quran/page';

type RevelationFilter = 'all' | 'Meccan' | 'Medinan';

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

export function QuranSurahDirectory({
  surahs,
  progress,
}: Readonly<{ surahs: QuranSurah[]; progress: QuranProgress | null }>) {
  const [query, setQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<RevelationFilter>('all');

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ar');
    return surahs.filter((surah) => {
      const matchesPlace = revelationFilter === 'all' || surah.revelationPlace === revelationFilter;
      if (!matchesPlace) return false;
      if (!normalized) return true;
      return [surah.surahNumber.toString(), arabicNumber(surah.surahNumber), surah.nameAr, surah.nameEn ?? '']
        .some((value) => value.toLocaleLowerCase('ar').includes(normalized));
    });
  }, [query, revelationFilter, surahs]);

  return (
    <div className="quran-directory">
      <div className="quran-directory__tools">
        <label className="quran-search">
          <span>ابحث في السور</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="مثال: البقرة أو ٢"
            autoComplete="off"
          />
        </label>

        <div className="quran-filter" aria-label="تصفية السور بحسب مكان النزول">
          {([
            ['all', 'الكل'],
            ['Meccan', 'مكية'],
            ['Medinan', 'مدنية'],
          ] as const).map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={revelationFilter === value ? 'is-active' : undefined}
              aria-pressed={revelationFilter === value}
              onClick={() => setRevelationFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="quran-directory__summary" aria-live="polite">
        <span>{arabicNumber(filtered.length)} سورة ظاهرة</span>
        {progress ? <span>موضعك الحالي مميز بإطار ذهبي</span> : <span>اختر سورة لتبدأ القراءة</span>}
      </div>

      {surahs.length === 0 ? (
        <div className="quran-empty">تعذّر تحميل فهرس السور حالياً. أعد المحاولة بعد لحظات.</div>
      ) : filtered.length === 0 ? (
        <div className="quran-empty">لا توجد سورة مطابقة لهذا البحث أو التصفية.</div>
      ) : (
        <div className="quran-surah-grid">
          {filtered.map((surah) => {
            const isCurrent = progress?.surahNumber === surah.surahNumber;
            const href = (isCurrent
              ? `/quran/${surah.surahNumber}?ayah=${progress.ayahNumber}#ayah-${progress.ayahNumber}`
              : `/quran/${surah.surahNumber}`) as Route;
            return (
              <Link className={`quran-surah-card${isCurrent ? ' is-current' : ''}`} href={href} key={surah.surahNumber}>
                <span className="quran-surah-card__number">{arabicNumber(surah.surahNumber)}</span>
                <span className="quran-surah-card__copy">
                  <strong>سورة {surah.nameAr}</strong>
                  <small>{surah.nameEn} · {surah.revelationPlace === 'Meccan' ? 'مكية' : 'مدنية'}</small>
                </span>
                <span className="quran-surah-card__meta">
                  {arabicNumber(surah.versesCount)} آية
                  {isCurrent ? <small>موضعك الحالي</small> : null}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
