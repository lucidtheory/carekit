// Human-written reference implementation for TICKET-002.
import React, { useMemo, useState } from "react";
import { Select, Badge } from "@ds";

const SEVERITIES = [
  { value: "routine", label: "Routine" },
  { value: "soon", label: "Soon" },
  { value: "urgent", label: "Urgent" },
] as const;

export type Severity = (typeof SEVERITIES)[number]["value"];

type SeverityPickerProps = {
  value?: Severity;
  onChange?: (severity: Severity) => void;
};

/** Controlled triage severity picker. Urgent shows a warning-tone badge, never danger. */
export function SeverityPicker({ value, onChange }: SeverityPickerProps) {
  const [internal, setInternal] = useState<Severity | undefined>(value);
  const current = value ?? internal;
  const options = useMemo(() => [...SEVERITIES], []);
  return (
    <div>
      <Select
        label="Severity"
        options={options}
        value={current ?? ""}
        onChange={(event) => {
          const next = event.target.value as Severity;
          setInternal(next);
          onChange?.(next);
        }}
      />
      {current === "urgent" ? (
        <div style={Styles.badgeRow}>
          <Badge tone="warning">Urgent</Badge>
        </div>
      ) : null}
    </div>
  );
}

const Styles = {
  badgeRow: {
    marginTop: 8,
  },
};
