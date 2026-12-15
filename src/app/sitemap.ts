import type { MetadataRoute } from 'next';
import { brandingConfig } from '@/config/branding';
import { questions } from '@/data/questions';
import { shops } from '@/config/shops';

export const dynamic = 'force-static';

const BASE = brandingConfig.canonicalBase;

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BASE}/` },
    { url: `${BASE}/calculators/` },
    { url: `${BASE}/questions/` },
    ...questions.map((question) => ({ url: `${BASE}/questions/${question.slug}/` })),
    ...shops.map((shop) => ({ url: `${BASE}/shop/${shop.slug}/` })),
  ];
}
