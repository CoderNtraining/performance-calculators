'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShopConfig, shopThemeStyle } from '@/config/shops';
import { embedSnippet } from '@/lib/embedSnippet';

/** Unlisted owner page. The customer shop page does not link here. */
export function ShopEmbedCode({ shop }: { shop: ShopConfig }) {
  const [origin, setOrigin] = useState('');
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  return (
    <div className="shop-theme mx-auto max-w-3xl space-y-6" style={shopThemeStyle(shop)} data-shop={shop.slug}>
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">Shop owner</p>
        <h1 className="text-3xl font-semibold tracking-tight">{shop.name} embed code</h1>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          Paste this on the shop website. Customers do not see this page from the planner.
        </p>
      </header>
      {origin ? (
        <pre className="overflow-x-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-xs leading-5 text-[var(--text-primary)]">
          <code>{embedSnippet(origin, shop)}</code>
        </pre>
      ) : (
        <p className="text-sm text-[var(--text-muted)]">Preparing the snippet…</p>
      )}
      <p className="text-sm">
        <Link className="underline decoration-[var(--border-strong)] underline-offset-2" href={`/shop/${shop.slug}/`}>
          Open the customer planner
        </Link>
      </p>
      <p className="text-sm">
        <Link className="underline decoration-[var(--border-strong)] underline-offset-2" href={`/shop/${shop.slug}/contacts/`}>
          Mailing list for this shop
        </Link>
      </p>
    </div>
  );
}
