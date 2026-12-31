# CNA Simulator — binding rules and project context

This file contains the binding engineering rules and essential project context
for any session (human or agent). Last updated 2026-12-31.

For task board operations, role responsibilities, and the coordination contract,
see [`AUTOMATION.md`](AUTOMATION.md). (The former `automation/roles.md` described
the retired manual-worker model and is deprecated.)
For a complete documentation index, see [`README.md`](README.md). For work scope,
package dependencies, sources, and completion evidence, see the generated
[`scope-baseline.md`](scope-baseline.md) and authoritative
[`scope-baseline.json`](scope-baseline.json).

## 0. Repository, workflow, stack

- GitHub repo: `maximilianhenning/cna-simulator` (gh CLI authenticated).
- Integration branch: `main`. The orchestrator derives short-lived task branches
  (`cna/<issue>-<slug>`) from the claimed issue and opens PRs.
- The orchestrator (`cna-orchestrator` on Mistral Studio) runs autonomously on a
  30-minute schedule, claiming ready issues, spawning sandboxed workers, and
  auto-merging PRs that pass CI and ownership checks.
- Stack: TypeScript on Node.js >= 22, zero runtime dependencies, built-in
  `node:test`. Do not add dependencies without justification.
- Commands: `npm ci` · `npm test` (build + all tests) · `npm run typecheck` ·
  `npm run build` · `npm run scope:build` · `npm run scope:validate` ·
  `npm run verify:sources` · `npm run map:manifest`.

## 4. Standing engineering rules (binding, from the original request)

- The structured scope baseline is authoritative for package boundaries and
  dependencies. It covers all 65 sections and eight gates but is detailed only
  where evidence exists; never turn `awaiting-source` or `awaiting-decomposition`
  into invented implementation detail. Update structured inputs and regenerate
  with `npm run scope:build`, then run `npm run scope:validate`; do not hand-edit
  generated outputs or claim completion without objective evidence.
- Scope-marked issues use `Refs #<issue>` in PRs and move to `status/review` after
  merge. Only `cna-issuer` closes them after completion evidence, explicit
  retirement, or proven replacement. Unmarked legacy issues retain `Closes #<issue>`.
- Every rule area gets case-level entries in `docs/rules-coverage.md` linking:
  source case/chart + PDF page → engine module + internal rule ID → positive,
  negative, boundary, and golden tests. Label synthetic tests synthetic; encode
  official rules examples as golden tests.
- Ambiguity protocol: check duplicate printings (S1 vs S6) and zoomed page reads
  first; then community consensus (non-authoritative evidence only); then an
  explicit project decision logged as a new SI-xxx in `docs/source-issues.md`.
  Every recorded ruling in `docs/source-issues.md`, including later additions,
  is binding — do not silently revisit them. Never present project decisions or
  community interpretations as official errata.
- Engine architecture (see `docs/architecture.md`): pure rules engine separate
  from CLI/persistence/AI/reporting; ONE legal-action generator and validator
  shared by human and AI; serializable actions with stable IDs; explicit
  phases/active player/pending decisions; append-only event log with rule IDs;
  seeded deterministic RNG with no wall-clock dependence; versioned save/load
  with replay divergence detection; state invariants that fail loudly; referee
  and player-specific views.
- Batch/action limits must be reported as `unfinished`, never as draws,
  victories, or successful validation.
- Never alter official rules or values to improve balance. Experimental variants
  must be separately named, disabled by default, labeled non-canonical.
- Balance claims require adequate samples and uncertainty (Wilson intervals
  already in `src/ai/statistics.ts`); distinguish engine correctness from policy
  strength; report policy limitations (pass loops, invalid actions, avoidance of
  major systems).
- OCR is untrusted until checked against the page image. Dense tables,
  identifiers, parentheses, and dice ranges always need visual verification.
- Provenance/copyright rules (binding): community-hosted scans have unverified
  distribution rights. No pirated material, no bypassing access controls. Commit
  only factual simulation data with source attribution; never commit scans, page
  images, OCR transcripts, maps/counter artwork, or substantial rule text.
