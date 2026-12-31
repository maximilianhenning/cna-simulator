# Automation: autonomous orchestrator, task board, and ownership

## Primary workflow: autonomous orchestrator (Mistral Studio)

The project's primary workflow is the **cna-orchestrator**, deployed on Mistral
Studio as a managed workflow. It runs autonomously on a schedule — no manual
session startup required.

| Workflow | Schedule | Purpose |
| --- | --- | --- |
| `cna-orchestrator` | Every 30 min | Claims ready issues, spawns sandboxed agents, creates PRs, pre-merge review, auto-merges on green CI |
| `cna-issuer` | Daily 06:00 UTC | Deterministically reconciles issues with `docs/scope-baseline.json`; checks board hygiene |

**Deployment:** `cna-orchestrator-worker` on Mistral Studio, built from
[`maximilianhenning/cna-simulator-orchestrator`](https://github.com/maximilianhenning/cna-simulator-orchestrator).
Secrets: `CNA_GITHUB_TOKEN` (fine-grained PAT, scoped to this repo only) and
`MISTRAL_CLIENT_API_KEY`. The PAT never enters the agent sandbox — the sandbox
clones the public repo directly and returns changed file contents; the host
publishes them via the GitHub API.

**Studio URL:** https://console.mistral.ai/build/workflows/deployments/cna-orchestrator-worker

### How a run works

1. `fetch_board` reads open issues labeled `track/*` plus closed issue numbers
   and the ownership map (`docs/automation/ownership.json`).
2. `claim_tasks` selects claimable tasks: `status/ready`, no `status/in-flight`,
   `status/blocked` or `needs-human`, all `depends/<n>` dependencies closed,
   ordered by `priority/*` then issue number, capped at `max_workers` (currently 2).
3. Claimed issues are labeled `status/in-flight`.
4. Per task, in parallel: a worker agent session runs in a Mistral sandbox seeded
   with the repo. Changed files are published on branch `cna/<issue>-<slug>` and
   a PR is opened. Scope-marked issues use `Refs #<issue>`; unmarked legacy issues
   retain `Closes #<issue>`.
5. `pre_merge_review` runs deterministic quality checks (issue reference in PR
   body, scope PRs forbidden from using `Closes`, source attribution in data files,
   test coverage for source changes).
6. The orchestrator polls PR checks and merges only when `evaluate_merge`
   approves: checks green, no `needs-human`/`status/blocked` label, and every
   touched file inside the task track's ownership prefixes.
7. Merged scope issues move to `status/review` and remain open. The issuer closes
   them only after structured completion evidence, explicit retirement, or proven
   replacement; other merged work remains blocked for human review.

### Scope baseline and deterministic issue reconciliation

`docs/scope-baseline.json` is the authoritative structured scope ledger. It covers
all 65 rule sections, eight validation gates, maps, OA/setup, CLI, AI, replay, and
full-campaign validation. It contains detailed implementation packages only where
current repository data supports them; unsupported future detail remains
`awaiting-source` or `awaiting-decomposition`. It is not a full rulebook
transcription and must never be used to invent rule cases or values.

- `docs/scope-overrides.json` contains curated mappings, evidence-backed overrides,
  and bounded future packages. `docs/scope-legacy-issues.json` is the public issue
  snapshot used for deterministic legacy mappings.
- `scripts/build-scope-baseline.mjs` generates `docs/scope-baseline.json` and
  `docs/scope-baseline.md`. Do not hand-edit either generated output.
- Every future data or mechanics PR that changes scope, progress, sources, or
  completion claims must update the structured inputs and run `npm run scope:build`
  followed by `npm run scope:validate`. Prose-only scope changes are insufficient.
- `cna-issuer` reads the structured baseline, not keywords in progress prose. New
  structured packages become bounded issues on its daily run; changed fingerprints
  update the managed issue block while preserving human content and labels.
- Package dependencies are translated to `depends/<issue>` labels when an issue
  exists. A ready package with an unfiled or unproven dependency is filed as blocked.
- Hidden `cna-scope-id` markers provide idempotency. Duplicate or uncertain mappings
  are left unchanged for human attention; closed issues are never reopened.
- Issuer dry-run is the default. Live reconciliation is limited to 20 issue mutations
  per run, re-checks freshness and protection before every write, and never clears
  `needs-human`, `status/in-flight`, or open-PR protection.
- Broad umbrella issues are not closed merely because a decomposition ticket exists.
  Closure requires completion evidence, explicit retirement, or proven replacement.

### Safety properties

- The PAT is scoped to this repo only — workers cannot modify the orchestrator
  repository.
- Merge policy is deterministic code (`worker/cna/policy.py`), not model judgment.
- Pre-merge review catches structural issues CI misses.
- Worker sessions cap at 512 iterations, with a 110-minute agent wait inside a
  120-minute activity ceiling so timed-out work can be collected.
- `needs-human` is manual-only: deterministic reconciliation repairs orphaned
  labels but never clears human escalations automatically.
- `worker/cna/memory.py` rejects direct PDF reads and binary-shell shortcuts,
  truncates large tool results, and bounds image payloads (24 images / 16MB per session).
- Dry-run mode available for manual triggers: `{"dry_run": true}`.

### Manual fallback

If the orchestrator is unavailable, the manual coordination model (below) remains
as a fallback. Manual Vibe sessions can claim issues, do work, and open PRs using
the same label conventions and ownership rules.

---

## Task board and labels

Tasks are GitHub issues in this repository. Labels have these meanings:

- `track/map`, `track/data`, `track/mechanics`: owning track (legacy, broad).
- `track/map-section-a` through `track/map-section-e`: per-section map terrain
  ownership (enables parallel map work via sharded files).
- `track/scope`, `track/cli`, and `track/ai`: baseline decomposition, CLI, and AI work.
- `status/ready`: eligible for claiming, subject to all dependencies being closed.
- `status/in-flight`: claimed by a run; excluded from claiming.
- `status/review`: merged scope work awaiting baseline evidence or human release;
  excluded from claiming and routine issuer updates.
- `status/blocked` or `needs-human`: cannot proceed without the stated resolution.
- `priority/high`, `priority/normal`, `priority/low`: claim ordering.
- `depends/<issue-number>` or `depends-on: #n` in the body: every dependency must
  be closed before claiming.
- `auto-decomposed`: legacy label used by the old keyword-based issuer; baseline
  issues instead carry a hidden `cna-scope-id` marker and managed body block.

## File ownership and parallelism

`docs/automation/ownership.json` is authoritative. The orchestrator's merge
policy enforces ownership at merge time.

Map terrain is **sharded** into `src/scenario/map-terrain/section-{a,b,c,d,e}.ts`,
enabling parallel work on different map sections. Shared map files
(`map-features.ts`, `map-grid.ts`, `locations.ts`) still require serialised
integration. Mechanics remains single-writer for `src/engine/`.

Shared files — `docs/rules-coverage.md`, `docs/source-issues.md`,
`docs/scope-overrides.json`, `docs/scope-baseline.json`, `docs/scope-baseline.md`,
`docs/automation/`, `README.md`, `package.json`, `tsconfig.json`, CI — require
small additive edits. Never revert another session's entries. The scope builder,
validator, and legacy snapshot are owned by `track/scope`; all implementation
tracks may update their package's structured baseline evidence.

Progress logs are **per-track** to enable parallel work without merge conflicts:
- `docs/automation/progress-log-map.md` — map track entries
- `docs/automation/progress-log-data.md` — data track entries
- `docs/automation/progress-log-mechanics.md` — mechanics track entries
- `docs/automation/progress-log.md` — coordinator/setup entries only

Each worker appends only to their own track's log. Do not edit other tracks' logs.

## Branches and pull requests

- Short-lived `cna/<issue-number>-<short-slug>` branches from latest `origin/main`.
- The orchestrator creates branches and PRs automatically. Manual workers follow
  the same convention.
- Stage files by explicit path only. `.gitignore` covers `node_modules/`,
  `dist/`, `.cache/`, `coverage/`.
- Never commit source PDFs, page images, OCR artifacts, or `.cache/` contents.

## Verification

```sh
npm ci
npm test          # build + full Node test suite + script tests
npm run typecheck
npm run build
npm run scope:build
npm run scope:validate
npm run map:manifest   # deterministic map coverage report
```

The orchestrator's pre-merge review checks issue references, source attribution,
test coverage for source changes, and file safety (no binary artifacts, forbidden
directories, or committed source page images).

## Escalation and human involvement

- **Source ambiguities:** file a GitHub Discussion with the conflicting evidence.
  Label the issue `needs-human`. Resolve discussions asynchronously.
- **Blocked tasks:** label `status/blocked` with a concrete reason.
- **Non-routine actions:** force-pushes, branch deletion, hook bypasses,
  deployments, secret changes — always require fresh explicit user approval.

## Binding engineering rules

`docs/NEXT-SESSION-PROMPT.md` section 4 remains binding: no invented rules or
data; source case/chart and PDF page for every transcription; OCR untrusted
until visually checked; every recorded SI decision remains binding; new
ambiguities escalate through `needs-human` or the SI process; no reduced
scenarios or placeholder mechanics; and no synthetic or partial run presented
as a valid campaign or balance result.
