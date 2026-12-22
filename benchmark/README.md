# Benchmark — AI-generated vs human-written reference

## Provenance, stated plainly

- **Human references** (`human_reference/`): the honest process is mixed authorship,
  described exactly as it happened. Initial one-pass drafts were written by the
  operator's AI assistant without using the grounding pipeline, as a stand-in for a
  human baseline. The operator then made them his own: he rewrote TICKET-001
  substantially in his own style (memoized derivation, full-word naming, extracted
  Styles object, reusable types) and personally edited TICKET-002 (extracted the
  change handler, null-over-undefined state) and TICKET-003 (formatting). The fairest
  label is **human-authored with an AI-drafted starting point** — not the independent
  expert implementations the ideal benchmark would use, and this file says so rather
  than claiming otherwise. A stronger future version would use implementations
  written before the corpus existed, by an engineer blind to it.
- **AI outputs** (`src/components/`): produced by the agent pipeline in the recorded
  runs (`run-ticket-001-final`, `run-ticket-002b`, `run-ticket-003` in the audit chain),
  approved at the human gate and merged.
## What the comparison actually showed

Totals: human 29/30, AI 30/30. The honest reading is NOT "the agent beats the human":

1. **Simple tickets saturate.** TICKET-002 and TICKET-003 are small enough that both
   implementations are simply correct — the benchmark cannot discriminate there.
   Discrimination appeared only on the complex ticket.
2. **The decisive difference was grounding-driven.** The human baseline's only defect —
   identical accessible names on every card action — is precisely the class of issue
   the design-system usage rules and WCAG target speak to, and the agent's output
   avoided it because the grounded context was in front of it. Meanwhile the human
   (timeboxed, writing from memory) missed it. This is evidence for the copilot's
   premise: grounding helps most on the details humans drop under time pressure.
3. **Cost asymmetry is real.** The agent spent ~$0.10 and minutes per ticket plus a
   human gate review; the human spent one focused pass. For simple tickets the human
   path is cheaper; the copilot case rests on consistency and evidence generation,
   not raw speed.
4. **The human side is not infallible either.** The human tests had query defects
   (ambiguous text queries matching select options), and the human TICKET-001
   reference carries a latent memoization defect — the dedupe Set persists across
   renders — that its suite cannot catch because no test re-renders with changed
   props. Both are recorded as-found in results/scores.json. Reviewer vigilance
   matters in both directions.

## Files

- `rubric.md` — the scoring rubric (five dimensions, 0-2 each)
- `results/scores.json` — per-dimension scores with written evidence per number
- `results/mechanical_checks.json` — regenerated mechanical evidence (`npm run eval:benchmark`)
- `results/benchmark_report.md` — the generated comparison table
