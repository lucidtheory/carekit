// Permission filter demo: the SAME queries run for both personas, showing that
// care-ops never receives engineer-only internals while engineer does.
import { retrieve } from "./retrieve.mjs";

const queries = [
  "how does the agent sandbox write path work internally",
  "how are audit logs chained and stored",
  "what tone badge should an overdue task use",
];

for (const q of queries) {
  console.log(`\nQUERY: ${q}`);
  for (const persona of ["engineer", "care-ops"]) {
    const { results } = await retrieve(q, { persona, k: 3 });
    console.log(`  ${persona}:`);
    for (const r of results) console.log(`    ${r.score.toFixed(3)}  ${r.chunk_id}  [aud:${r.audience}]`);
    if (persona === "care-ops" && results.some((r) => r.audience === "engineer")) {
      console.error("PERMISSION FAILURE: engineer content leaked to care-ops");
      process.exit(1);
    }
  }
}
console.log("\nPASS: no engineer-audience chunk appears in any care-ops result set.");
