import { ReactNode } from 'react';

export function Disclosure({
  id,
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  summary: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const panelId = `${id}-panel`;
  const buttonId = `${id}-button`;
  return (
    <div id={id} className="scroll-mt-36 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-soft)]">
      <h2 className="text-base font-semibold">
        <button
          id={buttonId}
          type="button"
          className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left motion-safe:transition-colors motion-reduce:transition-none"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className={`h-5 w-5 shrink-0 motion-safe:transition-transform motion-reduce:transition-none ${open ? 'rotate-90' : ''}`}
          >
            <path d="M7 4.5 13 10 7 15.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="min-w-0 flex-1">
            <span className="block">{title}</span>
            {!open && (
              <span className="mt-1 block truncate text-sm font-normal text-[var(--text-muted)]">{summary}</span>
            )}
          </span>
        </button>
      </h2>
      <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!open} className="px-4 pb-4">
        {open ? children : null}
      </div>
    </div>
  );
}
