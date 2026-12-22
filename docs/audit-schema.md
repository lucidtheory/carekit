# Audit log schema — field mapping against the required evidence set

The audit log (`audit/audit_log.jsonl`) is append-only and hash-chained: every entry
carries `ts`, `run_id`, `event`, `payload`, `prev_sha256`, `sha256`. Verify with
`node agent/replay.mjs --verify` (also runs in CI on every push). Corrections are
new events, never edits — the chain preserves what actually happened, including
the schema's own evolution.

## Required fields and where they live

| Required field | Where it is recorded |
|----------------|----------------------|
| timestamp | `ts` on every entry (ISO-8601) |
| prompt | `model_call` events, schema v2: full `system_prompt` + `user_prompt` + `prompt_sha256` |
| retrieved sources with versions | `retrieval_query` hits carry `chunk_id`, `version`, `audience`, `content_sha256`; `rerank_result` records the selected grounding set |
| model used | `model_call.model` per stage (rerank/codegen/pr_summary) — the routing rule made visible per call |
| tool calls | one event per tool action: `sandbox_write`, `test_run`, `a11y_run`, `pr_drafted`, `merge_proposed`, `merge_executed`; spans duplicated to `audit/observability.jsonl` |
| human approver | `human_decision.approver` — the named operator who typed approval at the gate; rejections recorded identically with `approved: false` |
| outcome | `run_complete` / `run_rejected` / `run_failed` / `run_aborted` with cost totals |

## Honest schema-evolution note (this is what append-only means)

The earliest runs (`run-ticket-001` through `run-ticket-003`, schema v1) record
chunk_ids without inline `version` and do not inline prompts. Rather than rewriting
history — which would defeat the point of a tamper-evident log — the defect is
disclosed here and was fixed forward:

- **Versions for v1 runs remain recoverable**: chunks are content-addressed and the
  index (`corpus/index.json`, committed) maps every chunk_id to its version and
  content digest; git pins the index state at the time of each run.
- **Prompts for v1 runs are not recoverable** and that is acknowledged as the schema
  defect it is. Prompts were logged in full starting with schema v2, first demonstrated
  in `run-ticket-003-v2` — compare the two runs of the same ticket in the chain.

## Bonus finding from the schema-v2 demonstration run

`run-ticket-003-v2` re-ran TICKET-003 end to end and revealed a real pipeline
limitation, preserved in the tree on purpose: the agent named its component
`OutreachEmptyState` where the first run had produced `OutreachQueueEmpty`, so the
merge created a **parallel duplicate instead of updating the existing component**.
The two implementations are functionally equivalent (both pass, both axe-clean) —
but the pipeline has no update semantics: it does not check whether the ticket's
component already exists before generating. In a production copilot this is the
kind of drift the human gate exists to catch, and a correct implementation would
detect the existing component and either update it in place or refuse. Both
implementations remain in the tree as the evidence of the finding; the duplicate
would be removed in a real cleanup pass.
- Recording full prompts is safe in this repository **only because the redaction
  stage guarantees PHI-shaped content never reaches a prompt**. In a deployment with
  real sensitive data, the correct design is `prompt_sha256` plus a controlled-store
  reference — the log carries references, not payloads, and access to the payload
  store is itself audited.

## Verifying a run end to end

```
node agent/replay.mjs --run-id run-ticket-001-final   # human-readable replay
node agent/replay.mjs --verify                        # chain integrity
```

The negative cases are in the chain deliberately: `run-ticket-001` (schema rejection
by the API — pipeline failure telemetry), `run-ticket-001b` (rejected at the human
gate), `run-ticket-002` (operator abort, honestly recorded). A log that only shows
successes is a log nobody should trust.
