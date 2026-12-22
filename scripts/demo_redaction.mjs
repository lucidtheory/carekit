// Redaction demo: PHI-shaped fixture content before/after the redaction stage.
import fs from "node:fs";
import { redactPhi, ROOT } from "./lib.mjs";
import path from "node:path";

const fixture = fs.readFileSync(path.join(ROOT, "corpus/fixtures/tasks_synthetic.json"), "utf8");
const { text, replacements } = redactPhi(fixture);

console.log("=== BEFORE (first 300 chars) ===");
console.log(fixture.slice(0, 300));
console.log("\n=== AFTER (first 300 chars) ===");
console.log(text.slice(0, 300));
console.log(`\nredactions applied: ${replacements.length}`);
for (const r of replacements.slice(0, 8)) console.log(`  ${r.label}: "${r.matched}" -> ${r.token}`);

// hard assertions — nothing PHI-shaped survives
const leaks = [];
if (/MRN-\d{6,}/.test(text)) leaks.push("mrn");
if (/\d{3}-555-\d{4}/.test(text)) leaks.push("phone");
if (/Marisol Vega-Hernandez|James Okafor|Ruth Goldstein/.test(text)) leaks.push("member-name");
if (leaks.length) { console.error(`REDACTION FAILURE: ${leaks.join(",")}`); process.exit(1); }
console.log("\nPASS: no MRN, phone, or member-name survives redaction.");
