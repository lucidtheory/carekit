// Anthropic messages client — minimal, with cost accounting.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../scripts/lib.mjs";

export function anthropicKey() {
  const p = path.join(ROOT, "..", ".keys", "anthropic");
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  if (fs.existsSync(p)) {
    const m = fs.readFileSync(p, "utf8").match(/sk-ant-[A-Za-z0-9_-]{20,}/);
    if (m) return m[0];
  }
  return null;
}

// USD per million tokens, input/output — published Anthropic pricing
export const PRICING = {
  "claude-haiku-4-5": { in: 1.0, out: 5.0 },
  "claude-sonnet-4-5": { in: 3.0, out: 15.0 },
};

export async function callModel({ model, system, user, max_tokens = 4096, temperature = 0 }) {
  const key = anthropicKey();
  if (!key) throw new Error("no anthropic key");
  const started = Date.now();
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens, temperature, system, messages: [{ role: "user", content: user }] }),
  });
  const latency_ms = Date.now() - started;
  if (!res.ok) throw new Error(`anthropic ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const text = data.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  const pricing = PRICING[model] || { in: 3, out: 15 };
  const cost_usd = (data.usage.input_tokens * pricing.in + data.usage.output_tokens * pricing.out) / 1e6;
  return {
    text, latency_ms,
    input_tokens: data.usage.input_tokens, output_tokens: data.usage.output_tokens,
    cost_usd, model, stop_reason: data.stop_reason,
  };
}
