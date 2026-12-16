import type { MetadataRoute } from 'next';
import { brandingConfig } from '@/config/branding';
import { shops } from '@/config/shops';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: shops.map((shop) => `/shop/${shop.slug}/embed/`),
    },
    sitemap: `${brandingConfig.canonicalBase}/sitemap.xml`,
  };
}
