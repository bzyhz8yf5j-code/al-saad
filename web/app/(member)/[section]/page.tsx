import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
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

  if (!section) notFound();

  const canonicalHref = getSaadSectionHref(section);
  if (canonicalHref !== `/${section.slug}`) {
    redirect(canonicalHref);
  }

  // Every section marked available must have a dedicated real route. If a
  // future refactor accidentally removes that route, fail closed instead of
  // showing a disabled preview that looks like a live product surface.
  if (section.status === 'متاح الآن') {
    notFound();
  }

  const actionLabel = primaryActionLabels[section.slug] ?? 'استكشف القسم';

  return (
    <>
      <section className="section-shell-hero section-shell-hero--release">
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

        <aside className="section-shell-hero__summary" aria-label="ملخص القسم">
          <span>هوية القسم</span>
          <strong>{section.title}</strong>
          <div className="section-shell-hero__summary-grid">
            <span><b>{section.features.length}</b><small>مكونات</small></span>
            <span><b>RTL</b><small>عربي أولاً</small></span>
            <span><b>خفيف</b><small>للهاتف والويب</small></span>
          </div>
        </aside>
      </section>

      <section className="member-card member-card--wide section-preview section-preview--release">
        <div className="section-shell-status">
          <span className="status-chip">هيكل القسم جاهز</span>
          <div>
            <strong>معاينة مرتبة لمكونات {section.title}</strong>
            <p>نحافظ على نفس هوية السعد والأزرار والوضوح، وتُفعّل الوظائف المتبقية بحسب جاهزية كل خدمة.</p>
          </div>
        </div>

        <div className="section-feature-grid" aria-label="مكونات القسم">
          {section.features.map((feature, index) => (
            <button className="section-feature-button section-feature-button--release" disabled key={feature} type="button">
              <span className="section-feature-button__index">{String(index + 1).padStart(2, '0')}</span>
              <strong>{feature}</strong>
              <span className="section-feature-button__icon" aria-hidden="true">
                <SaadIcon name={section.slug} size={20} />
              </span>
            </button>
          ))}
        </div>

        <div className="section-preview__note">
          <SaadIcon name="noor" size={20} />
          <div>
            <strong>نفس التجربة في كل مساحة</strong>
            <span>تصميم واضح، أزرار موحدة، واستجابة محسنة للشاشات الصغيرة.</span>
          </div>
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
