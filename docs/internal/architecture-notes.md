# INTERNAL — Engineer-only architecture notes

Version: 0.4 — Audience: engineer only. Not for care-ops staff.

These notes describe implementation internals that care coordinators should never
need: chunk storage layout in the retrieval index, the shape of the embedding cache,
test harness internals, and sandbox-branch naming conventions for the agent.

Key internal facts:
- The retrieval index persists to a JSON snapshot; chunk ids are content-addressed.
- Agent sandbox branches are named agent/<ticket-id>/<timestamp> and are force-deleted
  after PR close.
- PHI redaction runs as a pre-model-call pipeline stage, not in the model prompt.
- The audit log is hash-chained; the chain head is written to a separate manifest file.
- Internal test fixtures use synthetic member records shaped like real PHI on purpose
  so the redaction stage has realistic input. Fixture generator seed: 42.
