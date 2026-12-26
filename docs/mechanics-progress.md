# Mechanics layer progress and resume log

This log is owned by the mechanics session(s). The map session owns
`docs/progress.md`; do not edit that file. Last updated: 2026-12-26 (M0+M1+M2
committed). Baseline at session start: 174/174 tests, typecheck clean.
After M0+M1: 207/207. After M2: 224/224 tests, typecheck clean.

## Current state: M0, M1 and M2 complete; M3 (movement/stacking/ZOC) is next

The simulator is still INCOMPLETE and the official campaign is not playable.
What is now engine-integrated (code + tests + coverage entries):

- **M0 — CNA state model + module skeleton** (`src/engine/cna/state.ts`,
  `src/engine/cna/module.ts`):
  - `CNAState extends EngineState` with phase cursor, initiative/weather
    sub-state, per-OS flags, unit/formation registries, hex-occupancy helper,
    and an explicit `setupBlockers` list (`CNA_SETUP_BLOCKERS`, 8 entries).
  - `CnaModule implements RulesModule<CNAState>`; `createInitialState`
    assembles only what canonical data supports (campaign position, phase
    cursor, initiative context from S1 60.31/31.0, empty unit/formations) and
    every mechanic that needs untranscribed data fails loudly:
    `MissingCanonicalDataError` names the exact missing dataset;
    `UnimplementedMechanicError` names the sequence node and its sources.
  - `validateCNAState` invariants: cursor/position/phase/activePlayer
    consistency, initiative and weather consistency, unit/formation
    well-formedness, setup-blocker uniqueness.
- **M1 — executable phase graph + turn start** (`src/engine/cna/phase-graph.ts`,
  `src/engine/cna/module.ts`):
  - Pure traversal of the 64-node combined sequence: sequential and any-order
    descent, condition skips (unknown conditions fail loudly), template
    Operations Stages, player-b-swap repeats, segment-cycle repeats with an
    explicit mechanic-owned cycleContinue decision.
  - Engine-integrated mechanics (rule IDs):
    - `cna.7.14` determine-initiative (S1 7.14 + 60.6 first-turn override;
      Axis context flags from S1 60.31/31.0). Golden: turn 1 predetermined
      Axis, zero RNG draws; official October 1940 example (4 vs 1) and tie
      rerolls through the module.
    - `cna.7.11` declare-initiative (S1 7.11/7.16), per-Operations-Stage
      Player A/B order, pending decision lifecycle.
    - `cna.29.1` determine-weather (S1 29 + charts 29.61/29.7), engine RNG
      wiring with `random.draw` events, foul-weather location die, SI-007
      turn-111 tag.
    - `cna.64.2` advance-game-turn; campaign end at turn 111 OS 3 fails
      loudly with `MissingCanonicalDataError('section-64-victory-evaluation')`.
  - Tests: `test/cna-phase-graph.test.ts` (incl. a full synthetic walk that
    visits all 64 nodes across the 9 root stages), `test/cna-state.test.ts`,
    `test/cna-module.test.ts`, shared synthetic fixtures in
    `test/cna-fixtures.ts` (labeled synthetic in the file header).

