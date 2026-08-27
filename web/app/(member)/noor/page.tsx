import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'قاعة النور',
};

const cardActionStyle = {
  marginTop: 18,
} as const;

export default function NoorPage() {
  return (
    <>
      <section className="noor-hero">
        <span className="eyebrow">قاعة النور</span>
        <h1>بدايتك الهادئة في السعد</h1>
        <p>
          جهزنا لك أربع خطوات قصيرة، وسترتبط بالمحتوى الفعلي تباعاً عند اكتمال مراحل
          القرآن والمواقيت والمجموعات والمساجد.
        </p>
        <Link
          className="button button--primary"
          href="/dashboard"
          style={cardActionStyle}
        >
          استكشف أقسام السعد
        </Link>
      </section>

      <section className="noor-grid" aria-label="اقتراحات البداية">
        <article className="noor-card noor-card--featured">
          <span className="status-chip">وردك الأول</span>
          <h2>ابدأ بصفحة واحدة</h2>
          <p>
            سيظهر هنا أول ورد قرآني مقترح بعد اعتماد مصدر النص القرآني الموثق
            وبصمات التحقق.
          </p>
          <Link
            className="button button--secondary"
            href="/dashboard"
            style={cardActionStyle}
          >
            فتح الرئيسية
          </Link>
        </article>

        <article className="noor-card">
          <span className="status-chip">ذكر اليوم</span>
          <h2>سبحان الله وبحمده</h2>
          <p>مساحة ذكر خفيفة تساعدك على بدء يومك بخطوة بسيطة غير معقدة.</p>
          <Link
            className="button button--secondary"
            href="/dashboard"
            style={cardActionStyle}
          >
            متابعة يومك
          </Link>
        </article>

        <article className="noor-card">
          <span className="status-chip">محراب السعد</span>
          <h2>فعّل منبّه الصلاة</h2>
          <p>
            ستختار مدينتك أو تسمح بالموقع، ثم تضبط تنبيه كل صلاة بصورة مستقلة
            ضمن النسخة الأولى.
          </p>
          <Link
            className="button button--secondary"
            href="/mihrab"
            style={cardActionStyle}
          >
            فتح المحراب
          </Link>
        </article>

        <article className="noor-card">
          <span className="status-chip">قريب منك</span>
          <h2>مسجد أو مجموعة مناسبة</h2>
          <p>
            ستظهر الاقتراحات القريبة فقط بعد موافقتك، مع بقاء خيار المدينة
            اليدوي متاحاً دائماً.
          </p>
          <Link
            className="button button--secondary"
            href="/settings"
            style={cardActionStyle}
          >
            إعداد الموقع والخصوصية
          </Link>
        </article>
      </section>
    </>
  );
}
