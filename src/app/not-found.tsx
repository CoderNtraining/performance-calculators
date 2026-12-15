import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="rounded-xl border p-8 text-center" style={{ borderColor: 'var(--border-strong)' }}>
        <h1 className="text-3xl font-bold">Page not found</h1>
        <p className="mt-4 text-sm text-[var(--text-secondary)]">That URL is not on BuildIQ.</p>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold underline">Back to the planner</Link>
      </div>
    </div>
  );
}
