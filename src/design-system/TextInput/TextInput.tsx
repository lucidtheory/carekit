import React, { useId } from "react";
import { tokens } from "../tokens";

export type TextInputProps = {
  label: string;
  error?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id">;

/** Labelled text input. Label is always programmatically associated; errors wire aria-invalid + aria-describedby. */
export function TextInput({ label, error, ...rest }: TextInputProps) {
  const id = useId();
  const errId = `${id}-error`;
  return (
    <div style={{ fontFamily: tokens.font.family }}>
      <label htmlFor={id} style={{ display: "block", fontSize: tokens.font.sizeSm, color: tokens.color.ink, marginBottom: tokens.space.xs }}>
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errId : undefined}
        {...rest}
        style={{
          border: `1px solid ${error ? tokens.color.danger : tokens.color.border}`,
          borderRadius: tokens.radius.sm,
          padding: tokens.space.sm,
          fontSize: tokens.font.sizeMd,
          width: "100%",
          boxSizing: "border-box",
        }}
      />
      {error ? (
        <p id={errId} role="alert" style={{ color: tokens.color.danger, fontSize: tokens.font.sizeSm, margin: `${tokens.space.xs}px 0 0` }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
