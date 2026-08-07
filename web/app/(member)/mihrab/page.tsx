import type { Metadata } from 'next';
import { PrayerSettingsForm } from '@/components/prayer/prayer-settings-form';

export const metadata: Metadata = { title: 'محراب السعد' };

export default function MihrabPage() {
  return (
    <>
      <section className="member-heading">
        <span className="eyebrow">محراب السعد</span>
        <h1>مواقيت ومنبّه الصلاة</h1>
        <p>
          اضبط مكانك وطريقة الحساب والتنبيه لكل صلاة. هذه أول شاشة من الميزة
          المثبتة للنسخة الأولى.
        </p>
      </section>

      <section className="mihrab-grid">
        <article className="member-card member-card--wide">
          <h2>إعدادات المنبّه</h2>
          <PrayerSettingsForm />
        </article>
        <article className="member-card">
          <h3>الصلاة القادمة</h3>
          <p>
            لن يظهر وقت هنا حتى يمر محرك الحساب باختبارات المدينة والموقع والمنطقة
            الزمنية وطريقة الحساب.
          </p>
        </article>
        <article className="member-card">
          <h3>العمل دون إنترنت</h3>
          <p>
            البوابة التالية ستخزن مواقيت عدة أيام على الجهاز وتعيد الجدولة عند السفر أو
            تغير المنطقة الزمنية.
          </p>
        </article>
      </section>
    </>
  );
}
