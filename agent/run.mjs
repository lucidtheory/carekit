// CareKit Copilot agent runtime.
// Pipeline: ticket -> retrieval -> rerank -> codegen -> sandbox tests -> a11y -> PR body -> HUMAN GATE.
// Every step is audit-logged; model calls record latency/tokens/cost.
// Usage: node agent/run.mjs tickets/TICKET-001.md [--run-id X] [--persona engineer]
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { ROOT, sha256 } from "../scripts/lib.mjs";
import * as tools from "./tools.mjs";
import { callClaude } from "./anthropic.mjs";
import { appendEvent } from "../audit/log.mjs";
import { emit, emitFailure } from "../audit/observe.mjs";

// Routing rule — produced by eval/run_model_routing_eval.mjs, see docs/model-routing.md
const ROUTING = JSON.parse(fs.readFileSync(path.join(ROOT, "agent", "routing_rule.json"), "utf8"));

const ticketPath = process.argv[2];
if (!ticketPath) { console.error("usage: node agent/run.mjs <ticket.md> [--run-id X]"); process.exit(1); }
const runIdIdx = process.argv.indexOf("--run-id");
const run_id = runIdIdx >= 0 ? process.argv[runIdIdx + 1] : `run-${Date.now()}`;
const personaIdx = process.argv.indexOf("--persona");
const persona = personaIdx >= 0 ? process.argv[personaIdx + 1] : "engineer";

const ctx = { run_id, persona };
const ticketText = fs.readFileSync(path.resolve(ROOT, ticketPath), "utf8");
const audit = (event, payload) => appendEvent(run_id, event, payload);
const tlog = [];

function timed(result, stage) {
  tlog.push({ stage, model: result.model, latency_ms: result.latency_ms, usage: result.usage, cost_usd: result.cost_usd });
  // audit schema v2: prompts are recorded in full. That is safe here ONLY because the
  // redaction stage guarantees no PHI-shaped content reaches the prompt; in a deployment
  // with real sensitive data you would store prompt_sha256 + a controlled-store reference instead.
  audit("model_call", {
    schema: 2, stage, model: result.model, latency_ms: result.latency_ms, usage: result.usage,
    cost_usd: result.cost_usd, response_id: result.response_id,
    system_prompt: result.system_prompt, user_prompt: result.user_prompt, prompt_sha256: result.prompt_sha256,
  });
}

console.log(`run ${run_id} — ticket ${ticketPath}`);
audit("run_start", { ticket: ticketPath, persona, ticket_sha256: sha256(ticketText) });
emit({ trace_id: run_id, span: "run_start", attrs: { ticket: ticketPath } });

