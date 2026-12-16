import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

export function ChoiceWithOther({
  id,
  label,
  help,
  options,
  value,
  onChange,
}: {
  id: string;
  label: string;
  help: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const known = options.includes(value);
  const [otherMode, setOtherMode] = useState(value.trim() !== '' && !known);
  const showOther = otherMode || (value.trim() !== '' && !known);
  const selectValue = value === '' && !showOther ? '' : known ? value : 'other';

  return (
    <div className="space-y-2">
      <label className="block space-y-2 text-sm" htmlFor={id}>
        <span className="font-medium text-[var(--text-secondary)]">{label}</span>
        <Select
          id={id}
          value={selectValue}
          aria-label={label}
          onChange={(event) => {
            const next = event.target.value;
            if (next === 'other') {
              setOtherMode(true);
              if (known || value === '') onChange('');
              return;
            }
            setOtherMode(false);
            onChange(next);
          }}
        >
          <option value="">Not set</option>
          {options.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
          <option value="other">Other</option>
        </Select>
      </label>
      {showOther && (
        <label className="block space-y-2 text-sm" htmlFor={`${id}-other`}>
          <span className="font-medium text-[var(--text-secondary)]">Other {label.toLowerCase()}</span>
          <Input
            id={`${id}-other`}
            value={known ? '' : value}
            aria-label={`Other ${label}`}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      )}
      <p className="text-xs leading-5 text-[var(--text-muted)]">{help}</p>
    </div>
  );
}
