import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AccountLanding } from '@/components/account/AccountLanding';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = {
  ...pageMetadata('/account/', 'Account', 'Optional BuildIQ account sign-in.'),
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Loading account…</p>}>
      <AccountLanding />
    </Suspense>
  );
}
