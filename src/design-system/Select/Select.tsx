import React, { useId } from "react";
import { tokens } from "../tokens";

export type SelectProps = {
  label: string;
  options: { value: string; label: string }[];
} & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "id">;

/** Labelled native select. Native over custom — keyboard and SR behaviour come free. */
export function Select({ label, options, ...rest }: SelectProps) {
  const id = useId();
  return (
    <div style={{ fontFamily: tokens.font.family }}>
      <label htmlFor={id} style={{ display: "block", fontSize: tokens.font.sizeSm, color: tokens.color.ink, marginBottom: tokens.space.xs }}>
        {label}
      </label>
      <select
        id={id}
        {...rest}
        style={{ border: `1px solid ${tokens.color.border}`, borderRadius: tokens.radius.sm, padding: tokens.space.sm, fontSize: tokens.font.sizeMd, width: "100%" }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
