// Append-only, hash-chained audit log.
// Every entry: ts, run_id, event, payload, prev_hash, hash.
// The chain makes retrospective edits detectable: changing any entry breaks
// every subsequent hash. Appending is the only write operation this module exposes.
import fs from "node:fs";
import path from "node:path";
import { sha256, ROOT } from "../scripts/lib.mjs";

const LOG_PATH = path.join(ROOT, "audit", "audit_log.jsonl");

export function readChain() {
  if (!fs.existsSync(LOG_PATH)) return [];
  return fs.readFileSync(LOG_PATH, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
}

export function chainHead() {
  const entries = readChain();
  return entries.length ? entries[entries.length - 1].hash : "GENESIS";
}

export function appendEvent(run_id, event, payload) {
  const entry = {
    ts: new Date().toISOString(),
    run_id,
    event,
    payload,
    prev_hash: chainHead(),
  };
  entry.hash = sha256(JSON.stringify({ ...entry, hash: undefined }));
  fs.appendFileSync(LOG_PATH, JSON.stringify(entry) + "\n");
  return entry;
}

export function verifyChain() {
  const entries = readChain();
  let prev = "GENESIS";
  const problems = [];
  entries.forEach((e, i) => {
    if (e.prev_hash !== prev) problems.push(`entry ${i}: prev_hash mismatch`);
    const recomputed = sha256(JSON.stringify({ ...e, hash: undefined }));
    if (recomputed !== e.hash) problems.push(`entry ${i}: content hash mismatch — entry was edited`);
    prev = e.hash;
  });
  return { ok: problems.length === 0, entries: entries.length, problems };
}
