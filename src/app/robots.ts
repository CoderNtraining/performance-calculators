import type { MetadataRoute } from 'next';
import { brandingConfig } from '@/config/branding';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${brandingConfig.canonicalBase}/sitemap.xml`,
  };
}
