import Link from 'next/link';
import {
  getSaadSectionHref,
  saadSectionGroups,
} from '@/lib/saad-sections';

export const metadata = { title: 'بيت السعد' };

export default function DashboardPage() {
  return (
    <>
      <section className="member-heading member-heading--dashboard">
        <span className="eyebrow">بيت السعد</span>
        <h1>هيكل النسخة الأولى كاملاً</h1>
        <p>
          جميع الأقسام المعتمدة موجودة هنا لتجربة ترتيب التطبيق والتنقل بينها
          قبل إضافة الوظائف والتفاصيل النهائية.
        </p>
      </section>

      <section className="dashboard-quick" aria-label="اختصارات الحساب">
        <Link className="dashboard-quick__item" href="/noor">
          <span aria-hidden="true">✦</span>
          <strong>قاعة النور</strong>
        </Link>
        <Link className="dashboard-quick__item" href="/settings">
          <span aria-hidden="true">⚙</span>
          <strong>الحساب</strong>
        </Link>
        <Link className="dashboard-quick__item" href="/security">
          <span aria-hidden="true">◈</span>
          <strong>الأمان</strong>
        </Link>
      </section>

      <div className="dashboard-sections">
        {saadSectionGroups.map((group) => (
          <section className="dashboard-section" key={group.id}>
            <div className="dashboard-section__heading">
              <div>
                <h2>{group.title}</h2>
                <p>{group.description}</p>
              </div>
              <span>{group.sections.length} أقسام</span>
            </div>

            <div className="dashboard-grid">
              {group.sections.map((section) => (
                <article className="member-card section-card" key={section.slug}>
                  <div className="section-card__top">
                    <div className="section-card__icon" aria-hidden="true">
                      {section.icon}
                    </div>
                    <span
                      className={
                        section.status === 'متاح الآن'
                          ? 'status-chip status-chip--live'
                          : 'status-chip'
                      }
                    >
                      {section.status ?? 'هيكل'}
                    </span>
                  </div>
                  <span className="section-card__kicker">{section.kicker}</span>
                  <h3>{section.title}</h3>
                  <p>{section.description}</p>
                  <Link
                    className="button button--secondary"
                    href={getSaadSectionHref(section)}
                  >
                    فتح القسم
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
