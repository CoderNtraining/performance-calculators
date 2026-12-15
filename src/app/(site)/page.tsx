import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Planner } from '@/components/planner/Planner';

export const metadata: Metadata = {
  title: 'LS build planner',
  description: 'Free LS build planner from BuildIQ by Blackmon Creations. Cited power ranges, plus the fuel and airflow calculators.',
};

export default function HomePage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Loading planner…</p>}>
      <Planner />
    </Suspense>
  );
}
