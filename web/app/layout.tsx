import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ConnectivityStatus } from '@/components/system/connectivity-status';
import {
  AL_SAAD_SITE_DESCRIPTION,
  AL_SAAD_SITE_NAME,
  AL_SAAD_SITE_TITLE,
  AL_SAAD_SITE_URL,
} from '@/lib/public-site';
import './globals.css';
import './prayer.css';
import './premium-design.css';
import './premium-auth.css';
import './premium-web-batch.css';
import './saad-theme.css';
import './design-batch-two.css';
import './design-mega-batch-three.css';
import './launch-quality.css';
import './public-polish.css';
import './brand-navy-gold.css';

const promotionalLogo = '/brand/al-saad-promotional-lockup.webp';
const appIcon192 = '/brand/al-saad-app-icon-192.png';
const appIcon512 = '/brand/al-saad-app-icon-512.png';
const appIcon1024 = '/brand/al-saad-app-icon-1024.png';

export const metadata: Metadata = {
  metadataBase: new URL(AL_SAAD_SITE_URL),
  title: {
    default: AL_SAAD_SITE_TITLE,
    template: `%s | ${AL_SAAD_SITE_NAME}`,
  },
  description: AL_SAAD_SITE_DESCRIPTION,
  applicationName: AL_SAAD_SITE_NAME,
  alternates: {
    canonical: '/',
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: appIcon192, type: 'image/png', sizes: '192x192' },
      { url: appIcon512, type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: appIcon1024, type: 'image/png', sizes: '1024x1024' }],
  },
  openGraph: {
    type: 'website',
    locale: 'ar_IQ',
    url: '/',
    siteName: AL_SAAD_SITE_NAME,
    title: AL_SAAD_SITE_TITLE,
    description: AL_SAAD_SITE_DESCRIPTION,
    images: [{ url: promotionalLogo, alt: 'شعار السعد — خير … يبقى', width: 1200, height: 1200, type: 'image/webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: AL_SAAD_SITE_TITLE,
    description: AL_SAAD_SITE_DESCRIPTION,
    images: [promotionalLogo],
  },
  robots: {
    index: true,
    follow: true,
  },
  appleWebApp: {
    capable: true,
    title: AL_SAAD_SITE_NAME,
    statusBarStyle: 'black-translucent',
  },
  category: 'religion',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f3ea' },
    { media: '(prefers-color-scheme: dark)', color: '#06172d' },
  ],
};

const themeBootstrap = `(function(){try{var k='al-saad-theme';var m=localStorage.getItem(k)||'system';if(m!=='system'&&m!=='light'&&m!=='dark')m='system';var r=m==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):m;var d=document.documentElement;d.dataset.saadTheme=r;d.dataset.theme=r;d.dataset.saadThemeMode=m;d.style.colorScheme=r;var f=localStorage.getItem('alSaadFontSize');d.dataset.saadFontSize=f==='small'||f==='large'?f:'standard';d.classList.toggle('saad-reduce-motion',localStorage.getItem('alSaadReduceMotion')==='1');}catch(e){}})();`;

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
