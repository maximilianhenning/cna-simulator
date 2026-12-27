# Automation: task board, ownership, and worker rules

This repository is worked on by human sessions, the legacy `cna-orchestrator`
(Mistral Workflows + sandboxed Agents SDK workers, repo
`maximilianhenning/cna-simulator-orchestrator`), and the GitHub Actions worker
pilot in `.github/workflows/worker.yml`. This document is the contract between
them. Workers read it as their ownership appendix; its machine-readable twin is
`docs/automation/ownership.json`.

## Task board

Tasks are GitHub issues in this repository. The orchestrator claims issues
labeled `status/ready` plus exactly one `track/*` label, excluding
`status/in-flight`, `status/blocked`, and `needs-human`. Dependencies are
`depends/<issue-number>` labels or `depends-on: #n` in the body; a task is
claimable only when every dependency issue is closed. Claimed issues receive
`status/in-flight` and a comment. Priorities: `priority/high`, `priority/normal`,
`priority/low`.

Worker PRs contain `Closes #<issue>` so merging resolves the task and unblocks
dependents. A PR that fails CI, touches files outside its track, or carries
`needs-human` is left unmerged with the reason in the run output.

## Actions worker pilot

`.github/workflows/worker.yml` runs every 15 minutes and can also be dispatched
manually. Automatic selection considers only open issues labeled `status/ready`
with exactly one `track/*` label, no `status/in-flight`, `status/blocked`, or
`needs-human` label, and a valid reviewed policy at
`docs/automation/tasks/<issue-number>.json`. The policy issue and track must
match the GitHub issue, and every `depends/<n>` label and `depends-on: #n` body
dependency must be closed. Eligible tasks are ordered by high, normal, then low
priority, with ascending issue number breaking ties. One global concurrency
group allows only one selector/worker run at a time. If nothing is eligible, the
selector succeeds and the worker skips; this is a safe no-op, not a failure.

Manual dispatch accepts an optional explicit issue number for compatibility with
the pilot. Leaving it empty selects the next eligible task, and `dry_run` reports
the selection without starting the worker. Each enabled issue needs a bounded
policy naming its mode, branch, allowed, required, and readable paths, primary
source page, up to eight additional source pages, commit message, and required
source markers. Structured-data policies also define the JSON schema, expected
row counts, output paths, and coverage row. Issue #3 is the initial structured
pilot. Reviewed coding policies now cover mechanics issues #29–#37, #50–#53,
#56, and #61–#66; their dependency chains remain enforced, so preparing the
batch does not make every issue immediately eligible. Data and map issues stay
unactivated until their workers support bounded policies for their distinct data
and image-tooling requirements. Adding an issue to the board does not enable it.

The workflow copies the policy, validator, and generator to runner-local storage
before the agent starts. It pins `mistral-vibe==3.2.9`, uses headless `ask`
approval, and denies access outside the checkout. Structured-data agents receive
only `read_file` and return JSON; a deterministic generator validates the schema
and counts before writing the module, golden tests, and one additive coverage
row. Coding agents receive only `read_file`, `write_file`, and `edit`, with reads
and writes limited to the policy's exact paths. Shell, network, MCP, connectors,
plugins, skills, and subagents are not enabled. The GitHub token is absent during
the agent run. The Mistral key is supplied only to the CLI process; no shell or
other tool is enabled to read its environment or credential files.

Deterministic workflow steps restore only the named source pages, validate task
paths and track ownership, reject raw artifacts and likely secrets, run all
checks including nested test suites, stage explicit paths, and push the task
branch. Mechanics policies require a focused module and test plus integration
through `src/engine/cna/module.ts`; predecessor outputs are readable handoffs,
not write permissions. A draft PR is opened only after those checks pass. The
workflow then appends the progress log with the real PR URL, repeats validation
and checks, and pushes that docs commit. It never auto-merges. An unresolved
source ambiguity fails the run instead of producing a partial PR.

## File ownership

The authoritative map is `docs/automation/ownership.json`: per-track path
prefixes plus a `shared` list owned by every track. Workers must stay inside
their track plus shared files. Shared files (coverage matrix, source issues,
this directory, CI) are edited by many tracks: keep edits small and additive,
rebase before pushing, and never revert another track's entries.

Needed changes outside your track: record them in your PR body as a note for
the owning track instead of editing the files.

## Progress log

Append one entry per session to `docs/automation/progress-log.md` (date, task
issue, track, summary, PR). Map-terrain sessions additionally update
`docs/progress.md` per the existing map workflow; mechanics sessions keep
`docs/mechanics-progress.md`.

## Parallelism requirement: map sharding

All map-terrain work currently writes `src/scenario/map-terrain.ts`. Before
running more than one map task concurrently, split it into per-section modules
(`map-terrain-c.ts`, `map-terrain-e.ts`, ...) with a registry, and update
`ownership.json` accordingly. Until then, map tasks run with `max_workers: 1`.

## Binding rules for every worker

The standing rules in `docs/NEXT-SESSION-PROMPT.md` section 4 apply unchanged:
no invented rules or data, source case/chart + PDF page for every transcription,
OCR untrusted until visually verified, SI-001 through SI-014 binding, new
ambiguities escalated as `needs-human` issues, no reduced scenarios or
placeholder mechanics, tests must pass (`npm test`, `npm run typecheck`,
`npm run build`), files staged by explicit path, and no synthetic or partial run
presented as a valid campaign.
