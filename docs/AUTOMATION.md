# Automation: task board, ownership, and worker rules

This repository is worked on by human sessions and by the `cna-orchestrator`
(Mistral Workflows + sandboxed Agents SDK workers, repo
`maximilianhenning/cna-simulator-orchestrator`). This document is the contract
between them. The orchestrator reads it as the worker prompt's ownership
appendix; its machine-readable twin is `docs/automation/ownership.json`.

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
