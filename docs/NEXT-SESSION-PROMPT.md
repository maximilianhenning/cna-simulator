# CNA Simulator — continuation prompt (self-contained, safe for a fresh session)

Paste everything below this line into a new session. It is self-contained: all context a
new session needs is here or in the repo docs. Last updated 2026-12-27.

---

You are continuing work on a headless simulator for the original SPI 1979 board game
*The Campaign for North Africa: The Desert War 1940–43* (CNA). This prompt is
self-contained; do not ask the user for context recorded here or in the repo docs.

## 0. Repository, workflow, stack

- GitHub repo: `maximilianhenning/cna-simulator` (gh CLI authenticated). Local path:
  `/workspace/github__maximilianhenning__cna-simulator`. If absent, clone with:
  `gh repo clone maximilianhenning/cna-simulator /workspace/github__maximilianhenning__cna-simulator -- --depth 1`
- Integration branch: `main`. Workers derive short-lived task branches at runtime
  from the discovered issue and matching policy, and use draft PRs. The
  coordinator has standing approval for routine squash merges after reviews and
  checks; workers never push directly to `main` or merge their own PRs. The
  legacy orchestrator and Actions worker are retired; do
  not restart them. Read `docs/AUTOMATION.md` and the assigned role prompt in
  `docs/automation/prompts/` before starting.
- Focused commits are staged by explicit file path. Never `git add -A` (there is
  no `.gitignore`): never commit `.cache/`, `dist/`, `node_modules/`, coverage
  output. No force-push, no bypassing hooks.
- Stack: TypeScript on Node.js >= 22, zero runtime dependencies, built-in `node:test`.
  Do not add dependencies without justification.
- Commands: `npm ci` · `npm test` (build + all tests) · `npm run typecheck` ·
  `npm run build` · `npm run verify:sources` · `npm run cache:rebuild` ·
  `npm run cache:fetch -- --only <sourceId>` (targeted single-PDF restore) ·
  `npm run map:manifest` (deterministic layered map coverage report).
  Baseline as of 2026-12-27: 288 Node tests plus 33 script tests pass, typecheck clean.

## 1. First actions in any new session (in order)

1. Read `docs/AUTOMATION.md` and your role prompt in `docs/automation/prompts/`.
   Discover your current assignment at runtime by querying open GitHub issues and
   PRs with `gh`, selecting the unique in-flight issue with your track label and
   latest coordinator assignment comment, and reading its body, comments, linked
   PR, and reviews. No issue numbers or branch names are embedded in the prompts.
   Do not self-assign or guess when the match is missing or ambiguous. Then run
   `git status` / `git log --oneline -20` and preserve unrelated work. Role progress
   documents provide technical next actions only within that assignment. Read other
   docs (`README.md`, `docs/sources.md`, `docs/rules-coverage.md`,
   `docs/source-issues.md`, `docs/architecture.md`, `docs/source-cache.md`,
   `docs/balance-reporting.md`) only when the task needs them.
2. Verify the committed state — this needs no cache. Route noisy output to log
   files and read only the tails; session context is a limited resource:
   ```sh
   npm ci > /tmp/npm-ci.log 2>&1
   rm -rf dist
   npm test > /tmp/npm-test.log 2>&1 && npm run typecheck > /tmp/typecheck.log 2>&1
   tail -5 /tmp/npm-test.log /tmp/typecheck.log
   ```
   If tests or typecheck fail, stop and report the exact errors before anything else.
3. **Restore only the cache inputs the current batch needs — a full cache rebuild is
   NOT a per-session requirement.** The local OCR cache (`.cache/`) does not survive
   sandbox wipes, but committed data and tests never need it. For source work, fetch
   just the relevant PDF (each download is SHA-256/size-verified against the pinned
   manifest) and render only the page images you need; see "Targeted restore" in
   `docs/source-cache.md` for copy-paste commands (e.g. `node
   scripts/build-component-cache.mjs fetch --only S6.10` for map work, ~49 MB instead
   of the full ~280 MB). For S1, use `npm run cache:chunks -- --pages N-M` followed by
   `npm run cache:render -- --pages N-M --dpi 150 --out /tmp/cna-s1` to build and read
   only the overlapping cached chunks; original PDF page citations are preserved. Full
   `npm run cache:rebuild` + `npm run verify:sources` is an occasional integrity audit
   and disaster-recovery path, not session startup.

