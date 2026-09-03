import type { Metadata } from 'next';
import {
  NearbyMosqueWorkspace,
  type NearbyMosque,
} from '@/components/nearby/nearby-mosque-workspace';
import { authenticatedJson } from '@/lib/authenticated-api';
import { currentMember } from '@/lib/auth-proxy';
import './nearby.css';

export const metadata: Metadata = { title: 'خريطة السعد' };
export const dynamic = 'force-dynamic';

export default async function NearbyPage() {
  const [recent, member] = await Promise.all([
    authenticatedJson<NearbyMosque[]>('/mosques/recent?limit=40'),
    currentMember(),
  ]);
  const canManage =
    member?.roles?.some((role) => role.code === 'PLATFORM_ADMIN') ?? false;

  return (
    <>
      <section className="nearby-hero">
        <div className="nearby-hero__copy">
          <span className="eyebrow">خريطة السعد</span>
          <h1>المساجد حولك، في مكان واحد</h1>
          <p>
            نعرض دليل المساجد المفتوح مع إضافات مجتمع السعد. اختر مسجداً، افتح
            الاتجاهات، أو أضف موقعاً ناقصاً ليستفيد منه الجميع.
          </p>
          <div className="nearby-hero__chips">
            <span>مساجد جاهزة من الدليل المفتوح</span>
            <span>إضافات وتصحيحات السعد</span>
            <span>تحكم كامل للمشرف</span>
          </div>
        </div>
        <div className="nearby-hero__seal" aria-hidden="true">
          <span>⌖</span>
          <strong>خريطة السعد</strong>
          <small>قريب • واضح • قابل للتطوير</small>
        </div>
      </section>

      <NearbyMosqueWorkspace
        canManage={canManage}
        initialMosques={recent ?? []}
      />
    </>
  );
}
