import React from "react";
import { tokens } from "../tokens";

export type ButtonProps = {
  variant?: "primary" | "secondary" | "danger";
  children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

/** Design-system button. Use for every action — never raw <button> in product code. */
export function Button({ variant = "secondary", children, ...rest }: ButtonProps) {
  const palette = {
    primary: { bg: tokens.color.primary, ink: tokens.color.primaryInk, border: tokens.color.primary },
    secondary: { bg: tokens.color.surface, ink: tokens.color.primary, border: tokens.color.primary },
    danger: { bg: tokens.color.danger, ink: tokens.color.primaryInk, border: tokens.color.danger },
  }[variant];
  return (
    <button
      {...rest}
      style={{
        background: palette.bg,
        color: palette.ink,
        border: `1px solid ${palette.border}`,
        borderRadius: tokens.radius.sm,
        padding: `${tokens.space.sm}px ${tokens.space.md}px`,
        fontFamily: tokens.font.family,
        fontSize: tokens.font.sizeMd,
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}
