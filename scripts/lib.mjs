// CareKit retrieval library — chunking, metadata, embeddings, redaction, storage.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const INDEX_PATH = path.join(ROOT, "corpus", "index.json");
export const EMBED_CACHE_PATH = path.join(ROOT, "corpus", "embeddings_cache.json");

export const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

// ---------- Corpus enumeration ----------
// Every corpus file declares its metadata here. audience: "all" | "engineer".
// phi_sensitive: true means the chunk may contain PHI-shaped content and must be
// redacted before any model call.
export const CORPUS_FILES = [
  { file: "docs/design-system/components.md", source_type: "design-system", audience: "all", phi_sensitive: false },
  { file: "docs/design-system/tokens.md", source_type: "design-system", audience: "all", phi_sensitive: false },
  { file: "docs/api-contract.graphql", source_type: "api-contract", audience: "all", phi_sensitive: false },
  { file: "docs/clinical-workflow-spec.md", source_type: "clinical-workflow", audience: "all", phi_sensitive: false },
  { file: "docs/internal/architecture-notes.md", source_type: "internal", audience: "engineer", phi_sensitive: false },
  { file: "docs/internal/runbook-internals.md", source_type: "internal", audience: "engineer", phi_sensitive: false },
  { file: "corpus/fixtures/members_synthetic.json", source_type: "codebase", audience: "engineer", phi_sensitive: true },
  { file: "corpus/fixtures/tasks_synthetic.json", source_type: "codebase", audience: "engineer", phi_sensitive: true },
  { file: "src/design-system/Button/Button.tsx", source_type: "codebase", audience: "all", phi_sensitive: false },
  { file: "src/design-system/Badge/Badge.tsx", source_type: "codebase", audience: "all", phi_sensitive: false },
  { file: "src/design-system/Card/Card.tsx", source_type: "codebase", audience: "all", phi_sensitive: false },
  { file: "src/design-system/Modal/Modal.tsx", source_type: "codebase", audience: "all", phi_sensitive: false },
  { file: "src/design-system/TextInput/TextInput.tsx", source_type: "codebase", audience: "all", phi_sensitive: false },
  { file: "src/design-system/Select/Select.tsx", source_type: "codebase", audience: "all", phi_sensitive: false },
  { file: "src/design-system/tokens.ts", source_type: "codebase", audience: "all", phi_sensitive: false },
];

