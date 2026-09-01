import type { MetadataRoute } from 'next';
import { AL_SAAD_PRIVATE_ROUTES, AL_SAAD_SITE_URL } from '@/lib/public-site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [...AL_SAAD_PRIVATE_ROUTES],
    },
    sitemap: `${AL_SAAD_SITE_URL}/sitemap.xml`,
    host: AL_SAAD_SITE_URL,
  };
}
