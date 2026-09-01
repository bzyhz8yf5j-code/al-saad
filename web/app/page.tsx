import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
import { SaadMark } from '@/components/brand/saad-mark';
import { SaadThemeToggle } from '@/components/theme/saad-theme-toggle';

const features = [
  {
    icon: 'mihrab',
    title: 'محراب السعد',
    description: 'مواقيت الصلاة والتنبيهات اليومية في مساحة هادئة مصممة لتبقى أمامك من دون تشتيت.',
  },
  {
    icon: 'quran',
    title: 'القرآن الكريم',
    description: 'قراءة وحفظ ومراجعة مع مرجع عثماني موثّق وتجربة خفيفة تصلح للمتابعة اليومية.',
  },
  {
    icon: 'lasting-light',
    title: 'نور باقٍ',
    description: 'ذكر من نحب بالدعاء وقراءة الفاتحة وحفظ أثرهم في مساحة رحيمة تحفظ الخصوصية.',
  },
  {
    icon: 'majalis',
    title: 'مجالس القرآن',
    description: 'مجالس حفظ وتسميع بإشراف صوتي وتنظيم واضح للمشاركين والمشرفين ضمن ضوابط السعد.',
  },
  {
    icon: 'family',
    title: 'سعد الأسرة',
    description: 'مساحة عائلية للورد والأثر اليومي، مصممة لتقرب الأسرة من القرآن والذكر بهدوء.',
  },
  {
    icon: 'nearby',
    title: 'قريب منك',
    description: 'المساجد والخدمات القريبة عند السماح بالموقع، مع احترام كامل لقرار المستخدم وخصوصيته.',
  },
];

const trustItems = [
  {
    icon: 'security',
    title: 'خصوصية من الأساس',
    description: 'الجلسات والصلاحيات والبيانات الحساسة محمية ضمن بنية Production فعلية.',
  },
  {
    icon: 'noor',
    title: 'خفيف على الهاتف',
    description: 'واجهة عربية RTL محسّنة للآيفون والعمل بسلاسة حتى مع اتصال أضعف.',
  },
  {
    icon: 'saad-tree',
    title: 'وقف رقمي وأثر مستمر',
    description: 'الهوية والوظائف مبنية لخدمة الناس والاستمرار، لا لزيادة التعقيد.',
  },
];

export default function HomePage() {
  return (
    <>
      <header className="site-header site-header--premium">
        <div className="shell site-header__inner">
          <Link href="/" aria-label="الصفحة الرئيسية للسعد">
            <SaadMark priority />
          </Link>
          <nav className="site-nav site-nav--premium" aria-label="التنقل الرئيسي">
            <a href="#features">أقسام السعد</a>
            <Link href="/about">عن السعد</Link>
            <Link href="/privacy">الخصوصية</Link>
            <SaadThemeToggle compact />
            <Link href="/login">تسجيل الدخول</Link>
            <Link className="button button--primary" href="/register">
              ابدأ بالسعد
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content">
        <section className="home-premium">
          <div className="shell">
            <div className="home-hero">
              <div className="home-hero__copy">
                <span className="home-hero__kicker">وقف السعد الرقمي</span>
                <h1>
                  عبادةٌ أقرب، وصحبةٌ أنفع، <span>وأثرٌ يبقى</span>
                </h1>
                <p className="home-hero__lead">
                  السعد يجمع القرآن والصلاة والذكر والدعاء والمجالس وخدمة المجتمع في تجربة
                  عربية واحدة، خفيفة وهادئة ومبنية لتخدم يوم المسلم من أول لحظة.
                </p>
                <div className="home-hero__actions">
                  <Link className="button button--primary" href="/register">
                    إنشاء حساب السعد
                  </Link>
                  <Link className="button button--saad-gold" href="/login">
                    لدي حساب
                  </Link>
                </div>
                <div className="home-hero__microcopy" aria-label="مزايا البداية">
                  <span>دخول آمن</span>
                  <span>واجهة عربية كاملة</span>
                  <span>مصمّم للآيفون والويب</span>
                </div>
              </div>

              <div className="home-hero__visual" aria-label="هوية السعد المعتمدة">
                <div className="home-logo-stage">
                  <SaadMark priority />
                  <div className="home-logo-stage__note">
                    <span>الهوية الرسمية المعتمدة</span>
                    <span>✦ بصمة السعد</span>
                  </div>
                </div>

                <div className="home-float-card home-float-card--top">
                  <SaadIcon name="quran" size={24} />
                  <div>
                    <strong>وردك يبدأ من هنا</strong>
                    <small>قرآن • ذكر • متابعة هادئة</small>
                  </div>
                </div>

                <div className="home-float-card home-float-card--bottom">
                  <SaadIcon name="mihrab" size={24} />
                  <div>
                    <strong>محراب السعد</strong>
                    <small>صلاتك ويومك في مكان واحد</small>
                  </div>
                </div>
              </div>
            </div>

            <div className="home-trust">
              {trustItems.map((item) => (
                <article className="home-trust__item" key={item.title}>
                  <span className="home-trust__icon">
                    <SaadIcon name={item.icon} size={23} />
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="home-sections" id="features">
          <div className="shell">
            <div className="home-section-heading">
              <div>
                <span className="eyebrow">الإطلاق الأول</span>
                <h2>مساحات السعد الأساسية</h2>
              </div>
              <p>
                كل قسم له هوية واحدة وأزرار وأيقونات موحّدة، مع تركيز واضح على السرعة
                والخصوصية والتجربة اليومية بدل ازدحام الشاشة.
              </p>
            </div>

            <div className="home-feature-grid">
              {features.map((feature, index) => (
                <article className="home-feature-card" key={feature.title}>
                  <div className="home-feature-card__top">
                    <span className="home-feature-card__icon">
                      <SaadIcon name={feature.icon} size={24} />
                    </span>
                    <span className="home-feature-card__index">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                  <Link className="home-feature-card__link" href="/login">
                    دخول القسم
                    <span aria-hidden="true">←</span>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="home-final-cta">
          <div className="shell home-final-cta__card">
            <div>
              <h2>ابدأ بالسعد بهدوء</h2>
              <p>
                بعد إنشاء الحساب تبدأ من قاعة النور بخطوات قصيرة وواضحة: ورد، ذكر، مجلس مناسب،
                ومحرابك اليومي من دون قوائم مربكة.
              </p>
            </div>
            <div className="home-final-cta__actions">
              <Link className="button button--saad-gold" href="/register">
                إنشاء حساب
              </Link>
              <Link className="button button--ghost" href="/about">
                تعرف على رسالة السعد
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="shell footer__launch">
          <span>السعد — وقف رقمي وأثرٌ باقٍ</span>
          <nav aria-label="روابط معلومات السعد">
            <Link href="/about">عن السعد</Link>
            <Link href="/privacy">الخصوصية</Link>
            <Link href="/login">تسجيل الدخول</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