## 2. What the project is — and its current honest state

- **Goal (unchanged):** a complete headless simulator of the FULL overall campaign
  scenario from its official initial setup to a rules-valid conclusion — autonomous
  AI-vs-AI play, human-directed inspection/play, deterministic save/load/replay, and
  full-campaign balance analysis. No reduced scenario, no vertical slice, no generic
  WWII wargame, no placeholder mechanics, no invented rules, no AI-only exemptions.
- **Current state: INCOMPLETE — do not present it as otherwise.** The official
  campaign is not playable. See `docs/progress.md`, `docs/mechanics-progress.md`,
  `docs/map-completion-plan.md`, and `docs/rules-coverage.md` for the latest
  verified counts, mechanics, and gates; older summaries may be stale.
  What exists: a generic deterministic engine and AI/batch infrastructure; a
  partial CNA RulesModule with an executable 64-node phase graph, M0–M2, and
  in-progress M3 movement mechanics; source-attributed scenario/data fragments;
  and a layered map manifest with visual and classifier-candidate records.
  What does NOT exist: complete official setup, map, OA/counter/chart data,
  complete land/air/logistics mechanics, a CLI, canonical CNA AI policies,
  full-campaign validation, or balance runs. Synthetic and partial runs are not
  valid campaign results or balance evidence.

## 3. Sources and the binding S5 decision

- **Canonical baseline:** original SPI 1979 printing (S1) + September 1979
  errata/addenda (S2/S4). Registered sources with URLs and pinned SHA-256 hashes:
  S1 (192-page rulebook scan), S2 (errata), S4 (complete addenda, grognard.com),
  S6.1–S6.10 (split component scans from spigames.net, including dedicated
  `CNA_Maps.pdf`, `CNA_Counters.pdf`, and per-player chart PDFs). Registry:
  `docs/sources.md`; hashes/paths: `docs/source-cache-manifest.json`.
- **S5 decision (binding):** the later-errata lead (*Strategy & Tactics* #78,
  Jan/Feb 1980, p. 37) could not be located by anyone. On 2026-12-25 the user
  explicitly directed the project to **proceed without S5**. Recorded as project
  decision **SI-013** in `docs/source-issues.md`. Do not re-open S5 as a blocker;
  do not claim later-errata completeness; never present the waiver as official
  errata. If S5 content ever surfaces, overlay it as errata with full references
  and re-check affected transcriptions.
- **Provenance/copyright rules (binding):** community-hosted scans have unverified
  distribution rights — keep that documented. No pirated material, no bypassing
  access controls. Commit only factual simulation data with source attribution;
  never commit scans, page images, OCR transcripts, maps/counter artwork, or
  substantial rule text (all raw cache files stay untracked in `.cache/`).
- **OCR is untrusted until checked against the page image.** Known scan defects:
  S6.7 composite log sheets mix orientations within a page (top half upside down;
  use the upright S6.8 one-per-page variant); S6.10 map pages are rotated and
  S1 PDF page 189 is Map B with empty OCR — all flagged `requiresVisualTranscription`
  in the manifest. Dense tables, identifiers, parentheses, and dice ranges always
  need visual verification.

## 4. Standing engineering rules (binding, from the original request)

- Every rule area gets case-level entries in `docs/rules-coverage.md` linking:
  source case/chart + PDF page → engine module + internal rule ID → positive,
  negative, boundary, and golden tests. Label synthetic tests synthetic; encode
  official rules examples as golden tests.
- Ambiguity protocol: check duplicate printings (S1 vs S6) and zoomed page reads
  first; then community consensus (non-authoritative evidence only); then an
  explicit project decision logged as a new SI-xxx in `docs/source-issues.md`.
  Every recorded ruling in `docs/source-issues.md`, including later additions, is
  binding — do not silently revisit them. Never present project decisions or
  community interpretations as official errata.
- Engine architecture (see `docs/architecture.md`): pure rules engine separate from
  CLI/persistence/AI/reporting; ONE legal-action generator and validator shared by
  human and AI; serializable actions with stable IDs; explicit phases/active
  player/pending decisions; append-only event log with rule IDs; seeded deterministic
  RNG with no wall-clock dependence; versioned save/load with replay divergence
  detection; state invariants that fail loudly; referee and player-specific views.
