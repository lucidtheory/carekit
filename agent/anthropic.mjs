// Anthropic adapter via the `ant` CLI (browser-sign-in OAuth — no API key file).
// Pattern adapted from aidoos-decision-pack/harness/providers.mjs.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

export const PRICING = {
  "claude-haiku-5-5": { in: 0.10, out: 0.50 },
  "claude-sonnet-5-5": { in: 2.00, out: 10.00 },
};

export function costOf(model, usage) {
  const p = PRICING[model] || { in: 2, out: 10 };
  return (usage.billed_in * p.in + usage.out * p.out) / 1e6;
}

export async function callClaude({ model, system, user, schema = null, maxTokens = 16384, timeoutMs = 300_000 }) {
  const t0 = Date.now();
  const args = [
    "messages", "create",
    "--model", model,
    "--max-tokens", String(maxTokens),
    "--system", JSON.stringify(system),
    "--message", JSON.stringify({ role: "user", content: user }),
  ];
  if (schema) args.push("--output-config", JSON.stringify({ format: { type: "json_schema", schema } }));
  try {
    const stdout = execFileSync("ant", args, { timeout: timeoutMs, maxBuffer: 32 * 1024 * 1024, encoding: "utf8" });
    const parsed = JSON.parse(stdout);
    const text = (parsed.content ?? []).filter((b) => b.type === "text").map((b) => b.text).join("");
    const usage = {
      billed_in: parsed.usage?.input_tokens ?? 0,
      out: parsed.usage?.output_tokens ?? 0,
      cached: parsed.usage?.cache_read_input_tokens ?? 0,
    };
    return {
      ok: true, text, latency_ms: Date.now() - t0, usage,
      cost_usd: costOf(model, usage), model, response_id: parsed.id ?? null,
      system_prompt: system, user_prompt: user,
      prompt_sha256: createHash("sha256").update(system + "\n" + user).digest("hex"),
    };
  } catch (e) {
    return { ok: false, text: "", latency_ms: Date.now() - t0, usage: { billed_in: 0, out: 0 }, cost_usd: 0, model, error: String(e.message ?? e).slice(0, 300) };
  }
}
