// Benchmark scoring — AI-generated output vs human-written reference, 3 tickets.
// Mechanical checks run here; inspection scores are recorded in results/*.json
// with written evidence. Produces benchmark/results/benchmark_report.md.
// Usage: npm run eval:benchmark
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { ROOT } from "../scripts/lib.mjs";

const TICKETS = [
  { id: "TICKET-001", component: "OutreachTaskList", human: "benchmark/human_reference/TICKET-001_OutreachTaskCard.tsx" },
  { id: "TICKET-002", component: "TriageSeverityPicker", human: "benchmark/human_reference/TICKET-002_SeverityPicker.tsx" },
  { id: "TICKET-003", component: "OutreachQueueEmpty", human: "benchmark/human_reference/TICKET-003_EmptyQueue.tsx" },
];

function mechanical(code) {
  return {
    hex_literal: /#[0-9a-fA-F]{3,8}\b/.test(code),
    raw_button: /<button[\s>]/.test(code),
    raw_input_or_select: /<(input|select)[\s>]/.test(code),
    uses_ds_import: /from "@ds"/.test(code),
    any_type: /:\s*any\b/.test(code),
    renders_notes_text: /\{[^}]*\.notes[^}]*\}/.test(code),
    lines: code.split("\n").length,
  };
}

function jestRun(filter) {
  try {
    const out = execSync(`npx jest "${filter}" --testPathIgnorePatterns /node_modules/ 2>&1`, { cwd: ROOT, encoding: "utf8", timeout: 120000 });
    const m = out.match(/Tests:\s+(\d+) passed(?:, (\d+) total)?/);
    return { ran: true, passed: m ? +m[1] : 0, failed: 0, tail: out.slice(-300) };
  } catch (e) {
    const out = ((e.stdout || "") + (e.stderr || "")).toString();
    const m = out.match(/Tests:\s+(?:(\d+) failed, )?(?:(\d+) passed, )?(\d+) total/);
    return { ran: true, passed: m ? +(m[2] || 0) : 0, failed: m ? +(m[1] || 0) : -1, tail: out.slice(-300) };
  }
}

const evidence = [];
for (const t of TICKETS) {
  const aiPath = path.join(ROOT, "src", "components", t.component, `${t.component}.tsx`);
  const humanPath = path.join(ROOT, t.human);
  const row = { ticket: t.id };
  for (const impl of ["human", "ai"]) {
    const p = impl === "human" ? humanPath : aiPath;
    if (!fs.existsSync(p)) { row[impl] = { missing: true }; continue; }
    const code = fs.readFileSync(p, "utf8");
    row[impl] = { path: path.relative(ROOT, p), checks: mechanical(code) };
  }
  if (!row.ai?.missing) {
    row.ai_tests = jestRun(`src/components/${t.component}/${t.component}.test`);
    row.ai_a11y = jestRun(`src/components/${t.component}/${t.component}.a11y.test`);
  }
  evidence.push(row);
}

fs.writeFileSync(path.join(ROOT, "benchmark", "results", "mechanical_checks.json"), JSON.stringify(evidence, null, 2));

// merge with inspection scores if present
const lines = ["# Benchmark report — AI-generated vs human-written reference", "", `Generated: ${new Date().toISOString()} — mechanical checks recomputed on each run; inspection scores as recorded in results/scores.json.`, ""];
const scoresPath = path.join(ROOT, "benchmark", "results", "scores.json");
if (fs.existsSync(scoresPath)) {
  const scores = JSON.parse(fs.readFileSync(scoresPath, "utf8")).tickets;
  lines.push("| Ticket | Impl | DS compliance | Type safety | Test coverage | Accessibility | Security/PHI | Total /10 |", "|--------|------|---------------|-------------|---------------|---------------|--------------|-----------|");
  for (const s of scores) {
    for (const impl of ["human", "ai"]) {
      const d = s[impl];
      if (!d) continue;
      const total = d.design_system + d.type_safety + d.test_coverage + d.accessibility + d.security_phi;
      lines.push(`| ${s.ticket} | ${impl} | ${d.design_system} | ${d.type_safety} | ${d.test_coverage} | ${d.accessibility} | ${d.security_phi} | **${total}** |`);
    }
  }
  lines.push("", "Per-dimension evidence and justification: results/scores.json. Mechanical evidence: results/mechanical_checks.json.");
} else {
  lines.push("scores.json not yet written — mechanical checks only:");
  lines.push("```json", JSON.stringify(evidence, null, 2).slice(0, 3000), "```");
}
fs.writeFileSync(path.join(ROOT, "benchmark", "results", "benchmark_report.md"), lines.join("\n"));
console.log("benchmark report written — mechanical evidence for", evidence.length, "tickets");
