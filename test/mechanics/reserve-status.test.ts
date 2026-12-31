import assert from 'node:assert/strict';
import test from 'node:test';

import type { CNAHexState, CNAState, CNAUnitState, CNAMapState, HexDirection } from '../../src/index.js';
import { IllegalActionError } from '../../src/index.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import type { PhaseCursor } from '../../src/engine/cna/phase-graph.js';
import { validateCNAState } from '../../src/engine/cna/state.js';
import {
  RESERVE_II_RELEASE_OFFICIAL_EXAMPLE,
  RESERVE_STATUS_RULE_IDS,
  clearReserveStatusAtOperationStageEnd,
  isFirstReserveReleaseSegment,
  isLegalReserveMoveDestination,
  isReleasedMoveExceptionCycle,
  reserveIMoveDestinations,
  reserveVoluntaryCpCap,
  validateReserveMove,
} from '../../src/engine/cna/reserve-status.js';
import {
  cursorAt,
  findSeed,
  makeCnaState,
  ScriptedRulesContext,
  toAction,
} from '../cna-fixtures.js';

/**
 * Tests for S1 section 18.0 Reserve Status (source: S1 PDF 28; phase
 * placement 33.0 IV.G / IV.H.4 S1 PDF 51 and 48.0 V.G / V.H.4 S1 PDF 66).
 * The official printed example attached to 18.24 (non-motorized infantry
 * CPA 10 released from Reserve II → voluntary cap 5) is encoded as a
 * golden vector. All other fixtures are explicitly synthetic (synthetic
 * maps, units, and phase cursors); the mechanics exercised are canonical.
 *
 * Deferred (docs/mechanics-progress.md): the combat restrictions
 * 18.23(2), 18.24(2) and 18.24(3).
 */

const module_ = new CnaModule();

function syntheticUnit(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return {
    id: 'synthetic-unit',
    side: 'axis',
    label: 'Synthetic Unit (synthetic fixture)',
    hexId: 'C0101',
    assignedToUnitId: null,
    attachedToUnitId: null,
    capability: { cpa: 8, expendedCp: 0, cohesionLevel: 0 },
    stackingPoints: 1,
    motorized: false,
    engineer: false,
    conductingTraining: false,
    rawDefensiveCaPoints: 12,
    combatUnit: true,
    haltedByZocThisSegment: false,
    status: 'active',
    ...overrides,
  };
}

function hex(hexId: string, overrides: Partial<CNAHexState> = {}): CNAHexState {
  return {
    hexId,
    baseTerrain: 'clear',
    surface: null,
    hexsides: {},
    neighbors: {},
    minefield: null,
    fortificationLevel: null,
    ...overrides,
  };
}

function makeMap(
  specs: Record<string, Partial<CNAHexState>>,
  links: readonly (readonly [string, HexDirection, string, HexDirection])[],
): CNAMapState {
  const hexes: Record<string, CNAHexState> = {};
  for (const [hexId, spec] of Object.entries(specs)) {
    hexes[hexId] = hex(hexId, spec);
  }
  for (const [a, dirA, b, dirB] of links) {
    const hexA = hexes[a];
    const hexB = hexes[b];
    assert.ok(hexA && hexB, `link endpoint missing: ${a} ${b}`);
    hexA.neighbors = { ...hexA.neighbors, [dirA]: b };
    hexB.neighbors = { ...hexB.neighbors, [dirB]: a };
  }
  return { hexes };
}

/** Line map: C0101 - C0201 - C0301 - C0401 - C0501 (north to south). */
const LINE = makeMap(
  { C0101: {}, C0201: {}, C0301: {}, C0401: {}, C0501: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0301', 'S'],
    ['C0301', 'N', 'C0401', 'S'],
    ['C0401', 'N', 'C0501', 'S'],
  ],
);

/**
 * Synthetic cursor at the Reserve Release Segment (last child, childIndex 3,
 * of the movement-combat cycle) of movement-combat cycle `cycleIndex`.
 */
