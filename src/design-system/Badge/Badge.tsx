import React from "react";
import { tokens } from "../tokens";

export type BadgeProps = {
  tone?: "neutral" | "warning" | "danger" | "success";
  children: React.ReactNode;
};

/** Status badge. Tones carry meaning: danger = overdue/urgent, warning = attention, success = done. */
export function Badge({ tone = "neutral", children }: BadgeProps) {
  const palette = {
    neutral: { bg: tokens.color.surfaceSubtle, ink: tokens.color.inkMuted },
    warning: { bg: tokens.color.warningSurface, ink: tokens.color.warning },
    danger: { bg: tokens.color.dangerSurface, ink: tokens.color.danger },
    success: { bg: tokens.color.successSurface, ink: tokens.color.success },
  }[tone];
  return (
    <span
      style={{
        display: "inline-block",
        background: palette.bg,
        color: palette.ink,
        borderRadius: tokens.radius.sm,
        padding: `2px ${tokens.space.sm}px`,
        fontFamily: tokens.font.family,
        fontSize: tokens.font.sizeSm,
        fontWeight: 600,
      }}
    >
      {children}
    </span>
  );
}
