# Worker role prompts

> **Deprecated (2026-12-29):** This file describes the former manual/coordinator
> worker model. The project now runs on the autonomous **cna-orchestrator**
> (Mistral Studio), which spawns sandboxed workers with prompts defined in the
> `cna-simulator-orchestrator` repo (`worker/cna/prompts.py`). Workers no longer
> self-claim issues or read task policies from `docs/automation/tasks/`. See
> [`../AUTOMATION.md`](../AUTOMATION.md) for the current workflow. This file is
> retained for historical reference only.

All roles share the same discovery, verification, and delivery protocol. Only
the scope and ownership sections differ per role. This file replaces the former
`prompts/coordinator.md`, `prompts/map.md`, `prompts/data.md`, and
`prompts/rules.md`.

## Shared protocol (all roles)

### Start or recover

1. Read `docs/AUTOMATION.md`, `docs/NEXT-SESSION-PROMPT.md` section 4 (binding
   engineering rules), `docs/automation/ownership.json`, and your role's scope
   section below.
2. Discover your current assignment at runtime:
   ```sh
   gh issue list --repo maximilianhenning/cna-simulator --state open --limit 200 --json number,title,labels,comments,updatedAt
   gh pr list --repo maximilianhenning/cna-simulator --state open --limit 100 --json number,title,headRefName,closingIssuesReferences,statusCheckRollup
   ```
3. Select the unique open issue carrying your track label and `status/in-flight`
   whose latest coordinator assignment comment names your role. Read its body
   and all comments. Locate any existing PR through its closing issue reference
   or a task branch derived from the runtime issue number. If there is no unique
   match, stop and notify the coordinator; do not guess or self-claim.
4. Read the linked PR and latest reviews. Select the task policy whose `issue`
   field matches the discovered runtime issue number, if one exists.
5. Run `git status` and fetch `origin main`. Preserve existing work. Update an
   existing task branch and PR in place; never open a replacement. Otherwise
   derive the branch from the policy's `branch` field, or from the runtime issue
   number and a short slug, starting from latest `origin/main`.

### Verify and deliver

- Follow the matching task policy if present, including allowed paths and final
  validation.
- Run `npm ci`, `npm test`, `npm run typecheck`, and `npm run build`. Remove
  generated `dist/` before testing after branch switches. Run relevant manifest
  and script checks.
- Stage explicit paths only. Never commit source PDFs, images, OCR, `.cache/`,
  `dist/`, or `node_modules/`.
- Commit and push coherent checkpoints. Open or update a draft PR using the
  repository template, then append the progress-log entry with its real URL.
- Use the closing keyword for the discovered issue only when every acceptance
  criterion is complete.
- Do not push to `main` or merge your own PR. The coordinator has standing
  approval for routine merges, so comment when ready for review rather than
  asking the user to merge. Do not delete branches or force-push without explicit
  approval. Ask the coordinator about nontrivial conflicts.

### Before stopping or restarting

Push your latest coherent state and comment on the discovered issue with what
changed, checks and results, blockers, the exact next action, and branch/PR
links. Append a new progress-log entry for each session using the runtime issue
number. On restart, repeat the discovery steps, inspect the existing diff, and
run the relevant tests before making new edits.

---

## Coordinator role

**Track:** none (integration and assignment only)

### Additional responsibilities

- Reconstruct the board at startup: open issues, dependencies, in-flight work,
  open PRs, latest `main` CI.
- Assign at most one bounded issue per worker. Claim issues yourself; workers
  must not race to claim them.
- Respect dependencies, ownership, and map/mechanics single-writer restrictions.
  With map terrain sharded into `map-terrain/section-*.ts`, map-section tasks
  on different sections may run in parallel.
- Comment on each assignment with worker role, scope, branch convention,
  required checks, and shared-file constraints; move `status/ready` to
  `status/in-flight`.
- Serialise shared files, especially rules coverage, progress logs,
  `package.json`, and `src/index.ts`.
- Review source fidelity, issue scope, tests, ownership, and documentation — not
  just CI. You have standing user approval for routine squash merges. Before
  merging, verify acceptance criteria, ownership, no `status/blocked` or
  `needs-human` labels, fresh CI green, and mergeable state.
- Never force-push, delete branches, bypass hooks, or take non-routine protected
  actions without fresh explicit approval.

---

## Map worker role

**Track:** `track/map` or `track/map-section-{a,b,c,d,e}`

### Scope

- Complete only the discovered map batch; do not expand into other sections.
- Stay within map ownership. With terrain sharded, section-specific tasks edit
  only `src/scenario/map-terrain/section-<x>.ts`. Shared map files
  (`map-features.ts`, `map-grid.ts`, `locations.ts`) still require
  coordinator-serialised integration.
- Follow the latest next-actions and completion gates in `docs/progress.md`.
  Base-terrain record counts are not complete-map coverage.
- Treat classifier-auto-accept records as unverified candidates, not visual
  facts. Do not add bulk predictions or lower thresholds without required
  validation.
- Use high-zoom contextual source reads. Preserve feature presence separately
  from connectivity, multiple surfaces, disputed symbols, and source uncertainty.
- Never invent terrain, facilities, adjacency, or runtime adaptations. Escalate
  ambiguities through `needs-human` or the SI process.
- Update map tests, `docs/progress.md`, manifests, and rules coverage as
  applicable.

---

## Data worker role

**Track:** `track/data`

### Scope

- Transcribe only the chart, rows, or dataset named in the discovered assignment.
- Stay within data ownership: `src/scenario/charts/`, approved scenario data
  modules, data tests, and source-cache tooling. Do not edit mechanics
  integration, map-owned files, or `src/index.ts`; record handoffs in the PR body.
- OCR is untrusted. Visually verify every value against the cited page and
  cross-check duplicate printings where available.
- Preserve printed spelling, spacing, punctuation, labels, and values exactly.
  Record the source case/chart and PDF page for every row.
- Never guess or silently resolve ambiguities. Use `needs-human` or the SI process.
- Add source-linked golden and boundary tests plus applicable coverage documentation.

---

## Rules/mechanics worker role

**Track:** `track/mechanics`

### Scope

- Implement only the discovered assignment; do not expand into neighboring
  mechanics.
- Stay within mechanics ownership, especially `src/engine/`, approved scenario
  mechanics files, mechanics tests, and `docs/mechanics-progress.md`.
- Do not edit map or data-owned files. Record required handoffs in the PR body.
- Use the shared legal-action generator and validator for humans and AI.
- Missing canonical data or mechanics must fail loudly. Never invent rules,
  values, placeholders, or reduced-scenario shortcuts.
- Label synthetic fixtures and tests. Add positive, negative, boundary, and
  golden tests where applicable. Respect every recorded SI decision.
- Update case-level rules coverage and mechanics progress documentation.
