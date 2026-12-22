import React from "react";
import { tokens } from "../tokens";

export type CardProps = {
  children: React.ReactNode;
  /** Render as an interactive list item button-row when provided. */
  as?: "div" | "article";
  ariaLabel?: string;
};

/** Surface container for queue items, forms, and panels. */
export function Card({ children, as = "div", ariaLabel }: CardProps) {
  const Tag = as as "div";
  return (
    <Tag
      aria-label={ariaLabel}
      style={{
        background: tokens.color.surface,
        border: `1px solid ${tokens.color.border}`,
        borderRadius: tokens.radius.md,
        padding: tokens.space.md,
        fontFamily: tokens.font.family,
        color: tokens.color.ink,
      }}
    >
      {children}
    </Tag>
  );
}
