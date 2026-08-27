'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { useMemo, useState } from 'react';
import type { QuranProgress, QuranSurah } from '@/app/(member)/quran/page';

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

export function QuranSurahDirectory({
  surahs,
  progress,
}: Readonly<{ surahs: QuranSurah[]; progress: QuranProgress | null }>) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ar');
    if (!normalized) return surahs;
    return surahs.filter((surah) =>
      [surah.surahNumber.toString(), arabicNumber(surah.surahNumber), surah.nameAr, surah.nameEn ?? '']
        .some((value) => value.toLocaleLowerCase('ar').includes(normalized)),
    );
  }, [query, surahs]);

  return (
    <div className="quran-directory">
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

      {surahs.length === 0 ? (
        <div className="quran-empty">تعذّر تحميل فهرس السور حالياً. أعد المحاولة بعد لحظات.</div>
      ) : filtered.length === 0 ? (
        <div className="quran-empty">لا توجد سورة مطابقة لهذا البحث.</div>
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
                <span>
                  <strong>سورة {surah.nameAr}</strong>
                  <small>{surah.nameEn} · {surah.revelationPlace === 'Meccan' ? 'مكية' : 'مدنية'}</small>
                </span>
                <span className="quran-surah-card__meta">{arabicNumber(surah.versesCount)} آية{isCurrent ? ' · موضعك' : ''}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
