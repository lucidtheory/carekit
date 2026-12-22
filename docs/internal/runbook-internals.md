# INTERNAL — Agent sandbox internals

Version: 0.2 — Audience: engineer only.

How the agent write path works internally: write_file operations target a sandbox
worktree, never the main checkout. The gate check compares the target ref against
the protected branch list before any write flush. Test execution runs with a
network-disabled environment. The PR body drafter only receives redacted context.

Do not document these mechanics in care-ops facing material; care-ops staff only
need to know that a human approves every change before merge.
