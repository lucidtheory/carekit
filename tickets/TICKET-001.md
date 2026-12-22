# TICKET-001 — De-duplicated outreach task card with overdue state

Type: frontend component — Risk tier: standard — Persona: engineer

## Story

As a care coordinator, I need outreach tasks in my queue to appear once per
member/kind/due-date even when duplicate records exist, and to see overdue items
clearly, so that I do not miss time-sensitive member outreach or waste effort on
duplicates.

## Acceptance criteria

- AC1. Given a list of tasks, when two or more share the same dedupeKey, then the
  card list renders exactly one card per dedupeKey.
- AC2. Given a task whose dueAt is in the past with status OPEN or IN_PROGRESS,
  when the card renders, then a danger-tone badge reading exactly "Overdue" is visible.
- AC3. Given a task not yet due, when the card renders, then no "Overdue" badge appears
  and the due date is shown instead.
- AC4. Given any task card, then it shows the member display label, the task kind,
  and an explicit action control — and never renders the free-text notes field.
- AC5. Given keyboard-only operation, then every card action is reachable and
  operable by keyboard, and the list uses list semantics.

## Non-functional

- Reuse design-system primitives (Card, Badge, Button). No hex colour literals.
- Component render must be pure/deterministic given a reference-time argument.
- Target WCAG 2.2 AA.

## Grounding hints

Clinical workflow spec CW-1 (all), API contract Task type, design-system usage rules.
