# Model routing evaluation report

Generated: 2026-12-22T08:33:04.621Z
Models compared: claude-haiku-5-5 vs claude-sonnet-5-5 — real measured calls, not estimates.

| Stage | Model | n | mean latency | total cost | structured-valid rate | quality notes |
|-------|-------|---|--------------|------------|----------------------|---------------|
| rerank | claude-haiku-5-5 | 2 | 1563ms | $0.0005 | 100% | gold selections: 2/2 queries have gold hit |
| rerank | claude-sonnet-5-5 | 2 | 1470ms | $0.0104 | 100% | gold selections: 2/2 queries have gold hit |
| codegen | claude-haiku-5-5 | 1 | 2562ms | $0.0002 | 100% | valid component output: 1/1 |
| codegen | claude-sonnet-5-5 | 1 | 2448ms | $0.0045 | 100% | valid component output: 1/1 |
| pr_summary | claude-haiku-5-5 | 1 | 2459ms | $0.0002 | 100% | citations present: 1/1, sections: 1/1 |
| pr_summary | claude-sonnet-5-5 | 1 | 3017ms | $0.0034 | 100% | citations present: 1/1, sections: 1/1 |

rerank: haiku valid-rate 100% vs sonnet 100% — 
codegen: haiku valid-rate 100% vs sonnet 100% — 
pr_summary: haiku valid-rate 100% vs sonnet 100% — 
## Routing rule implemented

```json
{
  "rerank": {
    "model": "claude-haiku-5-5"
  },
  "codegen": {
    "model": "claude-sonnet-5-5"
  },
  "pr_summary": {
    "model": "claude-haiku-5-5"
  }
}
```

Decision rationale is documented in docs/model-routing.md. Raw per-call records: eval/model_routing_raw.json.
