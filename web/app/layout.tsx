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
    icon: [{ url: '/brand/al-saad-approved-logo.png', type: 'image/png' }],
    apple: [{ url: '/brand/al-saad-approved-logo.png', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    locale: 'ar_IQ',
    url: '/',
    siteName: AL_SAAD_SITE_NAME,
    title: AL_SAAD_SITE_TITLE,
    description: AL_SAAD_SITE_DESCRIPTION,
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'السعد — وقف رقمي وأثرٌ باقٍ',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: AL_SAAD_SITE_TITLE,
    description: AL_SAAD_SITE_DESCRIPTION,
    images: ['/opengraph-image'],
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
    { media: '(prefers-color-scheme: light)', color: '#f7f1e6' },
    { media: '(prefers-color-scheme: dark)', color: '#071c18' },
  ],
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
