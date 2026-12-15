import { Suspense } from 'react';
import { Planner } from '@/components/planner/Planner';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  '/',
  'LS build planner',
  'Free LS build planner from BuildIQ by Blackmon Creations. Cited power ranges, plus the fuel and airflow calculators.',
);

export default function HomePage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Loading planner…</p>}>
      <Planner />
    </Suspense>
  );
}
