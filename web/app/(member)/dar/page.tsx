import type { Metadata } from 'next';
import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
import { DAR_LINKS } from '@/lib/final-member-spaces';

export const metadata: Metadata = {
  title: 'دار السعد',
};

export default function DarPage() {
  return (
    <div className="final-space-page final-space-page--dar">
      <section className="final-space-hero">
        <div className="final-space-hero__icon" aria-hidden="true">
          <SaadIcon name="dar" size={34} />
        </div>
        <div>
          <span className="eyebrow">بيت المحتوى</span>
          <h1>دار السعد</h1>
          <p>مدخل مرتب إلى القرآن واليوم والمجالس والمجتمع والمكتبة، من دون إنشاء محتوى مكرر أو مصدر ديني موازٍ.</p>
        </div>
        <aside className="final-space-hero__badge">
          <small>وصول سريع</small>
          <strong>{DAR_LINKS.length} أبواب</strong>
          <span>كل باب لخدمة فعلية</span>
        </aside>
      </section>

      <section className="final-dar-feature">
        <div>
          <span className="eyebrow">ابدأ من الأصل</span>
          <h2>المصحف هو قلب دار السعد</h2>
          <p>افتح المصحف الكامل أو وضع الآيات، وأكمل من الموضع المحفوظ بدل التنقل بين نسخ متعددة للنص القرآني.</p>
          <div className="final-dar-feature__actions">
            <Link className="button button--gold" href="/quran">فتح القرآن الكريم</Link>
            <Link className="button button--ghost" href="/library">استعراض المكتبة</Link>
          </div>
        </div>
        <div className="final-dar-feature__mark" aria-hidden="true">
          <SaadIcon name="quran" size={54} />
        </div>
      </section>

      <section className="final-space-link-grid" aria-label="أبواب دار السعد">
        {DAR_LINKS.map((item) => (
          <Link className="final-space-link-card" href={item.href} key={item.href}>
            <span className="final-space-link-card__icon" aria-hidden="true">
              <SaadIcon name={item.icon} size={26} />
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
        <SaadIcon name="noor" size={22} />
        <div>
          <strong>دار السعد بوابة، مو مخزن بديل</strong>
          <span>كل عنصر يرجع إلى خدمته الأصلية حتى تبقى القراءة والتقدم والدعوات والخصوصية مرتبطة بمصدر الحقيقة نفسه.</span>
        </div>
      </section>
    </div>
  );
}
