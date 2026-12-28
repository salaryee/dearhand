import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/dearhand';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-12-28T00:00:00+09:00');

  return [
    {
      url: `${SITE.url}/`,
      lastModified,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${SITE.url}/lounge`,
      lastModified,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${SITE.url}/privacy`,
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];
}
