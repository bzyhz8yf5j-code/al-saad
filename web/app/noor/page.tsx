import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SaadMark } from '@/components/brand/saad-mark';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { currentMember } from '@/lib/auth-proxy';

export const metadata: Metadata = {
  title: 'قاعة النور',
};

export const dynamic = 'force-dynamic';

export default async function NoorPage() {
  const member = await currentMember();
  if (!member) redirect('/login');

  const name =
    member.profile?.displayName ??
    member.profile?.fullName ??
    member.email?.split('@')[0] ??
    'عضو السعد';

  return (
    <main className="noor-page" id="main-content">
      <header className="noor-header">
        <div className="shell noor-header__inner">
          <SaadMark />
          <SignOutButton />
        </div>
      </header>

      <section className="shell noor-hero">
        <span className="eyebrow">قاعة النور</span>
        <h1>أهلاً بك، {name}</h1>
        <p>
          هذه بدايتك الهادئة في السعد. جهزنا لك أربع خطوات قصيرة، وسترتبط بالمحتوى الفعلي
          تباعاً عند اكتمال مراحل القرآن والمواقيت والمجموعات والمساجد.
        </p>
      </section>

      <section className="shell noor-grid" aria-label="اقتراحات البداية">
        <article className="noor-card noor-card--featured">
          <span className="noor-card__tag">وردك الأول</span>
          <h2>ابدأ بصفحة واحدة</h2>
          <p>
            سيظهر هنا أول ورد قرآني مقترح بعد اعتماد مصدر النص القرآني الموثق وبصمات التحقق.
          </p>
        </article>

        <article className="noor-card">
          <span className="noor-card__tag">ذكر اليوم</span>
          <h2>سبحان الله وبحمده</h2>
          <p>مساحة ذكر خفيفة تساعدك على بدء يومك بخطوة بسيطة غير معقدة.</p>
        </article>

        <article className="noor-card">
          <span className="noor-card__tag">محراب السعد</span>
          <h2>فعّل منبّه الصلاة</h2>
          <p>
            ستختار مدينتك أو تسمح بالموقع، ثم تضبط تنبيه كل صلاة بصورة مستقلة ضمن النسخة الأولى.
          </p>
        </article>

        <article className="noor-card">
          <span className="noor-card__tag">قريب منك</span>
          <h2>مسجد أو مجموعة مناسبة</h2>
          <p>
            ستظهر الاقتراحات القريبة فقط بعد موافقتك، مع بقاء خيار المدينة اليدوي متاحاً دائماً.
          </p>
        </article>
      </section>
    </main>
  );
}