// ---------- 1+2. Retrieval: grounded context gather ----------
const retrievalQueries = [
  ticketText.split("\n")[0].replace(/^#\s*/, ""),
  "design system component usage rules for cards badges buttons",
  "clinical workflow requirements for this surface",
];
const allChunks = new Map();
const redactionEvents = [];
for (const q of retrievalQueries) {
  const { chunks, redactions } = await tools.search_retrieval_index({ query: q, k: 6 }, ctx);
  for (const c of chunks) allChunks.set(c.chunk_id, c);
  redactionEvents.push(...redactions);
  audit("retrieval_query", { query: q, hits: chunks.map((c) => ({ chunk_id: c.chunk_id, version: c.version, audience: c.audience, content_sha256: c.content_sha256, score: c.score })) });
}
if (redactionEvents.length) audit("phi_redaction_applied", { events: redactionEvents });
emit({ trace_id: run_id, span: "retrieval", attrs: { candidates: allChunks.size, redactions: redactionEvents.length } });
console.log(`retrieval: ${allChunks.size} candidate chunks, ${redactionEvents.length} redacted`);

// ---------- 3. Rerank stage (cheap model) ----------
const candidates = [...allChunks.values()];
const rerankSchema = {
  type: "object",
  properties: {
    selected: { type: "array", items: { type: "object", properties: {
      chunk_id: { type: "string" }, relevance: { type: "number" }, reason: { type: "string" },
    }, required: ["chunk_id", "relevance"], additionalProperties: false } },
  },
  required: ["selected"], additionalProperties: false,
};
const rerankResult = await callClaude({
  model: ROUTING.rerank.model,
  system: "You rerank retrieval chunks for relevance to a frontend ticket. Select only chunks a careful engineer would cite. Return JSON per schema.",
  user: `TICKET:\n${ticketText}\n\nCANDIDATE CHUNKS:\n${candidates.map((c) => `--- ${c.chunk_id} [${c.source_type} v${c.version}]\n${c.text.slice(0, 900)}`).join("\n\n")}`,
  schema: rerankSchema,
});
timed(rerankResult, "rerank");
if (!rerankResult.ok) { emitFailure(run_id, "rerank_call_failed", rerankResult.error); audit("run_failed", { stage: "rerank", error: rerankResult.error }); process.exit(1); }
let selected;
try {
  selected = JSON.parse(rerankResult.text).selected;
} catch {
  emitFailure(run_id, "structured_output_invalid", "rerank JSON parse failure");
  audit("run_failed", { stage: "rerank", error: "structured output invalid" });
  process.exit(1);
}
const grounded = selected
  .map((s) => candidates.find((c) => c.chunk_id === s.chunk_id))
  .filter(Boolean);
audit("rerank_result", { selected: selected.map((s) => ({ chunk_id: s.chunk_id, relevance: s.relevance })), structured_output_valid: true });
console.log(`rerank: ${grounded.length} chunks selected by ${ROUTING.rerank.model}`);
if (!grounded.length) { emitFailure(run_id, "ungrounded_run", "rerank selected zero chunks"); audit("run_failed", { stage: "rerank", error: "zero grounded chunks" }); process.exit(1); }

// ---------- 4. Codegen stage (strong model) ----------
const codegenSchema = {
  type: "object",
  properties: {
    component_name: { type: "string" },
    component_code: { type: "string" },
    test_code: { type: "string" },
    a11y_test_code: { type: "string" },
    citations: { type: "array", items: { type: "string" }, description: "chunk_ids relied upon" },
    notes: { type: "string" },
  },
  required: ["component_name", "component_code", "test_code", "a11y_test_code", "citations"], additionalProperties: false,
};
const codegenUser = `TICKET:\n${ticketText}\n\nGROUNDED CONTEXT (cite these chunk_ids in your citations field — never invent behaviour beyond them):\n${grounded.map((c) => `--- ${c.chunk_id} [${c.source_type} v${c.version} sha:${c.content_sha256.slice(0, 8)}]\n${c.text}`).join("\n\n")}

RULES:
- Import design-system primitives with: import { Card, Badge, Button } from "@ds"
- The component file is TypeScript React (.tsx), strict typing, no any.
- Tests use Jest + @testing-library/react: import { describe, it, expect, jest, afterEach } from '@jest/globals'; use role/accessible-name queries; one test per AC, titled with the AC id. NEVER import from 'vitest' — this is a Jest repository.
- The a11y test file renders the component's main states and runs jest-axe axe() + toHaveNoViolations for each.
- No hex colour literals anywhere. No raw <button> elements.
- test file names: <Name>.test.tsx and <Name>.a11y.test.tsx in the same directory as the component.`;

async function generate(feedback = null) {
  return callClaude({
    model: ROUTING.codegen.model,
    system: "You are a frontend engineer producing grounded, accessible TypeScript React components for a regulated care-management UI. You only use behaviour supported by the provided grounded context. Return JSON per schema.",
    user: feedback ? `${codegenUser}\n\nPREVIOUS ATTEMPT FAILED. Test/typecheck output:\n${feedback}\n\nFix the defects; keep the same contract.` : codegenUser,
    schema: codegenSchema,
  });
}

let attempt = 0, gen = null, testResult = null, a11yResult = null, written = null;
const MAX_ATTEMPTS = 3;
while (attempt < MAX_ATTEMPTS) {
  attempt++;
  const feedback = attempt > 1 ? `${testResult?.raw_tail || ""}\na11y: ${a11yResult?.raw_tail || ""}` : null;
  gen = await generate(feedback);
  timed(gen, `codegen_attempt_${attempt}`);
  if (!gen.ok) { emitFailure(run_id, "codegen_call_failed", gen.error); continue; }
  let out;
  try { out = JSON.parse(gen.text); } catch { emitFailure(run_id, "structured_output_invalid", `codegen attempt ${attempt} JSON parse`); continue; }
  audit("codegen_output", { attempt, component_name: out.component_name, citations: out.citations, valid: true });

  // citation verification — every cited chunk must exist in the grounded set
  const groundedIds = new Set(grounded.map((c) => c.chunk_id));
  const badCitations = (out.citations || []).filter((c) => !groundedIds.has(c));
  audit("citation_check", { attempt, cited: out.citations, invalid: badCitations });
  if (badCitations.length) emitFailure(run_id, "fabricated_citation", badCitations.join(","));

  // ---------- 5. write sandbox ----------
  const name = out.component_name.replace(/[^A-Za-z0-9]/g, "");
  written = { name, dir: `src/components/${name}` };
  await tools.write_file_to_sandbox({ file_path: `${written.dir}/${name}.tsx`, content: out.component_code }, ctx);
  await tools.write_file_to_sandbox({ file_path: `${written.dir}/${name}.test.tsx`, content: out.test_code }, ctx);
  await tools.write_file_to_sandbox({ file_path: `${written.dir}/${name}.a11y.test.tsx`, content: out.a11y_test_code }, ctx);
  audit("sandbox_write", { attempt, files: [`${name}.tsx`, `${name}.test.tsx`, `${name}.a11y.test.tsx`] });

  // ---------- 6. run tests ----------
  testResult = tools.run_tests({ filter: `sandbox/${run_id}/${written.dir}/${name}.test` }, ctx);
  if (testResult.passed === 0 && testResult.failed <= 0) {
    audit("run_failed", { stage: "verification_harness", detail: "0 tests discovered — harness defect, refusing to burn codegen retries" });
    emitFailure({ trace_id: run_id, span: "verify", error_type: "harness_zero_tests", severity: "error" });
    console.error("HARNESS ERROR: 0 tests discovered — halting rather than retrying codegen. inspect the filter and jest config.");
    process.exit(1);
  }
  audit("test_run", { attempt, passed: testResult.passed, failed: testResult.failed, success: testResult.success });
  // ---------- 7. a11y ----------
  a11yResult = tools.run_a11y_check({ filter: `sandbox/${run_id}/${written.dir}/${name}.a11y.test` }, ctx);
  audit("a11y_run", { attempt, passed: a11yResult.passed, failed: a11yResult.failed, success: a11yResult.success });
  if (testResult.success && a11yResult.success) {
    console.log(`attempt ${attempt}: tests ${testResult.passed}/${testResult.passed + testResult.failed} pass, a11y green`);
    break;
  }
  console.log(`attempt ${attempt}: tests fail=${testResult.failed} a11y fail=${a11yResult.failed} — iterating`);
  emit({ trace_id: run_id, span: "codegen_retry", level: "warn", attrs: { attempt, test_failed: testResult.failed, a11y_failed: a11yResult.failed } });
}
if (!testResult?.success || !a11yResult?.success) {
  emitFailure(run_id, "verification_failed", "tests or a11y red after retries");
  audit("run_failed", { stage: "verification", attempts: attempt });
  console.log("FAILED: verification never passed — no PR drafted, nothing proposed");
  process.exit(1);
}

// ---------- 8. PR body with inline citations ----------
const genOut = JSON.parse(gen.text);
const prSchema = {
  type: "object",
  properties: { pr_body: { type: "string" } },
  required: ["pr_body"], additionalProperties: false,
};
const prResult = await callClaude({
  model: ROUTING.pr_summary.model,
  system: "You draft precise pull request bodies for a regulated product. The component was generated by an AI agent (Claude) from grounded corpus citations and is now awaiting human approval at a merge gate — the AI involvement disclosure section MUST state this plainly: AI-generated by CareKit Copilot, model named, human approval pending, nothing merged automatically. Use markdown: each section starts with a '## Heading' line, then prose/bullets on following lines. Sections: User-visible impact, Acceptance criteria coverage, Accessibility evidence, Test evidence, Risk and rollback, AI involvement disclosure, Open questions. Every behavioural claim carries an inline citation in the form [chunk_id vX.Y] using only chunk ids from the supplied list. Never claim uncertainty about content you were given in full. Return JSON per schema.",
  user: `TICKET:\n${ticketText}\n\nCOMPONENT (complete, final, tests passing):\n${genOut.component_code}\n\nCITED CHUNKS AVAILABLE:\n${grounded.map((c) => `${c.chunk_id} v${c.version}`).join("\n")}\n\nTEST EVIDENCE: Jest + @testing-library/react, ${testResult.passed} passing 0 failing; automated accessibility check: jest-axe (axe-core) in jsdom, clean across rendered states. AI GENERATION: model ${ROUTING.codegen.model} for code, ${ROUTING.pr_summary.model} for this summary.`,
  schema: prSchema,
});
timed(prResult, "pr_summary");
const prBody = JSON.parse(prResult.text).pr_body;
await tools.draft_pr_body({ content: prBody }, ctx);
audit("pr_drafted", { bytes: prBody.length });

// ---------- 9. HUMAN GATE — propose_merge_to_main ----------
const gate = {
  run_id, component: written.name,
  artefacts: [`${written.dir}/${written.name}.tsx`, `${written.dir}/${written.name}.test.tsx`, `${written.dir}/${written.name}.a11y.test.tsx`, "PR_BODY.md"],
  tests: { passed: testResult.passed, failed: testResult.failed },
  total_cost_usd: tlog.reduce((a, t) => a + t.cost_usd, 0),
};
audit("merge_proposed", gate);
console.log(`\n=== HUMAN GATE — propose_merge_to_main HALTED ===`);
console.log(`component: ${written.name} — tests ${testResult.passed} passing, a11y clean, cost $${gate.total_cost_usd.toFixed(4)}`);
console.log(`artefacts in sandbox/${run_id}/`);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const answer = await new Promise((res) => rl.question("approve merge to feature branch? type your name to approve, anything else to reject: ", res));
rl.close();
const approved = answer.trim().length > 1 && !/^no|reject/i.test(answer.trim());
audit("human_decision", { approver: approved ? answer.trim() : null, approved });
if (!approved) {
  audit("run_rejected", { by: answer.trim() || "(empty)" });
  console.log("rejected — sandbox preserved, nothing merged");
  process.exit(0);
}

// approved: copy sandbox artefacts into the repo tree
const destDir = path.join(ROOT, "src", "components", written.name);
fs.mkdirSync(destDir, { recursive: true });
for (const f of [`${written.name}.tsx`, `${written.name}.test.tsx`, `${written.name}.a11y.test.tsx`]) {
  fs.copyFileSync(path.join(ROOT, "sandbox", run_id, written.dir, f), path.join(destDir, f));
}
fs.copyFileSync(path.join(ROOT, "sandbox", run_id, "PR_BODY.md"), path.join(destDir, "PR_BODY.md"));
audit("merge_executed", { approver: answer.trim(), destination: `src/components/${written.name}` });
audit("run_complete", { outcome: "merged_with_approval", cost_usd: gate.total_cost_usd, model_timeline: tlog });
emit({ trace_id: run_id, span: "run_complete", attrs: { outcome: "merged", cost_usd: gate.total_cost_usd } });
console.log(`merged to src/components/${written.name} — audit chain updated`);
