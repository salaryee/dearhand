import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/dearhand';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-12-30T00:00:00+09:00');

  return [
    {
      url: `${SITE.url}/`,
      lastModified,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${SITE.url}/play`,
      lastModified,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE.url}/match`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: `${SITE.url}/lounge`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.4,
    },
    {
      url: `${SITE.url}/privacy`,
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];
}
