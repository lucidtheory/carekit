// Observability hook — structured logging for agent operations.
// Sentry/Datadog-style: every event is one structured JSON line with trace ids,
// severities, and metric fields, written to audit/observability.jsonl.
// Agent failures emit severity=error events with the failure class; the incident
// runbook keys off these.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../scripts/lib.mjs";

const OBS_PATH = path.join(ROOT, "audit", "observability.jsonl");

export function emit({ trace_id, span, level = "info", attrs = {} }) {
  const record = { ts: new Date().toISOString(), trace_id, span, level, attrs };
  fs.appendFileSync(OBS_PATH, JSON.stringify(record) + "\n");
  return record;
}

export function emitFailure(trace_id, failureClass, detail) {
  return emit({ trace_id, span: "agent_failure", level: "error", attrs: { failure_class: failureClass, detail } });
}

export function readEvents() {
  if (!fs.existsSync(OBS_PATH)) return [];
  return fs.readFileSync(OBS_PATH, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
}
