'use client';

import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type SaadSeedCategory =
  | 'GENERAL'
  | 'QURAN'
  | 'COMMUNITY'
  | 'FAMILY'
  | 'OTHER';
export type SaadSeedStatus = 'SUBMITTED' | 'APPROVED' | 'REJECTED';

export type SaadSeedMine = {
  publicId: string;
  title: string;
  idea: string;
  category: SaadSeedCategory;
  status: SaadSeedStatus;
  moderatorNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApprovedSaadSeed = {
  publicId: string;
  title: string;
  idea: string;
  category: SaadSeedCategory;
  contributorLabel: string;
  approvedAt: string;
};

type Props = {
  initialMine: SaadSeedMine[];
  initialApproved: ApprovedSaadSeed[];
};

function unwrapData<T>(value: unknown): T | null {
  if (!value || typeof value !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(value, 'data')) {
    return (value as { data: T }).data;
  }
  return value as T;
}

function safeMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const direct = (value as { message?: unknown }).message;
  const nested = (value as { error?: { message?: unknown } }).error?.message;
  const message = direct ?? nested;
  if (Array.isArray(message)) {
    return message
      .filter((item): item is string => typeof item === 'string')
      .join('، ');
  }
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

function categoryLabel(category: SaadSeedCategory) {
  const labels: Record<SaadSeedCategory, string> = {
    GENERAL: 'فكرة عامة',
    QURAN: 'القرآن والتعلّم',
    COMMUNITY: 'المجتمع والخدمة',
    FAMILY: 'سعد الأسرة',
    OTHER: 'فكرة أخرى',
  };
  return labels[category];
}

function statusLabel(status: SaadSeedStatus) {
  if (status === 'APPROVED') return 'معتمدة';
  if (status === 'REJECTED') return 'تمت المراجعة';
  return 'قيد المراجعة';
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function SaadSeedWorkspace({
  initialMine,
  initialApproved,
}: Readonly<Props>) {
  const [mine, setMine] = useState(initialMine);
  const [approved, setApproved] = useState(initialApproved);
  const [title, setTitle] = useState('');
  const [idea, setIdea] = useState('');
  const [category, setCategory] = useState<SaadSeedCategory>('GENERAL');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const pendingCount = useMemo(
    () => mine.filter((seed) => seed.status === 'SUBMITTED').length,
    [mine],
  );
  const approvedCount = useMemo(
    () => mine.filter((seed) => seed.status === 'APPROVED').length,
    [mine],
  );

  async function load(path: 'me' | 'approved') {
    const response = await fetch(`/api/saad-seeds/${path}`, {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(safeMessage(payload));
    return unwrapData<SaadSeedMine[] | ApprovedSaadSeed[]>(payload) ?? [];
  }

  async function refresh() {
    const [nextMine, nextApproved] = await Promise.all([
      load('me'),
      load('approved'),
    ]);
    setMine(nextMine as SaadSeedMine[]);
    setApproved(nextApproved as ApprovedSaadSeed[]);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanIdea = idea.trim();
    if (cleanTitle.length < 4) {
      setMessage('اكتب عنواناً واضحاً من أربعة أحرف على الأقل.');
      return;
    }
    if (cleanIdea.length < 12) {
      setMessage('اشرح الفكرة بشكل أوضح قبل إرسالها.');
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      const response = await csrfFetch('/api/saad-seeds', {
        method: 'POST',
        body: JSON.stringify({ title: cleanTitle, idea: cleanIdea, category }),
      });
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      setTitle('');
      setIdea('');
      setCategory('GENERAL');
      setMessage('تم استلام بذرتك، وستظهر ضمن الأفكار المعتمدة بعد المراجعة.');
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إرسال الفكرة حالياً');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="saad-seed-workspace">
      <section className="saad-seed-hero">
        <div>
          <span className="eyebrow">بذرة السعد</span>
          <h1>فكرة صغيرة قد تصنع أثراً كبيراً</h1>
          <p>
            أرسل اقتراحاً يخدم السعد. تبقى الفكرة خاصة أثناء المراجعة، ولا تظهر
            للمجتمع إلا بعد اعتمادها.
          </p>
        </div>
        <div className="saad-seed-stats" aria-label="ملخص بذرة السعد">
          <span><strong>{pendingCount}</strong><small>قيد المراجعة</small></span>
          <span><strong>{approvedCount}</strong><small>معتمدة لك</small></span>
          <span><strong>{approved.length}</strong><small>أفكار ظاهرة</small></span>
        </div>
      </section>

      <section className="saad-seed-grid">
        <form className="member-card saad-seed-form" onSubmit={submit}>
          <div className="saad-seed-heading">
            <span className="saad-seed-icon"><SaadIcon name="seed" size={24} /></span>
            <div>
              <h2>أضف بذرة</h2>
              <p>ثلاث أفكار كحد أقصى خلال 24 ساعة لتبقى المراجعة مرتبة.</p>
            </div>
          </div>

          <label>
            <span>عنوان الفكرة</span>
            <input
              maxLength={120}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="مثال: مسار جديد لتثبيت الورد"
              value={title}
            />
          </label>

          <label>
            <span>المجال</span>
            <select
              onChange={(event) => setCategory(event.target.value as SaadSeedCategory)}
              value={category}
            >
              <option value="GENERAL">فكرة عامة</option>
              <option value="QURAN">القرآن والتعلّم</option>
              <option value="COMMUNITY">المجتمع والخدمة</option>
              <option value="FAMILY">سعد الأسرة</option>
              <option value="OTHER">فكرة أخرى</option>
            </select>
          </label>

          <label>
            <span>اشرح الفكرة</span>
            <textarea
              maxLength={1000}
              onChange={(event) => setIdea(event.target.value)}
              placeholder="ما المشكلة التي تحلها الفكرة؟ وكيف تتصور فائدتها للأعضاء؟"
              rows={7}
              value={idea}
            />
          </label>

          <div className="saad-seed-form__footer">
            <small>{idea.length}/1000</small>
            <button className="button button--gold" disabled={busy} type="submit">
              {busy ? 'جارٍ الإرسال…' : 'إرسال البذرة'}
            </button>
          </div>
          {message ? <p className="saad-seed-message" role="status">{message}</p> : null}
        </form>

        <section className="member-card saad-seed-mine">
          <div className="saad-seed-heading">
            <span className="saad-seed-icon"><SaadIcon name="saad-card" size={24} /></span>
            <div>
              <h2>بذورك</h2>
              <p>تتابع حالة كل فكرة بدون كشفها لبقية الأعضاء أثناء المراجعة.</p>
            </div>
          </div>
          <div className="saad-seed-list">
            {mine.length ? mine.map((seed) => (
              <article className="saad-seed-row" key={seed.publicId}>
                <div className="saad-seed-row__top">
                  <strong>{seed.title}</strong>
                  <span data-status={seed.status}>{statusLabel(seed.status)}</span>
                </div>
                <p>{seed.idea}</p>
                <small>{categoryLabel(seed.category)} • {dateLabel(seed.createdAt)}</small>
                {seed.moderatorNote ? (
                  <div className="saad-seed-note">ملاحظة المراجعة: {seed.moderatorNote}</div>
                ) : null}
              </article>
            )) : <p className="saad-seed-empty">لم ترسل فكرة بعد.</p>}
          </div>
        </section>
      </section>

      <section className="saad-seed-approved">
        <div className="saad-seed-approved__heading">
          <div>
            <span className="eyebrow">أفكار معتمدة</span>
            <h2>بذور من مجتمع السعد</h2>
          </div>
          <p>نعرض الفكرة بعد اعتمادها فقط، ومن دون كشف بيانات شخصية للعضو.</p>
        </div>
        <div className="saad-seed-approved__grid">
          {approved.length ? approved.map((seed) => (
            <article className="member-card saad-seed-approved__card" key={seed.publicId}>
              <span className="status-chip status-chip--live">معتمدة</span>
              <small>{categoryLabel(seed.category)}</small>
              <h3>{seed.title}</h3>
              <p>{seed.idea}</p>
              <footer>
                <span>{seed.contributorLabel}</span>
                <time>{dateLabel(seed.approvedAt)}</time>
              </footer>
            </article>
          )) : (
            <article className="member-card saad-seed-approved__card saad-seed-approved__card--empty">
              <SaadIcon name="seed" size={28} />
              <h3>أول بذرة معتمدة ستظهر هنا</h3>
              <p>نبدأ بهدوء ونحافظ على جودة الأفكار قبل إبرازها.</p>
            </article>
          )}
        </div>
      </section>
    </div>
  );
}
