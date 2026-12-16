import { Suspense } from 'react';
import type { Metadata } from 'next';
import { UnsubscribeLanding } from '@/components/account/UnsubscribeLanding';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = {
  ...pageMetadata('/unsubscribe/', 'Unsubscribe', 'One-click unsubscribe from a BuildIQ shop list.'),
  robots: { index: false, follow: false },
};

export default function UnsubscribePage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Loading unsubscribe…</p>}>
      <UnsubscribeLanding />
    </Suspense>
  );
}
