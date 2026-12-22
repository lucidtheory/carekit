// Human-written reference implementation for TICKET-002.
import React, { useState } from "react";
import { Select, Badge } from "@ds";

const SEVERITIES = [
  { value: "routine", label: "Routine" },
  { value: "soon", label: "Soon" },
  { value: "urgent", label: "Urgent" },
] as const;

export type Severity = (typeof SEVERITIES)[number]["value"];

/** Controlled triage severity picker. Urgent shows a warning-tone badge, never danger. */
export function SeverityPicker({ value, onChange }: { value?: Severity; onChange?: (s: Severity) => void }) {
  const [internal, setInternal] = useState<Severity | undefined>(value);
  const current = value ?? internal;
  return (
    <div>
      <Select
        label="Severity"
        options={[...SEVERITIES]}
        value={current ?? ""}
        onChange={(e) => {
          const v = e.target.value as Severity;
          setInternal(v);
          onChange?.(v);
        }}
      />
      {current === "urgent" ? (
        <div style={{ marginTop: 8 }}>
          <Badge tone="warning">Urgent</Badge>
        </div>
      ) : null}
    </div>
  );
}
