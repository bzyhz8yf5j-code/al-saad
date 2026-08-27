import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getSaadSection,
  getSaadSectionHref,
  saadSections,
} from '@/lib/saad-sections';

type SectionPageProps = {
  params: Promise<{ section: string }>;
};

export function generateStaticParams() {
  return saadSections
    .filter((section) => section.slug !== 'mihrab')
    .map((section) => ({ section: section.slug }));
}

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

  return (
    <>
      <section className="section-shell-hero">
        <div className="section-shell-hero__icon" aria-hidden="true">
          {section.icon}
        </div>
        <div>
          <span className="eyebrow">{section.kicker}</span>
          <h1>{section.title}</h1>
          <p>{section.description}</p>
        </div>
      </section>

      <section className="member-card member-card--wide">
        <div className="section-shell-status">
          <span className="status-chip">هيكل النسخة الأولى</span>
          <strong>القسم موجود الآن ضمن خريطة التطبيق</strong>
        </div>
        <p>
          هذه الصفحة مخصصة لمراجعة مكان القسم وتسلسله قبل إضافة البيانات
          والوظائف والتصميم التفصيلي.
        </p>

        <div className="section-feature-list" aria-label="مكونات القسم">
          {section.features.map((feature) => (
            <span key={feature}>{feature}</span>
          ))}
        </div>

        <div className="section-shell-actions">
          <Link className="button button--primary" href="/dashboard">
            العودة إلى كل الأقسام
          </Link>
          <Link className="button button--ghost" href="/noor">
            قاعة النور
          </Link>
        </div>
      </section>
    </>
  );
}
