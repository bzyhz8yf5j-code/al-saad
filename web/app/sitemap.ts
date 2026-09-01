import type { MetadataRoute } from 'next';
import { AL_SAAD_PUBLIC_ROUTES, AL_SAAD_SITE_URL } from '@/lib/public-site';

const lastModified = new Date('2026-09-01T00:00:00+03:00');

export default function sitemap(): MetadataRoute.Sitemap {
  return AL_SAAD_PUBLIC_ROUTES.map((route, index) => ({
    url: `${AL_SAAD_SITE_URL}${route === '/' ? '' : route}`,
    lastModified,
    changeFrequency: route === '/' ? 'weekly' : 'monthly',
    priority: index === 0 ? 1 : 0.7,
  }));
}
