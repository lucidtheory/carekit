# CareKit Copilot

An AI-native engineering assistant that ships accessible React + TypeScript components
for a care-management workspace — outreach queues, member needs-capture, task triage —
where every behaviour the agent produces is traceable to approved sources in this
repository, and nothing reaches `main` without a named human approving it at a gate.

## One-command setup

```sh
npm install && npm run setup
```

`npm run setup` builds the retrieval index (chunking + embeddings + metadata).
Embedding generation uses the OpenAI API when `OPENAI_API_KEY` is set, and falls back
to a deterministic local embedding when it is not — every evaluation and demo runs
either way, though the committed reports were produced with the OpenAI embedding.

## What you can run

| Command | What it proves |
|---------|----------------|
| `npm test` | design-system + merged component tests pass (Jest + React Testing Library) |
| `npm run typecheck` | strict TypeScript clean |
| `npm run eval:retrieval` | retrieval quality — recall@k + citation accuracy over 23 labelled pairs, writes `eval/retrieval_eval_report.md` |
| `npm run eval:models` | model routing comparison — real measured latency/cost/validity per stage, writes `eval/model_routing_report.md` (requires `ant` CLI sign-in; makes live paid model calls, ~$0.02) |
| `npm run demo:permissions` | same query, different grounded results for `engineer` vs `care-ops` — internals never reach care-ops |
| `npm run demo:redaction` | PHI-shaped fixture content redacted before model contact |
| `node agent/run.mjs tickets/TICKET-001.md` | full agent run: retrieve → rerank → codegen → sandbox tests → a11y → PR body → **halts at the human merge gate** |
| `node agent/replay.mjs --run-id run-ticket-001-final` | replay the recorded end-to-end run from the audit chain |
| `node agent/replay.mjs --verify` | verify the append-only audit chain's hash integrity (also runs in CI) |

## Repository map

- `src/design-system/` — tokens + 6 components (Badge, Button, Card, Modal, Select, TextInput)
- `docs/design-system/` — prop tables and usage rules (corpus source of truth)
- `docs/api-contract.graphql` — member/task GraphQL contract, v2.1
- `docs/clinical-workflow-spec.md` — how care teams use the screens, v1.3
- `docs/retrieval-design.md` — chunking, embeddings, metadata schema, permission model
- `docs/model-routing.md` — measured routing decision and its honest limits
- `docs/incident-runbook.md` — detection, containment, blast radius, disclosure
- `docs/audit-schema.md` — audit field mapping vs the required evidence set, honest schema-evolution notes
- `agent/tools.mjs` + `agent/tools.manifest.md` — tool scopes and approval boundaries
- `agent/run.mjs` — the pipeline; `agent/replay.mjs` — replay/verification
- `audit/` — append-only hash-chained audit log + structured observability events
- `eval/` — retrieval harness (23 labelled pairs) and model routing eval, reports committed
- `benchmark/` — AI output vs human-written reference, 3 tickets, rubric + raw scores
- `tickets/` — the three tickets used for the end-to-end run and benchmark
- `corpus/fixtures/` — synthetic PHI-shaped fixtures (see "Data" below)

## Data

All member/task data in `corpus/fixtures/` is synthetic, generated programmatically
(names invented, MRNs patterned but non-real, dates random). No real PHI exists in
this repository. The redaction stage treats the fixtures as hostile input regardless —
that is the point of the exercise.

## Cost note

Live agent runs make real paid model calls. Honest accounting: total recorded spend for
everything in this repo is **$0.74**, of which roughly half was pipeline-development waste
(a schema rejection, a test-harness defect that burned one codegen call before the harness
guard existed, and one gate-rejected run) — the waste is visible in the audit chain itself,
which is part of the point. Steady-state cost per ticket run is $0.03–0.10 depending on
component size. Evaluations and demos that don't need generation run free.
