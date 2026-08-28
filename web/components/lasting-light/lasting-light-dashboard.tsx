'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';
import styles from './lasting-light-dashboard.module.css';

export type Memorial = {
  publicId: string;
  ownedByViewer: boolean;
  fullName: string;
  deathDate: string | null;
  relationship: string | null;
  city: string | null;
  biography: string | null;
  photoPublicId: string | null;
  status: 'ACTIVE' | 'HIDDEN';
  fatihaRead: boolean;
  fatihaCount: number;
  createdAt: string;
  updatedAt: string;
};

type Props = {
  initialFeed: Memorial[];
  initialMine: Memorial[];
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
    return message.filter((item): item is string => typeof item === 'string').join('، ');
  }
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

function numberLabel(value: number): string {
  return new Intl.NumberFormat('ar-IQ').format(value);
}

function dateLabel(value: string | null): string | null {
  if (!value) return null;
  return new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(value));
}

export function LastingLightDashboard({
  initialFeed,
  initialMine,
}: Readonly<Props>) {
  const [feed, setFeed] = useState(initialFeed);
  const [mine, setMine] = useState(initialMine);
  const [fullName, setFullName] = useState('');
  const [deathDate, setDeathDate] = useState('');
  const [relationship, setRelationship] = useState('');
  const [city, setCity] = useState('');
  const [biography, setBiography] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const totalFatiha = useMemo(
    () => feed.reduce((total, memorial) => total + memorial.fatihaCount, 0),
    [feed],
  );
  const ribbon = useMemo(
    () => (feed.length ? [...feed, ...feed] : []),
    [feed],
  );

  async function load(path: 'feed' | 'mine') {
    const response = await fetch('/api/lasting-light/' + path, {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(safeMessage(payload));
    return unwrapData<Memorial[]>(payload) ?? [];
  }

  async function refresh() {
    const [nextFeed, nextMine] = await Promise.all([load('feed'), load('mine')]);
    setFeed(nextFeed);
    setMine(nextMine);
  }

  async function uploadPhoto(): Promise<string | undefined> {
    if (!photo) return undefined;
    const accepted = ['image/jpeg', 'image/png', 'image/webp'];
    if (!accepted.includes(photo.type)) {
      throw new Error('الصورة يجب أن تكون JPEG أو PNG أو WebP.');
    }
    if (photo.size <= 0 || photo.size > 5 * 1024 * 1024) {
      throw new Error('حجم الصورة يجب ألا يتجاوز 5MB.');
    }

    const form = new FormData();
    form.append('file', photo);
    form.append('visibility', 'PUBLIC');
    const response = await csrfFetch('/api/lasting-light/media', {
      method: 'POST',
      body: form,
    });
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(safeMessage(payload));
    const result = unwrapData<{ publicId: string }>(payload);
    if (!result?.publicId) throw new Error('لم يكتمل حفظ صورة الذكرى.');
    return result.publicId;
  }

  async function createMemorial(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      setMessage('اكتب اسم المتوفى بشكل واضح.');
      return;
    }

    setBusy('create');
    setMessage('');
    try {
      const photoPublicId = await uploadPhoto();
      const response = await csrfFetch('/api/lasting-light/memorials', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          fullName: cleanName,
          deathDate: deathDate || undefined,
          relationship: relationship.trim() || undefined,
          city: city.trim() || undefined,
          biography: biography.trim() || undefined,
          photoPublicId,
        }),
      });
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));

      await refresh();
      setFullName('');
      setDeathDate('');
      setRelationship('');
      setCity('');
      setBiography('');
      setPhoto(null);
      formElement.reset();
      setMessage('أضيفت الذكرى إلى «نور باقٍ». رحم الله فقيدكم وجعل أثره طيباً.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إنشاء بطاقة الذكرى');
    } finally {
      setBusy(null);
    }
  }

  function patchMemorial(publicId: string, patch: Partial<Memorial>) {
    setFeed((current) =>
      current.map((item) => (item.publicId === publicId ? { ...item, ...patch } : item)),
    );
    setMine((current) =>
      current.map((item) => (item.publicId === publicId ? { ...item, ...patch } : item)),
    );
  }

  async function readFatiha(memorial: Memorial) {
    setBusy('fatiha-' + memorial.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/lasting-light/memorials/' + memorial.publicId + '/fatiha',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({}),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      const result = unwrapData<{ fatihaCount: number }>(payload);
      patchMemorial(memorial.publicId, {
        fatihaRead: true,
        fatihaCount: result?.fatihaCount ?? memorial.fatihaCount,
      });
      setMessage('تقبّل الله قراءتك ورحم الميت رحمة واسعة.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تسجيل قراءة الفاتحة');
    } finally {
      setBusy(null);
    }
  }

  async function updateStatus(memorial: Memorial, status: 'ACTIVE' | 'HIDDEN') {
    setBusy('status-' + memorial.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/lasting-light/memorials/' + memorial.publicId + '/status',
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ status }),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      await refresh();
      setMessage(
        status === 'HIDDEN'
          ? 'أُخفيت بطاقة الذكرى عن السحابة، وبقيت محفوظة في حسابك.'
          : 'أُعيدت بطاقة الذكرى إلى «نور باقٍ».',
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث بطاقة الذكرى');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={styles.dashboard}>
      <section className={styles.hero}>
        <div>
          <span className="eyebrow">ذكرى طيبة ودعاء لا ينقطع</span>
          <h1>نور باقٍ</h1>
          <p>
            مساحة هادئة لذكر من نحب، تُعرض فيها صورته ومعلومات مختصرة عنه،
            ويمرّ عليها أعضاء السعد لقراءة الفاتحة والدعاء له بالرحمة والمغفرة.
          </p>
          <a className="button button--gold" href="#new-memorial">
            أضف ذكرى
          </a>
        </div>
        <div className={styles.seal} aria-hidden="true">
          <SaadIcon name="lasting-light" size={52} />
          <strong>رحمهم الله</strong>
        </div>
      </section>

      <section className={styles.stats} aria-label="ملخص نور باقٍ">
        <div className={styles.stat}><span>ذكريات ظاهرة</span><strong>{numberLabel(feed.length)}</strong></div>
        <div className={styles.stat}><span>بطاقاتك</span><strong>{numberLabel(mine.length)}</strong></div>
        <div className={styles.stat}><span>قراءات الفاتحة</span><strong>{numberLabel(totalFatiha)}</strong></div>
      </section>

      {ribbon.length ? (
        <div className={styles.ribbon} aria-label="أسماء من نور باقٍ">
          <div className={styles.ribbonTrack}>
            {ribbon.map((memorial, index) => (
              <span
                aria-hidden={index >= feed.length}
                className={styles.ribbonItem}
                key={memorial.publicId + '-' + index}
              >
                ✦ {memorial.fullName} · اللهم ارحمه واغفر له
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <section className={`${styles.panel} ${styles.create}`} id="new-memorial">
        <div className={styles.intro}>
          <span className="eyebrow">بطاقة ذكرى جديدة</span>
          <h2>أضف التفاصيل التي تحب أن تبقى</h2>
          <p>
            اجعل المعلومات مختصرة ومحترمة. الصورة اختيارية وتُعرض لأعضاء السعد
            مع بطاقة الذكرى.
          </p>
        </div>
        <form className={styles.form} onSubmit={createMemorial}>
          <label>
            اسم المتوفى
            <input
              maxLength={200}
              minLength={2}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="الاسم الكامل"
              required
              value={fullName}
            />
          </label>
          <div className={styles.formGrid}>
            <label>
              تاريخ الوفاة
              <input
                onChange={(event) => setDeathDate(event.target.value)}
                type="date"
                value={deathDate}
              />
            </label>
            <label>
              صلته بك
              <input
                maxLength={100}
                onChange={(event) => setRelationship(event.target.value)}
                placeholder="والدي، والدتي، قريب، صديق…"
                value={relationship}
              />
            </label>
          </div>
          <label>
            المدينة
            <input
              maxLength={100}
              onChange={(event) => setCity(event.target.value)}
              placeholder="اختياري"
              value={city}
            />
          </label>
          <label>
            نبذة طيبة عنه
            <textarea
              maxLength={1500}
              onChange={(event) => setBiography(event.target.value)}
              placeholder="سيرة قصيرة أو كلمات طيبة تليق بذكراه"
              rows={4}
              value={biography}
            />
          </label>
          <label>
            صورة الذكرى
            <input
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
              type="file"
            />
            <span className={styles.photoHint}>JPEG أو PNG أو WebP، بحد أقصى 5MB.</span>
          </label>
          <button
            className="button button--primary"
            disabled={busy === 'create' || fullName.trim().length < 2}
            type="submit"
          >
            {busy === 'create' ? 'جارٍ حفظ الذكرى…' : 'أضف إلى نور باقٍ'}
          </button>
        </form>
      </section>

      <section className={styles.panel}>
        <div className={styles.heading}>
          <div>
            <span className="eyebrow">ادعُ لهم بالرحمة</span>
            <h2>ذكريات تمرّ أمامك</h2>
          </div>
          <span>{numberLabel(feed.length)} بطاقة</span>
        </div>

        {feed.length ? (
          <div className={styles.grid}>
            {feed.map((memorial) => (
              <article className={styles.card} key={memorial.publicId}>
                {memorial.photoPublicId ? (
                  <Image
                    alt={`صورة ${memorial.fullName}`}
                    className={styles.photo}
                    height={560}
                    src={`/api/lasting-light/media/${memorial.photoPublicId}`}
                    unoptimized
                    width={420}
                  />
                ) : (
                  <div className={styles.photoFallback}>
                    <SaadIcon name="lasting-light" size={50} />
                    <span>ذكرى طيبة</span>
                  </div>
                )}
                <div className={styles.cardBody}>
                  <div className={styles.meta}>
                    <span>رحمه الله</span>
                    <small>{memorial.city ?? 'نور باقٍ'}</small>
                  </div>
                  <h3>{memorial.fullName}</h3>
                  {memorial.deathDate ? (
                    <div className={styles.detailLine}>تاريخ الوفاة: {dateLabel(memorial.deathDate)}</div>
                  ) : null}
                  {memorial.relationship ? (
                    <div className={styles.detailLine}>أضيفت الذكرى لـ: {memorial.relationship}</div>
                  ) : null}
                  {memorial.biography ? <p>{memorial.biography}</p> : <p>نسألكم الدعاء له بالرحمة والمغفرة.</p>}
                  <div className={styles.actions}>
                    <button
                      className={`${styles.action} ${memorial.fatihaRead ? styles.actionRead : ''}`}
                      disabled={memorial.fatihaRead || busy === 'fatiha-' + memorial.publicId}
                      onClick={() => readFatiha(memorial)}
                      type="button"
                    >
                      {memorial.fatihaRead ? 'قرأت الفاتحة ✓' : 'قرأت الفاتحة'}
                    </button>
                    <span className={styles.count}>{numberLabel(memorial.fatihaCount)} قراءة</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className={styles.empty}>
            <SaadIcon name="lasting-light" size={44} />
            <h3>لا توجد بطاقات ظاهرة بعد</h3>
            <p>أضف ذكرى طيبة لتبدأ مساحة «نور باقٍ».</p>
          </div>
        )}
      </section>

      <section className={styles.panel}>
        <div className={styles.heading}>
          <div>
            <span className="eyebrow">تحت سيطرتك</span>
            <h2>بطاقاتي</h2>
          </div>
          <span>{numberLabel(mine.length)} بطاقة</span>
        </div>
        {mine.length ? (
          <div className={styles.mineList}>
            {mine.map((memorial) => (
              <article className={styles.mineItem} key={memorial.publicId}>
                <div>
                  <h3>{memorial.fullName}</h3>
                  <p>
                    {memorial.status === 'ACTIVE' ? 'ظاهرة في نور باقٍ' : 'مخفية ومحفوظة في حسابك'}
                    {' · '}{numberLabel(memorial.fatihaCount)} قراءة للفاتحة
                  </p>
                </div>
                <button
                  className={memorial.status === 'ACTIVE' ? styles.quietAction : styles.action}
                  disabled={busy === 'status-' + memorial.publicId}
                  onClick={() => updateStatus(memorial, memorial.status === 'ACTIVE' ? 'HIDDEN' : 'ACTIVE')}
                  type="button"
                >
                  {memorial.status === 'ACTIVE' ? 'إخفاء البطاقة' : 'إعادة إظهارها'}
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className={styles.empty}>
            <strong>لم تضف بطاقة ذكرى بعد</strong>
            <p>يمكنك إضافة أول بطاقة من النموذج أعلاه.</p>
          </div>
        )}
      </section>

      <section className={styles.safety}>
        <SaadIcon name="security" size={25} />
        <div>
          <strong>الذكرى بلا تعليقات أو مراسلات</strong>
          <p>
            «نور باقٍ» مخصص للصورة والمعلومات المختصرة وقراءة الفاتحة فقط،
            وصاحب البطاقة يستطيع إخفاءها متى شاء.
          </p>
        </div>
      </section>

      <p className={styles.message} aria-live="polite">{message}</p>
    </div>
  );
}
