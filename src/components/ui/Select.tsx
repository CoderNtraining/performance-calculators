import { SelectHTMLAttributes } from 'react';

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`min-h-11 w-full rounded-lg border px-3 text-sm text-[var(--text-primary)] outline-none motion-safe:transition motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)] ${props.className ?? ''}`}
      style={{
        borderColor: 'var(--border-strong)',
        backgroundColor: 'var(--bg-surface-muted)',
      }}
    />
  );
}