// ---------- Version extraction ----------
export function extractVersion(text, fallback = "0.0") {
  const m = text.match(/^#.*?Version:\s*([\d.]+)/m) || text.match(/Version:\s*([\d.]+)/);
  return m ? m[1] : fallback;
}

// ---------- Chunking ----------
// Strategy, documented in docs/retrieval-design.md:
//  - markdown: split on ##/### headings, keeping the heading path in the chunk text
//  - graphql: split per top-level type/enum/input/union block
//  - code (.tsx/.ts): whole file (files are small and cohesive by design-system convention)
//  - json fixtures: whole file (small, and splitting would fragment redaction context)
export function chunkMarkdown(text) {
  const lines = text.split("\n");
  const chunks = [];
  let current = [];
  let headingPath = [];
  const flush = () => {
    const body = current.join("\n").trim();
    if (body.length > 30) chunks.push({ text: (headingPath.length ? headingPath.join(" > ") + "\n" : "") + body, heading: headingPath[headingPath.length - 1] || "intro" });
  };
  for (const line of lines) {
    const h = line.match(/^(#{1,3})\s+(.*)/);
    if (h) {
      flush();
      current = [line];
      const level = h[1].length;
      headingPath = headingPath.slice(0, level - 1);
      headingPath[level - 1] = h[2].trim();
    } else {
      current.push(line);
    }
  }
  flush();
  return chunks;
}

export function chunkGraphql(text) {
  const chunks = [];
  const re = /^(type|enum|input|union|scalar)\s+[^\n{]*[\s\S]*?(?=^(?:type|enum|input|union|scalar)\s|\n*$(?![\s\S]))/gm;
  // simpler: split on blank-line-separated top-level blocks starting with a keyword
  const blocks = text.split(/\n(?=(?:type|enum|input|union|scalar)\s)/);
  for (const b of blocks) {
    const t = b.trim();
    if (t.length > 20 && !t.startsWith("#")) chunks.push({ text: t, heading: t.split(/\s/)[1] || "block" });
    else if (t.startsWith("#")) chunks.push({ text: t, heading: "header" });
  }
  return chunks.filter((c) => c.text.length > 20);
}

export function buildChunks() {
  const chunks = [];
  for (const spec of CORPUS_FILES) {
    const abs = path.join(ROOT, spec.file);
    const text = fs.readFileSync(abs, "utf8");
    const version = extractVersion(text);
    let parts;
    if (spec.file.endsWith(".md")) parts = chunkMarkdown(text);
    else if (spec.file.endsWith(".graphql")) parts = chunkGraphql(text);
    else parts = [{ text: text.trim(), heading: path.basename(spec.file) }];
    parts.forEach((p, i) => {
      const chunkText = p.text;
      chunks.push({
        chunk_id: `${spec.file}#${i}`,
        source_type: spec.source_type,
        file_path: spec.file,
        version,
        audience: spec.audience,
        phi_sensitive: spec.phi_sensitive,
        heading: p.heading,
        content_sha256: sha256(chunkText),
        text: chunkText,
      });
    });
  }
  return chunks;
}

// ---------- PHI redaction ----------
// Runs as a pipeline stage BEFORE any model call. Two mechanisms:
//  1. pattern redaction: MRN, phone, ISO dates-of-birth contexts
//  2. entity redaction: exact full names from the synthetic member fixture
export function redactPhi(text) {
  const replacements = [];
  let out = text;
  const apply = (re, token, label) => {
    out = out.replace(re, (match) => {
      replacements.push({ label, matched: match, token });
      return token;
    });
  };
  apply(/MRN-\d{6,}/g, "[MRN]", "mrn");
  apply(/\b\d{3}-555-\d{4}\b/g, "[PHONE]", "phone");
  apply(/\b(?:19|20)\d{2}-\d{2}-\d{2}\b/g, "[DATE]", "iso-date");
  // entity redaction — names loaded from the synthetic fixture
  try {
    const members = JSON.parse(fs.readFileSync(path.join(ROOT, "corpus/fixtures/members_synthetic.json"), "utf8")).members;
    for (const m of members) {
      if (!m.fullName) continue;
      const re = new RegExp(m.fullName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
      apply(re, "[MEMBER_NAME]", "member-name");
    }
  } catch { /* fixture absent — pattern redaction still applies */ }
  return { text: out, replacements };
}

// ---------- Embeddings ----------
// Two providers, one interface.
//  - openai: text-embedding-3-small, results cached in corpus/embeddings_cache.json
//    (cache is committed, so retrieval and evals run without an API key)
//  - local: deterministic feature-hashing embedder, zero dependencies, used as
//    fallback when neither key nor cache is available. Quality is lower; the
//    committed evaluation report uses the openai vectors.
const LOCAL_DIMS = 512;

export function localEmbed(text) {
  const vec = new Array(LOCAL_DIMS).fill(0);
  const tokensArr = text.toLowerCase().match(/[a-z0-9_]+/g) || [];
  for (const tok of tokensArr) {
    for (const gram of [tok, ...ngrams(tok)]) {
      const h = crypto.createHash("md5").update(gram).digest();
      const idx = h.readUInt16LE(0) % LOCAL_DIMS;
      vec[idx] += (h[2] % 2 === 0 ? 1 : -1);
    }
  }
  const norm = Math.sqrt(vec.reduce((a, v) => a + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}
function ngrams(tok) {
  const out = [];
  for (let i = 0; i + 3 <= Math.min(tok.length, 12); i++) out.push(tok.slice(i, i + 3));
  return out;
}

export async function openaiEmbed(texts, key) {
  const res = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: "text-embedding-3-small", input: texts }),
  });
  if (!res.ok) throw new Error(`openai embeddings ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.data.map((d) => d.embedding);
}

export function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / ((Math.sqrt(na) * Math.sqrt(nb)) || 1);
}
