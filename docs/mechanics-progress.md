# Mechanics layer progress and resume log

This log is owned by the mechanics session(s). The map session owns
`docs/progress.md`; do not edit that file. The [structured scope baseline](scope-baseline.json)
is authoritative for mechanics package boundaries and dependencies; regenerate it
with `npm run scope:build` and validate with `npm run scope:validate` after scope or
completion evidence changes. Last updated: 2026-12-31 (issue #157 S1 37.0 Flight implemented as pure rules leaf module `src/engine/cna/flight.ts` + `test/mechanics/flight.test.ts`; previously issue #156 S1 35.0 Squadron ground support units implemented as pure rules leaf module `src/engine/cna/sgsu.ts` + `test/mechanics/sgsu.test.ts`; previously issue #155 S1 34.0 Aircraft implemented as pure rules leaf module `src/engine/cna/aircraft.ts` + `test/mechanics/aircraft.test.ts`; previously issue #152 S1 27.0 Desert raiders and commandos implemented as pure rules leaf module `src/engine/cna/desert-raiders.ts` + `test/mechanics/desert-raiders.test.ts`; previously issue #150 S1 20.0 Reinforcements/replacements/withdrawals implemented as rules leaf module `src/engine/cna/reinforcements.ts` + `test/mechanics/reinforcements.test.ts`; previously issue #149 S1 18.0 Reserve status engine-integrated in `src/engine/cna/reserve-status.ts`; previously issue #148 S1 17.0 Morale implemented as rules module + chart [17.4] data in `src/scenario/mechanics/morale.ts`; previously issue #147 S1 13.0–13.28 retreat before assault engine-integrated; previously issue #145 3.0 glossary/unit definitions canonical data; previously 2026-12-27 issue #33
8.7 rail movement rules module implemented on top of the #32 reaction
movement; engine wiring deferred to a follow-up issue; draft PR opened by the
orchestrator). 2026-12-31 issue #146: S1 11.0 combat system rules module
implemented and tested (see history line below).
Baseline at session start: 174/174 tests, typecheck clean. After M0+M1: 207/207. After M2: 224/224.
After section-19 actions: 233/233. After SI-015 fractional CP: 242/242. After map + TEC evaluation: 251/251.
After M3 movement core: 264/264 tests, typecheck clean.
After issue #29 (8.2/8.21/8.23 continual movement): 272/272 tests, typecheck clean.
After issue #30 (8.22/8.24/8.25 movement-cycle decisions): 280/280 tests, typecheck clean.
After issue #30 review resolution: 299/299 Node tests + 33/33 script tests, typecheck clean.
After issue #31 checkpoint: 317/317 Node tests + 33/33 script tests, typecheck clean; PR #84 CI passed.
After issue #31 review checkpoint: 319/319 Node tests + 33/33 script tests, typecheck and build clean; final policy validation remains blocked only by the unapproved test path.
After issue #31 SI-016/scope cleanup: 318/318 Node tests + 33/33 script tests, typecheck and build clean; final worker validator passed all 9 changed paths; fresh CI is tracked in PR #84.
After issue #32 (8.5 reaction movement): 418/418 Node tests + 33/33 script tests, typecheck and build clean.
After issue #33 (8.7 rail movement rules module): 463/463 Node tests + 33/33 script tests, typecheck and build clean.
After issue #145 (S1 3.0 glossary and unit definitions as frozen canonical data in `src/scenario/mechanics/glossary.ts`): 601/601 Node tests + 6/6 script tests, typecheck and build clean.
After issue #147 (S1 13.0–13.28 retreat before assault, S1 PDF 21): 615/615 Node tests + 6/6 script tests, typecheck and build clean.
After issue #146 (S1 11.0 combat system: chart [11.4] verbatim data in `src/scenario/mechanics/combat-calculations.ts` + rules module `src/engine/cna/combat.ts` with the 11.35 official example as golden vector, CP charges 11.21–11.27, strength calculations 11.31–11.38): 654/654 Node tests + 6/6 script tests, typecheck and build clean.
After issue #148 (S1 17.0 Morale: chart [17.4] verbatim 26-row data + 17.2x assault morale resolution (incl. 17.22 golden example, 17.26 SURR exceptions, 17.27 battleCohesion, 17.28 Rommel), 17.3 training helpers (17.33–17.35), 17.5 voluntary surrender (17.54–17.56) in `src/scenario/mechanics/morale.ts`; SI-018 chart 17.4 row −4 roll-56 gap and SI-019 chart 17.6 values filed needs-human): 689/689 Node tests + 6/6 script tests, typecheck and build clean.
After issue #149 (S1 18.0 Reserve status, S1 PDF 28: `src/engine/cna/reserve-status.ts` + `state.ts`/`module.ts`/`continual-movement.ts` wiring, rule IDs cna.18.0–cna.18.26, the printed 18.24 example CPA 10 → cap 5 as a golden vector): 711/711 Node tests + 6/6 script tests, typecheck and build clean.
After issue #150 (S1 20.0 Reinforcements/replacements/withdrawals, S1 PDF 31–32 + S4 PDF 2 "20.72 correction": `src/engine/cna/reinforcements.ts` + `test/mechanics/reinforcements.test.ts`, rule IDs cna.20.0–cna.20.85, 20 tests; charts 20.3/20.66/20.67/20.78 deferred to track/data): 738/738 Node tests + 6/6 script tests, typecheck and build clean.
After issue #152 (S1 27.0 Desert raiders and commandos, S1 PDF 38–40 rule text + chart [27.91] S1 PDF 103 + chart [27.93] S1 PDF 98, visually verified: pure rules leaf `src/engine/cna/desert-raiders.ts` + `test/mechanics/desert-raiders.test.ts`, rule IDs cna.27.1–cna.27.93, 20 tests; chart [27.92] absent from the S1 printing → SI-020 needs-human): 792/792 Node tests + 6/6 script tests, typecheck and build clean.
After issue #153 (S1 28.0 Prisoners, S1 PDF 40 cases 28.0–28.18 and 28.2–28.3, visually verified: pure rules leaf `src/engine/cna/prisoners.ts` + `test/mechanics/prisoners.test.ts`, rule IDs cna.28.0–cna.28.3, 24 tests; 28.15 partial-group rounding implemented as ceil → SI-021 needs-human): 816/816 Node tests + 6/6 script tests, typecheck and build clean.
After issue #155 (S1 34.0 Aircraft, S1 PDF 51–52, visually verified: pure rules leaf `src/engine/cna/aircraft.ts` + `test/mechanics/aircraft.test.ts`, rule IDs cna.34.0–cna.34.85, 19 tests; charts 34.6/4.44b/c and 34.86–34.89 deferred to track/data): 843/843 Node tests + 6/6 script tests, typecheck and build clean.
After issue #156 (S1 35.0 Squadron ground support units, S1 PDF 52–53, visually verified: pure rules leaf `src/engine/cna/sgsu.ts` + `test/mechanics/sgsu.test.ts`, rule IDs cna.35.0/cna.35.1/cna.35.11–cna.35.18/cna.35.2/cna.35.21–cna.35.29, 18 tests incl. 35.23 printed capacity golden 12→16; no `module.ts` wiring; 35.23 non-multiple-of-3 reserve rounding recorded as ceil; 35.18/35.23 date-dependent labels kept opaque): 861/861 Node tests + 6/6 script tests, typecheck and build clean.
After issue #157 (S1 37.0 Flight, S1 PDF 54–55, page 54 rendered in three column crops + page 55 top strip, visually verified: pure rules leaf `src/engine/cna/flight.ts` + `test/mechanics/flight.test.ts`, rule IDs cna.37.0/cna.37.1/cna.37.11–cna.37.17/cna.37.2/cna.37.21–cna.37.24/cna.37.3/cna.37.31–cna.37.35/cna.37.4, 17 tests incl. 37.24 printed goldens (5 SGSUs/level 2 → 2; Italian 9/3/12 → max 9 on a mission) and 37.31 S1/55 golden (12 refuels per Operations Stage / Strategic Maintenance Phase); no `module.ts` wiring; 37.4 Air Distance Table deferred to track/data via loud `MissingCanonicalDataError`; interpretation notes recorded (37.23 second-roll 3–6 = neither survives; 37.33 bomber sub-families count as bombers, flying-boat rejected)): 878/878 Node tests + 6/6 script tests, typecheck and build clean.

