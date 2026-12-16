'use client';

import { useState } from 'react';
import { commitDraftNumber, isDraftAllowed } from '@/lib/numericInputs';
import { Input } from '@/components/ui/Input';

/**
 * The visible text stays whatever the person typed, including a partial "5" or "58.".
 * The stored number updates on blur. Empty commits null. Nothing here clamps to a min or max.
 */
export function DraftNumberInput({
  id,
  value,
  onCommit,
  allowDecimal = true,
  label,
}: {
  id: string;
  value: number | null;
  onCommit: (value: number | null) => void;
  allowDecimal?: boolean;
  label: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft !== null ? draft : value === null ? '' : String(value);

  return (
    <Input
      id={id}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      enterKeyHint="done"
      aria-label={label}
      value={shown}
      onFocus={() => setDraft(shown)}
      onChange={(event) => {
        const next = event.target.value;
        if (!isDraftAllowed(next, allowDecimal)) return;
        setDraft(next);
      }}
      onBlur={() => {
        if (draft === null) return;
        onCommit(commitDraftNumber(draft, allowDecimal));
        setDraft(null);
      }}
    />
  );
}
