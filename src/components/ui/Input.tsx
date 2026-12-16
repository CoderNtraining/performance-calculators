import { InputHTMLAttributes } from 'react';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`min-h-11 w-full rounded-lg border px-3 text-sm text-[var(--text-primary)] outline-none motion-safe:transition motion-reduce:transition-none placeholder:text-[var(--text-muted)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)] ${props.className ?? ''}`}
      style={{
        borderColor: 'var(--border-strong)',
        backgroundColor: 'var(--bg-surface-muted)',
      }}
    />
  );
}
