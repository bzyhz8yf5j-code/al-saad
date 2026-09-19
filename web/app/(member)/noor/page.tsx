import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';

export const metadata: Metadata = {
  title: 'قاعة النور',
};

const nextSteps: ReadonlyArray<{
  title: string;
  tag: string;
  description: string;
  href: string;
  icon: string;
}> = [
  {
    tag: 'ذكر اليوم',
    title: 'متابعة نور يومك',
    description: 'ذكر خفيف تستطيع إكماله في الوقت الذي يناسبك.',
    href: '/today',
    icon: 'wird',
  },
  {
    tag: 'محراب السعد',
    title: 'مواقيت الصلاة والتنبيه',
    description: 'اضبط مدينتك وتنبيه كل صلاة بصورة مستقلة.',
    href: '/mihrab',
    icon: 'mihrab',
  },
  {
    tag: 'قريب منك',
    title: 'مسجد أو مجلس مناسب',
    description: 'استكشف الأماكن والمجالس القريبة بعد موافقتك.',
    href: '/nearby',
    icon: 'nearby',
  },
];

export default function NoorPage() {
  return (
    <>
      <section className="noor-hero noor-hero--member">
        <div className="noor-hero__ornament" aria-hidden="true">
          ✦
        </div>
        <div className="noor-hero__copy">
          <span className="eyebrow">قاعة النور</span>
          <h1>أهلاً بك في قاعة النور</h1>
          <p>
            هذه بداية قصيرة بعد إنشاء الحساب. ابدأ بخطوة واحدة، وبعدها انتقل إلى
            الرئيسية؛ كل خدمة تبقى في مكانها الواضح.
          </p>
          <div className="noor-hero__actions">
            <Link className="button button--gold" href="/wird">
              <SaadIcon name="quran" size={20} />
              ابدأ ورد اليوم
            </Link>
            <Link className="noor-hero__all-sections" href="/dashboard">
              الدخول إلى الرئيسية
              <SaadIcon name="dashboard" size={18} />
            </Link>
          </div>
        </div>
      </section>

      <section className="noor-options" aria-labelledby="noor-options-title">
        <header className="noor-options__heading">
          <div>
            <span>خطوات اختيارية</span>
            <h2 id="noor-options-title">بعد الورد، اختر ما يناسب يومك</h2>
          </div>
          <p>لا توجد خطوات إجبارية؛ ارجع لأي قسم في الوقت الذي يناسبك.</p>
        </header>

        <div className="noor-options__grid">
          {nextSteps.map((step) => (
            <Link
              className="noor-option"
              href={step.href as Route}
              key={step.title}
            >
              <span className="noor-option__icon" aria-hidden="true">
                <SaadIcon name={step.icon} size={23} />
              </span>
              <span className="noor-option__copy">
                <small>{step.tag}</small>
                <strong>{step.title}</strong>
                <span>{step.description}</span>
              </span>
              <span className="noor-option__arrow" aria-hidden="true">
                ←
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
