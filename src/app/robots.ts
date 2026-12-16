import type { MetadataRoute } from 'next';
import { brandingConfig } from '@/config/branding';
import { shops } from '@/config/shops';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: shops.flatMap((shop) => [`/shop/${shop.slug}/embed/`, `/shop/${shop.slug}/contacts/`]),
    },
    sitemap: `${brandingConfig.canonicalBase}/sitemap.xml`,
  };
}