- **M2 — Capability-point economy (section 6)** (`src/scenario/capability-rules.ts`,
  `src/engine/cna/cp-economy.ts`, `test/cp-economy.test.ts`):
  - Source work: S1 PDF 12-13 read visually at 300 DPI. The scan uses a
    three-column layout per page (gutters measured programmatically at
    ~0.35/~0.65 of page width; stored rotations differ per page: PDF 12 =
    180°, 13 = 0°, 14 = 180°; PDF 14 is section 8.13+, not 6.27+). All
    columns read; every encoded value cross-checked against the S6.1 Land
    Rules duplicate printing (agrees exactly; no new SI needed). Newly
    transcribed: 6.16 (no CP carryover between Operations Stages; cohesion
    persists), 6.17 (motorization), 6.21-6.29 (DP/RP, idle reorganization,
    disabled at -26, largest-unit and nested cohesion, individual tracking),
    7.11-7.13 (initiative timing), plus official examples 6.14/6.17/6.22/
    6.23/6.24.1/6.27 encoded as golden data.
  - `resolveCpCost`: exact integer resolution of all 37 normalized cost rows
    (fixed, plus-tec with base/CPA/surcharge, cpa-fraction with exact integer
    ceiling, choice with fail-loud selection).
  - `expendCpForRow`: shared expenditure transition via cohesion.ts
    `expendCapabilityPoints`; golden 6.22 example (CPA 8, cohesion -2,
    5 CP movement + 5 CP assault row -> 2 DP -> -4) passes through it.
  - `applyOperationStageEntryRollover`: 6.24.1 idle RPs (5, capped at 0,
    training excepted) evaluated on the just-completed OS, then 6.16 CP
    reset; wired into `CnaModule.applyStageBoundary` on entry to each
    Operations Stage with `cna.6.16` rollover events. Golden 6.24.1
    (-1 -> 0, not +4) passes.
  - `motorizedCpa` (6.17, golden 8 -> 20), `effectiveCohesion`/
    `assaultCohesion` (6.27/6.28 recursive nested aggregation via
    battleCohesion/SI-008; golden 6.27 -4/-1/+3 -> -1), defender rebate and
    SI-010 airdrop state transitions (tested; engine wiring blocked on
    M4/M6).

## Interpretation decisions made this session (project conventions, not rule data)

1. **createInitialState assembles partial state instead of throwing.**
   Milestone M0 says "assembles only what current canonical data supports and
   throws a loud missing-data error for the rest". Interpretation: the state
   carries `setupBlockers` naming exactly what is missing, and each mechanic
   that needs missing data throws when invoked. This keeps canonical
   turn-start mechanics (initiative/weather need no units or map) testable
   while every unit/map/air-dependent action fails loudly. No invented values
   are substituted anywhere.
2. **`operationStage` convention:** 1 during pre-OS root stages (initiative
   determination … stores expenditure), matches the stage instance inside the
   three Operations Stages, 3 during post-OS root stages (strategic air
   recovery, end of game turn).
3. **`phase` / `activePlayer`:** `phase` is the current actionable node id
   (any-order parent id when several children are actionable);
   `activePlayer` is the resolved actor; 'both-players' resolves to the
   phasing player (Player A role).
4. **Player A default before the first declaration of a turn:** the
   initiative winner (Axis before any determination). Only affects
   pre-Operations-Stage 'both-players' nodes. Flagged here because the source
   sequence does not spell this out; revisit if S1 text surfaces.
5. **Actor role mapping:** 'phasing-player' = Player A role; 'allied-player'
   = Commonwealth; player-b-swap occurrences swap the Player A/B role mapping
   (swapIndex parity over the cursor path).
6. **Weather draws** are all logged under rule ID `cna.29.1` (the location
   die is not separately tagged `cna.29.7` yet); the emitted
   `weather.determined` event carries the full determination.
7. **Axis initiative context at setup** (rommelOnGameMaps=false,
   germanLandCombatUnitsOnGameMaps=false, rommelInGermanyThisTurn=false) is
   derived from S1 60.31 (Axis initial deployment lists Italian units only;
   `src/scenario/initial-deployment.ts` contains no German units) and S1
   Section 31 (Rommel not present at scenario start). Sources are stored on
   the state.
8. **M2 integer CP state (scope decision):** the milestone asked for
   "fractional CP state", but every section 6 cost resolves to a non-negative
   integer (fixed rows are integers; cpa-fraction rows carry explicit ceiling
   rounding; plus-tec surcharges are integers), and cohesion.ts helpers
   require integer expended CP. Decision: keep integer expended CP in state
   (SI-008 integer arithmetic, no floats) with exact integer ceiling
   resolution in `resolveCpCost`; fractional TEC movement costs (8.37) arrive
   with M3 and will extend the resolver then. Recorded here so the deviation
   from the milestone wording is explicit, not silent.