- Batch/action limits must be reported as `unfinished`, never as draws, victories,
  or successful validation.
- Never alter official rules or values to improve balance. Experimental variants
  must be separately named, disabled by default, labeled non-canonical.
- Balance claims require adequate samples and uncertainty (Wilson intervals already
  in `src/ai/statistics.ts`); distinguish engine correctness from policy strength;
  report policy limitations (pass loops, invalid actions, avoidance of major systems).

## 5. Remaining work plan (coordinator sequences assignments)

- **Phase 1 — Static data transcription (largest work package; coordinator sequences it with other tracks):**
  complete map/hex grid and connections (S6.10 + S1 map pages, visual transcription),
  all counters (S6.9), full OA/arrival/production charts, all unit characteristics
  rows, every chart/table. Data-driven modules in `src/scenario/` with source
  references and tests; validate the Section 60 initial setup. Cross-check S6 against
  S1 as duplicate printings before logging any ambiguity.
- **Phase 2 — CNA RulesModule** completing the `RulesModule` interface in
  `src/engine/engine.ts`: executable phase graph derived from
  `src/scenario/sequence.ts`; Land game (sections 5–31) → Air (33–46) →
  Logistics (48–57) → scenario setup/termination (59–64); complete legal-action
  generation per phase with identical human/AI validation.
- **Phase 3 — CLI:** validate scenario data and saves; start the full campaign with
  a seed; run autonomously; step by action/phase/turn; list legal actions and apply
  by ID; pause/resume via checkpoints; inspect turn/phase/units/supply/VP/events;
  explain events via the coverage matrix; save/load/replay/verify; JSON export with
  human-readable summaries.
- **Phase 4 — Canonical AI policies:** random-legal baseline, deterministic CNA
  heuristic, scenario-aware policies — all through the same legal-action generator.
- **Phase 5 — Validation and balance:** at least one full campaign from official
  setup to a rules-valid terminal state with deterministic replay verification;
  soak tests for deadlocks/loops/corruption; batch self-play reports with
  wins/losses/draws/unfinished, campaign length, VP progression, losses by side and
  category, supply failures, illegal-action attempts, per-seed records, sample sizes
  and confidence intervals, code revision and rules-coverage status.
- **Definition of done:** every in-scope rule implemented and represented in the
  coverage matrix; official setup playable through all phases to a valid conclusion;
  human and AI use identical validation; checkpoints/save/load/replay work during a
  full campaign; rule tests plus a full-campaign integration/replay test pass;
  balance tooling runs complete campaigns with statistical caveats; no canonical
  placeholders, omitted mechanics, or undocumented deviations; documentation and
  verification commands current. The S5 waiver (SI-013) is an accepted documented
  limitation, not a blocker.

## 6. Gotchas learned the hard way (do not rediscover)

- `.cache/` is ephemeral — restore only what the current task needs (`fetch --only
  <sourceId>` + single-page renders, see "Targeted restore" in `docs/source-cache.md`);
  run full `npm run cache:rebuild` only for integrity audits or disaster recovery.
- Tesseract: concurrent default-threaded instances starve each other (OpenMP
  spin-waiting). The build script sets `OMP_THREAD_LIMIT=1`; keep that pattern in
  any new OCR tooling.
- The `analyze_image` tool normalizes image orientation — never trust it for
  rotation/mirroring judgments; verify programmatically (pixel comparisons, OCR
  confidence scoring across rotations).
- Sandbox shell calls time out (~570 s): make long jobs resumable and budget-aware
  (see `scripts/build-component-cache.mjs` for the pattern).
- `tsc` is not global; always `npm ci` first. Node >= 22 required.
- No `.gitignore` exists: stage files by explicit path, every time.

## 7. Recommended first task

Do not self-assign work. The coordinator starts by reconstructing the issue board,
open PRs, reviews, dependencies, and CI, then assigns independent bounded issues
to the rules, map, and data workers. Workers follow their discovered assignment
and role prompt, update existing branches and PRs in place, and checkpoint
recoverable work.
Role-specific next actions in the progress documents are technical inputs to an
assignment, not permission to start unassigned work.
