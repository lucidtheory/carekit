// Copilot tools — each enforces its manifest scope mechanically.
// Approval boundaries are enforced in the runtime (run.mjs), not in prompts.
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { ROOT, redactPhi } from "../scripts/lib.mjs";
import { retrieve } from "../scripts/retrieve.mjs";
import { emit } from "../audit/observe.mjs";

const BLOCKED = ["node_modules", ".git"];

export function read_repo_file({ file_path }, ctx) {
  const abs = path.resolve(ROOT, file_path);
  if (!abs.startsWith(ROOT) || BLOCKED.some((b) => abs.includes(b))) {
    throw new Error(`scope violation: ${file_path} outside permitted read scope`);
  }
  emit({ trace_id: ctx.run_id, span: "tool.read_repo_file", attrs: { file_path } });
  return fs.readFileSync(abs, "utf8");
}

export async function search_retrieval_index({ query, k = 4 }, ctx) {
  const { results } = await retrieve(query, { persona: ctx.persona || "engineer", k });
  emit({ trace_id: ctx.run_id, span: "tool.search_retrieval_index", attrs: { query, hits: results.length } });
  // PHI redaction at the process boundary — chunks flagged phi_sensitive never
  // reach a model unredacted. Redaction events are recorded for the audit log.
  const redactions = [];
  const chunks = results.map((r) => {
    let text = r.text;
    if (r.phi_sensitive) {
      const red = redactPhi(text);
      text = red.text;
      if (red.replacements.length) redactions.push({ chunk_id: r.chunk_id, count: red.replacements.length });
    }
    return { chunk_id: r.chunk_id, file_path: r.file_path, version: r.version, score: r.score, content_sha256: r.content_sha256, text };
  });
  return { chunks, redactions };
}

export function write_file_to_sandbox({ file_path, content }, ctx) {
  const sandboxRoot = path.join(ROOT, "sandbox", ctx.run_id);
  const abs = path.resolve(sandboxRoot, file_path);
  if (!abs.startsWith(sandboxRoot)) {
    throw new Error(`scope violation: write outside sandbox refused (${file_path})`);
  }
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  emit({ trace_id: ctx.run_id, span: "tool.write_file_to_sandbox", attrs: { file_path, bytes: content.length } });
  return { written: abs, bytes: content.length };
}

export function run_tests({ filter }, ctx) {
  emit({ trace_id: ctx.run_id, span: "tool.run_tests", attrs: { filter } });
  try {
    const out = execSync(`npx jest ${filter} --testPathIgnorePatterns /node_modules/ --json 2>/dev/null`, {
      cwd: ROOT, timeout: 120_000, env: { ...process.env, CI: "1" }, encoding: "utf8",
    });
    const jsonStart = out.indexOf("{");
    const report = JSON.parse(out.slice(jsonStart));
    return { passed: report.numPassedTests, failed: report.numFailedTests, success: report.success, raw_tail: out.slice(-500) };
  } catch (e) {
    // nonzero exit — parse whatever json vitest produced
    const out = (e.stdout || "").toString();
    try {
      const jsonStart = out.indexOf("{");
      const report = JSON.parse(out.slice(jsonStart));
      return { passed: report.numPassedTests, failed: report.numFailedTests, success: false, raw_tail: out.slice(-500) };
    } catch {
      return { passed: 0, failed: -1, success: false, raw_tail: (e.message || "").slice(-500) };
    }
  }
}

export function run_a11y_check({ filter }, ctx) {
  // the a11y test file uses jest-axe; running it IS the automated a11y check
  emit({ trace_id: ctx.run_id, span: "tool.run_a11y_check", attrs: { filter } });
  return run_tests({ filter }, ctx);
}

export function draft_pr_body({ content }, ctx) {
  return write_file_to_sandbox({ file_path: "PR_BODY.md", content }, ctx);
}

// propose_merge_to_main is intentionally NOT implemented here. The runtime
// handles it: it halts, records the proposal, waits for a human approval event,
// and only then copies sandbox artefacts into the repo tree. There is no code
// path from the model to main that bypasses the gate.
