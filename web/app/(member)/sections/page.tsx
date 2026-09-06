import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
import {
  getSaadSectionHref,
  saadSectionGroups,
  saadSections,
} from '@/lib/saad-sections';

export const metadata = { title: 'كل أقسام السعد' };

export default function SectionsPage() {
  return (
    <>
      <section className="member-heading member-heading--sections">
        <div>
          <span className="eyebrow">دليل السعد</span>
          <h1>كل الأقسام</h1>
          <p>
            هذه الصفحة للدليل فقط. إذا تعرف شتريد، اختَر القسم مباشرة؛ وإذا ما تعرف، ارجع للرئيسية وخذ خطوة واحدة.
          </p>
        </div>
        <Link className="button button--ghost" href="/dashboard">الرجوع للرئيسية</Link>
      </section>

      <nav className="sections-directory-nav" aria-label="فئات أقسام السعد">
        {saadSectionGroups.map((group) => (
          <a href={`#group-${group.id}`} key={group.id}>{group.title}</a>
        ))}
      </nav>

      <section className="sections-directory-summary" aria-label="ملخص دليل الأقسام">
        <span className="sections-directory-summary__icon" aria-hidden="true">
          <SaadIcon name="dashboard" size={23} />
        </span>
        <div>
          <strong>{saadSections.length} مساحة مرتبة حسب الغرض</strong>
          <span>العبادة، الدعاء والرحمة، المجتمع والمكان، ثم الأثر والنمو.</span>
        </div>
      </section>

      <div className="dashboard-sections sections-directory">
        {saadSectionGroups.map((group, groupIndex) => (
          <section
            className="dashboard-section"
            data-group={group.id}
            id={`group-${group.id}`}
            key={group.id}
          >
            <div className="dashboard-section__heading">
              <div className="dashboard-section__title">
                <span>{String(groupIndex + 1).padStart(2, '0')}</span>
                <div>
                  <h2>{group.title}</h2>
                  <p>{group.description}</p>
                </div>
              </div>
              <span className="dashboard-section__count">{group.sections.length} أقسام</span>
            </div>

            <div className="dashboard-grid">
              {group.sections.map((section) => (
                <article className="member-card section-card" key={section.slug}>
                  <div className="section-card__top">
                    <div className="section-card__icon" aria-hidden="true">
                      <SaadIcon name={section.slug} size={27} />
                    </div>
                    <span className={section.status === 'متاح الآن' ? 'status-chip status-chip--live' : 'status-chip'}>
                      {section.status ?? 'الهيكل جاهز'}
                    </span>
                  </div>
                  <span className="section-card__kicker">{section.kicker}</span>
                  <h3>{section.title}</h3>
                  <p>{section.description}</p>
                  <Link className="section-card__link" href={getSaadSectionHref(section)}>
                    <span>{section.status === 'متاح الآن' ? 'فتح القسم' : 'معاينة القسم'}</span>
                    <span aria-hidden="true">←</span>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
