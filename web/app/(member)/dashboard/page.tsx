import Link from 'next/link';

export const metadata = { title: 'الرئيسية الداخلية' };

export default function DashboardPage() {
  return (
    <>
      <section className="member-heading">
        <span className="eyebrow">بداية السعد</span>
        <h1>يومك في مكان واحد</h1>
        <p>واجهة أولية خفيفة تجمع المسارات الأساسية من دون ازدحام.</p>
      </section>

      <section className="dashboard-grid" aria-label="أقسام الحساب">
        <article className="member-card">
          <h2>محراب السعد</h2>
          <p>اضبط مدينتك وطريقة الحساب والتنبيهات الفردية لكل صلاة.</p>
          <Link className="button button--secondary" href="/mihrab">
            فتح المحراب
          </Link>
        </article>
        <article className="member-card">
          <h2>ملفك وخصوصيتك</h2>
          <p>تحكم بالاسم الظاهر والحقول العامة والرسائل ودعوات المجموعات.</p>
          <Link className="button button--secondary" href="/settings">
            إدارة الحساب
          </Link>
        </article>
        <article className="member-card">
          <h2>قاعة النور</h2>
          <p>ارجع إلى تجربة البداية والورد والذكر والاقتراحات الهادئة.</p>
          <Link className="button button--ghost" href="/noor">
            دخول القاعة
          </Link>
        </article>
        <article className="member-card">
          <h2>نور اليوم</h2>
          <p>سيظهر المحتوى اليومي الفعلي بعد اعتماد مصادره ومراجعته.</p>
          <button className="button button--ghost" type="button" disabled>
            قريباً
          </button>
        </article>
      </section>
    </>
  );
}
