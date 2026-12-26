# Temporary orchestrator staging area — retrieve, then delete this folder

This folder is a byte-for-byte copy of commit `330a769`
("feat: scaffold cna-orchestrator with sandboxed worker agents and task-board claiming")
from `maximilianhenning/cna-simulator-orchestrator`. It was staged here only because
that repository was not writable from the session that built it.

## Instructions for the retrieval session

1. Copy this folder's **contents** (not the folder itself) into the root of
   `maximilianhenning/cna-simulator-orchestrator`, preserving all paths. The target
   repo is empty; this becomes its initial commit on `main`.
2. Commit with the original message:
   `feat: scaffold cna-orchestrator with sandboxed worker agents and task-board claiming`
   and push `main`.
3. Verify in the orchestrator repo: `uv lock` succeeds, then from `apps/worker`:
   `uv run --all-packages pytest tests/ -o asyncio_mode=auto` (33 tests),
   `bunx nx run worker:typecheck`, `bunx nx run worker:semgrep` from the app root.
4. Delete this `orchestrator-staging/` folder from `cna-simulator` in a separate
   commit and push. Do not retain it: the orchestrator must live in its own repo so
   that worker credentials scoped to `cna-simulator` cannot modify their controller.

## Verification evidence at staging time

- 33 tests passed (board, claiming, policy, prompts, GitHub client with mocked
  transport, plus 2 end-to-end workflow executions on the in-process test worker).
- `ty` typecheck clean; semgrep 24 rules, 0 findings.
- The sandboxed worker path (`apps/worker/src/worker/cna/runner.py`) is written
  against the documented Agents SDK API but has not run against a live deployment;
  the first real run should be a single low-risk pilot task.

See `README.md` in this folder for architecture, prerequisites, deploy and run
instructions, and `scripts/seed_task_board.sh` for idempotent task-board seeding.
