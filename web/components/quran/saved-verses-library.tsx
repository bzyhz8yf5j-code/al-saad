'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type SavedVerse = {
  id: string;
  publicId: string;
  surahNumber: number;
  ayahNumber: number;
  note: string | null;
  createdAt: string;
  ayah: {
    uthmaniText: string;
    simpleText: string | null;
    juzNumber: number;
    hizbNumber: number;
    pageNumber: number;
    surah: {
      nameAr: string;
    };
  };
};

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

function dateLabel(value: string): string {
  return new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));
}

function safeMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const message = (value as { message?: unknown }).message;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string').join('، ');
  }
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

export function SavedVersesLibrary({
  initialVerses,
}: Readonly<{ initialVerses: SavedVerse[] }>) {
  const [verses, setVerses] = useState(initialVerses);
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const filteredVerses = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ar');
    if (!normalized) return verses;
    return verses.filter((verse) =>
      [
        verse.ayah.surah.nameAr,
        verse.ayah.uthmaniText,
        verse.ayah.simpleText,
        verse.note,
        String(verse.ayahNumber),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLocaleLowerCase('ar').includes(normalized)),
    );
  }, [query, verses]);

  function startEditing(verse: SavedVerse) {
    setEditingId(verse.id);
    setNote(verse.note ?? '');
    setMessage('');
  }

  async function saveNote(verse: SavedVerse) {
    setBusy(`note-${verse.id}`);
    setMessage('');
    try {
      const response = await csrfFetch(`/api/quran/bookmarks/${verse.id}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ note }),
      });
      const payload = (await response.json()) as { data?: SavedVerse; message?: string };
      if (!response.ok || !payload.data) throw new Error(safeMessage(payload));
      setVerses((current) =>
        current.map((item) => (item.id === verse.id ? payload.data! : item)),
      );
      setEditingId(null);
      setNote('');
      setMessage('تم حفظ ملاحظتك الخاصة.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ الملاحظة');
    } finally {
      setBusy(null);
    }
  }

  async function removeVerse(verse: SavedVerse) {
    if (!window.confirm('هل تريد إزالة هذه الآية من «آية رافقتني»؟')) return;
    setBusy(`remove-${verse.id}`);
    setMessage('');
    try {
      const response = await csrfFetch(`/api/quran/bookmarks/${verse.id}`, {
        method: 'DELETE',
      });
      const payload =
        response.status === 204 ? null : ((await response.json()) as { message?: string });
      if (!response.ok) throw new Error(safeMessage(payload));
      setVerses((current) => current.filter((item) => item.id !== verse.id));
      setMessage('أزيلت الآية من محفوظاتك.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إزالة الآية');
    } finally {
      setBusy(null);
    }
  }

  async function shareVerse(verse: SavedVerse) {
    const text = `${verse.ayah.uthmaniText}\nسورة ${verse.ayah.surah.nameAr} · الآية ${arabicNumber(verse.ayahNumber)}\nمن تطبيق السعد`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'آية رافقتني', text });
      } else {
        await navigator.clipboard.writeText(text);
        setMessage('نُسخت الآية ويمكنك مشاركتها الآن.');
      }
    } catch {
      setMessage('تعذرت المشاركة؛ جرّب مرة أخرى.');
    }
  }

  return (
    <>
      <section className="verse-hero">
        <div>
          <span className="eyebrow">محفوظاتك القرآنية</span>
          <h1>آية رافقتني</h1>
          <p>مساحة خاصة تجمع الآيات القريبة من قلبك وملاحظاتك عليها.</p>
          <div className="verse-hero__actions">
            <Link className="button button--primary" href="/quran">
              <SaadIcon name="quran" size={21} />
              افتح المصحف
            </Link>
            <a className="button button--secondary" href="#saved-verses">
              <SaadIcon name="verse" size={21} />
              تصفح الآيات
            </a>
          </div>
        </div>
        <div className="verse-count">
          <SaadIcon name="verse" size={34} />
          <strong>{arabicNumber(verses.length)}</strong>
          <span>آية محفوظة</span>
        </div>
      </section>

      <section className="verse-source-note" aria-label="خصوصية الآيات المحفوظة">
        <span>ملاحظاتك خاصة بحسابك.</span>
        <details>
          <summary>مصدر النص</summary>
          <span>
            النص العثماني من <a href="https://tanzil.net" target="_blank" rel="noreferrer">Tanzil Project</a>، الإصدار 1.1.
          </span>
        </details>
      </section>

      <section id="saved-verses" className="verse-library">
        <div className="verse-library__heading">
          <div>
            <span className="eyebrow">علاماتك وملاحظاتك</span>
            <h2>الآيات المحفوظة</h2>
          </div>
          <label className="verse-search">
            <span className="sr-only">ابحث في الآيات المحفوظة</span>
            <SaadIcon name="verse" size={19} />
            <input
              type="search"
              placeholder="ابحث بالسورة أو نص الآية أو الملاحظة"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>

        {filteredVerses.length ? (
          <div className="verse-grid">
            {filteredVerses.map((verse) => {
              const readingHref = `/quran/${verse.surahNumber}?ayah=${verse.ayahNumber}#ayah-${verse.ayahNumber}` as Route;
              const isEditing = editingId === verse.id;
              const itemBusy =
                busy === `note-${verse.id}` || busy === `remove-${verse.id}`;
              return (
                <article className="verse-card" key={verse.id}>
                  <div className="verse-card__meta">
                    <span>سورة {verse.ayah.surah.nameAr}</span>
                    <span>الآية {arabicNumber(verse.ayahNumber)}</span>
                    <span>الصفحة {arabicNumber(verse.ayah.pageNumber)}</span>
                    <span>الجزء {arabicNumber(verse.ayah.juzNumber)}</span>
                  </div>

                  <p className="verse-card__text" lang="ar" dir="rtl">
                    {verse.ayah.uthmaniText}
                    <span>﴿{arabicNumber(verse.ayahNumber)}﴾</span>
                  </p>

                  {isEditing ? (
                    <div className="verse-note-editor">
                      <label htmlFor={`note-${verse.id}`}>ملاحظتي الخاصة</label>
                      <textarea
                        id={`note-${verse.id}`}
                        maxLength={1000}
                        rows={4}
                        placeholder="اكتب الأثر أو المعنى الذي تريد تذكره"
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                      />
                      <div>
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => saveNote(verse)}
                        >
                          {busy === `note-${verse.id}` ? 'جارٍ الحفظ…' : 'حفظ الملاحظة'}
                        </button>
                        <button
                          className="is-quiet"
                          type="button"
                          disabled={busy !== null}
                          onClick={() => setEditingId(null)}
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      className="verse-note"
                      type="button"
                      disabled={busy !== null}
                      onClick={() => startEditing(verse)}
                    >
                      <span>ملاحظتي الخاصة</span>
                      <p>{verse.note || 'أضف ملاحظة عن أثر هذه الآية فيك'}</p>
                    </button>
                  )}

                  <div className="verse-card__footer">
                    <small>حُفظت في {dateLabel(verse.createdAt)}</small>
                    <div>
                      <Link href={readingHref}>فتح في المصحف</Link>
                      <button type="button" disabled={busy !== null} onClick={() => shareVerse(verse)}>
                        مشاركة
                      </button>
                      <button
                        className="is-danger"
                        type="button"
                        disabled={busy !== null}
                        onClick={() => removeVerse(verse)}
                      >
                        {itemBusy && busy?.startsWith('remove-') ? 'جارٍ الإزالة…' : 'إزالة'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="verse-empty">
            <SaadIcon name="verse" size={38} />
            <h3>{verses.length ? 'لا توجد نتيجة مطابقة' : 'احفظ أول آية ترافقك'}</h3>
            <p>
              {verses.length
                ? 'جرّب كلمة أخرى من اسم السورة أو نص الآية أو ملاحظتك.'
                : 'افتح المصحف واضغط «إضافة علامة» عند الآية التي تريد العودة إليها.'}
            </p>
            {!verses.length ? (
              <Link className="button button--primary" href="/quran">
                الذهاب إلى المصحف
              </Link>
            ) : null}
          </div>
        )}
      </section>

      <p className="verse-message" aria-live="polite">{message}</p>
    </>
  );
}
