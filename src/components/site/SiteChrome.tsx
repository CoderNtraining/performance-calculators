import Link from 'next/link';
import { ReactNode } from 'react';
import { brandingConfig } from '@/config/branding';

const links = [
  { href: '/', label: 'Planner' },
  { href: '/calculators/', label: 'Calculators' },
  { href: '/questions/', label: 'Questions' },
];

export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Link href="/" className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
            {brandingConfig.consumerByline}
          </p>
          <p className="text-2xl font-bold tracking-tight">{brandingConfig.productBrandName}</p>
        </Link>
        <nav className="flex flex-wrap gap-2 text-sm" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full border px-3 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
      <footer className="space-y-2 border-t pt-6 text-xs leading-5 text-[var(--text-muted)]" style={{ borderColor: 'var(--border-subtle)' }}>
        <p>{brandingConfig.affiliateDisclosure}</p>
        <p>
          Power figures are either a GM rating or a cited dyno result. If a combination has no cited dyno, the planner says so.
          Fuel and airflow numbers come from the calculators on this site.
        </p>
        <p>
          <Link className="underline decoration-[var(--border-subtle)] underline-offset-2" href="/privacy/">Privacy policy (draft)</Link>
        </p>
      </footer>
    </div>
  );
}
