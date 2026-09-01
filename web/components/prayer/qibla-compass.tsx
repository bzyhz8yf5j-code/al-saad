'use client';

import { useEffect, useMemo, useState } from 'react';

const KAABA_LATITUDE = 21.4225;
const KAABA_LONGITUDE = 39.8262;

function normalized(value: number): number {
  const result = value % 360;
  return result >= 0 ? result : result + 360;
}

export function qiblaBearing(latitude: number, longitude: number): number {
  const lat1 = latitude * Math.PI / 180;
  const lat2 = KAABA_LATITUDE * Math.PI / 180;
  const deltaLongitude = (KAABA_LONGITUDE - longitude) * Math.PI / 180;
  const y = Math.sin(deltaLongitude) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2)
    - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLongitude);
  return normalized(Math.atan2(y, x) * 180 / Math.PI);
}

type OrientationWithCompass = DeviceOrientationEvent & {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
};

type OrientationConstructorWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

function cardinal(degrees: number): string {
  const names = ['شمال', 'شمال شرقي', 'شرق', 'جنوب شرقي', 'جنوب', 'جنوب غربي', 'غرب', 'شمال غربي'];
  return names[Math.round(normalized(degrees) / 45) % 8];
}

export function QiblaCompass() {
  const [bearing, setBearing] = useState<number | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [message, setMessage] = useState('اضغط التفعيل لحساب اتجاه القبلة من موقع جهازك.');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);

  const relative = useMemo(() => {
    if (bearing === null) return null;
    return normalized(bearing - (heading ?? 0));
  }, [bearing, heading]);

  const alignedOffset = relative === null ? null : (relative > 180 ? relative - 360 : relative);
  const aligned = alignedOffset !== null && heading !== null && Math.abs(alignedOffset) <= 5;

  useEffect(() => () => {
    setListening(false);
  }, []);

  useEffect(() => {
    if (!listening) return undefined;
    const handleOrientation = (event: DeviceOrientationEvent) => {
      const compassEvent = event as OrientationWithCompass;
      if (typeof compassEvent.webkitCompassHeading === 'number') {
        setHeading(normalized(compassEvent.webkitCompassHeading));
        setAccuracy(typeof compassEvent.webkitCompassAccuracy === 'number' ? compassEvent.webkitCompassAccuracy : null);
        return;
      }
      if (typeof event.alpha === 'number') {
        setHeading(normalized(360 - event.alpha));
      }
    };
    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => window.removeEventListener('deviceorientation', handleOrientation, true);
  }, [listening]);

  async function activate() {
    setBusy(true);
    setMessage('');

    try {
      if (!('geolocation' in navigator)) {
        setMessage('المتصفح لا يوفّر تحديد الموقع. يمكنك استخدام قبلة السعد من تطبيق iPhone.');
        return;
      }

      if ('DeviceOrientationEvent' in window) {
        const orientation = DeviceOrientationEvent as OrientationConstructorWithPermission;
        if (typeof orientation.requestPermission === 'function') {
          const permission = await orientation.requestPermission();
          if (permission === 'granted') setListening(true);
        } else {
          setListening(true);
        }
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const value = qiblaBearing(position.coords.latitude, position.coords.longitude);
          setBearing(value);
          setMessage('تم حساب اتجاه القبلة محليًا على جهازك، ولم نرسل إحداثياتك إلى خادم اتجاه خارجي.');
          setBusy(false);
        },
        () => {
          setMessage('تعذر الحصول على موقعك. فعّل إذن الموقع للمتصفح ثم أعد المحاولة.');
          setBusy(false);
        },
        { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
      );
    } catch {
      setMessage('تعذر تشغيل البوصلة. يبقى بإمكانك استخدام الزاوية بعد السماح بالموقع.');
      setBusy(false);
    }
  }

  return (
    <section className="qibla-web-card" aria-label="قبلة السعد">
      <div className="qibla-web-copy">
        <span className="eyebrow">قبلة السعد</span>
        <h2>اتجاه الكعبة من موقعك</h2>
        <p>يُحسب الاتجاه مباشرة في المتصفح. إذا كانت بوصلة جهازك متاحة، يتحرك السهم مع دوران الهاتف.</p>
        <button className="button button--primary" type="button" disabled={busy} onClick={activate}>
          {busy ? 'جارٍ تحديد الاتجاه…' : bearing === null ? 'تفعيل اتجاه القبلة' : 'تحديث اتجاه القبلة'}
        </button>
        <small>{message}</small>
      </div>

      <div className={`qibla-web-compass${aligned ? ' is-aligned' : ''}`}>
        <div className="qibla-web-ring" aria-hidden="true">
          <span className="qibla-web-north">ش</span>
          <span
            className="qibla-web-arrow"
            style={{ transform: `rotate(${relative ?? 0}deg)` }}
          >
            ↑
          </span>
          <strong>الكعبة</strong>
        </div>
        <div className="qibla-web-metrics">
          <span><small>زاوية القبلة</small><strong>{bearing === null ? '—' : `${Math.round(bearing)}°`}</strong></span>
          <span><small>الاتجاه</small><strong>{bearing === null ? '—' : cardinal(bearing)}</strong></span>
          <span><small>دقة البوصلة</small><strong>{accuracy === null ? (heading === null ? 'غير متاحة' : 'متاحة') : `${Math.round(accuracy)}°`}</strong></span>
        </div>
        {aligned ? <p className="qibla-web-aligned">أنت باتجاه القبلة تقريبًا</p> : null}
      </div>
    </section>
  );
}
