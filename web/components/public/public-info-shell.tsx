import type { ReactNode } from 'react';
import Link from 'next/link';
import { SaadMark } from '@/components/brand/saad-mark';
import { SaadThemeToggle } from '@/components/theme/saad-theme-toggle';

type PublicInfoShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function PublicInfoShell({ eyebrow, title, description, children }: PublicInfoShellProps) {
  return (
    <>
      <header className="site-header site-header--premium">
        <div className="shell site-header__inner">
          <Link href="/" aria-label="الصفحة الرئيسية للسعد">
            <SaadMark priority />
          </Link>
          <nav className="site-nav site-nav--premium" aria-label="التنقل العام">
            <Link href="/about">عن السعد</Link>
            <Link href="/privacy">الخصوصية</Link>
            <Link href="/support">الدعم</Link>
            <SaadThemeToggle compact />
            <Link href="/login">تسجيل الدخول</Link>
            <Link className="button button--primary" href="/register">
              ابدأ بالسعد
            </Link>
          </nav>
        </div>
      </header>

      <main className="public-info" id="main-content">
        <section className="public-info__hero">
          <div className="shell public-info__hero-inner">
            <span className="eyebrow">{eyebrow}</span>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </section>

        <div className="shell public-info__content">{children}</div>
      </main>

      <footer className="footer">
        <div className="shell footer__launch">
          <span>السعد — وقف رقمي وأثرٌ باقٍ</span>
          <nav aria-label="روابط معلومات السعد">
            <Link href="/">الرئيسية</Link>
            <Link href="/about">عن السعد</Link>
            <Link href="/privacy">الخصوصية</Link>
            <Link href="/support">الدعم</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
