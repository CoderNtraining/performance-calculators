'use client';

import { useEffect, useState } from 'react';
import { ShopConfig, shopThemeStyle } from '@/config/shops';
import { loadAccountAdapter } from '@/lib/accounts';
import { accountsMode } from '@/lib/accounts/mode';
import { ShopContactRow } from '@/lib/accounts/types';
import { Button } from '@/components/ui/Button';

export function ShopContacts({ shop }: { shop: ShopConfig }) {
  const [rows, setRows] = useState<ShopContactRow[]>([]);
  const [csv, setCsv] = useState('');
  const mode = accountsMode();

  useEffect(() => {
    let cancel = false;
    loadAccountAdapter().then(async (accounts) => {
      const [listed, exported] = await Promise.all([
        accounts.listShopContacts(shop.slug),
        accounts.exportShopContactsCsv(shop.slug),
      ]);
      if (cancel) return;
      setRows(listed);
      setCsv(exported);
    }).catch(() => {
      if (!cancel) setRows([]);
    });
    return () => {
      cancel = true;
    };
  }, [shop.slug]);

  function download() {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${shop.slug}-mailing-list.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="shop-theme mx-auto max-w-3xl space-y-6" style={shopThemeStyle(shop)}>
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">Shop owner</p>
        <h1 className="text-3xl font-semibold tracking-tight">{shop.name} mailing list</h1>
        <p className="rounded-lg border border-[var(--border-strong)] p-3 text-sm font-medium leading-6">
          Test data. Nothing on this page was emailed. The sample row is not a real subscriber.
          {mode === 'mock' ? ' Saved opt-ins are from this browser only, and only for this shop.' : ' Supabase shows opted-in rows this account is allowed to read for this shop.'}
        </p>
      </header>
      {rows.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">No opted-in contacts for this shop.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={`${row.source}-${row.email}`} className="rounded-lg border border-[var(--border-subtle)] p-4 text-sm leading-6">
              <p className="font-medium">{row.email}</p>
              <p className="text-[var(--text-muted)]">{row.source === 'test data' ? 'Test data' : row.source} · {row.shopSlug}</p>
              <p>{row.consentText}</p>
            </li>
          ))}
        </ul>
      )}
      <Button type="button" variant="primary" onClick={download} disabled={!csv}>Download CSV</Button>
    </div>
  );
}
