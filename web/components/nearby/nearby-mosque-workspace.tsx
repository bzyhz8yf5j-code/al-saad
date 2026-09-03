'use client';

import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { RasterMosqueMap } from '@/components/nearby/raster-mosque-map';
import { csrfFetch } from '@/lib/csrf-fetch';

type MosqueSource = 'SAAD' | 'OPENSTREETMAP';

export type NearbyMosque = {
  publicId: string;
  source?: MosqueSource;
  sourceRef?: string | null;
  sourceLabel?: string;
  managedBySaad?: boolean;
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
  createdAt?: string | null;
  updatedAt?: string | null;
};

type Coordinates = { latitude: number; longitude: number };
type Props = { initialMosques: NearbyMosque[]; canManage: boolean };
type Draft = {
  name: string;
  address: string;
  city: string;
  countryCode: string;
  latitude: string;
  longitude: string;
  notes: string;
};
type Editor = {
  publicId: string;
  source: MosqueSource;
  sourceRef?: string | null;
  managedBySaad: boolean;
};
type DirectoryResponse = {
  items: NearbyMosque[];
  unavailable: boolean;
  source: 'OPENSTREETMAP';
  fetchedAt: string;
};

const BAGHDAD = { latitude: 33.315241, longitude: 44.366067 };
const initialDraft: Draft = {
  name: '',
  address: '',
  city: '',
  countryCode: 'IQ',
  latitude: '',
  longitude: '',
  notes: '',
};

function unwrap<T>(value: unknown): T {
  if (value && typeof value === 'object' && !Array.isArray(value) && 'data' in value) {
    return (value as { data: T }).data;
  }
  return value as T;
}

async function responseMessage(response: Response) {
  try {
    const body = (await response.json()) as {
      message?: unknown;
      error?: { message?: unknown };
    };
    const message = body.message ?? body.error?.message;
    if (Array.isArray(message)) {
      return message.filter((item) => typeof item === 'string').join('، ');
    }
    return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
  } catch {
    return 'تعذر إكمال الطلب حالياً';
  }
}

function displayDistance(value?: number) {
  if (value === undefined) return null;
  if (value < 1) return `${Math.max(10, Math.round((value * 1000) / 10) * 10)} م`;
  return `${value.toFixed(value < 10 ? 1 : 0)} كم`;
}

