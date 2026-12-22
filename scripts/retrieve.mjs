// Retrieval query CLI + library function.
// Usage: node scripts/retrieve.mjs "query text" [--persona engineer|care-ops] [--k 5]
import fs from "node:fs";
import path from "node:path";
import { INDEX_PATH, EMBED_CACHE_PATH, ROOT, localEmbed, openaiEmbed, cosine, redactPhi, sha256 } from "./lib.mjs";

export function loadIndex() {
  const index = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
  const cache = JSON.parse(fs.readFileSync(EMBED_CACHE_PATH, "utf8"));
  return { index, cache };
}

export async function embedQuery(query, index, cache) {
  // queries embed with the same provider as the index when a key is present;
  // otherwise fall back to comparing cached chunk vectors with a locally-embedded
  // query ONLY if provider is local. For openai indexes without a key we use a
  // lexical-overlap approximation documented in retrieval-design.md.
  const key = process.env.OPENAI_API_KEY || (fs.existsSync(path.join(ROOT, "..", ".keys", "openai")) ? fs.readFileSync(path.join(ROOT, "..", ".keys", "openai"), "utf8").trim() : null);
  if (index.embedding_provider.startsWith("openai") && key) {
    return { vec: (await openaiEmbed([query], key))[0], mode: "openai" };
  }
  if (index.embedding_provider === "local") return { vec: localEmbed(query), mode: "local" };
  return { vec: null, mode: "lexical" };
}

function lexicalScore(query, text) {
  const q = new Set((query.toLowerCase().match(/[a-z0-9_]+/g) || []));
  const t = (text.toLowerCase().match(/[a-z0-9_]+/g) || []);
  if (!t.length) return 0;
  let hits = 0;
  for (const tok of t) if (q.has(tok)) hits++;
  return hits / Math.sqrt(t.length * q.size || 1);
}

export async function retrieve(query, { persona = "engineer", k = 5 } = {}) {
  const { index, cache } = loadIndex();
  const { vec, mode } = await embedQuery(query, index, cache);
  const results = [];
  for (const meta of index.chunks) {
    // PERMISSION FILTER — applied before scoring so excluded chunks can never leak
    if (persona === "care-ops" && meta.audience === "engineer") continue;
    const text = index.chunk_texts[meta.chunk_id];
    const cvec = cache[meta.content_sha256];
    let score;
    if (mode === "lexical" || !cvec) score = lexicalScore(query, text);
    else score = cosine(vec, cvec) + 0.15 * lexicalScore(query, text); // hybrid: semantic + lexical tiebreak
    results.push({ ...meta, score, text });
  }
  results.sort((a, b) => b.score - a.score);
  return { mode, persona, results: results.slice(0, k) };
}

if (process.argv[1] && process.argv[1].endsWith("retrieve.mjs")) {
  const query = process.argv[2];
  const persona = (process.argv.includes("--persona") ? process.argv[process.argv.indexOf("--persona") + 1] : "engineer");
  const k = process.argv.includes("--k") ? Number(process.argv[process.argv.indexOf("--k") + 1]) : 5;
  if (!query) { console.error('usage: node scripts/retrieve.mjs "query" [--persona care-ops|engineer] [--k 5]'); process.exit(1); }
  const { mode, results } = await retrieve(query, { persona, k });
  console.log(`mode=${mode} persona=${persona}`);
  for (const r of results) {
    console.log(`${r.score.toFixed(3)}  ${r.chunk_id}  [${r.source_type}|aud:${r.audience}|v${r.version}${r.phi_sensitive ? "|PHI" : ""}]`);
  }
}
