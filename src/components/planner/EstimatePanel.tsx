import { PowerEstimate } from '@/lib/powerEstimate';

function horsepowerText(estimate: PowerEstimate): string {
  if (!estimate.closeEnough && estimate.horsepowerMin === 0 && estimate.horsepowerMax === 0) return 'No estimate yet';
  if (estimate.horsepowerMin === estimate.horsepowerMax) return `${estimate.horsepowerMin} hp`;
  return `${estimate.horsepowerMin}–${estimate.horsepowerMax} hp`;
}

export function EstimateSummary({ estimate }: { estimate: PowerEstimate }) {
  return (
    <div data-estimate-match={estimate.matchPercent}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-lg font-semibold tracking-tight">{horsepowerText(estimate)}</p>
        <p className="text-sm font-medium">{estimate.matchPercent}% match</p>
      </div>
      <p className={`mt-2 text-xs leading-5 ${estimate.prominentDisclaimer ? 'font-medium text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}>
        {estimate.disclaimer}
      </p>
    </div>
  );
}

export function EstimateDetails({ estimate }: { estimate: PowerEstimate }) {
  const same = estimate.horsepowerMin === estimate.horsepowerMax;
  return (
    <div className="space-y-4" data-estimate-match={estimate.matchPercent}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {estimate.closeEnough ? 'Cited dyno range' : 'Rule of thumb'}
        </p>
        <p className="mt-2 text-3xl font-semibold tracking-tight">
          {same ? `${estimate.horsepowerMin} hp` : `${estimate.horsepowerMin}–${estimate.horsepowerMax} hp`}
        </p>
        <p className="mt-2 text-sm font-medium">{estimate.matchPercent}% match · needs {estimate.thresholdPercent}% to quote a dyno sheet</p>
      </div>
      <p
        className={estimate.prominentDisclaimer
          ? 'rounded-lg border border-[var(--border-strong)] p-3 text-sm font-medium leading-6'
          : 'text-xs leading-5 text-[var(--text-muted)]'}
      >
        {estimate.disclaimer}
      </p>
      <p className="text-sm leading-6 text-[var(--text-secondary)]">{estimate.measurementLabel}</p>
      <p className="text-sm leading-6 text-[var(--text-secondary)]">{estimate.note}</p>
      {estimate.torqueMin !== null && estimate.torqueMax !== null && (
        <p className="text-sm text-[var(--text-secondary)]">
          Torque in those sources: {estimate.torqueMin === estimate.torqueMax
            ? `${estimate.torqueMin} lb-ft`
            : `${estimate.torqueMin}–${estimate.torqueMax} lb-ft`}
        </p>
      )}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {estimate.closeEnough ? 'Pulls in this range' : 'Closest cited pulls, not used as the number'}
        </p>
        {estimate.references.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">No cited dyno is stored for this engine.</p>
        ) : (
          <ul className="space-y-3">
            {estimate.references.map((item) => (
              <li key={item.reference.id} className="text-sm leading-6">
                <a
                  className="font-medium underline decoration-[var(--border-strong)] underline-offset-2"
                  href={item.reference.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.reference.horsepower} hp — {item.reference.sourceTitle}
                </a>
                <span className="text-[var(--text-secondary)]"> — {Math.round(item.score * 100)}% match. {item.reference.summary}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
