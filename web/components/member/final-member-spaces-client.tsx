'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import type { DailyPause, MemberSpaceLink } from '@/lib/final-member-spaces';

const categories = ['الكل', 'قرآن', 'يومي', 'دعاء', 'مجتمع', 'أثر'] as const;

type LibraryExplorerProps = {
  links: readonly MemberSpaceLink[];
};

function normalizeArabic(value: string) {
  return value
    .trim()
    .toLocaleLowerCase('ar')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function LibraryExplorer({ links }: LibraryExplorerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof categories)[number]>('الكل');

  const results = useMemo(() => {
    const normalizedQuery = normalizeArabic(query);
    return links.filter((item) => {
      const categoryMatches = category === 'الكل' || item.category === category;
      if (!categoryMatches) return false;
      if (!normalizedQuery) return true;
      return normalizeArabic(`${item.title} ${item.description} ${item.category}`).includes(normalizedQuery);
    });
  }, [category, links, query]);

  return (
    <section className="final-space-library" aria-label="مكتبة السعد">
      <div className="final-space-library__tools">
        <label className="final-space-search">
          <span>ابحث في مكتبة السعد</span>
          <input
            autoComplete="off"
            inputMode="search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="مثلاً: قرآن، دعاء، مسجد..."
            type="search"
            value={query}
          />
        </label>

        <div className="final-space-filter" aria-label="تصفية المكتبة">
          {categories.map((item) => (
            <button
              aria-pressed={category === item}
              className={category === item ? 'is-active' : undefined}
              key={item}
              onClick={() => setCategory(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="final-space-library__summary" aria-live="polite">
        <strong>{results.length}</strong>
        <span>مساحة متاحة</span>
      </div>

      {results.length > 0 ? (
        <div className="final-space-link-grid">
          {results.map((item) => (
            <Link className="final-space-link-card" href={item.href} key={item.href}>
              <span className="final-space-link-card__icon" aria-hidden="true">
                <SaadIcon name={item.icon} size={24} />
              </span>
              <span className="final-space-link-card__copy">
                <small>{item.category}</small>
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </span>
              <span className="final-space-link-card__arrow" aria-hidden="true">←</span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="final-space-empty">
          <SaadIcon name="library" size={30} />
          <strong>ما لقينا نتيجة بهذا البحث</strong>
          <span>غيّر الكلمة أو اختر «الكل» حتى تظهر كل المساحات.</span>
        </div>
      )}
    </section>
  );
}

type PauseShareButtonProps = {
  pause: DailyPause;
};

export function PauseShareButton({ pause }: PauseShareButtonProps) {
  const [message, setMessage] = useState('');

  async function sharePause() {
    const text = `${pause.title}\n${pause.prompt}\n${pause.followUp}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `وقفة السعد — ${pause.title}`, text });
        setMessage('تم فتح المشاركة');
        return;
      }
      await navigator.clipboard.writeText(text);
      setMessage('تم نسخ الوقفة');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setMessage('تعذر فتح المشاركة الآن');
    }
  }

  return (
    <div className="final-space-share">
      <button className="button button--ghost" onClick={sharePause} type="button">
        مشاركة الوقفة
      </button>
      {message ? <span aria-live="polite">{message}</span> : null}
    </div>
  );
}