9. **M2 rollover timing convention:** the 6.16 reset + 6.24.1 idle-RP
   evaluation runs on ENTRY to each Operations Stage, evaluating the
   expenditure accumulated since the previous rollover (the just-completed
   OS). The very first entry (turn 1, first OS) evaluates no idle RPs because
   no OS has elapsed; the reset is a no-op there. End-to-end engine-path
   testing of the rollover is blocked until an implemented action crosses an
   OS boundary (M3); the pure function is tested exhaustively and the wiring
   is a single call in `applyStageBoundary`.
10. **M2 airdrop DP interaction unresolved:** S1/S4 do not state whether the
    SI-010 minimum-total overlay earns DP; `applyAirdropMinimumToUnit`
    adjusts expended CP directly without DP computation and is documented as
    revisit-when-airdrop-mechanics-land (M6). Not presented as a ruling.
11. **Printed reference oddity (no SI):** 6.24.1's training exception prints
    "see 18.3" identically in S1 PDF 13 and S6.1 PDF 13. Preserved verbatim
    in `IDLE_REORGANIZATION_RULE.printedTrainingReference`; no mechanical
    impact on encoded values, so no SI entry was created.
12. **M2 attach/detach actions NOT implemented:** the reorganization segment
    (S1 PDF 12) covers attachment/assignment/detachment with chart costs
    (1/1/2 CP rows), but the assigned-vs-unassigned distinction and
    restrictions live in section 19 (S1 PDF 29-31), which is not transcribed.
    Implementing them now would invent rules; blocked on section 19
    transcription (next source-work candidate).

## Blocked on missing canonical data (exact names)

See `CNA_SETUP_BLOCKERS` in `src/engine/cna/state.ts`:
`commonwealth-oa`, `counter-characteristics`, `oa-expansion-linking`,
`map-terrain`, `map-adjacency`, `combat-crt-charts`,
`air-naval-logistics-charts`, `section-64-victory-evaluation`.

Consequence for the canonical game path: after the turn-1 initiative
determination, the Strategic Air Planning Stage blocks at `air-designation`
(UnimplementedMechanicError). Initiative declaration and weather
determination (inside each Operations Stage) are therefore tested through
synthetic cursor positioning (labeled synthetic) plus engine checkpoints, not
by walking the full canonical path.

## Notes for the map session (no action taken, per §7)

- Movement/stacking/ZOC (M3) will need a terrain/adjacency provider
  interface; `map-terrain.ts` currently covers 836/~7,800 hexes and no
  adjacency or linear features. Defined a narrow provider interface is a M3
  task; no map-data files were touched this session.

## Next actions

1. **Section 19 transcription (S1 PDF 29-31)** to unblock reorganization-
   segment attach/detach/absorb actions (chart rows already priced; the
   assigned-vs-unassigned distinction and restrictions are the missing
   piece). This is the smallest path to a first CP-spending engine action
   via `expendCpForRow`.
2. **M3 — Land movement, stacking, ZOC (sections 8, 9, 10):** needs a narrow
   terrain/adjacency provider interface (map session data plugs in later;
   do NOT transcribe map hexes) and TEC evaluation (8.37, S1 PDF 70) wired
   into `resolveCpCost`'s `tecAdditionalCp`. Small synthetic maps labeled
   synthetic. S1 PDF 13 right column already has 8.0-8.12 transcribed this
   session (see capability-rules sources); 8.13+ is PDF 14+.
3. Each new mechanic needs positive/negative/boundary/golden tests,
   case-level `docs/rules-coverage.md` entries, and a commit per focused
   unit of work. Restore only the S1 pages needed via
   `node scripts/build-component-cache.mjs fetch --only S1` (already fetched
   this session; .cache is ephemeral).

## Session workflow reminders

- `git pull --rebase origin main` before every push; never force-push; stage
  by explicit path (no .gitignore).
- Do not edit map-session files (see §7 of the goal prompt).
- End sessions deliberately: commit + push + update this file.
