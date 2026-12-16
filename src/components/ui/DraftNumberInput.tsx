'use client';

import { useState } from 'react';
import { commitDraftNumber, invalidNumberMessage } from '@/lib/numericInputs';
import { Input } from '@/components/ui/Input';

/**
 * Shows exactly the characters the person typed. On blur, a plain number is stored.
 * Anything else stays on screen, is marked invalid, and is not sent to the math.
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
}: {
  id: string;
  value: number | null;
  onCommit: (value: number | null) => void;
  allowDecimal?: boolean;
  label: string;
  invalid?: boolean;
  placeholder?: string;
  blankUses?: string;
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
  const isInvalid = invalidText !== null || invalid;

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
        aria-describedby={invalidText ? messageId : undefined}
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
      {invalidText !== null && blankUses && (
        <p id={messageId} className="text-xs leading-5 text-[var(--warning)]" role="alert">
          {invalidNumberMessage(invalidText, blankUses)}
        </p>
      )}
    </div>
  );
}
