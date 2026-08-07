import Link from 'next/link';
import type { ReactNode } from 'react';
import { SaadMark } from '@/components/brand/saad-mark';

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <main className="auth-page" id="main-content">
      <aside className="auth-aside">
        <Link href="/" aria-label="العودة إلى السعد">
          <SaadMark />
        </Link>
        <div className="auth-aside__content">
          <span className="eyebrow">بداية السعد</span>
          <h1>خطوة واحدة نحو صحبةٍ أنفع ويومٍ أهدأ</h1>
          <p className="auth-aside__text">
            حسابك يفتح لك قاعة النور، إعدادات الخصوصية، محراب السعد، والمزايا التي تُبنى
            بعناية ضمن النسخة الأولى.
          </p>
        </div>
        <p className="auth-aside__quote">
          الخصوصية أصل في السعد: لا نعرض معلوماتك الشخصية ولا موقعك إلا بالقدر الذي تختاره.
        </p>
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <header className="auth-card__heading">
            <h2>{title}</h2>
            <p>{description}</p>
          </header>
          {children}
        </div>
      </section>
    </main>
  );
}
