# CareKit Design System — Component Prop Tables and Usage Rules

Version: 1.0 — Audience: all — these are the approved primitives for product UI.

## Button

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| variant | "primary" \| "secondary" \| "danger" | "secondary" | primary = main forward action, one per view; danger = destructive only |
| children | ReactNode | — | visible label, becomes the accessible name |
| ...rest | ButtonHTMLAttributes | — | onClick, disabled, type all pass through |

Usage rules:
- Never use a raw `<button>` element in product code. Lint will flag it.
- Exactly one primary variant per view. Danger actions never pre-focus.
- Disabled buttons must have an accompanying explanation visible nearby.

## Badge

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| tone | "neutral" \| "warning" \| "danger" \| "success" | "neutral" | semantic, not decorative |
| children | ReactNode | — | short status text, 1-2 words |

Usage rules:
- danger tone is reserved for overdue and urgent clinical states.
- warning tone for attention-needed states that are not yet urgent.
- Never use colour alone: the badge text must carry the meaning ("Overdue", not a red dot).

## Card

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| as | "div" \| "article" | "div" | use "article" for items in a queue/list |
| ariaLabel | string | — | required when the card itself is the list item landmark |
| children | ReactNode | — | card content |

Usage rules:
- Queue items render as `as="article"` inside a `<ul>`/`<ol>` list structure.
- Do not nest Cards.

## Modal

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| open | boolean | — | controlled |
| title | string | — | becomes the dialog accessible name |
| onClose | () => void | — | called on Escape |
| children | ReactNode | — | dialog body |

Usage rules:
- Focus management is built in: trap, Escape, restore. Do not reimplement.
- Destructive confirmations must open with focus on the non-destructive control.

## TextInput

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| label | string | — | always visible, programmatically associated |
| error | string | undefined | wires aria-invalid + role=alert when present |
| ...rest | InputHTMLAttributes | — | value, onChange, placeholder, required |

Usage rules:
- Every input has a visible label. Placeholder is never a label substitute.
- Errors announce once via role=alert; do not re-announce on every keystroke.

## Select

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| label | string | — | visible label |
| options | {value, label}[] | — | option list |
| ...rest | SelectHTMLAttributes | — | value, onChange |

Usage rules:
- Native select over custom dropdowns — keyboard and screen reader behaviour is free.
- For triage severity and task-type pickers, use Select, not radio groups, when >3 options.