function mapLink(coordinates: Coordinates) {
  const lat = coordinates.latitude.toFixed(6);
  const lng = coordinates.longitude.toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`;
}

function normalizedName(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .toLocaleLowerCase('ar');
}

function distanceKm(first: Coordinates, second: Coordinates) {
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(second.latitude - first.latitude);
  const dLon = radians(second.longitude - first.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(first.latitude)) *
      Math.cos(radians(second.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function asSaadMosque(mosque: NearbyMosque): NearbyMosque {
  return {
    ...mosque,
    source: mosque.source ?? 'SAAD',
    sourceLabel: mosque.sourceLabel ?? 'مجتمع السعد',
    managedBySaad: mosque.managedBySaad ?? false,
  };
}

function mergeMosques(
  saadMosques: NearbyMosque[],
  directoryMosques: NearbyMosque[],
) {
  const directoryWithoutLocalDuplicates = directoryMosques.filter((directory) => {
    return !saadMosques.some((saad) => {
      const distance = distanceKm(saad, directory);
      return (
        distance <= 0.025 ||
        (distance <= 0.12 && normalizedName(saad.name) === normalizedName(directory.name))
      );
    });
  });

  return [...saadMosques, ...directoryWithoutLocalDuplicates].sort((first, second) => {
    const firstDistance = first.distanceKm ?? Number.POSITIVE_INFINITY;
    const secondDistance = second.distanceKm ?? Number.POSITIVE_INFINITY;
    if (firstDistance !== secondDistance) return firstDistance - secondDistance;
    return first.name.localeCompare(second.name, 'ar');
  });
}

function draftFromMosque(mosque: NearbyMosque): Draft {
  return {
    name: mosque.name,
    address: mosque.address ?? '',
    city: mosque.city ?? '',
    countryCode: mosque.countryCode || 'IQ',
    latitude: mosque.latitude.toFixed(6),
    longitude: mosque.longitude.toFixed(6),
    notes: mosque.notes ?? '',
  };
}

export function NearbyMosqueWorkspace({ initialMosques, canManage }: Props) {
  const [saadMosques, setSaadMosques] = useState(() =>
    initialMosques.map(asSaadMosque),
  );
  const [directoryMosques, setDirectoryMosques] = useState<NearbyMosque[]>([]);
  const [selectedId, setSelectedId] = useState(initialMosques[0]?.publicId ?? '');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState(initialDraft);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState('directory');
  const [message, setMessage] = useState('');
  const [directoryUnavailable, setDirectoryUnavailable] = useState(false);
  const directoryRequest = useRef(0);

  const mosques = useMemo(
    () => mergeMosques(saadMosques, directoryMosques),
    [directoryMosques, saadMosques],
  );
  const selected = mosques.find((mosque) => mosque.publicId === selectedId) ?? mosques[0];
  // Privacy boundary: raster tiles stay centred on a mosque (or Baghdad), never
  // the member's exact device coordinate. That coordinate goes only to Al-Saad's
  // authenticated nearby endpoints for distance sorting.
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

  const loadDirectory = useCallback(async (coordinates: Coordinates, silent = false) => {
    const requestId = ++directoryRequest.current;
    if (!silent) setBusy('directory');
    try {
      const params = new URLSearchParams({
        lat: String(coordinates.latitude),
        lng: String(coordinates.longitude),
        radiusKm: '12',
        limit: '70',
      });
      const response = await fetch(`/api/nearby/directory?${params}`, {
        cache: 'no-store',
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      const result = unwrap<DirectoryResponse>(await response.json());
      if (requestId !== directoryRequest.current) return;
      const items = Array.isArray(result.items) ? result.items : [];
      setDirectoryMosques(items);
      setDirectoryUnavailable(Boolean(result.unavailable));
      setSelectedId((current) => current || items[0]?.publicId || '');
    } catch {
      if (requestId === directoryRequest.current) setDirectoryUnavailable(true);
    } finally {
      if (requestId === directoryRequest.current) {
        setBusy((current) => (current === 'directory' ? '' : current));
      }
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDirectory(BAGHDAD, true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadDirectory]);

  async function fetchAround(coordinates: Coordinates) {
    const requestId = ++directoryRequest.current;
    setBusy('locate');
    setMessage('');
    const params = new URLSearchParams({
      lat: String(coordinates.latitude),
      lng: String(coordinates.longitude),
      radiusKm: '20',
      limit: '80',
    });
    const directoryParams = new URLSearchParams(params);
    directoryParams.set('radiusKm', '12');
    directoryParams.set('limit', '70');

    try {
      const [localResponse, directoryResponse] = await Promise.all([
        fetch(`/api/nearby/mosques?${params}`, { cache: 'no-store' }),
        fetch(`/api/nearby/directory?${directoryParams}`, { cache: 'no-store' }),
      ]);
      if (requestId !== directoryRequest.current) return;
      let localItems = saadMosques;
      let directoryItems = directoryMosques;

      if (localResponse.ok) {
        localItems = unwrap<NearbyMosque[]>(await localResponse.json()).map(asSaadMosque);
        setSaadMosques(localItems);
      }
      if (directoryResponse.ok) {
        const directoryResult = unwrap<DirectoryResponse>(await directoryResponse.json());
        directoryItems = Array.isArray(directoryResult.items) ? directoryResult.items : [];
        setDirectoryMosques(directoryItems);
        setDirectoryUnavailable(Boolean(directoryResult.unavailable));
      } else {
        setDirectoryUnavailable(true);
      }

      if (!localResponse.ok && !directoryResponse.ok) {
        throw new Error('تعذر تحميل المساجد القريبة حالياً');
      }
      const combined = mergeMosques(localItems, directoryItems);
      setSelectedId(combined[0]?.publicId ?? '');
      setMessage(
        combined.length
          ? `تم ترتيب ${combined.length} مسجد حسب القرب من موقعك.`
          : 'لا توجد نتيجة ضمن النطاق الحالي. يمكنك إضافة مسجد تعرفه.',
      );
    } catch (error) {
      if (requestId === directoryRequest.current) {
        setMessage(error instanceof Error ? error.message : 'تعذر تحميل المساجد القريبة');
      }
    } finally {
      if (requestId === directoryRequest.current) setBusy('');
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
        void fetchAround(coordinates);
      },
      (error) => {
        setBusy('');
        setMessage(
          error.code === error.PERMISSION_DENIED
            ? 'لم تمنح إذن الموقع. الخريطة العامة تعمل، ويمكنك البحث فيها أو إضافة الإحداثيات يدوياً.'
            : 'تعذر تحديد موقعك حالياً. حاول مرة أخرى أو أدخل الإحداثيات يدوياً.',
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 120_000 },
    );
  }

  function openCreate() {
    setEditor(null);
    setDraft(initialDraft);
    setFormOpen(true);
    setMessage('');
  }

  function openEditorFor(mosque: NearbyMosque) {
    if (!canManage) return;
    setEditor({
      publicId: mosque.publicId,
      source: mosque.source ?? 'SAAD',
      sourceRef: mosque.sourceRef,
      managedBySaad: Boolean(mosque.managedBySaad),
    });
    setDraft(draftFromMosque(mosque));
    setFormOpen(true);
    setMessage('');
  }

  function closeEditor() {
    setFormOpen(false);
    setEditor(null);
    setDraft(initialDraft);
  }

  function payloadFromDraft() {
    const latitude = Number(draft.latitude);
    const longitude = Number(draft.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return {
      name: draft.name.trim(),
      address: draft.address.trim(),
      city: draft.city.trim(),
      countryCode: draft.countryCode.trim().toUpperCase() || 'IQ',
      latitude,
      longitude,
      notes: draft.notes.trim(),
    };
  }

  async function saveMosque(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const payload = payloadFromDraft();
    if (!payload) {
      setMessage('أدخل إحداثيات صحيحة للمسجد.');
      return;
    }
    setBusy('save');
    setMessage('');

    try {
      const isFreshDirectoryOverride =
        editor?.source === 'OPENSTREETMAP' && !editor.managedBySaad;
      const path = isFreshDirectoryOverride
        ? '/api/nearby/directory/override'
        : editor
          ? `/api/nearby/mosques/${encodeURIComponent(editor.publicId)}`
          : '/api/nearby/mosques';
      const method = isFreshDirectoryOverride ? 'POST' : editor ? 'PATCH' : 'POST';
      const body = isFreshDirectoryOverride
        ? { ...payload, sourceRef: editor?.sourceRef }
        : payload;
      const response = await csrfFetch(path, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      const saved = asSaadMosque(unwrap<NearbyMosque>(await response.json()));

      if (saved.source === 'OPENSTREETMAP') {
        setDirectoryMosques((current) => [
          saved,
          ...current.filter(
            (item) =>
              item.publicId !== saved.publicId &&
              (!saved.sourceRef || item.sourceRef !== saved.sourceRef),
          ),
        ]);
      } else {
        setSaadMosques((current) => [
          saved,
          ...current.filter((item) => item.publicId !== saved.publicId),
        ]);
      }
      setSelectedId(saved.publicId);
      closeEditor();
      setMessage(
        editor
          ? 'تم حفظ تعديل المسجد على خريطة السعد.'
          : 'تمت إضافة المسجد إلى خريطة السعد. يزداد توثيقه بتأكيد الأعضاء.',
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ المسجد');
    } finally {
      setBusy('');
    }
  }

  async function hideMosque(mosque: NearbyMosque) {
    if (!canManage || busy) return;
    if (!window.confirm(`إخفاء «${mosque.name}» من خريطة السعد؟`)) return;
    setBusy(`hide:${mosque.publicId}`);
    setMessage('');
    try {
      const isUnmanagedDirectory =
        mosque.source === 'OPENSTREETMAP' && !mosque.managedBySaad;
      const path = isUnmanagedDirectory
        ? '/api/nearby/directory/hide'
        : `/api/nearby/mosques/${encodeURIComponent(mosque.publicId)}`;
      const response = await csrfFetch(path, {
        method: isUnmanagedDirectory ? 'POST' : 'DELETE',
        ...(isUnmanagedDirectory
          ? {
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                sourceRef: mosque.sourceRef,
                name: mosque.name,
                address: mosque.address ?? '',
                city: mosque.city ?? '',
                countryCode: mosque.countryCode || 'IQ',
                latitude: mosque.latitude,
                longitude: mosque.longitude,
                notes: mosque.notes ?? '',
              }),
            }
          : {}),
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      if (mosque.source === 'OPENSTREETMAP') {
        setDirectoryMosques((current) =>
          current.filter(
            (item) =>
              item.publicId !== mosque.publicId &&
              (!mosque.sourceRef || item.sourceRef !== mosque.sourceRef),
          ),
        );
      } else {
        setSaadMosques((current) =>
          current.filter((item) => item.publicId !== mosque.publicId),
        );
      }
      if (selectedId === mosque.publicId) setSelectedId('');
      setMessage('تم إخفاء المسجد من الخريطة، وسُجّل الإجراء للمراجعة.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إخفاء المسجد');
    } finally {
      setBusy('');
    }
  }

  async function confirm(mosque: NearbyMosque) {
    if (
      busy ||
      mosque.source !== 'SAAD' ||
      mosque.ownedByViewer ||
      mosque.confirmedByViewer
    ) {
      return;
    }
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
      setSaadMosques((current) =>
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
          <span className="nearby-actions-card__icon">
            <SaadIcon name="nearby" size={23} />
          </span>
          <div>
            <strong>ابدأ بالخريطة مباشرة</strong>
            <p>
              تظهر مساجد بغداد العامة تلقائياً. اسمح بالموقع فقط لترتيب الأقرب،
              ولا ننشئ سجل حركة لحسابك.
            </p>
          </div>
        </div>
        <div className="nearby-actions-card__buttons">
          <button
            className="button button--primary"
            disabled={busy === 'locate'}
            onClick={() => locate()}
            type="button"
          >
            {busy === 'locate' ? 'جارٍ تحديد الموقع…' : 'المساجد الأقرب إليّ'}
          </button>
          <button className="button button--ghost" onClick={openCreate} type="button">
            إضافة مسجد ناقص
          </button>
        </div>
      </div>

      <div className="nearby-source-strip" role="status">
        <span className="nearby-source-strip__dot" />
        {busy === 'directory'
          ? 'جارٍ تحميل دليل المساجد العام…'
          : directoryUnavailable
            ? 'تعذر تحديث الدليل العام مؤقتاً؛ إضافات السعد والخريطة ما زالت تعمل.'
            : `الدليل العام متصل · ${directoryMosques.length} مسجد ظاهر ضمن النطاق`}
      </div>

      {formOpen ? (
        <form className="nearby-create" onSubmit={saveMosque}>
          <header>
            <span className="nearby-create__mark">⌖</span>
            <div>
              <strong>
                {editor
                  ? editor.source === 'OPENSTREETMAP'
                    ? 'تعديل بيانات المسجد في نسخة السعد'
                    : 'تعديل مسجد السعد'
                  : 'أضف موقع مسجد'}
              </strong>
              <p>
                {editor?.source === 'OPENSTREETMAP'
                  ? 'سيبقى مرجع المصدر محفوظاً، وتظهر البيانات المصححة لأعضاء السعد.'
                  : 'أدخل بيانات المسجد فقط، ولا تضف عنوان منزل أو بيانات شخصية.'}
              </p>
            </div>
            <button aria-label="إغلاق النموذج" onClick={closeEditor} type="button">×</button>
          </header>
          <label>
            <span>اسم المسجد</span>
            <input
              required
              minLength={2}
              maxLength={180}
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            />
          </label>
          <label>
            <span>المدينة</span>
            <input
              maxLength={100}
              value={draft.city}
              onChange={(event) => setDraft({ ...draft, city: event.target.value })}
            />
          </label>
          <label className="nearby-create__wide">
            <span>العنوان أو الوصف المكاني — اختياري</span>
            <input
              maxLength={255}
              placeholder="مثال: قرب السوق الرئيسي"
              value={draft.address}
              onChange={(event) => setDraft({ ...draft, address: event.target.value })}
            />
          </label>
          <label>
            <span>خط العرض</span>
            <input
              inputMode="decimal"
              placeholder="33.315241"
              required
              value={draft.latitude}
              onChange={(event) => setDraft({ ...draft, latitude: event.target.value })}
            />
          </label>
          <label>
            <span>خط الطول</span>
            <input
              inputMode="decimal"
              placeholder="44.366067"
              required
              value={draft.longitude}
              onChange={(event) => setDraft({ ...draft, longitude: event.target.value })}
            />
          </label>
          <label>
            <span>رمز الدولة</span>
            <input
              maxLength={2}
              minLength={2}
              value={draft.countryCode}
              onChange={(event) =>
                setDraft({ ...draft, countryCode: event.target.value.toUpperCase() })
              }
            />
          </label>
          <div className="nearby-create__location">
            <button
              className="button button--ghost"
              disabled={busy === 'draft-location'}
              onClick={() => locate(true)}
              type="button"
            >
              {busy === 'draft-location' ? 'جارٍ التحديد…' : 'استخدم موقعي للإحداثيات'}
            </button>
            <small>استخدمها إذا كنت عند المسجد أو متأكداً من موضعه.</small>
          </div>
          <label className="nearby-create__wide">
            <span>ملاحظة — اختياري</span>
            <textarea
              maxLength={500}
              rows={3}
              value={draft.notes}
              onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            />
          </label>
          <div className="nearby-create__footer">
            <span>
              {editor
                ? 'صلاحية التعديل والإخفاء محصورة بالمشرف وتُسجّل في سجل التدقيق.'
                : 'سيظهر الموقع بعلامة «مجتمع السعد» حتى يؤكده 3 أعضاء.'}
            </span>
            <button className="button button--primary" disabled={busy === 'save'} type="submit">
              {busy === 'save' ? 'جارٍ الحفظ…' : editor ? 'حفظ التعديل' : 'إضافة إلى الخريطة'}
            </button>
          </div>
        </form>
      ) : null}

      <div className="nearby-grid">
        <section className="nearby-map-card">
          <div className="nearby-map-card__heading">
            <div>
              <span className="eyebrow">خريطة السعد</span>
              <strong>{selected?.name ?? 'بغداد'}</strong>
              {selected?.city ? <small>{selected.city}</small> : null}
            </div>
            <a href={mapLink(mapCenter)} target="_blank" rel="noreferrer">
              فتح الخريطة كاملة ↗
            </a>
          </div>
          <RasterMosqueMap
            center={mapCenter}
            key={`${mapCenter.latitude}:${mapCenter.longitude}`}
            mosques={mosques}
            onSelect={setSelectedId}
            selectedId={selected?.publicId}
          />
          <p className="nearby-map-attribution">
            بيانات الخريطة والمساجد العامة من{' '}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              OpenStreetMap
            </a>{' '}
            ومساهميه، وإضافات السعد موضّحة بعلامتها.
          </p>
        </section>

        <section className="nearby-list-card">
          <header>
            <div>
              <span className="eyebrow">دليل المساجد</span>
              <strong>{mosques.length ? `${mosques.length} موقع` : 'لا توجد مواقع بعد'}</strong>
            </div>
            <input
              aria-label="البحث في المساجد"
              placeholder="ابحث بالاسم أو المدينة"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </header>
          <div className="nearby-list">
            {filtered.length ? (
              filtered.map((mosque) => {
                const distance = displayDistance(mosque.distanceKm);
                const isDirectory = mosque.source === 'OPENSTREETMAP';
                return (
                  <article
                    className={selected?.publicId === mosque.publicId ? 'is-selected' : undefined}
                    key={mosque.publicId}
                  >
                    <button
                      className="nearby-list__select"
                      onClick={() => setSelectedId(mosque.publicId)}
                      type="button"
                    >
                      <span className={`nearby-list__pin${isDirectory ? ' is-directory' : ''}`}>⌖</span>
                      <span className="nearby-list__copy">
                        <strong>{mosque.name}</strong>
                        <small>
                          {[mosque.city, mosque.address].filter(Boolean).join(' · ') ||
                            (isDirectory ? 'مسجد من الدليل المفتوح' : 'موقع مضاف من مجتمع السعد')}
                        </small>
                        <span>
                          <i className={`nearby-source-badge ${isDirectory ? 'is-directory' : 'is-saad'}`}>
                            {isDirectory
                              ? mosque.managedBySaad
                                ? 'راجعه السعد'
                                : 'الدليل المفتوح'
                              : mosque.communityVerified
                                ? '✓ مؤكد مجتمعياً'
                                : `مجتمع السعد · ${mosque.confirmationCount}/3`}
                          </i>
                          {distance ? ` · ${distance}` : ''}
                        </span>
                      </span>
                    </button>
                    <div className="nearby-list__actions">
                      <a href={mapLink(mosque)} target="_blank" rel="noreferrer">الاتجاهات</a>
                      {!isDirectory && !mosque.ownedByViewer && !mosque.confirmedByViewer ? (
                        <button disabled={Boolean(busy)} onClick={() => void confirm(mosque)} type="button">
                          {busy === `confirm:${mosque.publicId}` ? 'جارٍ التأكيد…' : 'الموقع صحيح'}
                        </button>
                      ) : !isDirectory ? (
                        <span>{mosque.ownedByViewer ? 'أضفته أنت' : 'أكدته ✓'}</span>
                      ) : null}
                      {canManage ? (
                        <>
                          <button onClick={() => openEditorFor(mosque)} type="button">تعديل</button>
                          <button
                            className="nearby-list__danger"
                            disabled={Boolean(busy)}
                            onClick={() => void hideMosque(mosque)}
                            type="button"
                          >
                            {busy === `hide:${mosque.publicId}` ? 'جارٍ الإخفاء…' : 'إخفاء'}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="nearby-empty">
                <span>⌖</span>
                <strong>لا توجد نتيجة</strong>
                <p>غيّر البحث أو أضف موقع مسجد جديد.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {message ? <p className="nearby-message" role="status">{message}</p> : null}
    </section>
  );
}
