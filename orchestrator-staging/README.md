# cna-orchestrator

Autonomous workforce orchestrator for [maximilianhenning/cna-simulator](https://github.com/maximilianhenning/cna-simulator).
One manually started run claims ready tasks from the simulator's GitHub issue task
board, runs up to `max_workers` sandboxed coding agents in parallel, publishes their
work as pull requests, and squash-merges the PRs that pass CI and the track
file-ownership policy.

Built on Mistral Workflows (`mistralai-workflows` v4) with Agents SDK
(`mistralai-agents`) worker sessions in `MistralSandbox`. All GitHub access uses one
fine-grained PAT read from the `CNA_GITHUB_TOKEN` environment variable, inside
activities only. The PAT never enters the agent sandbox: the sandbox receives a
repo tarball and returns changed file contents; the host publishes them via the
GitHub API.

## How a run works

1. `fetch_board` reads open issues labeled `track/*` plus closed issue numbers and
   the ownership map (`docs/automation/ownership.json`, `docs/AUTOMATION.md`).
2. `claim_tasks` (pure logic) selects claimable tasks: label `status/ready`, no
   `status/in-flight`, `status/blocked` or `needs-human`, all `depends/<n>`
   dependencies closed, ordered by `priority/*` then issue number, capped at
   `max_workers`.
3. Unless `dry_run` is set, claimed issues are labeled `status/in-flight`.
4. Per task, in parallel (`asyncio.gather`): a worker agent session runs in a
   Mistral sandbox seeded with the repo; its changed files are published on branch
   `cna/<issue>-<slug>` and a PR is opened (`Closes #<issue>`).
5. The orchestrator polls PR checks and merges only when `evaluate_merge` approves:
   checks green, no `needs-human`/`status/blocked` label, and every touched file
   inside the task track's ownership prefixes. Otherwise the PR is left for a human
   with the reason in the run output.

## Task board label conventions

| Label | Meaning |
| --- | --- |
| `track/map`, `track/data`, `track/mechanics`, `track/cli`, `track/ai` | Work track (required for a task) |
| `status/ready` | Claimable |
| `status/in-flight` | Claimed by a run; excluded from claiming |
| `status/blocked` | Excluded from claiming and merging |
| `needs-human` | Requires the user's decision; never auto-merged |
| `priority/high`, `priority/normal`, `priority/low` | Claim ordering |
| `depends/<issue-number>` | Claim only after that issue is closed (or `depends-on: #n` in the body) |

## Prerequisites

- Mistral organization with pay-as-you-go enabled (managed deployment cap: 3).
- Mistral GitHub App installed on this repository.
- Workspace secret `CNA_GITHUB_TOKEN`: fine-grained PAT scoped to
  `maximilianhenning/cna-simulator` only, with Contents, Issues and Pull requests
  read/write and Actions read. Bound to the deployment as env var `CNA_GITHUB_TOKEN`.
- Optional env vars: `CNA_REPO` (default `maximilianhenning/cna-simulator`),
  `CNA_WORKER_MODEL` (default `mistral-large-4`).
- Deployer roles: Workflows access; `cloud_user` for the worker sandboxes.
- On the simulator repo: a ruleset on `main` requiring a pull request and passing
  CI, so every write (including auto-merges) goes through PR + checks.

## Local development and testing

```sh
bun install
uv sync --all-packages

# Unit tests for board parsing, claiming, merge policy, prompts, GitHub client
cd apps/worker && uv run --all-packages pytest tests/ -o asyncio_mode=auto

# Workflow test runs on the in-process test worker: synthetic fixture, no secrets, no mutations
uv run --all-packages pytest tests/test_orchestrator.py -o asyncio_mode=auto -o asyncio_default_fixture_loop_scope=session

# Optional: test_workflow.py runs against the live Workflows API and needs a real MISTRAL_API_KEY in .env
uv run --all-packages python ../../.agents/skills/capability-workflows/scripts/test_workflow.py \
  src/worker/workflows/orchestrator.py --input '{"fixture": "demo", "dry_run": true}' --timeout 60

# Static checks (from the app root)
bunx nx run quality:fix
bunx nx run quality:lint
bunx nx run quality:fmt-check
bunx nx run quality:typecheck
bunx nx run worker:semgrep
```

## Deploy and run

```sh
git push origin main        # deploys build the pushed commit
mistral apps deploy         # creates managed deployment cna-orchestrator-worker
```

Start a run from Studio (Workflows -> cna-orchestrator -> Start Workflow) or the API:

```json
{"dry_run": true, "max_workers": 2}
```

`dry_run` defaults to `true`: a dry run reports the claim plan and touches nothing.
Real runs need `{"dry_run": false, "max_workers": 2}` and the prerequisites above.
`fixture: "demo"` runs entirely on synthetic in-code data for testing; it never
touches GitHub or sandboxes.

## Safety properties

- Dry-run default; fixture runs are fully synthetic.
- Idempotency: branch creation tolerates existing refs, PR opening reuses an
  existing open PR for the branch, merging an already-merged PR is a no-op,
  `run_agent` and `merge_pr` run with `retry_policy_max_attempts=1`.
- The PAT is scoped to the simulator repo only, so workers cannot modify this
  orchestrator repository.
- Merge policy is deterministic code (`worker/cna/policy.py`), not model judgment.

## Known limitations (v1)

- The sandboxed worker path (`worker/cna/runner.py`) is written against the
  documented Agents SDK API but has not yet run against a live deployment; the
  first real run is a pilot on one low-risk task.
- Parallel map-terrain tasks require the file sharding described in
  `docs/AUTOMATION.md` in the simulator repo; until then, schedule map tasks
  sequentially (`max_workers: 1` for map-only boards).
- Check polling waits up to `max_wait_minutes` per PR; longer CI means the PR is
  left unmerged with reason `checks pending` for a later run.
