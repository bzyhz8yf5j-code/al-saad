'use client';

import { FormEvent, useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type NearbyMosque = {
  publicId: string;
  name: string;
  address?: string | null;
  city?: string | null;
  countryCode: string;
  latitude: number;
  longitude: number;
  notes?: string | null;
  ownedByViewer: boolean;
  confirmedByViewer: boolean;
  confirmationCount: number;
  communityVerified: boolean;
  distanceKm?: number;
  createdAt: string;
  updatedAt: string;
};

type Coordinates = { latitude: number; longitude: number };
type Props = { initialMosques: NearbyMosque[] };
type Draft = {
  name: string;
  address: string;
  city: string;
  countryCode: string;
  latitude: string;
  longitude: string;
  notes: string;
};

const BAGHDAD = { latitude: 33.315241, longitude: 44.366067 };
const initialDraft: Draft = {
  name: '', address: '', city: '', countryCode: 'IQ', latitude: '', longitude: '', notes: '',
};

function unwrap<T>(value: unknown): T {
  if (value && typeof value === 'object' && !Array.isArray(value) && 'data' in value) {
    return (value as { data: T }).data;
  }
  return value as T;
}

async function responseMessage(response: Response) {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (Array.isArray(body.message)) {
      return body.message.filter((item) => typeof item === 'string').join('، ');
    }
    return typeof body.message === 'string' ? body.message : 'تعذر إكمال الطلب حالياً';
  } catch {
    return 'تعذر إكمال الطلب حالياً';
  }
}

function displayDistance(value?: number) {
  if (value === undefined) return null;
  if (value < 1) return `${Math.max(10, Math.round((value * 1000) / 10) * 10)} م`;
  return `${value.toFixed(value < 10 ? 1 : 0)} كم`;
}

function mapUrl(coordinates: Coordinates) {
  const span = 0.018;
  const minLng = (coordinates.longitude - span).toFixed(6);
  const minLat = (coordinates.latitude - span * 0.7).toFixed(6);
  const maxLng = (coordinates.longitude + span).toFixed(6);
  const maxLat = (coordinates.latitude + span * 0.7).toFixed(6);
  const lat = coordinates.latitude.toFixed(6);
  const lng = coordinates.longitude.toFixed(6);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLng}%2C${minLat}%2C${maxLng}%2C${maxLat}&layer=mapnik&marker=${lat}%2C${lng}`;
}

function mapLink(mosque: NearbyMosque) {
  const lat = mosque.latitude.toFixed(6);
  const lng = mosque.longitude.toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`;
}

