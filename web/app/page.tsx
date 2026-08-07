import Link from 'next/link';
import { SaadMark } from '@/components/brand/saad-mark';

const features = [
  {
    icon: '◌',
    title: 'محراب السعد',
    description: 'مواقيت الصلاة، الصلاة القادمة، ومنبّه مستقل لكل صلاة مع إعدادات مناسبة للمستخدم.',
  },
  {
    icon: '۞',
    title: 'القرآن الكريم',
    description: 'قراءة وحفظ ومراجعة في تجربة هادئة، بعد اعتماد النص القرآني الموثّق ومصدره الرسمي.',
  },
  {
    icon: '♡',
    title: 'نور باقٍ',
    description: 'الدعاء للمتوفين وقراءة الفاتحة وإبقاء الأثر الطيب حاضراً بين أفراد المجتمع.',
  },
  {
    icon: '⌖',
    title: 'قريب منك',
    description: 'المساجد القريبة وخدمات المجتمع بحسب إذن الموقع، مع احترام الخصوصية بالكامل.',
  },
  {
    icon: '✦',
    title: 'قاعة النور',
    description: 'بداية بسيطة بعد التسجيل تقترح ورداً وذكراً وخطوة أولى مناسبة خلال أقل من دقيقة.',
  },
  {
    icon: '☵',
    title: 'صحبة نافعة',
    description: 'محادثات ومجموعات آمنة مع الحظر والخصوصية والبلاغات والإشراف المتدرج.',
  },
];

export default function HomePage() {
  return (
    <>
      <header className="site-header">
        <div className="shell site-header__inner">
          <Link href="/" aria-label="الصفحة الرئيسية للسعد">
            <SaadMark />
          </Link>
          <nav className="site-nav" aria-label="التنقل الرئيسي">
            <a href="#features">أقسام السعد</a>
            <Link href="/login">تسجيل الدخول</Link>
            <Link className="button button--primary" href="/register">ابدأ بالسعد</Link>
          </nav>
        </div>
      </header>

      <main id="main-content">
        <section className="hero">
          <div className="shell hero__grid">
            <div>
              <span className="eyebrow">وقف السعد الرقمي</span>
              <h1>
                طريقٌ هادئ إلى <span>أثرٍ يبقى</span>
              </h1>
              <p className="hero__lead">
                منصة إسلامية عربية تجمع الصلاة والقرآن والذكر والصحبة النافعة وخدمة المجتمع،
                بتجربة خفيفة تحفظ الخصوصية وتعمل بسلاسة حتى مع ضعف الإنترنت.
              </p>
              <div className="hero__actions">
                <Link className="button button--primary" href="/register">إنشاء حساب السعد</Link>
                <a className="button button--ghost" href="#features">استكشف الأقسام</a>
              </div>
            </div>

            <aside className="hero-panel" aria-label="معاينة محراب السعد">
              <div className="hero-panel__top">
                <div>
                  <div className="hero-panel__label">محراب السعد</div>
                  <strong>الصلاة القادمة</strong>
                </div>
                <span aria-hidden="true">☾</span>
              </div>
              <div className="hero-panel__time">--:--</div>
              <p className="hero-panel__prayer">تُحدد بعد اختيار المدينة أو الموقع</p>
              <p className="hero-panel__note">
                منبّه الصلاة معتمد للنسخة الأولى. ستُعرض المواقيت الفعلية عند اكتمال مرحلة
                الحساب والجدولة المحلية.
              </p>
              <div className="prayer-strip" aria-label="الصلوات اليومية">
                {['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'].map((prayer) => (
                  <span key={prayer}>
                    <small>{prayer}</small>
                    <strong>--:--</strong>
                  </span>
                ))}
              </div>
            </aside>
          </div>
        </section>

        <section className="section section--soft" id="features">
          <div className="shell">
            <div className="section-heading">
              <div>
                <span className="eyebrow">النسخة الأولى</span>
                <h2>مساحات تخدم يوم المسلم</h2>
              </div>
              <p>
                نبني كل مساحة على مراحل قابلة للاختبار، مع أمان وخصوصية ووضوح قبل إضافة
                التفاصيل والتوسعات.
              </p>
            </div>
            <div className="feature-grid">
              {features.map((feature) => (
                <article className="feature-card" key={feature.title}>
                  <div className="feature-card__icon" aria-hidden="true">{feature.icon}</div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="shell">السعد — وقف رقمي وأثرٌ باقٍ</div>
      </footer>
    </>
  );
}
