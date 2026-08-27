import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SaadIcon } from '@/components/brand/saad-icon';
import {
  getSaadSection,
  getSaadSectionHref,
} from '@/lib/saad-sections';

type SectionPageProps = {
  params: Promise<{ section: string }>;
};

const primaryActionLabels: Record<string, string> = {
  quran: 'ابدأ القراءة',
  wird: 'ابدأ ورد اليوم',
  khatma: 'إنشاء ختمة',
  verse: 'حفظ آية',
  'dua-box': 'أضف دعاءً',
  'dua-cloud': 'ادعُ له',
  'lasting-light': 'إضافة ذكرى',
  majalis: 'متابعة الحلقة',
  community: 'استكشف المجتمع',
  nearby: 'عرض المساجد القريبة',
  'saad-card': 'عرض بطاقتي',
  seed: 'إضافة فكرة',
  library: 'تصفح المكتبة',
};

export async function generateMetadata({
  params,
}: SectionPageProps): Promise<Metadata> {
  const { section: slug } = await params;
  const section = getSaadSection(slug);

  return {
    title: section?.title ?? 'أقسام السعد',
  };
}

export default async function SectionPage({ params }: SectionPageProps) {
  const { section: slug } = await params;
  const section = getSaadSection(slug);

  if (!section || getSaadSectionHref(section) === '/mihrab') {
    notFound();
  }

  const actionLabel = primaryActionLabels[section.slug] ?? 'استكشف القسم';

  return (
    <>
      <section className="section-shell-hero">
        <div className="section-shell-hero__ornament" aria-hidden="true">
          ✦
        </div>
        <div className="section-shell-hero__icon" aria-hidden="true">
          <SaadIcon name={section.slug} size={38} />
        </div>
        <div className="section-shell-hero__copy">
          <span className="eyebrow">{section.kicker}</span>
          <h1>{section.title}</h1>
          <p>{section.description}</p>
          <div className="section-shell-hero__actions">
            <button className="button button--gold" disabled type="button">
              {actionLabel}
            </button>
            <Link className="button button--glass" href="/dashboard">
              كل الأقسام
            </Link>
          </div>
        </div>
      </section>

      <section className="member-card member-card--wide section-preview">
        <div className="section-shell-status">
          <span className="status-chip">التصميم جاهز</span>
          <div>
            <strong>معاينة هيكل القسم</strong>
            <p>تُفعّل الوظائف والبيانات بعد اعتماد التصميم العام.</p>
          </div>
        </div>

        <div className="section-feature-grid" aria-label="مكونات القسم">
          {section.features.map((feature, index) => (
            <button className="section-feature-button" disabled key={feature} type="button">
              <span>{String(index + 1).padStart(2, '0')}</span>
              <strong>{feature}</strong>
              <SaadIcon name={section.slug} size={20} />
            </button>
          ))}
        </div>

        <div className="section-shell-actions">
          <Link className="button button--primary" href="/dashboard">
            <SaadIcon name="dashboard" size={19} />
            العودة إلى بيت السعد
          </Link>
          <Link className="button button--ghost" href="/noor">
            <SaadIcon name="noor" size={19} />
            قاعة النور
          </Link>
        </div>
      </section>
    </>
  );
}
