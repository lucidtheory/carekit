import React from 'react';
import { Select, Badge } from '@ds';

export const SEVERITIES = ['routine', 'soon', 'urgent'] as const;
export type Severity = (typeof SEVERITIES)[number];

const SEVERITY_OPTIONS: { value: Severity; label: string }[] = [
  { value: 'routine', label: 'Routine' },
  { value: 'soon', label: 'Soon' },
  { value: 'urgent', label: 'Urgent' },
];

function isSeverity(candidate: string): candidate is Severity {
  return (SEVERITIES as readonly string[]).includes(candidate);
}

export interface TriageSeverityPickerProps {
  value: Severity;
  onChange: (next: Severity) => void;
  label?: string;
}

export function TriageSeverityPicker({ value, onChange, label = 'Triage severity' }: TriageSeverityPickerProps): React.ReactElement {
  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>): void => {
    const next = event.target.value;
    if (isSeverity(next)) {
      onChange(next);
    }
  };

  return (
    <div>
      <Select label={label} options={SEVERITY_OPTIONS} value={value} onChange={handleChange} />
      <span role='status'>{value === 'urgent' ? <Badge tone='warning'>Urgent</Badge> : null}</span>
    </div>
  );
}
