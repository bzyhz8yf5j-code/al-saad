import Link from 'next/link';
import type { ReactNode } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { SaadMark } from '@/components/brand/saad-mark';
import { SaadThemeToggle } from '@/components/theme/saad-theme-toggle';

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
}

const authBenefits = [
  { icon: 'security', text: 'جلسة آمنة وخصوصية واضحة' },
  { icon: 'noor', text: 'بداية هادئة من قاعة النور' },
  { icon: 'quran', text: 'قرآن وذكر ومجالس في حساب واحد' },
];

export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <main className="auth-page auth-page--premium" id="main-content">
      <aside className="auth-aside">
        <Link href="/" aria-label="العودة إلى السعد">
          <SaadMark priority />
        </Link>

        <div className="auth-aside__content">
          <span className="eyebrow">بداية السعد</span>
          <h1>خطوتك الأولى إلى يومٍ أهدأ وأثرٍ أبقى</h1>
          <p className="auth-aside__text">
            حساب واحد يفتح لك قاعة النور، محراب السعد، القرآن، المجالس، ومساحات الرحمة
            والمجتمع ضمن تجربة عربية موحّدة.
          </p>

          <div className="auth-benefits" aria-label="مزايا حساب السعد">
            {authBenefits.map((item) => (
              <div className="auth-benefit" key={item.text}>
                <span>
                  <SaadIcon name={item.icon} size={19} />
                </span>
                <strong>{item.text}</strong>
              </div>
            ))}
          </div>
        </div>

        <p className="auth-aside__quote">
          معلوماتك وموقعك لا يُستخدمان إلا بالقدر الذي تختاره، ويمكنك تعديل خيارات الخصوصية
          من حسابك في أي وقت.
        </p>
      </aside>

      <section className="auth-main">
        <div className="auth-theme-control">
          <SaadThemeToggle compact />
        </div>
        <div className="auth-card">
          <header className="auth-card__heading">
            <span className="auth-card__kicker">السعد</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </header>
          {children}
          <p className="auth-switch">
            <Link href="/support">مركز المساعدة والدعم</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
