# Design Tokens — colour, spacing, type

Version: 1.0 — Audience: all

Colour tokens and their semantic roles:
- color.primary #00589c — forward actions, links
- color.danger #b3261e with dangerSurface #fdecea — destructive actions, overdue states
- color.warning #8a5300 with warningSurface #fff4e0 — attention states
- color.success #1d6b3c with successSurface #e7f4ec — completed states
- color.ink #1a2733 / inkMuted #4d6172 — primary and secondary text
- color.border #c8d2dc — card and input borders
- color.focus #2e6da4 — focus indication

Rules:
- No hex literals in product code. Colour only via tokens.
- Text on coloured surfaces must meet WCAG AA contrast (4.5:1). The token pairs
  above are pre-approved: danger ink on dangerSurface, warning ink on warningSurface,
  success ink on successSurface all pass AA.
- Spacing scale: xs 4, sm 8, md 16, lg 24, xl 32 — no arbitrary pixel values.