**Workflow change (2026-12-27):** mechanics work now goes through the
automation task board in `docs/AUTOMATION.md` — GitHub issues labeled
`status/ready` + `track/mechanics`, claimed by the cna-orchestrator which
spawns sandboxed workers. Claim the issue (`status/in-flight` label +
comment) before editing, work on the policy branch, then append
`docs/automation/progress-log-mechanics.md` with the PR URL. Scope-marked issues
use `Refs #<issue>` and move to `status/review` after merge; unmarked legacy issues
retain `Closes #<issue>`. Direct pushes to `main` are superseded by this board
process; dependency chains (`depends/<n>` labels) gate which issues are claimable.

## Current state: M0, M1, M2 + section-19 reorganization actions complete; M3 (movement/stacking/ZOC) in progress — movement core + continual-movement eligibility (#29) + phase-start Contact (#30) + segment breaking-off/Contact/Engaged state (#31 draft PR #84) + 8.5 reaction movement (#32) + 18.0 reserve status (#149) engine-integrated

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

- **Section 19 reorganization-segment actions** (`src/scenario/organization-rules.ts`,
  `test/cna-organization.test.ts`, module/state changes):
  - Source work: S1 PDF 28-30 read column-by-column (same three-column scan
    layout); 19.4-19.44 cross-checked against S6.1 PDF 29 (agrees exactly).
    Bonus transcription: 17.33-17.37 (Training) and 18.0-18.26 (Reserve
    Status) on PDF 28. No new SI entries (no ambiguities found). (18.0-18.26
    since engine-implemented under issue #149 — see the M4 increment below.)
  - State model refactor: `CNAUnitState.formationId` split into
    `assignedToUnitId` + `attachedToUnitId` (S1 19.1.1/19.1.2) referencing
    parent UNITS (HQ counters) so parents can pay CP; `hexId: null` now means
    off-map OR counter-removed-by-attachment (19.41), disambiguated by
    `effectiveHexId` which resolves attachment chains (19.46) and rejects
    cycles. New invariants: parent references exist, no self-parenting, no
    attachment cycles, attached units carry no hexId.
  - Engine actions on the 'reorganization' node: attach-assigned (19.41, 1 CP
    each via `expendCpForRowEach`, counter removed) and detach (19.43/19.44,
    1 CP each, counter returned to parent hex), plus a pass action
    (`cna.19.0`, flow convention) completing the any-order segment. Actions
    keep the node actionable (multi-action segment) via the new
    `completeNode: false` mechanic result.
  - Any-order semantics change: `legalGroups` now throws only when NO
    actionable node has a mechanic; implemented children of an any-order
    parent generate actions while blocked siblings keep the phase from
    completing and surface as 'cna.unimplemented' pending decisions
    (project convention, visible in state/views).
  - **19.21 formation assignments (issue #52, 2026-12-31):** new
    `src/engine/cna/formation-assignment.ts` — eligibility (independent per
    19.28, currently attached to the parent per 19.21, same side, neither
    eliminated), capacity from the parent formation's chart 19.33 row as the
    sum of composition `quantity.value` per symbolId (destroyed/surrendered
    assigned units excluded per 19.23), 0 CP (chart 6.3 S1 PDF 96 prints no
    assignment row; 19.21 names no cost). One generator
    `assignableFormationPairs` + `validateFormationAssignment` shared by
    human/AI, wired in `module.ts` as rule id `cna.19.21` with serializable
    `assign-unit` seeds on the reorganization segment and
    `organization.assigned` events; `state.ts` gains optional
    `formationChartRowId`/`formationSymbolId` (parents without a row are
    inert; loud `MissingCanonicalDataError` once set). German chart 19.33
    rows only. Italian 19.32 / Commonwealth 19.31 chart data is now transcribed
    on `main`; their engine integration and OA/counter→symbol mappings remain a
    follow-up.
  - Deliberately NOT implemented: attach-unassigned (19.42) — blocked on the
    19.5 Maximum Attachment Chart; 19.21 engine integration for Italian 19.32
    and Commonwealth 19.31 plus counter→symbol mappings; absorb replacements (19.68) — section 20.4 RP
    mechanics now implemented (issue #150), 19.68 engine integration pending; 19.41's "at any time" timing beyond the reorganization
    segment; battle groups (19.7).

- **SI-015 fractional CP foundation** (M3 prework): source + community checks
  found no rule for fractional CP accumulation or DP on fractional excess
  (rulebook states rounding explicitly everywhere else: 18.24, 32.17, 21.35,
  49.13). Logged as independent project decision SI-015 in
  docs/source-issues.md: exact half-CP tracking, DP ceiling per commenced CP.
  `expendCapabilityPoints` now computes DP as ceil(newExcess) −
  ceil(previousExcess) (integer-identical); capability state validates
  half-CP granularity; `resolveCpCost` accepts half-granular TEC surcharges;
  finer fractions fail loudly. Tests in test/cp-fractions.test.ts. Section 8/9/10
  source transcription (S1 PDF 14-18, all columns) done this session; facts
  land in the M3 movement commit.

- **M3 increment — map state + TEC movement-cost evaluation**
  (`src/engine/cna/map.ts`, `src/engine/cna/movement-cost.ts`,
  `test/cna-map.test.ts`): serializable `CNAState.map` (null = canonical map
  data missing; `requireMap` fails loudly naming map-terrain/map-adjacency),
  six-direction adjacency with reciprocal-validation, directed hexsides
  (up/down slopes per 8.35), and `evaluateHexEntryCp` implementing base
  terrain costs, road (hexsides negated except vehicle escarpments),
  track (1 CP/hex, hexsides halved except down-escarpment), railroad/village
  same-as-terrain, directed hexside additions, 'P' prohibitions, and SI-012
  minefield rates. Deferred and documented: 8.33 connectivity legality
  (movement mechanic), weather effects, unit-class prohibitions (8.32/8.44/
  8.45 — counter characteristics), breakdown BP (section 21), swamp surface
  encoding (map-session coordination). Section 8/9/10 source facts (S1 PDF
  14-18) read this session; encoded incrementally with each mechanic.

- **M3 movement core** (`src/engine/cna/zoc.ts`, module movement mechanic,
  `test/cna-movement.test.ts`): single-hex move actions on the 'movement'
  node with TEC cost payment (fractional, SI-015), 8.13 enemy-occupancy,
  8.14/10.23 ZOC entry halt (unit field `haltedByZocThisSegment`, cleared on
  Movement Segment re-entry), 10.24 ZOC-to-ZOC prohibition, 10.26 negation
  (mover excluded at source hex — its own presence cannot negate the ZOC
  that halts it; found and fixed via test), 10.29 non-combat restriction,
  8.17 150%-of-base-CPA voluntary cap for CPA<=10 units, 6.26 cohesion
  movement ban, 9.14/9.31 destination stacking limits, 9.25 zero-SP company
  limit with major-city exemption, pass action ('cna.8.0'). New unit fields
  `rawDefensiveCaPoints` and `combatUnit` (null = counter characteristics
  missing; ZOC/prohibition checks that need them fail loudly naming
  'counter-characteristics'). 10.15 threshold implemented; 10.21c deferred
  (documented over-generation gap, conservative direction). Found and fixed
  a real semantics bug via test: the mover's own presence was negating enemy
  ZOC at its source hex, which would have made 10.23 halts meaningless.
  Known untested-end-to-end: segment-restart halt clearing (needs
  breakdown/combat mechanics to re-enter the movement node).
- **M3 increment — continual-movement eligibility, issue #29**
  (`src/engine/cna/continual-movement.ts`, `test/mechanics/continual-movement.test.ts`,
  2026-12-27): 8.2/8.21/8.23 engine-integrated. `movementCombatCycleIndex`
  reads the materialized movement-combat cursor frame (absent frame = 0 =
  first segment of the phase; at cycle k the current phasing player has
  completed exactly k Movement Segments). `withinTwoHexesOfEnemy` is a BFS
  depth-≤2 proximity check over map adjacency (destroyed/surrendered
  enemies excluded). `movementSeeds` skips ineligible units when
  cycleIndex > 0; eligibility earned at a unit's first move persists for
  the rest of the segment via the new optional unit field
  `hasMovedThisSegment` (optional because older fixtures/saves predate it;
  undefined reads as false). Segment-EXIT clearing of
  `haltedByZocThisSegment` + `hasMovedThisSegment` replaced the unreachable
  segment-entry clearing (interpretation decision 16). Source verified
  visually on S1 PDF 14 col 1 and cross-checked against the S6.1 duplicate
  printing (identical); no official example attaches to these cases, so all
  8 tests are synthetic-fixture tests. The 8.23 Reserve Status exception
  (18.25) is implemented as of issue #149 (see the M4 increment below); the
  sentence-1/sentence-2
  "enemy unit"/"enemy combat unit" tension needs a formal SI entry
  (decision 15).
- **M3 increment — movement-cycle decisions and limits, issue #30**
  (`src/engine/cna/movement-cycle.ts`, `test/mechanics/movement-cycle.test.ts`,
  2026-12-27): 8.24 Contact variant engine-integrated — a unit beginning the
  Movement and Combat Phase (cycleIndex 0) in an enemy-controlled hex pays
  2 CP break-off on its move out, added to the TEC cost and counted toward
  the 8.17 cap; paid in `mechanicMoveUnit` with a rule-attributed
  `movement.break-contact` event (cna.8.24). 8.22 delivered as
  rule-attributed decision plumbing: the segment-cycle cycleContinue
  requirement in phase-graph completeFrame now cites cna.8.22/S1 8.22, with
  graph tests for continue/exit; the supplying mechanic remains blocked
  (decision 18). 8.25 recorded as sequence-encoded (combat segment follows
  movement; segment-cycle repeat) with ammunition/CP checks blocked on M4.
  Source verified visually on S1 PDF 14 col 1 + S6.1 cross-check (identical);
  8 synthetic-fixture tests, no official example attaches.
- **M3 increment — issue #30 review resolution** (`src/engine/cna/state.ts`,
  `src/engine/cna/movement-cycle.ts`, `src/engine/cna/module.ts`,
  `test/mechanics/movement-cycle.test.ts`, 2026-12-27): phase-start Contact is
  now explicit serializable state keyed by turn/stage/player-swap occurrence.
  It is captured on Movement Segment entry and, for synthetic/older states, no
  later than immediately before the first move. Both legal-action generation
  and payment use the same snapshot; `paidUnitIds` prevents duplicate charges.
  A friendly combat unit entering the mover's hex after phase start may negate
  current ZOC for movement under 10.26, but does not retroactively erase the
  8.24 obligation. The reviewer’s transition, post-negation cap, and
  one-time-charge boundaries are regression-tested; the file now has 11
  synthetic-fixture tests. S1 PDF 14
  (8.22/8.24/8.25) and PDF 15 (8.62–8.66) were visually rechecked. The broad
  original issue was narrowed: #72 owns the player-facing 8.22 decision, #73
  the 8.24 Engaged variant, and #74 the 8.25 Ammunition/CP checks. PR #69
  intentionally has no closing keyword.
- **M3 increment — breaking off and Contact/Engaged state, issue #31 / draft PR #84**
  (`src/engine/cna/breaking-off.ts`, `src/engine/cna/state.ts`,
  `src/engine/cna/module.ts`, `src/scenario/cp-costs.ts`,
  `test/mechanics/breaking-off.test.ts`, 2026-12-27): S1 8.6 is implemented
  with serializable per-unit markers sharing deterministic placement IDs.
  Contact is placed at segment start from current enemy ZOC and 10.26 negation;
  only combat units present at placement are affected, and later arrivals do
  not inherit markers (8.62/8.68). `evaluateBreakOffForMove` is shared by legal
  generation and payment and applies the SI-016 higher-cost-only project ruling
  to the 8.24 phase-start and 8.6 segment obligations, preventing additive
  double-charging while preserving the 8.17 cap.
  Contact pays the chart's 2 CP row; explicit Engaged markers pay 4 CP even
  without ZOC (8.65/8.66). Payment marks every pending relationship for the
  mover, and 8.67 clears an enemy relationship only after all affected friendly
  units have paid. Unpaid movement with a marker at a different hex fails loudly.
  - Engaged markers are explicit state, not invented combat results: Assault CRT
    creation remains with #66 and 8.24-specific provenance with #73. They persist
    across segments in the same Operations Stage. Operations Stage expiry is
    outside #31 and deferred to [issue #89](https://github.com/maximilianhenning/cna-simulator/issues/89);
    no expiry transition or stage-boundary event wiring is included. Existing
    key invariants fail loudly on stale cross-stage markers rather than silently
    applying them.
  - First Line truck detachment pays the normal detach row plus Contact/Engaged
    break-off only through an already-legal action and records paid marker IDs
    so a subsequent move is not charged again. No independent movement
    detachment is generated: 8.18/8.97 timing is preserved and tested through
    an Organization Segment detachment. Second/Third Line attachment adds no
    break-off CP. Optional `truckLine` state is validated; undefined
    classification fails loudly with
    `MissingCanonicalDataError('truck-line-classification')` when 8.64 applies.
  - Fifteen new synthetic tests cover positive, negative, boundary, group
    clearing, placement, truck, and invariant behavior. The SI-016 cycle-0
    boundary combines preserved phase-start Contact (2 CP) with segment Engaged
    (4 CP) and pins the user-directed higher-cost-only ruling at one 4 CP
    break-off payment, not an additive 6 CP. The approved #30 cycleIndex-1 test
    now expects TEC 2 + segment Contact 2 and no second 8.24 charge. S1 PDF
    14/15/16/96 and S6.1 PDF 14–15 were visually checked; PDF 16 supplies 8.97
    timing context and has no 8.6 continuation. No official example attaches,
    so no golden example is applicable.
  - Scope/ruling status: SI-016 and the amended policy merged on `main` at
    `974c048`. The Operations Stage expiry implementation, test, and implemented
    coverage were removed and deferred to [issue #89](https://github.com/maximilianhenning/cna-simulator/issues/89).
    Final worker validation passed all 9 changed paths; fresh CI is tracked in
    PR #84. Reaction (#32), Retreat Before Assault, and Assault CRT integration
    were not expanded.
- **M3 increment — rail movement rules module, issue #33**
  (`src/engine/cna/rail-movement.ts`, `src/engine/cna/state.ts`,
  `src/engine/cna/module.ts`, `test/mechanics/rail-movement.test.ts`,
  2026-12-27): S1 case 8.7 (PDF 15 cases 8.7/8.71–8.73, PDF 16 cases
  8.74–8.78; S6.1 PDF 15–16 duplicate printing visually checked identical)
  is implemented as a rules module only — engine/movement-cycle wiring is
  deliberately deferred to a follow-up issue. `legalRailEndpoints` does a
  deterministic BFS over usable rail adjacency (surface 'railroad' hexes)
  pruned by 8.73 path ZOC/Enemy-occupied hexes, 8.76 destroyed/unconstructed
  rail hexes, and the 8.78 no-use-west-of-Axis-combat-unit cutoff;
  `checkRailMovementEligibility` enforces 8.71 Commonwealth-only, 8.72 once
  per Operations Stage, 8.73 start-on-rail-hex + zero expended CP + no Enemy
  ZOC, and the 8.75 two-stacking-point cap; serializable `move-unit-rail`
  seeds validate against the endpoint set, path, direction, and used-direction
  state (8.74 once in each direction), and apply purely at 0 CP (8.77) with no
  RNG or events. `CNARailMovementState` (operationStageKey, per-unit start-hex
  snapshot, used directions) is validated in `validateCNAState` with a loud
  duplicate-direction invariant. The printed 8.72 golden example (west from
  Alexandria as far as Tobruk and reverse) is a test vector on a labeled
  synthetic rail line; 20 tests cover positive/golden, negative
  malformed-seed, boundary (8.74/8.75), and loud missing-data failures.
  Supplies (8.75 maxes 49.3) are not transcribed, so only land units are
  eligible — loud, no invented values; the destroyed-rail flag is a pending
  map-track data handoff.
- **M3 increment — truck movement, issue #34**
  (`src/engine/cna/truck-movement.ts`, `src/engine/cna/state.ts`,
  `src/engine/cna/module.ts`, `test/mechanics/truck-movement.test.ts`,
  2026-12-27): S1 case 8.18 (S1 PDF 14) and cases 8.91–8.99 (S1 PDF 16,
  visually verified 2026-12-27), with the Medium Trucks CPA = 20 value
  taken from the printed 6.17 example (S1 PDF 12), are implemented and
  engine-integrated at the Truck Convoy Movement Phase.
  `truckConvoyUnitEligibility` restricts convoys to Second/Third Line Trucks
  (8.18/8.91) and fails loudly on unclassified motorized non-combat units;
  `truckRatingCpa`/`motorizedUnitCpa` resolve the 8.92/8.94 CPA (Medium 20
  golden; Light/Heavy loud `MissingCanonicalDataError`; basic CPA > 10
  RangeError); `TRUCK_895_OFFICIAL_EXAMPLE` is the 8.95 printed-example test
  vector. `truckConvoyMoveSeeds` generates one serializable
  `move-truck-convoy` action per legal adjacent-hex leg (8.98 offers every
  adjacent legal hex, including back along the path) plus a terminal
  `pass-truck-convoy`; `validateTruckMovementSeed` rejects malformed seeds
  with `IllegalActionError`; `applyTruckMovementSeed` is pure, records the
  per-unit hex path, and spends CP per leg via the motorized TEC
  (`evaluateHexEntryCp`), enforcing the 8.98 CPA cap (SI-015 half-CP
  granularity works). `evaluateTruckConvoyLeg` rejects enemy-occupied,
  prohibited-hexside, 9.14 over-stacking, and over-CPA destinations, with
  desert/salt-marsh characteristics failing loudly (8.44/8.45).
  `CNATruckMovementState` (operationStageKey, startHexIdByUnitId,
  pathsByUnitId) + `CNAUnitState.truckLine` are validated in
  `validateCNAState`. `module.ts` wires `moveTruckConvoy`/`passTruckConvoy`
  at the truck-convoy-movement node (deterministic `truck-convoy.moved`
  events, pass swaps players via repeat metadata, 8.18 exclusion from
  Movement Segment seeds, conditional player-view key). 19 tests in
  `test/mechanics/truck-movement.test.ts` cover golden/official examples,
  positive/negative/boundary cases, and loud missing-data failures on
  labeled synthetic fixtures; `npm test` 503+6 pass / fail 0, typecheck
  and build clean. Not implemented (recorded, not invented): Light/Heavy
  truck-rating CPA chart, 8.93 '+' symbols, 8.99 Truck-marker/TP-count
  representation, 8.98 involuntary-movement capture (needs M4), TP-per-SP
  motorization beyond the printed 8.95 example, case 8.8 (8.88), ZOC/halt
  interaction with convoys, 8.98 same-path group restriction (recorded via
  paths, not enforced).
- **M4 increment — retreat before assault, issue #147**
  (`src/engine/cna/retreat-before-assault.ts`, `src/engine/cna/state.ts`,
  `src/engine/cna/module.ts`, `test/mechanics/retreat-before-assault.test.ts`,
  2026-12-31): S1 cases 13.0–13.28 (S1 PDF 21, visually verified) are
  implemented and engine-integrated at the 'retreat-before-assault' step of
  the Combat Segment. `retreatSeeds` offers one serializable `retreat-unit`
  action (rule ID cna.13.21) per eligible unit per legal adjacent hex, repeatable
  in any order, plus a voluntary `pass-retreat` (cna.13.27) that ends the step.
  Eligibility (13.0/13.1): non-Phasing side only, active, unattached, cohesion
  level above −26, not already ceased in an enemy ZOC this step (13.26). Movement
  consumes CPs (13.21) via the standard `evaluateHexEntryCp`; units beginning
  the step in an enemy ZOC also pay the 8.6 break-off cost (13.22, wired to
  the existing `breaking-off.ts` evaluation, emitting
  `combat.retreat-break-contact` under cna.8.24); units beginning the step
  adjacent to an enemy combat unit may expend unlimited CPs (13.23, loud
  `MissingCanonicalDataError` if an adjacent enemy lacks a combat-unit
  classification), all others are capped at 4 CPs or one hex, whichever is
  greater (13.24); retreat must cease on entering an enemy ZOC and may never
  go ZOC→ZOC (13.26, tracked via `haltedByZocThisStep`). `CNARetreatBeforeAssaultState`
  (operationStageKey, startHexIdByUnitId, adjacentAtStartByUnitId,
  cpExpendedByUnitId, hexesMovedByUnitId, haltedByZocThisStep) is validated in
  `validateCNAState`, ensured idempotently by the phase-entry hook and cleared
  by the phase-exit hook; `mechanicRetreatUnit` emits deterministic
  `combat.retreated` events with the full cost breakdown. 13 synthetic-fixture
  tests cover constants/sources, the positive flow, 13.22/13.23/13.24/13.26
  boundaries (incl. the 6 CP down-escarpment one-hex alternative and the
  4-CP cap), 13.27 pass, 13.1 negatives, loud missing-data guards, and
  forged-action rejection; `npm test` 615 Node + 6 script tests pass / fail 0,
  typecheck and build clean. Documented deferrals (recorded, not invented):
  the barrage "Pinned" marker (13.0/13.1) is realized as `status === 'active'`
  until the 12.0 barrage engine exists (8.53b, S1 PDF 15, confirms ZOC
  presence does not block retreat); 13.28 combat effects on units retreating
  into attacked/occupied hexes; fuel/breakdown costs for vehicles (13.21);
  blowing supply dumps (13.25); the 8.17 1.5x-CPA cap is not applied in this
  step (13.24 supplies the cap); break-off CP is not counted toward the 13.24
  cap; 13.26 "unavoidable" is realized as no legal destinations; no
  10.29-style non-combat ZOC-entry check.

- **M4 increment — Reserve status, issue #149**
  (`src/engine/cna/reserve-status.ts`, `src/engine/cna/state.ts`,
  `src/engine/cna/module.ts`, `src/engine/cna/continual-movement.ts`,
  `test/mechanics/reserve-status.test.ts`,
  `test/mechanics/continual-movement.test.ts`, `test/cna-state.test.ts`,
  2026-12-31): S1 cases 18.0–18.26 (S1 PDF 28, visually verified; phase
  placement per 33.0 IV.G/IV.H.4 S1 PDF 51 and 48.0 V.G/V.H.4 S1 PDF 66) are
  implemented and engine-integrated. `CNAReserveStatus` ('reserve-I' |
  'reserve-II') with optional `reserveStatus` / `releasedFromReserveStatus` /
  `releasedFromReserveAtCycle` on `CNAUnitState`, validated in
  `validateCNAState` (18.21 two states; a unit cannot be both in Reserve and
  released at once). Actions on the 'reserve-designation' node (33.0 IV.G /
  48.0 V.G): `placeInReserve` (18.12/18.15, Reserve I only in the Reserve
  Designation Phase) and `flipToReserveII` (18.13 first-segment flip, 18.14
  persistence). Actions on the 'reserve-release' node (33.0 IV.H.4 / 48.0
  V.H.4): `releaseFromReserve` — Reserve I only in the FIRST Reserve Release
  Segment (movement-combat cycleIndex 0, 18.13/18.23) with voluntary CP cap
  CPA (18.23); Reserve II in any subsequent segment (18.14/18.24) with
  voluntary CP cap floor(CPA/2) (18.24) — the printed 18.24 example (CPA 10 →
  5) is encoded as a golden vector; plus `moveReserveUnit` (18.22: Reserve I
  moves exactly one hex regardless of CP expenditure — realized as a 0 CP
  charge per 18.26 — and never into an enemy-controlled hex, interpreted via
  10.23 ZOC negated by 10.26 friendly combat unit, same as 8.14; Reserve II
  never moves). Placing/releasing costs 0 CP (18.26) and emits
  `reserve.designated` / `reserve.flipped-ii` / `reserve.released` /
  `movement.reserve-moved` events; `applyStageBoundary` clears Reserve II
  persistence at Operations Stage end and emits `reserve.status-cleared`
  (18.14). 18.25 is wired into `isEligibleForContinualMovement`: a unit
  released from Reserve in segment N may move in the immediately subsequent
  Movement Segment (N+1) even if more than 2 hexes from the enemy. 20
  synthetic-fixture tests in `test/mechanics/reserve-status.test.ts` cover the
  constants/sources, both release caps (18.23/18.24, incl. the golden 18.24
  example), first-vs-subsequent segment gating, 18.22 move legality (one hex,
  0 CP, enemy-controlled-hex ban), 18.25 continual-movement exception, 18.26
  zero-CP events, 18.14 stage-end clearing, 18.21 validation, and
  forged-action rejection; plus new blocks in
  `test/mechanics/continual-movement.test.ts` and `test/cna-state.test.ts`;
  `npm test` 711 Node + 6 script tests pass / fail 0, typecheck and build
  clean. Documented deferrals (recorded, not invented): the combat
  restrictions of 18.23 (one offensive combat action) and 18.24
  (restrictions 2 and 3) are deferred until the combat engine consumes
  Reserve state; 18.22 "regardless of CP expenditure" is realized as 0 CP
  per 18.26.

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
12. **M2 attach/detach actions NOT implemented (superseded):** section 19 has
    since been transcribed (PDF 28-30) and 19.41/19.43/19.44 are now
    engine-integrated; see the section-19 bullet above. 19.21 assignments are
    engine-integrated for the German chart 19.33 rows (issue #52); still
    blocked: 19.42 (19.5 chart), 19.21 engine integration for Italian 19.32
    and Commonwealth 19.31 plus mappings, 19.68 (20.4 RP mechanics implemented
    in issue #150; integration pending).
13. **Parent formations are units:** CP rows with payer
    'parent-and-acting-unit-each' require the parent to hold capability
    state, so assigned/attached parents reference units (HQ counters), not
    the separate CNAFormationState registry (which remains as OA-organization
    data pending the formation charts).
14. **Any-order blocked-sibling convention:** implemented children of an
    any-order parent generate actions; blocked siblings never complete (the
    phase cannot advance past them) and surface as 'cna.unimplemented'
    pending decisions. The reorganization pass action ('cna.19.0') is a flow
    convention for ending a multi-action segment, not rule data.
15. **8.23 sentence tension (2026-12-27, issue #29):** sentence 1 says
    "within two hexes of an enemy unit", sentence 2 says "more than two
    hexes from an enemy combat unit"; S1 PDF 14 and the S6.1 duplicate
    printing carry identical wording. Implemented the sentence-1 reading
    (any enemy unit counts, including non-combat units) in
    `src/engine/cna/continual-movement.ts`
    (`CONTINUAL_MOVEMENT_PROJECT_RULINGS` preserves the alternative). A
    formal SI-xxx entry in `docs/source-issues.md` is still required — that
    file was outside issue #29's allowed paths, so the decision is recorded
    here and in the PR body instead. Also noted: eligibility is
    re-evaluated per segment from current positions (sentence-1 reading);
    sentence 2's "may not continue to move during that Movement Phase"
    could alternatively be read as once-barred-always-barred for the phase.
16. **Segment-exit flag clearing (2026-12-27, issue #29):** the previous
    segment-ENTRY clearing of `haltedByZocThisSegment` was unreachable
    through implemented actions (no implemented action completes the node
    preceding the Movement Segment), so halts would never have cleared once
    segment cycles exist. Clearing now happens at segment EXIT (phase leaves
    'movement', reachable via the pass action) for both
    `haltedByZocThisSegment` and the new `hasMovedThisSegment` — equivalent
    semantics because no movement actions exist between segments.
17. **8.24 scoped to phase start (2026-12-27, issue #30):** 8.24 charges
    2 CP when a unit *begins the Movement/Combat Phase* in an enemy ZOC;
    implemented as cycleIndex === 0 only. The segment-beginning break-off
    (8.15/8.65, same 2 CP Contact / 4 CP Engaged amounts) applies at
    cycleIndex > 0 and is issue #31 scope — deliberately not charged here to
    avoid doing #31's work twice. The charge counts toward the 8.17
    voluntary cap (it is part of the voluntary move) and is recorded in
    `paidUnitIds` so it occurs at most once per unit per phase occurrence (see
    decision 19). The Engaged 4 CP variant is follow-up #73: no Assault CRT
    results exist in state (M4), and 8.24 notes that for Engaged results
    the presence of an enemy ZOC does not matter.
18. **8.22 delivered as rule-attributed plumbing (2026-12-27, issue #30):**
    the canonical cycle-decision point (movement-combat frame completion,
    after the Reserve Release Segment) is unreachable through implemented
    actions — breakdown-determination, combat, and reserve-release are all
    blocked — so no mechanic can supply cycleContinue yet. Delivered
    instead: the completeFrame decision requirement now cites cna.8.22 /
    S1 8.22 (loud, rule-attributed failure), graph tests pin
    continue/exit/swap behavior, and `MOVEMENT_CYCLE_IMPLEMENTATION_STATUS`
    names the exact blocker. Remaining work for full 8.22: the mechanic
    completing the Reserve Release Segment must return
    `decision: { cycleContinue }` (player's choice per 8.22). Follow-up #72 now
    owns that supplying player action. Update (issue #149, 2026-12-31): the
    reserve-release node is now actionable via the implemented release
    mechanics (cna.18.23/18.24); the frame-completion cycleContinue player
    choice remains #72 scope.
19. **Phase-start Contact is preserved (2026-12-27, issue #30 review):** S1
    8.24 attaches the 2 CP obligation to beginning the phase in an enemy ZOC;
    it does not state that a later friendly arrival or 10.26 negation erases
    that obligation. Current ZOC still controls current movement legality,
    while the snapshot controls whether the one-time 8.24 charge remains due.
    The snapshot is captured on phase entry; the pre-first-move fallback only
    covers synthetic cursors and older states. `paidUnitIds`, rather than a
    geometry-only argument, guarantees one charge across multiple moves.
20. **Issue #30 narrowed after review (2026-12-27):** only preserved 8.24
    Contact, 8.22 decision plumbing, and 8.25 sequence encoding remain in #30/
    PR #69. Blocked combat-dependent work was split to #72/#73/#74 and the
    closing keyword was removed; no blocked segment is bypassed.
21. **Phase-start and segment break-off use SI-016 higher cost only**
    (2026-12-27, issue #31): after duplicate-printing and community research
    found no explicit formula or consensus, the user selected **Higher cost
    only**. SI-016 records one break-off obligation at the higher applicable
    cost: `max(2, 4) = 4 CP`, not `2 + 4 = 6 CP`; Contact/Contact remains 2 CP
    and Engaged/Engaged remains 4 CP. `evaluateBreakOffForMove` implements that
    ruling and marks both records paid, while the cycle-0 Contact-plus-Engaged
    regression pins 4 CP rather than 6 CP. This is an explicit project
    interpretation, not official errata; the printed CP values are unchanged.
22. **Marker state is placement-scoped (2026-12-27, issue #31):** shared marker
    IDs link units affected by one placement, while paid flags remain per unit.
    Contact markers are replaced on each new segment; Engaged markers persist
    within their Operations Stage, with expiry deferred to issue #89. Later
    arrivals receive no existing marker (8.68), an unpaid marker carried to
    another hex is an invariant failure, and stale cross-stage markers fail
    loudly rather than being silently applied.
23. **Truck classification is explicit (2026-12-27, issue #31):** `truckLine:
    null` means confirmed non-truck; undefined means classification is missing
    and fails loudly when 8.64 applies. The 6.3 detach row and the applicable
    8.65/8.66 row are separate expenditures for a First Line detachment;
    Second/Third Line attachment adds no break-off CP. The 8.18/8.97 timing
    rules are preserved, so no independent movement detachment is generated.
    No truck class is inferred from labels, motorization, or attachment alone.
24. **Scope and policy resolved (2026-12-27, issue #31):** the coordinator
    confirmed that 8.64 truck behavior remains under #31 and split Operations
    Stage Engaged-marker expiry into [issue #89](https://github.com/maximilianhenning/cna-simulator/issues/89).
    The expiry code, test, and implemented documentation were removed from
    PR #84. The user’s **Higher cost only** ruling is recorded as SI-016.
    Policy #31 at `974c048` now allows the approved
    `test/mechanics/movement-cycle.test.ts` update and adds chart 6.3/PDF 96;
    PDF 24 is deliberately excluded. PR #84 links issue #89 and remains a draft;
    final worker validation passed and fresh CI is tracked there.
25. **Operations Stage Engaged-marker expiry implemented (2026-12-31, issue
    #89):** S1 15.81 (PDF 24 case 15.81, visually verified; cross-referenced from
    case 8.61 on PDF 15) is implemented in
    `src/engine/cna/operations-stage-end.ts`
    (`expireEngagedMarkersAtOperationStageEnd`, rule IDs `cna.15.8`/`cna.15.81`),
    wired into `CnaModule.applyStageBoundary` so leaving any Operations Stage
    expires all Engaged markers, clears Contact markers, nulls the break-off
    stage keys, and emits `engaged-markers.expired`; markers keyed to a foreign
    stage fail loudly with `StateInvariantError`. 11 tests (10 in
    `test/mechanics/operations-stage-end.test.ts` plus a non-Operations-stage
    exit wiring negative in `test/cna-module.test.ts`); `npm test` 566 pass /
    fail 0, typecheck clean. Items 22 and 24 above record the pre-#89
    deferral state and are superseded by this entry.

## Blocked on missing canonical data (exact names)

See `CNA_SETUP_BLOCKERS` in `src/engine/cna/state.ts`:
`commonwealth-oa`, `counter-characteristics`, `oa-expansion-linking`,
`map-terrain`, `map-adjacency`, `combat-crt-charts`,
`air-naval-logistics-charts`, `section-64-victory-evaluation`.

Additional mechanic-local missing data: `truck-line-classification` is required
by 8.64 only when a unit attaches to or detaches from a Contacted/Engaged parent;
it is not a universal setup blocker and fails loudly only on that path.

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

1. **M3 remainder via the issue board (docs/AUTOMATION.md):** issues #29 and
   #30 are merged. **#31/PR #84** contains the bounded 8.6 implementation and
   15 new synthetic tests, merged through `main` at `974c048` with all shared
   log entries preserved. SI-016 resolves simultaneous CP composition, and
   [issue #89](https://github.com/maximilianhenning/cna-simulator/issues/89)
   owns Operations Stage Engaged-marker expiry. Final worker validation passed;
   fresh CI is tracked in PR #84 before the worker requests coordinator review.
   #31 remains in-flight/blocked until that checkpoint. **#32 (8.5 reaction
   movement)** is implemented on top of the #31 contact state
   (`src/engine/cna/reaction-movement.ts` + module/state/zoc wiring;
   18 synthetic tests in `test/mechanics/reaction-movement.test.ts`; pending
   reaction triggers preserved, reaction actor acts without phasing, break-off
   CP waived under 8.52, 8.53d Engaged-marker half enforced, with the
   "in combat" half and 8.53b/8.54 classification paths failing loudly).
   The recorded queue after #33 (8.7 rail rules module implemented; wiring
   deferred) is **#34 (8.9 trucks and
   8.18/8.97 timing) — implemented this session, see the M3 increment above**,
   **#35 (9.33
   road space)**, **#36 (8.19 Marble Arch)**, and **#37 (weather effects)**. Issue #89 remains
   blocked by #31; follow-ups #72/#73/#74 remain blocked as recorded.
2. **Counter characteristics transcription** (unit-class data) to convert
   the loud 'counter-characteristics' failures (8.32/8.44/8.45 prohibitions,
   10.15 ZOC threshold, 10.26 negation) into evaluable checks, and the
   **formation charts (19.3/19.5, PDF 173-175)** for attach-unassigned
   (19.42) — assignments (19.21) are engine-integrated on the German 19.33
   rows (issue #52), with Italian 19.32 / Commonwealth 19.31 engine
   integration and OA/counter→row/symbol mappings still needed; **section 20.4
   (PDF 31-32)** implemented in issue #150 (`src/engine/cna/reinforcements.ts`) — absorb-replacements
   (19.68) integration and charts 20.3/20.66/20.67/20.78 remain.
3. **M4 combat (sections 11-15)** requires CRT chart transcription
   (S1 PDF 97 ff.) with visual verification of every die range.
4. Each new mechanic needs positive/negative/boundary/golden tests,
   case-level `docs/rules-coverage.md` entries, and a commit per focused
   unit of work. Restore only the S1 pages needed via
   `node scripts/build-component-cache.mjs fetch --only S1` (.cache is
   ephemeral; pymupdf via pip renders pages — poppler-utils is absent in
   this sandbox).

## Session workflow reminders

- Mechanics work goes through the issue board (see the workflow-change note
  at the top): claim the issue, open a draft PR with
  `Closes #<n>`, then append `docs/automation/progress-log-mechanics.md`.
- `git pull --rebase origin main` before every push; never force-push; stage
  by explicit path (no .gitignore).
- Do not edit map-session files (see §7 of the goal prompt).
- End sessions deliberately: commit + push + update this file.
