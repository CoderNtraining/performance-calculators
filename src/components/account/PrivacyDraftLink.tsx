import Link from 'next/link';

/** At least 44px tall so the draft policy link is a real tap target. */
export function PrivacyDraftLink({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/privacy/"
      className={`inline-flex min-h-11 items-center underline decoration-[var(--border-strong)] underline-offset-2 ${className}`}
    >
      Privacy policy (draft)
    </Link>
  );
}
