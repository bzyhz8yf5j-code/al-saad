import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ConnectivityStatus } from '@/components/system/connectivity-status';
import './globals.css';
import './prayer.css';
import './premium-design.css';
import './premium-auth.css';
import './premium-web-batch.css';
import './saad-theme.css';
import './design-batch-two.css';
import './design-mega-batch-three.css';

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

const themeBootstrap = `(function(){try{var k='al-saad-theme';var m=localStorage.getItem(k)||'system';if(m!=='system'&&m!=='light'&&m!=='dark')m='system';var r=m==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):m;var d=document.documentElement;d.dataset.saadTheme=r;d.dataset.saadThemeMode=m;d.style.colorScheme=r;}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          انتقل إلى المحتوى
        </a>
        <ConnectivityStatus />
        {children}
      </body>
    </html>
  );
}
