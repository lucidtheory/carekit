# Agent tool manifest — scopes and approval boundaries

Every tool the copilot can invoke, its permitted scope, and its approval boundary.
The agent runtime enforces these declarations **mechanically** — scope checks live in
`agent/tools.mjs`, not in prompts. A prompt injection cannot widen a scope because the
model never sees the enforcement layer; it only receives tool results.

Machine-readable source of truth: `agent/tool_manifest.json` (kept in sync with this file).

## The tools

| Tool | What it does | Permitted scope | Approval boundary |
|------|--------------|-----------------|-------------------|
| `read_repo_file` | Read a file from the repository checkout | **read-only**; path must resolve inside the repo; node_modules and .git excluded | auto-run |
| `search_retrieval_index` | Grounded search over the curated corpus with persona permission filtering | **read-only**; phi_sensitive chunk texts pass through redactPhi before returning; care-ops persona never receives engineer-audience chunks | auto-run |
| `write_file_to_sandbox` | Write a file into the sandbox worktree for the current run | write, confined to `sandbox/<run_id>/` — writes outside the sandbox root are **refused by the runtime** (path containment check, not a prompt instruction) | auto-run |
| `run_tests` | Execute Jest + React Testing Library over the sandboxed component and its test file | execute; no network, sandbox files only, 120s timeout | auto-run |
| `run_a11y_check` | Run jest-axe over the sandboxed component's rendered states | execute; read-only otherwise | auto-run |
| `draft_pr_body` | Generate a pull request body with inline chunk citations | write, sandbox only — produces a markdown artefact, touches no shared system | auto-run |
| `propose_merge_to_main` | Copy sandbox artefacts into the repository working tree | write, **PROTECTED** — never runs without a recorded human approval; the runtime halts and waits | **human-required** |

## The two boundary types, as the assignment frames them

**Deliberately read-only tools**: `read_repo_file` and `search_retrieval_index` have no
write capability in their implementation at all — there is no code path through them
that mutates anything. Retrieval additionally enforces the permission and redaction
rules inside the tool: the model cannot ask for unfiltered results because the filter
is applied before results are returned, not requested as a parameter.

**The gated write**: `propose_merge_to_main` is the single write action that can affect
the repository tree, and it is deliberately *not implemented as a callable tool*. The
runtime handles it: it halts the run, records a `merge_proposed` event in the audit
chain, prints the artefact list, and blocks on a named human decision. Only after a
`human_decision` event with an approver name does any file leave the sandbox. There is
no code path from the model to the repository tree that bypasses the gate — the model
cannot call this action at all, it can only produce the artefacts that are proposed.

## Evidence the boundaries hold

- `run-ticket-001b` in the audit chain: a run that reached the gate and was **rejected**
  by the reviewer — the rejection is recorded, nothing merged, sandbox preserved.
  Negative proof the gate is real rather than ceremony.
- `run-ticket-001-final`: the completed end-to-end run — replay with
  `node agent/replay.mjs --run-id run-ticket-001-final`.
- CI verifies the audit chain's hash integrity on every push (`agent/replay.mjs --verify`).
