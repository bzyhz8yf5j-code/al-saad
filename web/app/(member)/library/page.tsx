import type { Metadata } from 'next';
import { SaadIcon } from '@/components/brand/saad-icon';
import { LibraryExplorer } from '@/components/member/final-member-spaces-client';
import { SAAD_LIBRARY_LINKS } from '@/lib/final-member-spaces';

export const metadata: Metadata = {
  title: 'مكتبة السعد',
};

export default function LibraryPage() {
  return (
    <div className="final-space-page final-space-page--library">
      <section className="final-space-hero">
        <div className="final-space-hero__icon" aria-hidden="true">
          <SaadIcon name="library" size={34} />
        </div>
        <div>
          <span className="eyebrow">محتوى موثوق ومسارات فعلية</span>
          <h1>مكتبة السعد</h1>
          <p>فهرس سريع لمساحات السعد الموجودة فعلياً؛ ابحث بالاسم أو الفئة وانتقل مباشرة إلى المصدر الأصلي.</p>
        </div>
        <aside className="final-space-hero__badge">
          <small>فهرس موحد</small>
          <strong>{SAAD_LIBRARY_LINKS.length} مساحة</strong>
          <span>بحث وتصفية فورية</span>
        </aside>
      </section>

      <section className="final-space-intro-card">
        <SaadIcon name="library" size={28} />
        <div>
          <strong>المكتبة لا تنسخ القرآن أو بيانات العضو</strong>
          <p>هي خريطة وصول داخلية فقط؛ المصحف يبقى من المرجع العثماني نفسه، والتقدم والحسابات تبقى في خدماتها الأصلية.</p>
        </div>
      </section>

      <LibraryExplorer links={SAAD_LIBRARY_LINKS} />
    </div>
  );
}
