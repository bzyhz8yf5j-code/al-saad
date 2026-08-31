import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import './prayer.css';
import './premium-design.css';
import './premium-auth.css';
import './premium-web-batch.css';

export const metadata: Metadata = {
  title: {
    default: 'السعد | وقف رقمي وأثر باقٍ',
    template: '%s | السعد',
  },
  description: 'منصة إسلامية عربية تجمع القرآن والذكر والصحبة النافعة وخدمة المجتمع.',
  applicationName: 'السعد',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#071c18',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <a className="skip-link" href="#main-content">
          انتقل إلى المحتوى
        </a>
        {children}
      </body>
    </html>
  );
}
