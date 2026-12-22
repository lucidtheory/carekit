# Retrieval evaluation report

Generated: 2026-12-22T08:29:19.395Z — eval/retrieval_queries.json (24 labelled pairs)

## Headline metrics

| Metric | Value |
|--------|-------|
| recall@1 | 95.8% |
| recall@3 | 100.0% |
| recall@5 | 100.0% |
| citation accuracy (top-1 correct source) | 95.8% |

## Per category

| Category | n | recall@1 | recall@5 |
|----------|---|----------|----------|
| design-system | 7 | 100.0% | 100.0% |
| api-contract | 6 | 100.0% | 100.0% |
| clinical-workflow | 7 | 100.0% | 100.0% |
| codebase | 4 | 75.0% | 100.0% |

## Per query

| id | category | rank of first expected source | top-1 source | correct |
|----|----------|------|---------|---------|
| DS-01 | design-system | 1 | docs/design-system/components.md | yes |
| DS-02 | design-system | 1 | docs/design-system/components.md | yes |
| DS-03 | design-system | 1 | docs/design-system/tokens.md | yes |
| DS-04 | design-system | 1 | docs/design-system/components.md | yes |
| DS-05 | design-system | 1 | docs/design-system/components.md | yes |
| DS-06 | design-system | 1 | docs/design-system/tokens.md | yes |
| DS-07 | design-system | 1 | docs/design-system/components.md | yes |
| API-01 | api-contract | 1 | docs/api-contract.graphql | yes |
| API-02 | api-contract | 1 | docs/api-contract.graphql | yes |
| API-03 | api-contract | 1 | docs/api-contract.graphql | yes |
| API-04 | api-contract | 1 | docs/api-contract.graphql | yes |
| API-05 | api-contract | 1 | docs/api-contract.graphql | yes |
| API-06 | api-contract | 1 | docs/api-contract.graphql | yes |
| CW-01 | clinical-workflow | 1 | docs/clinical-workflow-spec.md | yes |
| CW-02 | clinical-workflow | 1 | docs/clinical-workflow-spec.md | yes |
| CW-03 | clinical-workflow | 1 | docs/clinical-workflow-spec.md | yes |
| CW-04 | clinical-workflow | 1 | docs/clinical-workflow-spec.md | yes |
| CW-05 | clinical-workflow | 1 | docs/clinical-workflow-spec.md | yes |
| CW-06 | clinical-workflow | 1 | docs/clinical-workflow-spec.md | yes |
| CW-07 | clinical-workflow | 1 | docs/clinical-workflow-spec.md | yes |
| CB-01 | codebase | 1 | src/design-system/Button/Button.tsx | yes |
| CB-02 | codebase | 1 | src/design-system/tokens.ts | yes |
| CB-03 | codebase | 2 | docs/design-system/components.md | **no** |
| CB-04 | codebase | 1 | corpus/fixtures/members_synthetic.json | yes |

Method: persona=engineer, k=5, hybrid scoring (OpenAI text-embedding-3-small cosine + 0.15 lexical tiebreak). A hit means any top-k chunk comes from an expected file.
