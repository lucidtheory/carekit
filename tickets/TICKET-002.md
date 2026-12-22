# TICKET-002 — Triage severity picker with controlled values

Type: frontend component — Risk tier: standard — Persona: engineer

## Story

As a nurse triaging member needs, I need severity selection constrained to the
controlled set so that triage data stays consistent and reportable.

## Acceptance criteria

- AC1. The picker offers exactly the controlled severity set: routine, soon, urgent.
- AC2. The control is labelled and keyboard operable.
- AC3. Selecting "urgent" displays a warning-tone badge reading "Urgent" — never danger tone.
- AC4. Free-text severity entry is not possible.

## Non-functional

- Reuse Select and Badge primitives. WCAG 2.2 AA.
