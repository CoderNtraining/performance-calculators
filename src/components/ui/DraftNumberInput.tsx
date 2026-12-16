'use client';

import { useState } from 'react';
import { commitDraftNumber, invalidNumberMessage } from '@/lib/numericInputs';
import { Input } from '@/components/ui/Input';

/**
 * Shows exactly the characters the person typed. On blur, a plain number is stored.
 * Any invalid, out-of-range, zero, or negative note is a message with a stable id,
 * referenced by aria-describedby, and announced with aria-live.
 */
export function DraftNumberInput({
  id,
  value,
  onCommit,
  allowDecimal = true,
  label,
  invalid = false,
  placeholder,
  blankUses,
  note = null,
  error = false,
}: {
  id: string;
  value: number | null;
  onCommit: (value: number | null) => void;
  allowDecimal?: boolean;
  label: string;
  invalid?: boolean;
  placeholder?: string;
  blankUses?: string;
  /** Shown under the field and tied with aria-describedby. */
  note?: string | null;
  /** True when the note means the value is rejected. Advisory notes stay tied but are not aria-invalid. */
  error?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalidText, setInvalidText] = useState<string | null>(null);
  const shown = draft !== null
    ? draft
    : invalidText !== null
      ? invalidText
      : value === null
        ? ''
        : String(value);
  const messageId = `${id}-invalid`;
  const message = invalidText !== null
    ? invalidNumberMessage(invalidText, blankUses ?? 'the usual value')
    : note;
  const isInvalid = invalidText !== null || invalid || (Boolean(note) && error);

  return (
    <div className="space-y-2">
      <Input
        id={id}
        type="text"
        inputMode={allowDecimal ? 'decimal' : 'text'}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="done"
        aria-label={label}
        aria-invalid={isInvalid}
        aria-describedby={message ? messageId : undefined}
        placeholder={placeholder}
        value={shown}
        onFocus={() => setDraft(shown)}
        onChange={(event) => {
          setInvalidText(null);
          setDraft(event.target.value);
        }}
        onBlur={() => {
          const raw = draft ?? shown;
          const committed = commitDraftNumber(raw, allowDecimal);
          if (committed.status === 'invalid') {
            setInvalidText(raw);
            setDraft(null);
            onCommit(null);
            return;
          }
          setInvalidText(null);
          setDraft(null);
          onCommit(committed.status === 'empty' ? null : committed.value);
        }}
      />
      {message && (
        <p id={messageId} className="text-xs leading-5 text-[var(--warning)]" role="status" aria-live="polite">
          {message}
        </p>
      )}
    </div>
  );
}
