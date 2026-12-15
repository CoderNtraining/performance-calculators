import './globals.css';
import type { Metadata } from 'next';
import { ReactNode } from 'react';
import { brandingConfig } from '@/config/branding';
import { EMBED_CONTENT_ID } from '@/lib/embedSnippet';

export const metadata: Metadata = {
  metadataBase: new URL(brandingConfig.canonicalBase),
  title: {
    default: `${brandingConfig.productBrandName} by Blackmon Creations`,
    template: `%s · ${brandingConfig.productBrandName}`,
  },
  description: 'LS build planner with cited power ranges, plus turbo airflow and fuel calculators.',
  openGraph: {
    type: 'website',
    siteName: brandingConfig.productBrandName,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body data-demo-view={brandingConfig.demoMode ? 'true' : 'false'}>
        <main id={EMBED_CONTENT_ID} className="mx-auto w-full min-w-0 max-w-6xl overflow-x-clip px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </body>
    </html>
  );
}