function cursorAtReserveRelease(cycleIndex: number): PhaseCursor {
  return {
    stageInstanceId: 'first-operations-stage',
    path: [
      { nodeId: 'first-operations-stage', childIndex: 7, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
      { nodeId: 'movement-combat', childIndex: 3, swapIndex: 0, cycleIndex, completedChildren: [] },
    ],
  };
}

/** Synthetic cursor at the Movement Segment (childIndex 0) of cycle `cycleIndex`. */
function cursorAtMovementCycle(cycleIndex: number): PhaseCursor {
  return {
    stageInstanceId: 'first-operations-stage',
    path: [
      { nodeId: 'first-operations-stage', childIndex: 7, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
      { nodeId: 'movement-combat', childIndex: 0, swapIndex: 0, cycleIndex, completedChildren: [] },
    ],
  };
}

/** Cursor at the Reserve Designation Phase (childIndex 6 of the operations stage). */
function cursorAtDesignation(): PhaseCursor {
  return cursorAt('first-operations-stage', 6);
}

function makeState(
  units: CNAUnitState[],
  cursor: PhaseCursor,
  map: CNAMapState = LINE,
): CNAState {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return makeCnaState(module_, {
    cursor,
    initiative: {
      context: {
        rommelOnGameMaps: false,
        germanLandCombatUnitsOnGameMaps: false,
        rommelInGermanyThisTurn: false,
        sources: [{ sourceId: 'S1', pdfPage: 78, reference: '60.31 (synthetic fixture)' }],
      },
      determination: { turn: 1, winner: 'axis', ratings: { axis: 1, commonwealth: 3 }, rounds: [], predetermined: true },
    },
    operationStageOrder: { playerA: 'axis', playerB: 'commonwealth' },
    units: record,
    map,
  });
}

function enemyAt(hexId: string, overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({
    id: `enemy-${hexId}`,
    side: 'commonwealth',
    hexId,
    stackingPoints: 2,
    ...overrides,
  });
}

function seedsOfType(state: CNAState, type: string) {
  return module_.listLegalActions(state).filter(seed => seed.type === type);
}

test('rule IDs and sources: 18.0 section members map to cna.18.x (S1 PDF 28)', () => {
  assert.equal(RESERVE_STATUS_RULE_IDS.section, 'cna.18.0');
  assert.equal(RESERVE_STATUS_RULE_IDS.whichUnits, 'cna.18.11');
  assert.equal(RESERVE_STATUS_RULE_IDS.designation, 'cna.18.12');
  assert.equal(RESERVE_STATUS_RULE_IDS.firstSegmentReleaseOrFlip, 'cna.18.13');
  assert.equal(RESERVE_STATUS_RULE_IDS.reserveIIPersistence, 'cna.18.14');
  assert.equal(RESERVE_STATUS_RULE_IDS.designationPhaseOnly, 'cna.18.15');
  assert.equal(RESERVE_STATUS_RULE_IDS.twoStates, 'cna.18.21');
  assert.equal(RESERVE_STATUS_RULE_IDS.movementEffects, 'cna.18.22');
  assert.equal(RESERVE_STATUS_RULE_IDS.reserveIRelease, 'cna.18.23');
  assert.equal(RESERVE_STATUS_RULE_IDS.reserveIIRelease, 'cna.18.24');
  assert.equal(RESERVE_STATUS_RULE_IDS.releasedMoveException, 'cna.18.25');
  assert.equal(RESERVE_STATUS_RULE_IDS.noCpCost, 'cna.18.26');
});

test('18.24 official printed example (golden): CPA 10 released from Reserve II caps voluntary CP at 5 (one-half rounded down)', () => {
  assert.equal(RESERVE_II_RELEASE_OFFICIAL_EXAMPLE.cpa, 10);
  assert.equal(RESERVE_II_RELEASE_OFFICIAL_EXAMPLE.expectedCap, 5);
  const releasedII = syntheticUnit({
    capability: { cpa: RESERVE_II_RELEASE_OFFICIAL_EXAMPLE.cpa, expendedCp: 0, cohesionLevel: 0 },
    releasedFromReserveStatus: 'reserve-II',
    releasedFromReserveAtCycle: 0,
  });
  assert.equal(reserveVoluntaryCpCap(releasedII), RESERVE_II_RELEASE_OFFICIAL_EXAMPLE.expectedCap);
  // Reserve I release caps at the full CPA (18.23(1)); no release → null (8.17 applies).
  const releasedI = syntheticUnit({
    capability: { cpa: 10, expendedCp: 0, cohesionLevel: 0 },
    releasedFromReserveStatus: 'reserve-I',
    releasedFromReserveAtCycle: 0,
  });
  assert.equal(reserveVoluntaryCpCap(releasedI), 10);
  assert.equal(reserveVoluntaryCpCap(syntheticUnit({ capability: { cpa: 10, expendedCp: 0, cohesionLevel: 0 } })), null);
  // Rounding is down for odd CPA (18.24(1)): CPA 9 → cap 4.
  const oddCpa = syntheticUnit({
    capability: { cpa: 9, expendedCp: 0, cohesionLevel: 0 },
    releasedFromReserveStatus: 'reserve-II',
  });
  assert.equal(reserveVoluntaryCpCap(oddCpa), 4);
});

test('18.13/18.23 timing helpers: first Reserve Release Segment is cycle 0; 18.25 exception cycle is release cycle + 1', () => {
  assert.equal(isFirstReserveReleaseSegment(0), true);
  assert.equal(isFirstReserveReleaseSegment(1), false);
  assert.equal(isFirstReserveReleaseSegment(3), false);
  const released = syntheticUnit({ releasedFromReserveStatus: 'reserve-I', releasedFromReserveAtCycle: 0 });
  assert.equal(isReleasedMoveExceptionCycle(released, 1), true);
  assert.equal(isReleasedMoveExceptionCycle(released, 0), false);
  assert.equal(isReleasedMoveExceptionCycle(released, 2), false);
  assert.equal(isReleasedMoveExceptionCycle(syntheticUnit(), 1), false);
});

test('18.11/18.12/18.15: designation seeds exist only at the Reserve Designation Phase, for the Phasing player\'s own units', () => {
  const own1 = syntheticUnit({ id: 'own-1', hexId: 'C0101' });
  const own2 = syntheticUnit({ id: 'own-2', hexId: 'C0201' });
  const enemy = enemyAt('C0501', { id: 'enemy-1' });
  const state = makeState([own1, own2, enemy], cursorAtDesignation());
  const seeds = module_.listLegalActions(state);
  const placeSeeds = seeds.filter(seed => seed.type === 'place-in-reserve');
  assert.equal(placeSeeds.length, 2, 'expected one designation seed per own unit (18.11)');
  assert.ok(placeSeeds.every(seed => seed.ruleId === 'cna.18.12'));
  assert.deepEqual(placeSeeds.map(seed => seed.payload.unitId).sort(), ['own-1', 'own-2']);
  assert.ok(!placeSeeds.some(seed => seed.payload.unitId === 'enemy-1'),
    '18.11: the non-Phasing player\'s units may never be designated');
  assert.ok(seeds.some(seed => seed.ruleId === 'cna.18.0' && seed.type === 'pass-reserve-designation'),
    'expected a pass action to end the Reserve Designation Phase');
  // 18.15: no designation seeds anywhere in the Movement/Combat Phase.
  const movementState = makeState([own1, enemy], cursorAtMovementCycle(0));
  assert.ok(!module_.listLegalActions(movementState).some(seed => seed.type === 'place-in-reserve'),
    '18.15: no place-in-reserve actions outside the Reserve Designation Phase');
  const releaseState = makeState([own1, enemy], cursorAtReserveRelease(0));
  assert.ok(!module_.listLegalActions(releaseState).some(seed => seed.type === 'place-in-reserve'),
    '18.15: no place-in-reserve actions in the Reserve Release Segment');
});

test('18.12/18.26: applying place-in-reserve sets Reserve I at 0 CP and keeps the phase open for further designations', () => {
  const own1 = syntheticUnit({ id: 'own-1', hexId: 'C0101' });
  const own2 = syntheticUnit({ id: 'own-2', hexId: 'C0201' });
  const context = new ScriptedRulesContext([]);
  let state = makeState([own1, own2], cursorAtDesignation());
  const seed = findSeed(module_.listLegalActions(state), 'cna.18.12');
  assert.equal((seed.payload as { unitId: string }).unitId, 'own-1');
  state = module_.applyAction(state, toAction(seed), context);
  assert.equal(state.units['own-1']?.reserveStatus, 'reserve-I');
  assert.equal(state.units['own-1']?.capability.expendedCp, 0, '18.26: designation costs 0 CP');
  assert.equal(state.units['own-2']?.reserveStatus, undefined);
  const designated = context.events.find(event => event.type === 'reserve.designated');
  assert.ok(designated, 'expected a reserve.designated event');
  assert.equal(designated?.ruleId, 'cna.18.12');
  assert.deepEqual(designated?.data, { unitId: 'own-1', reserveStatus: 'reserve-I', cp: 0 });
  // completeNode false: the phase is still at the designation node and the
  // remaining unit can still be designated.
  const again = module_.listLegalActions(state);
  assert.ok(again.some(s => s.type === 'place-in-reserve' && (s.payload as { unitId: string }).unitId === 'own-2'),
    'expected the phase to remain open after one designation');
  assert.ok(!again.some(s => s.type === 'place-in-reserve' && (s.payload as { unitId: string }).unitId === 'own-1'),
    'an already-designated unit gets no second designation seed');
  // Passing completes the designation node for this player.
  const pass = findSeed(again, 'cna.18.0');
  state = module_.applyAction(state, toAction(pass), context);
  assert.ok(!module_.listLegalActions(state).some(s => s.type === 'place-in-reserve' && s.actor === 'axis'),
    'expected the Axis designation turn to be over after passing');
});

test('18.12 negative: a forged designation action (enemy unit) is rejected', () => {
  const enemy = enemyAt('C0501', { id: 'enemy-1' });
  const state = makeState([enemy], cursorAtDesignation());
  const forged = toAction({ ruleId: 'cna.18.12', type: 'place-in-reserve', actor: 'axis', payload: { unitId: 'enemy-1' } });
  assert.throws(() => module_.applyAction(state, forged, new ScriptedRulesContext([])), IllegalActionError);
});

test('18.13/18.23: in the FIRST Reserve Release Segment, Reserve I units get release (18.23) AND flip (18.13) seeds; pass is withheld', () => {
  const resI = syntheticUnit({ id: 'res-i', reserveStatus: 'reserve-I' });
  const state = makeState([resI], cursorAtReserveRelease(0));
  const seeds = module_.listLegalActions(state);
  const release = seeds.find(seed => seed.ruleId === 'cna.18.23' && (seed.payload as { unitId: string }).unitId === 'res-i');
  const flip = seeds.find(seed => seed.ruleId === 'cna.18.13' && (seed.payload as { unitId: string }).unitId === 'res-i');
  assert.ok(release, '18.23: expected a Reserve I release seed in the first segment');
  assert.ok(flip, '18.13: expected a flip-to-Reserve-II seed in the first segment');
  assert.equal(release?.type, 'release-from-reserve');
  assert.equal(flip?.type, 'flip-reserve-ii');
  assert.ok(!seeds.some(seed => seed.type === 'pass-reserve-release'),
    '18.13: the pass is withheld while a Reserve I unit must still be released or flipped');
  assert.ok(!seeds.some(seed => seed.ruleId === 'cna.18.24'),
    '18.24: no Reserve II release in the first segment');
});

test('18.13/18.14/18.24: timing — Reserve II releases only in segments after the first; Reserve I releases only in the first', () => {
  const resI = syntheticUnit({ id: 'res-i', reserveStatus: 'reserve-I' });
  const resII = syntheticUnit({ id: 'res-ii', hexId: 'C0201', reserveStatus: 'reserve-II' });
  // Cycle 0: Reserve II gets neither release nor flip seeds.
  const atCycle0 = module_.listLegalActions(makeState([resI, resII], cursorAtReserveRelease(0)));
  assert.ok(!atCycle0.some(seed => seed.ruleId === 'cna.18.24' && (seed.payload as { unitId: string }).unitId === 'res-ii'),
    '18.24: Reserve II may not be released in the first Reserve Release Segment');
  // Cycle 1: Reserve I gets no release seed; Reserve II does; pass is available.
  const atCycle1 = module_.listLegalActions(makeState([resI, resII], cursorAtReserveRelease(1)));
  assert.ok(!atCycle1.some(seed => seed.ruleId === 'cna.18.23'),
    '18.23: Reserve I may only be released in the FIRST segment');
  const releaseII = atCycle1.find(seed => seed.ruleId === 'cna.18.24' && (seed.payload as { unitId: string }).unitId === 'res-ii');
  assert.ok(releaseII, '18.24: expected a Reserve II release seed in a subsequent segment');
  assert.ok(atCycle1.some(seed => seed.type === 'pass-reserve-release'),
    'expected the pass once no Reserve I unit remains');
  // Cycle 2: same as cycle 1.
  const atCycle2 = module_.listLegalActions(makeState([resII], cursorAtReserveRelease(2)));
  assert.ok(atCycle2.some(seed => seed.ruleId === 'cna.18.24' && (seed.payload as { unitId: string }).unitId === 'res-ii'),
    '18.24: Reserve II release remains available in later segments');
});

test('18.23/18.26: releasing Reserve I in the first segment clears the marker, records the release, and costs 0 CP', () => {
  const resI = syntheticUnit({
    id: 'res-i',
    reserveStatus: 'reserve-I',
    capability: { cpa: 8, expendedCp: 3, cohesionLevel: 0 },
  });
  const context = new ScriptedRulesContext([]);
  let state = makeState([resI], cursorAtReserveRelease(0));
  const seed = findSeed(module_.listLegalActions(state), 'cna.18.23');
  state = module_.applyAction(state, toAction(seed), context);
  const unit = state.units['res-i'];
  assert.equal(unit?.reserveStatus, null, '18.21/18.23: release removes the Reserve marker');
  assert.equal(unit?.releasedFromReserveStatus, 'reserve-I');
  assert.equal(unit?.releasedFromReserveAtCycle, 0);
  assert.equal(unit?.capability.expendedCp, 3, '18.26: release costs 0 CP');
  const released = context.events.find(event => event.type === 'reserve.released');
  assert.ok(released);
  assert.equal(released?.ruleId, 'cna.18.23');
  assert.deepEqual(released?.data, { unitId: 'res-i', releasedFrom: 'reserve-I', cycleIndex: 0, cp: 0 });
  // After the release the pass becomes available (no Reserve I unit remains).
  assert.ok(module_.listLegalActions(state).some(seed2 => seed2.type === 'pass-reserve-release'));
});

test('18.13/18.26: flipping Reserve I to Reserve II in the first segment costs 0 CP', () => {
  const resI = syntheticUnit({ id: 'res-i', reserveStatus: 'reserve-I' });
  const context = new ScriptedRulesContext([]);
  let state = makeState([resI], cursorAtReserveRelease(0));
  const seed = findSeed(module_.listLegalActions(state), 'cna.18.13');
  state = module_.applyAction(state, toAction(seed), context);
  assert.equal(state.units['res-i']?.reserveStatus, 'reserve-II');
  assert.equal(state.units['res-i']?.capability.expendedCp, 0, '18.26: the flip costs 0 CP');
  const flipped = context.events.find(event => event.type === 'reserve.flipped-ii');
  assert.ok(flipped);
  assert.equal(flipped?.ruleId, 'cna.18.13');
  assert.deepEqual(flipped?.data, { unitId: 'res-i', reserveStatus: 'reserve-II', cp: 0 });
});

test('18.24/18.26: releasing Reserve II in a subsequent segment records release cycle and costs 0 CP', () => {
  const resII = syntheticUnit({ id: 'res-ii', hexId: 'C0201', reserveStatus: 'reserve-II' });
  const context = new ScriptedRulesContext([]);
  let state = makeState([resII], cursorAtReserveRelease(2));
  const seed = findSeed(module_.listLegalActions(state), 'cna.18.24');
  state = module_.applyAction(state, toAction(seed), context);
  const unit = state.units['res-ii'];
  assert.equal(unit?.reserveStatus, null);
  assert.equal(unit?.releasedFromReserveStatus, 'reserve-II');
  assert.equal(unit?.releasedFromReserveAtCycle, 2);
  assert.equal(unit?.capability.expendedCp, 0, '18.26: release costs 0 CP');
  const released = context.events.find(event => event.type === 'reserve.released');
  assert.ok(released);
  assert.equal(released?.ruleId, 'cna.18.24');
});

test('18.13/18.23/18.24 negatives: forged release/flip actions outside their legal windows are rejected', () => {
  const resII = syntheticUnit({ id: 'res-ii', reserveStatus: 'reserve-II' });
  const resI = syntheticUnit({ id: 'res-i', hexId: 'C0201', reserveStatus: 'reserve-I' });
  // Reserve II release forged in the first segment.
  const cycle0 = makeState([resII], cursorAtReserveRelease(0));
  assert.throws(
    () => module_.applyAction(
      cycle0,
      toAction({ ruleId: 'cna.18.24', type: 'release-from-reserve', actor: 'axis', payload: { unitId: 'res-ii' } }),
      new ScriptedRulesContext([]),
    ),
    IllegalActionError,
  );
  // Reserve I release forged in a later segment.
  const cycle1 = makeState([resI], cursorAtReserveRelease(1));
  assert.throws(
    () => module_.applyAction(
      cycle1,
      toAction({ ruleId: 'cna.18.23', type: 'release-from-reserve', actor: 'axis', payload: { unitId: 'res-i' } }),
      new ScriptedRulesContext([]),
    ),
    IllegalActionError,
  );
  // Flip forged in a later segment (18.13 is first-segment only).
  assert.throws(
    () => module_.applyAction(
      cycle1,
      toAction({ ruleId: 'cna.18.13', type: 'flip-reserve-ii', actor: 'axis', payload: { unitId: 'res-i' } }),
      new ScriptedRulesContext([]),
    ),
    IllegalActionError,
  );
});

test('18.22: a Reserve I unit may move exactly one hex in a Movement Segment, even far from any enemy (bypasses 8.23), at 0 CP', () => {
  const resI = syntheticUnit({ id: 'res-i', hexId: 'C0101', reserveStatus: 'reserve-I' });
  const enemy = enemyAt('C0501'); // four hexes away: 8.23 would block a normal unit at cycle >= 1
  const context = new ScriptedRulesContext([]);
  let state = makeState([resI, enemy], cursorAtMovementCycle(1));
  const seeds = module_.listLegalActions(state);
  const reserveMoves = seeds.filter(seed => seed.ruleId === 'cna.18.22');
  assert.ok(reserveMoves.length > 0, '18.22: expected reserve move seeds for the Reserve I unit');
  assert.ok(!reserveMoves.some(seed => (seed.payload as { unitId: string }).unitId !== 'res-i'));
  assert.ok(!seeds.some(seed => seed.ruleId === 'cna.8.11' && (seed.payload as { unitId: string }).unitId === 'res-i'),
    '18.22: a Reserve I unit uses the reserve move, not the normal 8.11 move');
  const move = findSeed(seeds, 'cna.18.22');
  assert.deepEqual(move.payload, { unitId: 'res-i', fromHexId: 'C0101', toHexId: 'C0201', direction: 'N' });
  state = module_.applyAction(state, toAction(move), context);
  assert.equal(state.units['res-i']?.hexId, 'C0201');
  assert.equal(state.units['res-i']?.hasMovedThisSegment, true);
  assert.equal(state.units['res-i']?.reserveStatus, 'reserve-I', 'the reserve move does not release the unit');
  assert.equal(state.units['res-i']?.capability.expendedCp, 0,
    '18.22 "regardless of CP expenditure" + 18.26: the reserve move charges 0 CP');
  const moved = context.events.find(event => event.type === 'movement.reserve-moved');
  assert.ok(moved);
  assert.equal(moved?.ruleId, 'cna.18.22');
  assert.equal(moved?.data?.cp, 0);
  // One hex per segment: after moving, no further reserve moves this segment.
  assert.ok(!module_.listLegalActions(state).some(seed => seed.ruleId === 'cna.18.22'),
    '18.22: the Reserve I unit may move only ONE hex per Movement Segment');
});

test('18.22: the reserve move may never enter an enemy-occupied or enemy-controlled hex', () => {
  // Enemy-occupied destination (8.13): enemy sits on C0201.
  const occupied = syntheticUnit({ id: 'res-i', hexId: 'C0101', reserveStatus: 'reserve-I' });
  const stateOccupied = makeState([occupied, enemyAt('C0201')], cursorAtMovementCycle(0));
  assert.ok(!module_.listLegalActions(stateOccupied).some(seed => seed.ruleId === 'cna.18.22'),
    '18.22 + 8.13: no reserve move into an enemy-occupied hex');
  // Enemy-controlled destination (18.22): enemy combat unit on C0301 controls C0201 (10.23 ZOC).
  const controlled = syntheticUnit({ id: 'res-i', hexId: 'C0101', reserveStatus: 'reserve-I' });
  const stateControlled = makeState([controlled, enemyAt('C0301')], cursorAtMovementCycle(0));
  const destinations = reserveIMoveDestinations(stateControlled, LINE, controlled);
  assert.ok(!destinations.some(dest => dest.toHexId === 'C0201'),
    '18.22: no reserve move into an enemy-controlled hex (10.23 ZOC, no friendly combat unit present)');
  // A friendly combat unit in the destination negates control (10.26): move is legal.
  const friend = syntheticUnit({ id: 'friend', hexId: 'C0201' });
  const stateNegated = makeState([controlled, friend, enemyAt('C0301')], cursorAtMovementCycle(0));
  assert.ok(reserveIMoveDestinations(stateNegated, LINE, controlled).some(dest => dest.toHexId === 'C0201'),
    '18.22 + 10.26: a friendly combat unit in the hex negates enemy control');
  // Stacking limit (9.14): clear hex limit 6; fill C0201 to the limit.
  const fillers = [1, 2, 3, 4, 5].map(n => syntheticUnit({ id: `filler-${n}`, hexId: 'C0201', stackingPoints: 1 }));
  const stateFull = makeState([controlled, ...fillers], cursorAtMovementCycle(0));
  // 5 fillers (5 SP) + mover (1 SP) = 6 = limit → still legal; add a sixth filler → illegal.
  assert.ok(isLegalReserveMoveDestination(stateFull, LINE, controlled, 'C0101', 'C0201', 'N'));
  const stateOverfull = makeState([controlled, ...fillers, syntheticUnit({ id: 'filler-6', hexId: 'C0201' })], cursorAtMovementCycle(0));
  assert.ok(!isLegalReserveMoveDestination(stateOverfull, LINE, controlled, 'C0101', 'C0201', 'N'),
    '9.14: no reserve move onto an overstacked hex');
  // validateReserveMove rejects non-adjacent targets.
  assert.throws(() => validateReserveMove(stateControlled, LINE, controlled, 'C0101', 'C0501'), /not adjacent/);
});

test('18.22: a Reserve II unit may never move in a Movement Segment', () => {
  const resII = syntheticUnit({ id: 'res-ii', hexId: 'C0101', reserveStatus: 'reserve-II' });
  const enemy = enemyAt('C0201'); // adjacent enemy: a normal unit would have move seeds
  const state = makeState([resII, enemy], cursorAtMovementCycle(0));
  const seeds = module_.listLegalActions(state);
  assert.ok(!seeds.some(seed => (seed.ruleId === 'cna.18.22' || seed.ruleId === 'cna.8.11') &&
    (seed.payload as { unitId: string }).unitId === 'res-ii'),
    '18.22: Reserve II never moves');
  assert.ok(seeds.some(seed => seed.ruleId === 'cna.8.0'), 'the pass action remains available');
  // Forged reserve move for a Reserve II unit is rejected.
  assert.throws(
    () => module_.applyAction(
      state,
      toAction({ ruleId: 'cna.18.22', type: 'move-reserve-unit', actor: 'axis', payload: { unitId: 'res-ii', fromHexId: 'C0101', toHexId: 'C0201', direction: 'N' } }),
      new ScriptedRulesContext([]),
    ),
    IllegalActionError,
  );
});

test('18.25: a unit released from Reserve may move in the immediately subsequent Movement Segment even beyond two hexes of an enemy', () => {
  const released = syntheticUnit({
    id: 'released',
    hexId: 'C0101',
    reserveStatus: null,
    releasedFromReserveStatus: 'reserve-I',
    releasedFromReserveAtCycle: 0,
  });
  const enemy = enemyAt('C0501'); // four hexes away
  // Release at cycle 0 → the immediately subsequent Movement Segment is cycle 1.
  const nextCycle = makeState([released, enemy], cursorAtMovementCycle(1));
  assert.ok(module_.listLegalActions(nextCycle).some(seed => seed.ruleId === 'cna.8.11' &&
    (seed.payload as { unitId: string }).unitId === 'released'),
    '18.25: released unit may move in the immediately subsequent segment despite 8.23 distance');
  // Two segments later the exception has lapsed.
  const laterCycle = makeState([released, enemy], cursorAtMovementCycle(2));
  assert.ok(!module_.listLegalActions(laterCycle).some(seed => seed.ruleId === 'cna.8.11' &&
    (seed.payload as { unitId: string }).unitId === 'released'),
    '18.25: the exception lasts exactly one Movement Segment');
  // Control: a unit that was NOT released from Reserve is blocked at cycle 1 (8.23).
  const plain = syntheticUnit({ id: 'plain', hexId: 'C0101' });
  const plainState = makeState([plain, enemy], cursorAtMovementCycle(1));
  assert.ok(!module_.listLegalActions(plainState).some(seed => seed.ruleId === 'cna.8.11' &&
    (seed.payload as { unitId: string }).unitId === 'plain'),
    '8.23 control: an unreleased unit four hexes from an enemy may not move at cycle 1');
});

test('18.23(1): a Reserve I release caps voluntary CP expenditure at the full CPA that Operations Stage (replacing 8.17)', () => {
  // Clear terrain costs 2 CP per hex (TEC 8.37). CPA 8 → Reserve I cap 8.
  // The enemy sits two hexes away: within the 8.23 two-hex limit but not
  // exerting ZOC on the unit (so no break-off CP contaminates the cap math).
  const enemy = enemyAt('C0501');
  const blocked = syntheticUnit({
    id: 'released',
    hexId: 'C0301',
    reserveStatus: null,
    releasedFromReserveStatus: 'reserve-I',
    releasedFromReserveAtCycle: 0,
    capability: { cpa: 8, expendedCp: 8, cohesionLevel: 0 },
  });
  const blockedState = makeState([blocked, enemy], cursorAtMovementCycle(1));
  assert.ok(!module_.listLegalActions(blockedState).some(seed => seed.ruleId === 'cna.8.11'),
    '18.23(1): 8 expended + 2 cost = 10 > CPA 8 → no move');
  // Boundary: 6 expended + 2 cost = 8 = cap → allowed.
  const boundary = syntheticUnit({
    id: 'released',
    hexId: 'C0301',
    reserveStatus: null,
    releasedFromReserveStatus: 'reserve-I',
    releasedFromReserveAtCycle: 0,
    capability: { cpa: 8, expendedCp: 6, cohesionLevel: 0 },
  });
  const boundaryState = makeState([boundary, enemy], cursorAtMovementCycle(1));
  assert.ok(module_.listLegalActions(boundaryState).some(seed => seed.ruleId === 'cna.8.11'),
    '18.23(1) boundary: 6 expended + 2 cost = 8 = CPA cap → move allowed');
  // Control: the same unit WITHOUT the release flag would be allowed up to 8*1.5 = 12 (8.17).
  const control = syntheticUnit({
    id: 'plain',
    hexId: 'C0301',
    capability: { cpa: 8, expendedCp: 8, cohesionLevel: 0 },
  });
  const controlState = makeState([control, enemy], cursorAtMovementCycle(1));
  assert.ok(module_.listLegalActions(controlState).some(seed => seed.ruleId === 'cna.8.11'),
    '8.17 control: 8 expended + 2 cost = 10 <= 12 → normal unit may still move');
});

test('18.24(1): a Reserve II release caps voluntary CP expenditure at one-half CPA rounded down', () => {
  // Enemy two hexes away: inside the 8.23 limit, outside ZOC range (no break-off CP).
  const enemy = enemyAt('C0501');
  // CPA 8 → cap 4. 2 expended + 2 cost = 4 = cap → allowed (boundary).
  const boundary = syntheticUnit({
    id: 'released',
    hexId: 'C0301',
    reserveStatus: null,
    releasedFromReserveStatus: 'reserve-II',
    releasedFromReserveAtCycle: 0,
    capability: { cpa: 8, expendedCp: 2, cohesionLevel: 0 },
  });
  const boundaryState = makeState([boundary, enemy], cursorAtMovementCycle(1));
  assert.ok(module_.listLegalActions(boundaryState).some(seed => seed.ruleId === 'cna.8.11'),
    '18.24(1) boundary: 2 expended + 2 cost = 4 = floor(8/2) → move allowed');
  // 3 expended + 2 cost = 5 > 4 → blocked (8.17 would allow it: 5 <= 12).
  const blocked = syntheticUnit({
    id: 'released',
    hexId: 'C0301',
    reserveStatus: null,
    releasedFromReserveStatus: 'reserve-II',
    releasedFromReserveAtCycle: 0,
    capability: { cpa: 8, expendedCp: 3, cohesionLevel: 0 },
  });
  const blockedState = makeState([blocked, enemy], cursorAtMovementCycle(1));
  assert.ok(!module_.listLegalActions(blockedState).some(seed => seed.ruleId === 'cna.8.11'),
    '18.24(1): 3 expended + 2 cost = 5 > floor(8/2) = 4 → no move');
});

test('18.14: clearReserveStatusAtOperationStageEnd clears all reserve markers; identity when none are set', () => {
  const resI = syntheticUnit({ id: 'res-i', reserveStatus: 'reserve-I' });
  const resII = syntheticUnit({ id: 'res-ii', hexId: 'C0201', reserveStatus: 'reserve-II' });
  const released = syntheticUnit({
    id: 'released',
    hexId: 'C0301',
    reserveStatus: null,
    releasedFromReserveStatus: 'reserve-II',
    releasedFromReserveAtCycle: 1,
  });
  const plain = syntheticUnit({ id: 'plain', hexId: 'C0401' });
  const state = makeState([resI, resII, released, plain], cursorAtMovementCycle(0));
  const result = clearReserveStatusAtOperationStageEnd(state);
  assert.equal(result.cleared.length, 3);
  assert.deepEqual(
    result.cleared.map(entry => entry.unitId).sort(),
    ['released', 'res-i', 'res-ii'],
  );
  for (const entry of result.cleared) {
    const unit = result.state.units[entry.unitId];
    assert.equal(unit?.reserveStatus, null);
    assert.equal(unit?.releasedFromReserveStatus, null);
    assert.equal(unit?.releasedFromReserveAtCycle, null);
  }
  assert.equal(result.state.units.plain?.reserveStatus, undefined, 'untouched units are not rewritten');
  // Identity when nothing is set.
  const clean = makeState([plain], cursorAtMovementCycle(0));
  const cleanResult = clearReserveStatusAtOperationStageEnd(clean);
  assert.equal(cleanResult.cleared.length, 0);
  assert.equal(cleanResult.state, clean);
});

test('state validation: reserve fields accept only reserve-I/reserve-II/null and never mix current with released status', () => {
  const base = makeState([syntheticUnit()], cursorAtMovementCycle(0));
  const withUnit = (unit: CNAUnitState) => ({ ...base, units: { [unit.id]: unit } });
  assert.doesNotThrow(() => validateCNAState(withUnit(syntheticUnit({ reserveStatus: 'reserve-I' }))));
  assert.doesNotThrow(() => validateCNAState(withUnit(syntheticUnit({ reserveStatus: 'reserve-II' }))));
  assert.doesNotThrow(() => validateCNAState(withUnit(syntheticUnit({ reserveStatus: null }))));
  assert.doesNotThrow(() => validateCNAState(withUnit(syntheticUnit({
    reserveStatus: null,
    releasedFromReserveStatus: 'reserve-I',
    releasedFromReserveAtCycle: 2,
  }))));
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ reserveStatus: 'reserve-III' as never }))),
    /reserveStatus/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ releasedFromReserveStatus: 'reserve-III' as never }))),
    /releasedFromReserveStatus/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ releasedFromReserveAtCycle: -1 }))),
    /releasedFromReserveAtCycle/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ releasedFromReserveAtCycle: 1.5 }))),
    /releasedFromReserveAtCycle/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ reserveStatus: 'reserve-I', releasedFromReserveStatus: 'reserve-I' }))),
    /cannot be in Reserve and released from Reserve/,
    'a unit cannot be in Reserve and released in the same stage',
  );
});
