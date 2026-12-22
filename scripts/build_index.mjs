// Builds the retrieval index: chunks the corpus, embeds every chunk, persists
// corpus/index.json + corpus/embeddings_cache.json.
// Embeddings: OpenAI text-embedding-3-small when OPENAI_API_KEY (or .keys/openai)
// is available — results are cached and the cache is committed, so reviewers run
// everything key-free. Falls back to the local deterministic embedder otherwise.
import fs from "node:fs";
import path from "node:path";
import { buildChunks, openaiEmbed, localEmbed, sha256, INDEX_PATH, EMBED_CACHE_PATH, ROOT } from "./lib.mjs";

const key = process.env.OPENAI_API_KEY || (fs.existsSync(path.join(ROOT, "..", ".keys", "openai")) ? fs.readFileSync(path.join(ROOT, "..", ".keys", "openai"), "utf8").trim() : null);

const chunks = buildChunks();
console.log(`chunked corpus: ${chunks.length} chunks`);

let cache = {};
if (fs.existsSync(EMBED_CACHE_PATH)) cache = JSON.parse(fs.readFileSync(EMBED_CACHE_PATH, "utf8"));

let provider = "local";
if (key) {
  provider = "openai:text-embedding-3-small";
  const missing = chunks.filter((c) => !cache[c.content_sha256]);
  if (missing.length) {
    console.log(`embedding ${missing.length} new chunks via openai...`);
    const BATCH = 50;
    for (let i = 0; i < missing.length; i += BATCH) {
      const batch = missing.slice(i, i + BATCH);
      const vecs = await openaiEmbed(batch.map((c) => c.text), key);
      batch.forEach((c, j) => (cache[c.content_sha256] = vecs[j]));
    }
  } else {
    console.log("all chunks already cached — zero embedding spend");
  }
  fs.writeFileSync(EMBED_CACHE_PATH, JSON.stringify(cache));
} else {
  console.log("no openai key — using local deterministic embedder");
  for (const c of chunks) if (!cache[c.content_sha256]) cache[c.content_sha256] = localEmbed(c.text);
}

const index = {
  built_at: new Date().toISOString(),
  embedding_provider: provider,
  chunk_count: chunks.length,
  chunks: chunks.map(({ text, ...meta }) => ({ ...meta, text_preview: text.slice(0, 120) })),
};
// store full text in the index for retrieval-time use (small corpus, fine)
index.chunk_texts = Object.fromEntries(chunks.map((c) => [c.chunk_id, c.text]));
fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, 2));
console.log(`index written: ${chunks.length} chunks, provider=${provider}`);
