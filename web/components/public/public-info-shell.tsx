import type { ReactNode } from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/public-header';

type PublicInfoShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function PublicInfoShell({ eyebrow, title, description, children }: PublicInfoShellProps) {
  return (
    <>
      <PublicHeader />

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
