# Mechanics layer progress and resume log

This log is owned by the mechanics session(s). The map session owns
`docs/progress.md`; do not edit that file. Last updated: 2026-12-26 (M0+M1
committed). Baseline at session start: 174/174 tests, typecheck clean.
After M0+M1: 207/207 tests, typecheck clean.

## Current state: M0 and M1 complete; M2 (CP economy) is next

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

## Next actions (M2 — Capability-point economy, section 6)

1. Fractional CP state representation (integer arithmetic pattern per SI-008;
   no floats in state) on `CNAUnitState.capability`.
2. CP accumulation/spending against `src/scenario/cp-costs.ts` (all 36
   printed rows), defender rebate, supply-dump rounding (SI-009), airdrop
   overlay (SI-010) as engine actions in the Organization/Movement phases.
3. CPA/cohesion state transitions using `src/scenario/cohesion.ts`
   (stage reset 6.16, expenditure 6.21, disorganization 6.22, reorganization
   6.23/6.24, disabled 6.26, largest-unit 6.27 per SI-008).
4. Motorization (6.17), morale (6.25), nested aggregation (6.28) only if
   sourced and tested; otherwise log as blocked.
5. Each new mechanic needs positive/negative/boundary/golden tests,
   case-level `docs/rules-coverage.md` entries, and a commit per focused
   unit of work. Restore only the S1 pages needed (PDF 12-13, 96) via
   `node scripts/build-component-cache.mjs fetch --only S1`.

## Session workflow reminders

- `git pull --rebase origin main` before every push; never force-push; stage
  by explicit path (no .gitignore).
- Do not edit map-session files (see §7 of the goal prompt).
- End sessions deliberately: commit + push + update this file.
