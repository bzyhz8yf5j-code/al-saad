import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';

export const metadata: Metadata = {
  title: 'قاعة النور',
};

const firstSteps: ReadonlyArray<{
  title: string;
  tag: string;
  description: string;
  action: string;
  href: string;
  icon: string;
  featured?: boolean;
}> = [
  {
    tag: 'وردك الأول',
    title: 'ابدأ بصفحة واحدة',
    description:
      'سيظهر هنا أول ورد قرآني مقترح بعد اعتماد مصدر النص القرآني الموثق وبصمات التحقق.',
    action: 'ابدأ القراءة',
    href: '/quran',
    icon: 'quran',
    featured: true,
  },
  {
    tag: 'ذكر اليوم',
    title: 'سبحان الله وبحمده',
    description: 'مساحة ذكر خفيفة تساعدك على بدء يومك بخطوة بسيطة غير معقدة.',
    action: 'متابعة يومك',
    href: '/today',
    icon: 'wird',
  },
  {
    tag: 'محراب السعد',
    title: 'فعّل منبّه الصلاة',
    description:
      'اختر مدينتك أو اسمح بالموقع، ثم اضبط تنبيه كل صلاة بصورة مستقلة.',
    action: 'فتح المحراب',
    href: '/mihrab',
    icon: 'mihrab',
  },
  {
    tag: 'قريب منك',
    title: 'مسجد أو مجلس مناسب',
    description:
      'ستظهر الاقتراحات القريبة بعد موافقتك، مع بقاء اختيار المدينة اليدوي متاحاً.',
    action: 'استكشف القريب',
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
        <div>
          <span className="eyebrow">قاعة النور</span>
          <h1>أربع خطوات لبداية هادئة</h1>
          <p>
            صممنا هذه البداية لتوصلك إلى أول فائدة في أقل من دقيقة، من دون
            ازدحام أو خيارات مربكة.
          </p>
        </div>
        <Link className="button button--gold" href="/dashboard">
          <SaadIcon name="dashboard" size={20} />
          استكشف كل الأقسام
        </Link>
      </section>

      <section className="noor-grid" aria-label="اقتراحات البداية">
        {firstSteps.map((step, index) => (
          <article
            className={
              step.featured ? 'noor-card noor-card--featured' : 'noor-card'
            }
            key={step.title}
          >
            <div className="noor-card__top">
              <span className="noor-card__number">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="noor-card__icon" aria-hidden="true">
                <SaadIcon name={step.icon} size={25} />
              </span>
            </div>
            <span className="noor-card__tag">{step.tag}</span>
            <h2>{step.title}</h2>
            <p>{step.description}</p>
            <Link
              className={
                step.featured
                  ? 'button button--gold'
                  : 'button button--secondary'
              }
              href={step.href as Route}
            >
              {step.action}
              <span aria-hidden="true">←</span>
            </Link>
          </article>
        ))}
      </section>
    </>
  );
}
