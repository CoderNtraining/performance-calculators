import type { Metadata } from 'next';
import { brandingConfig } from '@/config/branding';

/** Canonical and Open Graph tags for one path on the consumer domain. */
export function pageMetadata(path: string, title: string, description: string): Metadata {
  const withSlash = path.endsWith('/') ? path : `${path}/`;
  return {
    title,
    description,
    alternates: { canonical: withSlash },
    openGraph: {
      title,
      description,
      url: withSlash,
      siteName: brandingConfig.productBrandName,
      type: 'website',
    },
  };
}
