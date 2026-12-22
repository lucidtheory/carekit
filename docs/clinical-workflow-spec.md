# Clinical Workflow Spec — Care-team screens

Version: 1.3 — Audience: all — owner: clinical product. This spec governs how care
coordinators and nurses use the outreach and triage surfaces. UI behaviour that
contradicts this spec is a defect regardless of what the code does.

## CW-1 Outreach queue

- CW-1.1 The outreach queue is the coordinator's primary work list, ordered by due
  date ascending. Overdue items sort before items due today.
- CW-1.2 A task is OVERDUE the moment its dueAt passes with status still OPEN or
  IN_PROGRESS. Overdue state must be visible without reading the date: a danger-tone
  badge reading exactly "Overdue".
- CW-1.3 Duplicate outreach tasks for the same member, same kind, same due date must
  not appear as separate cards. The UI de-duplicates by the server-computed
  dedupeKey; if duplicates ever render, that is incident-reportable.
- CW-1.4 Each card shows: member display label, task kind, due date or overdue state,
  and the assigned coordinator. Free-text notes NEVER render on queue cards —
  they may contain PHI and are only visible inside the member chart to authorised users.
- CW-1.5 Cards are keyboard operable: the whole card is not a button; the card
  contains an explicit action control.

## CW-2 Needs-capture form

- CW-2.1 Capturing a need during outreach must be possible without leaving the queue.
- CW-2.2 Required fields validate on blur, errors are announced once, and the first
  invalid field receives focus on submit.
- CW-2.3 A submitted need is a TASK of kind FOLLOW_UP due within 48 hours.

## CW-3 Triage surface

- CW-3.1 Severity is chosen from a controlled set; free-text severity is not permitted.
- CW-3.2 Urgent items use warning tone, never danger — danger is reserved for overdue
  clinical timeframes so the signal does not dilute.

## CW-4 Safety invariants (non-negotiable)

- CW-4.1 No member-identifying information appears in page titles, browser history
  entries, or telemetry events.
- CW-4.2 Every destructive or irreversible action gates behind an explicit confirmation.
- CW-4.3 Queue state must never imply an action completed when it is still in flight.
