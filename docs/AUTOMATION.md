# Manual coordination: task board, ownership, and worker rules

The project uses one coordinator Vibe session and three worker roles: rules,
map, and data. GitHub issues are the task board and source of truth. The legacy
`cna-orchestrator` and GitHub Actions worker are retired; do not restart or
dispatch them. Task policies, ownership validation, and selection scripts remain
available for manual use.

This document is the coordination contract. Its machine-readable ownership
counterpart is `docs/automation/ownership.json`. Restartable prompts for every
role are in `docs/automation/prompts/`.

## Roles and authority

| Role | Responsibility | Limits |
| --- | --- | --- |
| Coordinator | Assigns and claims issues, sequences independent work, reviews PRs, resolves integration conflicts, and verifies `main` | Has standing approval for routine squash merges after reviews and checks; does not self-assign canonical work; non-routine protected actions need fresh approval |
| Rules worker | Implements assigned mechanics issues and tests | One issue at a time; sole writer to `src/engine/`; no map/data edits |
| Map worker | Completes assigned map transcription and verification batches | One issue at a time; no concurrent map writer until files are sharded; no mechanics/data edits |
| Data worker | Transcribes assigned charts, counters, OA, and setup data | One issue at a time; no mechanics/map edits |

Workers open and update draft PRs. They do not push directly to `main` or merge
their own PRs. The coordinator has standing approval for routine merges, so
workers comment when ready for review instead of asking the user to merge. Workers
do not delete branches or force-push without explicit approval.

## Task board and assignments

Tasks are GitHub issues in this repository. Labels have these meanings:

- `track/map`, `track/data`, or `track/mechanics`: exactly one owning track.
- `status/ready`: eligible for coordinator assignment.
- `status/in-flight`: assigned or awaiting integration; not eligible for another assignment.
- `status/blocked` or `needs-human`: cannot proceed without the stated resolution.
- `priority/high`, `priority/normal`, `priority/low`: coordinator ordering only.
- `depends/<issue-number>` or `depends-on: #n` in the body: every dependency must be closed before assignment.

The coordinator follows this assignment protocol:

1. Reconstruct open issues, dependencies, in-flight work, open PRs, and latest `main` CI from GitHub.
2. Select only ready issues whose dependencies are closed and whose files do not conflict with other assignments.
3. Assign at most one issue per worker. Do not manufacture parallelism when dependency chains leave too little independent work.
4. Comment on the issue with the worker role, bounded scope, branch convention, required checks, and shared-file constraints.
5. Move the issue from `status/ready` to `status/in-flight`. Workers must not claim issues themselves.

Session prompts contain no embedded issue numbers or branch names. Workers
discover their current assignment at runtime by querying open issues for their
track and `status/in-flight`, then reading the latest coordinator assignment
comment. They locate existing PRs through closing issue references or task
branches derived from the runtime issue number, and select task policies by
matching the policy's `issue` field. Zero or multiple matches mean stop and
notify the coordinator; never guess or self-claim.

Older progress documents may contain legacy self-claiming instructions; this
document and the coordinator's current assignment take precedence.

## Status and completion

- An issue remains `status/in-flight` while work and review are underway.
- A draft PR means work is in progress. When finished, the worker comments that it is ready for review; the coordinator handles ready-for-review and merge transitions.
- A blocked worker adds `status/blocked` or `needs-human` with a concrete reason and the exact decision or input required.
- The coordinator returns an issue to `status/ready` only when it is genuinely unassigned and eligible again.
- Merge closes an issue only when every acceptance criterion is complete. Partial work must not use `Closes #<issue>`; create explicit follow-up issues for deferred scope.
- Merging an issue's PR is what unblocks its dependents. CI green alone is not completion.

## Merge authority

The user has granted standing approval for routine coordinator squash merges;
per-merge confirmation is not required. Before each merge, the coordinator
verifies that:

- acceptance criteria and review findings are resolved;
- ownership and any task policy are satisfied, with no `status/blocked` or `needs-human` label;
- fresh CI is green and the PR is mergeable;
- integration conflicts are resolved without dropping either side's work.

