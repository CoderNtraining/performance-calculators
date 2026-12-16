import { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

const buttonClasses: Record<ButtonVariant, string> = {
  primary:
    'border-transparent bg-[var(--brand-primary)] text-[var(--on-primary,var(--text-primary))] shadow-[0_18px_30px_rgba(37,99,235,0.22)] hover:bg-[var(--brand-primary-hover)] active:translate-y-0 active:scale-[0.99]',
  secondary:
    'border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)] focus-visible:border-[var(--border-strong)] active:translate-y-0 active:scale-[0.99]',
  ghost:
    'border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] active:translate-y-0',
};

export function Button({
  children,
  className = '',
  variant = 'secondary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode; variant?: ButtonVariant }) {
  return (
    <button
      {...props}
      className={`min-h-11 rounded-lg border px-4 py-2 font-medium motion-safe:transition motion-safe:duration-150 motion-reduce:transition-none hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${variant === 'primary' ? 'focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]' : 'focus-visible:ring-offset-0'} disabled:cursor-not-allowed disabled:border-[color:rgba(148,163,184,0.16)] disabled:bg-[color:rgba(15,23,42,0.45)] disabled:text-[var(--text-muted)] disabled:opacity-100 disabled:hover:translate-y-0 ${buttonClasses[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
