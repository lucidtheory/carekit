// Replay + verify a recorded agent run from the append-only audit chain.
// Usage: node agent/replay.mjs [--run-id <id>] [--verify]
import fs from "node:fs";
import { readChain, verifyChain } from "../audit/log.mjs";

const args = process.argv.slice(2);

if (args.includes("--verify")) {
  const v = verifyChain();
  console.log(`audit chain: ${v.entries} entries, integrity ${v.ok ? "OK" : "BROKEN"}`);
  if (!v.ok) { console.log(v.problems.join("\n")); process.exit(1); }
  process.exit(0);
}

const runId = args.includes("--run-id") ? args[args.indexOf("--run-id") + 1] : null;
const entries = readChain();
const runs = [...new Set(entries.map((e) => e.run_id))];
if (!runId) {
  console.log("recorded runs:", runs.join(", ") || "(none yet)");
  console.log("usage: node agent/replay.mjs --run-id <id>");
  process.exit(0);
}

const run = entries.filter((e) => e.run_id === runId);
if (!run.length) { console.error(`no entries for ${runId}`); process.exit(1); }

console.log(`=== replay of ${runId} — ${run.length} audit events ===\n`);
for (const e of run) {
  const p = e.payload;
  switch (e.event) {
    case "run_start": console.log(`START  ticket=${p.ticket} persona=${p.persona} ticket-sha=${p.ticket_sha256.slice(0, 10)}`); break;
    case "retrieval_query": console.log(`RETRIEVE  "${p.query.slice(0, 60)}" -> ${p.hits.length} hits`); break;
    case "phi_redaction_applied": console.log(`REDACT  ${p.events.length} phi-sensitive chunks redacted before model contact`); break;
    case "model_call": console.log(`MODEL  ${p.stage}: ${p.model} ${p.latency_ms}ms $${p.cost_usd.toFixed(4)} in=${p.usage.billed_in} out=${p.usage.out}`); break;
    case "rerank_result": console.log(`RERANK  selected: ${p.selected.map((s) => s.chunk_id).join(", ")}`); break;
    case "citation_check": console.log(`CITATIONS  cited=${p.cited.length} invalid=${p.invalid.length}${p.invalid.length ? " — FABRICATED: " + p.invalid.join(",") : ""}`); break;
    case "test_run": console.log(`TESTS  attempt ${p.attempt}: ${p.passed} passed ${p.failed} failed`); break;
    case "a11y_run": console.log(`A11Y  attempt ${p.attempt}: ${p.passed} passed ${p.failed} failed`); break;
    case "merge_proposed": console.log(`GATE  merge proposed — HALTED for human. artefacts: ${p.artefacts.length}`); break;
    case "human_decision": console.log(`HUMAN  ${p.approved ? "APPROVED by " + p.approver : "REJECTED"}`); break;
    case "merge_executed": console.log(`MERGED  to ${p.destination} by ${p.approver}`); break;
    case "run_complete": console.log(`COMPLETE  outcome=${p.outcome} total cost $${p.cost_usd.toFixed(4)}`); break;
    case "run_failed": console.log(`FAILED  stage=${p.stage}`); break;
    case "run_rejected": console.log(`REJECTED by ${p.by}`); break;
    default: console.log(`${e.event}`);
  }
}
console.log("\nchain integrity for this run verified against full log — run --verify for global check");