export function NearbyMosqueWorkspace({ initialMosques }: Props) {
  const [mosques, setMosques] = useState(initialMosques);
  const [selectedId, setSelectedId] = useState(initialMosques[0]?.publicId ?? '');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState(initialDraft);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');

  const selected = mosques.find((mosque) => mosque.publicId === selectedId) ?? mosques[0];
  // Important privacy boundary: OpenStreetMap only receives a mosque coordinate.
  // When no mosque is selected, the iframe stays on the public Baghdad fallback;
  // the member's device coordinate is sent only to our authenticated nearby query.
  const mapCenter: Coordinates = selected
    ? { latitude: selected.latitude, longitude: selected.longitude }
    : BAGHDAD;

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ar');
    if (!normalized) return mosques;
    return mosques.filter((mosque) =>
      [mosque.name, mosque.city ?? '', mosque.address ?? '']
        .join(' ')
        .toLocaleLowerCase('ar')
        .includes(normalized),
    );
  }, [mosques, query]);

  async function fetchNearby(coordinates: Coordinates) {
    setBusy('locate');
    setMessage('');
    try {
      const params = new URLSearchParams({
        lat: String(coordinates.latitude),
        lng: String(coordinates.longitude),
        radiusKm: '20',
        limit: '60',
      });
      const response = await fetch(`/api/nearby/mosques?${params}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(await responseMessage(response));
      const body = unwrap<NearbyMosque[]>(await response.json());
      setMosques(body);
      setSelectedId(body[0]?.publicId ?? '');
      setMessage(
        body.length
          ? `تم ترتيب ${body.length} مسجد حسب القرب من موقعك.`
          : 'لا توجد مواقع مساجد مضافة ضمن 20 كم بعد. يمكنك إضافة أول موقع.',
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحميل المساجد القريبة');
    } finally {
      setBusy('');
    }
  }

  function locate(forDraft = false) {
    if (!navigator.geolocation) {
      setMessage('المتصفح لا يدعم تحديد الموقع. يمكنك إدخال الإحداثيات يدوياً.');
      return;
    }
    setBusy(forDraft ? 'draft-location' : 'locate');
    setMessage('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        if (forDraft) {
          setDraft((current) => ({
            ...current,
            latitude: coordinates.latitude.toFixed(6),
            longitude: coordinates.longitude.toFixed(6),
          }));
          setBusy('');
          setMessage('تم وضع الإحداثيات الحالية في نموذج المسجد فقط.');
          return;
        }
        void fetchNearby(coordinates);
      },
      (error) => {
        setBusy('');
        setMessage(
          error.code === error.PERMISSION_DENIED
            ? 'لم تمنح إذن الموقع. يمكنك استخدام القائمة أو إدخال الإحداثيات يدوياً.'
            : 'تعذر تحديد موقعك حالياً. حاول مرة أخرى أو أدخل الإحداثيات يدوياً.',
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 120_000 },
    );
  }

  async function createMosque(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const latitude = Number(draft.latitude);
    const longitude = Number(draft.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setMessage('أدخل إحداثيات صحيحة للمسجد.');
      return;
    }
    setBusy('create');
    setMessage('');
    try {
      const response = await csrfFetch('/api/nearby/mosques', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: draft.name.trim(),
          address: draft.address.trim() || undefined,
          city: draft.city.trim() || undefined,
          countryCode: draft.countryCode.trim().toUpperCase() || 'IQ',
          latitude,
          longitude,
          notes: draft.notes.trim() || undefined,
        }),
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      const created = unwrap<NearbyMosque>(await response.json());
      setMosques((current) => [created, ...current.filter((item) => item.publicId !== created.publicId)]);
      setSelectedId(created.publicId);
      setDraft(initialDraft);
      setFormOpen(false);
      setMessage('تمت إضافة المسجد إلى خريطة السعد. يبقى مجتمعياً حتى يؤكده أعضاء آخرون.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إضافة المسجد');
    } finally {
      setBusy('');
    }
  }

  async function confirm(mosque: NearbyMosque) {
    if (busy || mosque.ownedByViewer || mosque.confirmedByViewer) return;
    setBusy(`confirm:${mosque.publicId}`);
    setMessage('');
    try {
      const response = await csrfFetch(
        `/api/nearby/mosques/${encodeURIComponent(mosque.publicId)}/confirm`,
        { method: 'POST' },
      );
      if (!response.ok) throw new Error(await responseMessage(response));
      const result = unwrap<{ confirmationCount: number; communityVerified: boolean }>(
        await response.json(),
      );
      setMosques((current) =>
        current.map((item) =>
          item.publicId === mosque.publicId
            ? {
                ...item,
                confirmedByViewer: true,
                confirmationCount: result.confirmationCount,
                communityVerified: result.communityVerified,
              }
            : item,
        ),
      );
      setMessage('شكراً، تم تسجيل تأكيدك لهذا الموقع.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تأكيد الموقع');
    } finally {
      setBusy('');
    }
  }

  return (
    <section className="nearby-workspace">
      <div className="nearby-actions-card">
        <div>
          <span className="nearby-actions-card__icon"><SaadIcon name="nearby" size={23} /></span>
          <div>
            <strong>ابحث حولك</strong>
            <p>الموقع يستخدم لحظياً لترتيب المساجد ولا يُنشئ سجل حركة أو موقع لحسابك.</p>
          </div>
        </div>
        <div className="nearby-actions-card__buttons">
          <button className="button button--primary" disabled={busy === 'locate'} onClick={() => locate()} type="button">
            {busy === 'locate' ? 'جارٍ تحديد الموقع…' : 'المساجد الأقرب إليّ'}
          </button>
          <button className="button button--ghost" onClick={() => setFormOpen((value) => !value)} type="button">
            {formOpen ? 'إغلاق الإضافة' : 'إضافة مسجد'}
          </button>
        </div>
      </div>

      {formOpen ? (
        <form className="nearby-create" onSubmit={createMosque}>
          <header>
            <span className="nearby-create__mark">⌖</span>
            <div><strong>أضف موقع مسجد</strong><p>أدخل اسم المسجد وموقعه فقط. لا تضف عنوان منزل أو بيانات شخصية.</p></div>
          </header>
          <label><span>اسم المسجد</span><input required minLength={2} maxLength={180} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
          <label><span>المدينة</span><input maxLength={100} value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} /></label>
          <label className="nearby-create__wide"><span>العنوان أو الوصف المكاني — اختياري</span><input maxLength={255} placeholder="مثال: قرب السوق الرئيسي" value={draft.address} onChange={(event) => setDraft({ ...draft, address: event.target.value })} /></label>
          <label><span>خط العرض</span><input inputMode="decimal" placeholder="33.315241" required value={draft.latitude} onChange={(event) => setDraft({ ...draft, latitude: event.target.value })} /></label>
          <label><span>خط الطول</span><input inputMode="decimal" placeholder="44.366067" required value={draft.longitude} onChange={(event) => setDraft({ ...draft, longitude: event.target.value })} /></label>
          <label><span>رمز الدولة</span><input maxLength={2} minLength={2} value={draft.countryCode} onChange={(event) => setDraft({ ...draft, countryCode: event.target.value.toUpperCase() })} /></label>
          <div className="nearby-create__location">
            <button className="button button--ghost" disabled={busy === 'draft-location'} onClick={() => locate(true)} type="button">
              {busy === 'draft-location' ? 'جارٍ التحديد…' : 'استخدم موقعي الحالي للإحداثيات'}
            </button>
            <small>استخدمها فقط إذا كنت عند المسجد أو متأكداً من موضعه.</small>
          </div>
          <label className="nearby-create__wide"><span>ملاحظة — اختياري</span><textarea maxLength={500} rows={3} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label>
          <div className="nearby-create__footer">
            <span>سيظهر الموقع بعلامة «مجتمعي» حتى يؤكده 3 أعضاء آخرون.</span>
            <button className="button button--primary" disabled={busy === 'create'} type="submit">{busy === 'create' ? 'جارٍ الإضافة…' : 'إضافة إلى الخريطة'}</button>
          </div>
        </form>
      ) : null}

      <div className="nearby-grid">
        <section className="nearby-map-card">
          <div className="nearby-map-card__heading">
            <div><span className="eyebrow">الخريطة</span><strong>{selected?.name ?? 'بغداد'}</strong>{selected?.city ? <small>{selected.city}</small> : null}</div>
            {selected ? <a href={mapLink(selected)} target="_blank" rel="noreferrer">فتح الخريطة ↗</a> : null}
          </div>
          <iframe
            className="nearby-map-frame"
            key={`${mapCenter.latitude}:${mapCenter.longitude}`}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            src={mapUrl(mapCenter)}
            title={selected ? `خريطة ${selected.name}` : 'خريطة المساجد'}
          />
          <p className="nearby-map-attribution">الخريطة من <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> ومساهميه.</p>
        </section>

        <section className="nearby-list-card">
          <header>
            <div><span className="eyebrow">المساجد</span><strong>{mosques.length ? `${mosques.length} موقع` : 'لا توجد مواقع بعد'}</strong></div>
            <input aria-label="البحث في المساجد" placeholder="ابحث بالاسم أو المدينة" value={query} onChange={(event) => setQuery(event.target.value)} />
          </header>
          <div className="nearby-list">
            {filtered.length ? filtered.map((mosque) => {
              const distance = displayDistance(mosque.distanceKm);
              return (
                <article className={selected?.publicId === mosque.publicId ? 'is-selected' : undefined} key={mosque.publicId}>
                  <button className="nearby-list__select" onClick={() => setSelectedId(mosque.publicId)} type="button">
                    <span className="nearby-list__pin">⌖</span>
                    <span className="nearby-list__copy">
                      <strong>{mosque.name}</strong>
                      <small>{[mosque.city, mosque.address].filter(Boolean).join(' · ') || 'موقع مسجد مضاف من المجتمع'}</small>
                      <span>{mosque.communityVerified ? '✓ مؤكد مجتمعياً' : `مجتمعي · ${mosque.confirmationCount}/3 تأكيدات`}{distance ? ` · ${distance}` : ''}</span>
                    </span>
                  </button>
                  <div className="nearby-list__actions">
                    {!mosque.ownedByViewer && !mosque.confirmedByViewer ? (
                      <button disabled={Boolean(busy)} onClick={() => void confirm(mosque)} type="button">
                        {busy === `confirm:${mosque.publicId}` ? 'جارٍ التأكيد…' : 'الموقع صحيح'}
                      </button>
                    ) : <span>{mosque.ownedByViewer ? 'أضفته أنت' : 'أكدته ✓'}</span>}
                  </div>
                </article>
              );
            }) : (
              <div className="nearby-empty"><span>⌖</span><strong>لا توجد نتيجة</strong><p>غيّر البحث أو أضف موقع مسجد جديد.</p></div>
            )}
          </div>
        </section>
      </div>

      {message ? <p className="nearby-message" role="status">{message}</p> : null}
    </section>
  );
}
