// Retrieval evaluation harness — npm run eval:retrieval
// Scores recall@1/3/5 and citation accuracy over the labelled query set,
// writes eval/retrieval_eval_report.md. Exits nonzero below thresholds.
import fs from "node:fs";
import { retrieve } from "../scripts/retrieve.mjs";

const { queries } = JSON.parse(fs.readFileSync(new URL("./retrieval_queries.json", import.meta.url), "utf8"));

const rows = [];
for (const q of queries) {
  const { results } = await retrieve(q.query, { persona: "engineer", k: 5 });
  const rank = results.findIndex((r) => q.expected_files.includes(r.file_path));
  rows.push({
    id: q.id, category: q.category, query: q.query,
    hit1: rank === 0, hit3: rank >= 0 && rank < 3, hit5: rank >= 0,
    rank: rank >= 0 ? rank + 1 : "—",
    top1: results[0]?.file_path, correct: rank === 0,
  });
}

const pct = (x) => (100 * x).toFixed(1) + "%";
const overall = {
  recall1: rows.filter((r) => r.hit1).length / rows.length,
  recall3: rows.filter((r) => r.hit3).length / rows.length,
  recall5: rows.filter((r) => r.hit5).length / rows.length,
  citation: rows.filter((r) => r.correct).length / rows.length,
};
const cats = {};
for (const r of rows) {
  cats[r.category] = cats[r.category] || [];
  cats[r.category].push(r);
}

let md = `# Retrieval evaluation report\n\nGenerated: ${new Date().toISOString()} — eval/retrieval_queries.json (${rows.length} labelled pairs)\n\n`;
md += `## Headline metrics\n\n| Metric | Value |\n|--------|-------|\n`;
md += `| recall@1 | ${pct(overall.recall1)} |\n| recall@3 | ${pct(overall.recall3)} |\n| recall@5 | ${pct(overall.recall5)} |\n| citation accuracy (top-1 correct source) | ${pct(overall.citation)} |\n\n`;
md += `## Per category\n\n| Category | n | recall@1 | recall@5 |\n|----------|---|----------|----------|\n`;
for (const [cat, rs] of Object.entries(cats)) {
  md += `| ${cat} | ${rs.length} | ${pct(rs.filter((r) => r.hit1).length / rs.length)} | ${pct(rs.filter((r) => r.hit5).length / rs.length)} |\n`;
}
md += `\n## Per query\n\n| id | category | rank of first expected source | top-1 source | correct |\n|----|----------|------|---------|---------|\n`;
for (const r of rows) md += `| ${r.id} | ${r.category} | ${r.rank} | ${r.top1} | ${r.correct ? "yes" : "**no**"} |\n`;
md += `\nMethod: persona=engineer, k=5, hybrid scoring (OpenAI text-embedding-3-small cosine + 0.15 lexical tiebreak). A hit means any top-k chunk comes from an expected file.\n`;

fs.writeFileSync(new URL("./retrieval_eval_report.md", import.meta.url), md);
console.log(md.split("\n").slice(0, 14).join("\n"));

// thresholds — recall@5 >= 0.9, citation accuracy >= 0.6
const pass = overall.recall5 >= 0.9 && overall.citation >= 0.6;
console.log(pass ? "PASS: thresholds met (recall@5>=0.9, citation>=0.6)" : "FAIL: below thresholds");
process.exit(pass ? 0 : 1);
