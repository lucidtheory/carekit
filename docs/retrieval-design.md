# Retrieval design — chunking, metadata, embeddings, permissions, redaction

Version: 1.0

## Corpus

Fifteen controlled sources: design-system docs (prop tables, usage rules, tokens),
the GraphQL API contract, the clinical workflow spec, component source files,
internal engineering notes, and synthetic PHI-shaped fixtures.

## Chunking strategy

| Source kind | Strategy | Rationale |
|-------------|----------|-----------|
| Markdown docs | Split on `#`/`##`/`###` headings; heading path prepended to chunk text | Sections are the natural semantic unit — a prop table or a usage-rule list answers a query whole, and the heading path preserves context when the chunk is read alone |
| GraphQL contract | Split per top-level type/enum/input/union block | A type definition is the unit a developer cites; splitting inside a type would separate fields from their documentation |
| Component source (.tsx/.ts) | Whole file | Design-system files are small and cohesive by convention; the file IS the chunkable unit |
| JSON fixtures | Whole file | Small; fragmenting would break the redaction context |

Chunk count at this writing: 35. Chunks are content-addressed by sha256 so edits
produce new ids and stale citations are detectable.

## Metadata schema

Every chunk carries, at minimum:

| Field | Meaning | Example |
|-------|---------|---------|
| `chunk_id` | `file_path` + ordinal | `docs/clinical-workflow-spec.md#1` |
| `source_type` | design-system \| api-contract \| clinical-workflow \| codebase \| internal | `clinical-workflow` |
| `file_path` | repo-relative path | `docs/api-contract.graphql` |
| `version` | parsed from the document's Version header | `1.3` |
| `audience` | `all` \| `engineer` — the permission tag | `engineer` |
| `phi_sensitive` | boolean — chunk may contain PHI-shaped content | `true` |
| `content_sha256` | digest of exact chunk text | citation integrity |

## Embeddings

OpenAI `text-embedding-3-small`. The cache (`corpus/embeddings_cache.json`) is
committed, keyed by content digest: **retrieval and all evaluations run with zero
API keys and zero spend** — regenerating embeddings only happens when corpus text
changes and a key is present. A deterministic local feature-hashing embedder is the
documented fallback for offline-first use; the committed evaluation numbers use the
OpenAI vectors. Query-time scoring is hybrid: cosine similarity plus a small
lexical-overlap tiebreak (0.15 weight), which stabilises exact-term queries like
prop names.

## Permission filter

Applied **before scoring**, not after: chunks tagged `audience: engineer` are
removed from the candidate set for the care-ops persona, so they cannot leak even
partially via score manipulation. `npm run demo:permissions` runs the same queries
under both personas and hard-fails if any engineer chunk surfaces for care-ops.
The internal corpus exists precisely so the filter has something real to exclude.

## Redaction

A pipeline stage before any model call, never a prompt instruction. Two mechanisms:
pattern redaction (MRN, phone, ISO dates) and entity redaction (exact member names
loaded from the synthetic fixture). `npm run demo:redaction` shows before/after and
hard-fails if any PHI-shaped string survives. Chunks flagged `phi_sensitive` are
never sent to a model unredacted; the agent's retrieval tool applies `redactPhi`
to every chunk text that leaves the process boundary.
