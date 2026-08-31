import type { Metadata } from 'next';
import {
  NearbyMosqueWorkspace,
  type NearbyMosque,
} from '@/components/nearby/nearby-mosque-workspace';
import { authenticatedJson } from '@/lib/authenticated-api';
import './nearby.css';

export const metadata: Metadata = { title: 'قريب منك' };
export const dynamic = 'force-dynamic';

export default async function NearbyPage() {
  const recent = await authenticatedJson<NearbyMosque[]>('/mosques/recent?limit=40');

  return (
    <>
      <section className="nearby-hero">
        <div className="nearby-hero__copy">
          <span className="eyebrow">قريب منك</span>
          <h1>مساجد السعد على الخريطة</h1>
          <p>
            اعثر على مسجد قريب، أو أضف موقع مسجد تعرفه ليستفيد منه أعضاء السعد.
            إذن الموقع اختياري، ولا نحفظ موقع جهازك كسجل شخصي.
          </p>
          <div className="nearby-hero__chips">
            <span>خريطة مجتمعية</span>
            <span>تأكيد الموقع من الأعضاء</span>
            <span>بدون مفتاح خرائط مدفوع</span>
          </div>
        </div>
        <div className="nearby-hero__seal" aria-hidden="true">
          <span>⌖</span>
          <strong>أثر المكان</strong>
          <small>مسجد • موقع • صحبة</small>
        </div>
      </section>

      <NearbyMosqueWorkspace initialMosques={recent ?? []} />
    </>
  );
}