If any condition fails, the PR remains open and the coordinator reports the
blocker. Standing approval does not cover force-pushes, branch deletion, hook
bypasses, deployments, secret or workflow changes, or other non-routine protected
actions; those require fresh explicit approval.

## Branches and pull requests

- Use a short-lived `cna/<issue-number>-<short-slug>` branch from the latest `origin/main` for each assigned issue.
- Do not create permanent rules, map, or data branches.
- If a task branch or PR already exists, update that exact branch and PR. Never open a replacement for the same assignment.
- Fetch latest `main` before pushing. Resolve conflicts without dropping either side's work; ask the coordinator about nontrivial conflicts.
- Fill in `.github/PULL_REQUEST_TEMPLATE.md`. Include source verification, ownership handoffs, checks, and restart state.
- Stage files by explicit path only. Never use `git add -A` or `git add .`.
- Never commit `.cache/`, `dist/`, `node_modules/`, coverage output, source PDFs, page images, or OCR artifacts.

## File ownership and parallelism

`docs/automation/ownership.json` is authoritative. Workers stay inside their
track plus permitted shared files. Shared files—including rules coverage,
source issues, this directory, `README.md`, `package.json`, `tsconfig.json`, and
CI—require small additive edits and coordinator-serialised integration. Never
revert another session's entries.

Needed changes outside a worker's track are recorded as handoffs in the PR body,
not made silently. Map work remains single-writer until per-section file
sharding is implemented. Mechanics remains single-writer for `src/engine/`.
The coordinator may combine outstanding heads on a local, unpushed integration
branch to detect cross-track regressions.

## Verification and task policies

When `docs/automation/tasks/<issue-number>.json` exists, its scope, paths, source
requirements, and validation rules are binding. If no policy exists, the issue
and ownership map govern; the coordinator may prepare a policy before assignment.

Run the applicable checks before requesting review:

```sh
npm ci
npm test
npm run typecheck
npm run build
```

Remove generated `dist/` before testing after a branch switch so stale compiled
tests cannot contaminate the run. Also run relevant source, manifest, script, or
structured-transcription checks. A task policy with a validator uses final mode:

```sh
base=$(git merge-base origin/main HEAD)
node scripts/validate-worker-change.mjs --repo . --base "$base" --final \
  --task docs/automation/tasks/<issue-number>.json \
  --ownership docs/automation/ownership.json
```

The coordinator requires fresh PR CI and post-merge `main` CI. Local synthetic
tests do not demonstrate full-campaign correctness.

## Checkpoints and restart

Workers commit and push coherent increments rather than leaving the only copy of
work in an interrupted sandbox. Open a draft PR at the first coherent checkpoint
so later checkpoints and progress-log entries can link to it.

Before stopping, comment on the assigned issue with:

- what changed;
- checks run and their results;
- current blockers or ambiguities;
- the exact next action;
- branch and PR links.

Append one entry per session to `docs/automation/progress-log.md` with the date,
issue, track, summary, and real PR URL. Append rather than rewriting earlier
entries; the coordinator resolves append conflicts. Map and mechanics workers
also update their designated progress documents.

On restart, read the issue, all comments, the existing PR and reviews, and the
latest progress documents. Inspect `git status` and fetch `main`; preserve
uncommitted work. Check out the existing task branch, inspect its diff, and run
the relevant tests before making new edits. Reconstruct state from GitHub and
the repository, never from an earlier conversation summary alone.

The coordinator reconstructs the board, PRs, reviews, and CI in the same way and
reports a compact table: issue, worker, branch/PR, status, blockers, and next
integration action.

## Binding engineering rules

`docs/NEXT-SESSION-PROMPT.md` section 4 remains binding: no invented rules or
data; source case/chart and PDF page for every transcription; OCR untrusted
until visually checked; every recorded SI decision remains binding; new
ambiguities escalate through `needs-human` or the SI process; no reduced
scenarios or placeholder mechanics; and no synthetic or partial run presented
as a valid campaign or balance result.
