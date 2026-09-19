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
    background_color: '#04132f',
    theme_color: '#071b3d',
    lang: 'ar',
    dir: 'rtl',
    icons: [
      {
        src: '/brand/al-saad-app-icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/brand/al-saad-app-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/brand/al-saad-app-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
