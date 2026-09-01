import type { Metadata } from 'next';
import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
import { RAHMAT_LINKS } from '@/lib/final-member-spaces';

export const metadata: Metadata = {
  title: 'رحمات السعد',
};

export default function RahmatPage() {
  return (
    <div className="final-space-page final-space-page--rahmat">
      <section className="final-space-hero">
        <div className="final-space-hero__icon" aria-hidden="true">
          <SaadIcon name="rahmat" size={34} />
        </div>
        <div>
          <span className="eyebrow">أثر من الرحمة</span>
          <h1>رحمات السعد</h1>
          <p>بوابة واحدة لمساحات الدعاء والذكرى الموجودة فعلياً في السعد، مع بقاء خصوصية كل خدمة كما هي.</p>
        </div>
        <aside className="final-space-hero__badge">
          <small>بوابة موحدة</small>
          <strong>{RAHMAT_LINKS.length} مساحات</strong>
          <span>من دون تكرار البيانات</span>
        </aside>
      </section>

      <section className="final-space-intro-card">
        <SaadIcon name="rahmat" size={28} />
        <div>
          <strong>اختر المساحة التي تناسب حاجتك</strong>
          <p>رحمات السعد لا تنشئ نسخة ثانية من الدعاء أو الذكرى؛ هي توصل إلى الخدمات الأصلية حتى تبقى الملكية والبلاغات والخصوصية في مكان واحد.</p>
        </div>
      </section>

      <section className="final-space-link-grid final-space-link-grid--feature" aria-label="مساحات رحمات السعد">
        {RAHMAT_LINKS.map((item) => (
          <Link className="final-space-link-card" href={item.href} key={item.href}>
            <span className="final-space-link-card__icon" aria-hidden="true">
              <SaadIcon name={item.icon} size={28} />
            </span>
            <span className="final-space-link-card__copy">
              <small>{item.category}</small>
              <strong>{item.title}</strong>
              <span>{item.description}</span>
            </span>
            <span className="final-space-link-card__arrow" aria-hidden="true">←</span>
          </Link>
        ))}
      </section>

      <section className="final-space-privacy-note">
        <SaadIcon name="security" size={22} />
        <div>
          <strong>الخصوصية لا تتغير من هذه البوابة</strong>
          <span>الدعاء الخاص يبقى خاصاً، وصفحات الذكرى والبلاغات تستمر بعقودها الأصلية من دون نسخ أو نشر تلقائي.</span>
        </div>
      </section>
    </div>
  );
}
