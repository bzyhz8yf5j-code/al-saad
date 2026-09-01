import type { MetadataRoute } from 'next';
import { AL_SAAD_SITE_DESCRIPTION } from '@/lib/public-site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'السعد — وقف رقمي وأثرٌ باقٍ',
    short_name: 'السعد',
    description: AL_SAAD_SITE_DESCRIPTION,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#071c18',
    theme_color: '#0b3d2e',
    lang: 'ar',
    dir: 'rtl',
    icons: [
      {
        src: '/brand/al-saad-approved-logo.png',
        sizes: 'any',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
