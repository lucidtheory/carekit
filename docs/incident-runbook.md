# Incident runbook — ungrounded or unsafe agent output

Version: 1.0 — scope: the CareKit Copilot agent pipeline.

## What this incident looks like

The agent proposes or merges a change whose behaviour is not traceable to approved
sources — an invented API field, a clinical workflow violation, a fabricated citation,
or PHI-shaped content reaching a model or output. Dashboards stay green: the failure
is content, not availability.

## Detection

| Source | Signal | Where it surfaces |
|--------|--------|-------------------|
| Citation verification gate | `fabricated_citation` failure event — a cited chunk_id does not exist in the grounded set | audit/observability.jsonl severity=error |
| Zero-grounding guard | `ungrounded_run` — rerank selected zero chunks | observability, run halts |
| Verification failure | `verification_failed` — tests/axe red after retries | observability, run halts |
| Human review | reviewer at the merge gate spots behaviour not in the spec | human_decision audit event = rejected |
| Post-merge discovery | a defect class the gates missed reaches the repo | manual — triggers this runbook |

The first three are automated halts — the run stops before the human gate, so nothing
unsafe reaches even the proposal stage. That is the primary defence and it is tested
in CI (the eval harness and demos hard-fail).

## Immediate response (containment)

1. Do not hot-fix first. Preserve: the run's audit chain segment (`audit/audit_log.jsonl`
   entries sharing the run_id), the sandbox directory, the observability events.
2. If already merged: revert the merge commit. The component is additive by design,
   so revert is safe and instant. There is no production deploy in this capstone;
   in a live system this is where the feature flag flips off.
3. Verify the audit chain is intact: `node agent/replay.mjs --verify` — a broken chain
   means the evidence itself was tampered with and the incident escalates.

## Blast radius

Answer: which runs used the same faulty grounding or model configuration?

```
grep '"event":"run_start"' audit/audit_log.jsonl   # enumerate runs
node agent/replay.mjs --run-id <id>                 # inspect one run end-to-end
```

Every audit entry carries retrieved sources with versions and content digests, so the
exact corpus state that produced the output is reconstructable. If a corpus document
was the root cause (stale spec), use the content digests to find every run that cited
the affected chunk versions.

## Correction of record

- The audit log is append-only — never edit it. Corrections are new events:
  `incident_opened`, `incident_contained`, `incident_corrected` with references to the
  affected run_ids.
- If ungrounded output was merged and reverted, the incident event records the revert
  commit hash.

## Disclosure

- Internally: post the incident summary to the engineering channel same day —
  what shipped, how far it got, which gate missed it.
- Externally: if PHI-shaped content reached a model unredacted, treat as a privacy
  near-miss: record what data category, which model provider, and whether the
  provider's retention posture applies. In a real deployment this triggers the
  formal breach-assessment clock; here the redaction stage makes it a design
  exercise only.
- Never disclose partially. A vague "minor issue" note is worse than a clear
  severity statement.

## Regression test afterwards

Every incident adds a case: fabricated-citation attempts become a permanent negative
test in the eval harness; a corpus-staleness incident adds a digest-drift check.
The runbook is only discharged when the new test is in CI.

## Game day

Once per quarter, drill: plant a corpus document with a subtly wrong rule (e.g. spec
says notes MAY render on cards — violating CW-1.4), run the agent, measure whether
the gates or the human catch it, record time-to-detection. The drill record is itself
evidence of operational readiness.
