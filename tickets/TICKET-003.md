# TICKET-003 — Empty-queue state for outreach list

Type: frontend component — Risk tier: cosmetic-plus — Persona: engineer

## Story

As a care coordinator with a clear queue, I need a calm empty state that confirms
I am done rather than wondering whether the list failed to load.

## Acceptance criteria

- AC1. Given zero tasks, the empty state renders a success-tone badge reading "Caught up".
- AC2. The empty state includes a short explanatory line and no interactive elements.
- AC3. The empty state is inside the same list region semantics as a populated queue.

## Non-functional

- Reuse Card and Badge. WCAG 2.2 AA.
