import assert from 'node:assert/strict';
import test from 'node:test';

import type { CNAHexState, CNAState, CNAUnitState, CNAMapState, HexDirection } from '../../src/index.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import type { PhaseCursor } from '../../src/engine/cna/phase-graph.js';
import {
  CONTINUAL_MOVEMENT_RULE_IDS,
  isEligibleForContinualMovement,
  movementCombatCycleIndex,
  withinTwoHexesOfEnemy,
} from '../../src/engine/cna/continual-movement.js';
import {
  cursorAt,
  findSeed,
  makeCnaState,
  ScriptedRulesContext,
  toAction,
} from '../cna-fixtures.js';

/**
 * Tests for S1 8.2 / 8.21 / 8.23 continual-movement eligibility
 * (source: S1 PDF 14 column 1; duplicate printing S6.1 PDF 14 cross-checked
 * 2026-12-27, identical wording). No official rules example is attached to
 * these cases in the rulebook, so all tests below use explicitly synthetic
 * fixtures (synthetic maps, units, and phase cursors); the mechanics
 * exercised are canonical. The 8.23 Reserve Status exception (18.25,
 * source: S1 PDF 28) is implemented in continual-movement.ts and tested
 * below and in test/mechanics/reserve-status.test.ts.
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
 * Synthetic cursor with a materialized movement-combat frame at the given
 * cycleIndex (the phasing player has completed cycleIndex Movement Segments
 * this Movement and Combat Phase). swapIndex 0 = first player of the cycle.
 */
function cursorAtCycle(cycleIndex: number, swapIndex = 0): PhaseCursor {
  return {
    stageInstanceId: 'first-operations-stage',
    path: [
      { nodeId: 'first-operations-stage', childIndex: 7, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
      { nodeId: 'movement-combat', childIndex: 0, swapIndex, cycleIndex, completedChildren: [] },
    ],
  };
}

function stateAtMovement(units: CNAUnitState[], map: CNAMapState, cursor: PhaseCursor = cursorAt('first-operations-stage', 7)): CNAState {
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

function moveSeeds(state: CNAState) {
  return module_.listLegalActions(state).filter(seed => seed.ruleId === 'cna.8.11');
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

test('movementCombatCycleIndex: absent frame reads 0, materialized frame reads its cycleIndex (8.21 scoping)', () => {
  assert.equal(movementCombatCycleIndex(cursorAt('first-operations-stage', 7)), 0);
  assert.equal(movementCombatCycleIndex(cursorAtCycle(0)), 0);
  assert.equal(movementCombatCycleIndex(cursorAtCycle(1)), 1);
  assert.equal(movementCombatCycleIndex(cursorAtCycle(3)), 3);
});

test('withinTwoHexesOfEnemy: boundary distances 2 vs 3, destroyed enemies excluded (8.23)', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0101' });
  const base = [mover];
  const atDistance2 = stateAtMovement([...base, enemyAt('C0301')], LINE);
  assert.equal(withinTwoHexesOfEnemy(atDistance2, LINE, mover), true);
  const atDistance3 = stateAtMovement([...base, enemyAt('C0401')], LINE);
  assert.equal(withinTwoHexesOfEnemy(atDistance3, LINE, mover), false);
  const destroyed = stateAtMovement([...base, enemyAt('C0201', { status: 'destroyed' })], LINE);
  assert.equal(withinTwoHexesOfEnemy(destroyed, LINE, mover), false);
  const surrendered = stateAtMovement([...base, enemyAt('C0201', { status: 'surrendered' })], LINE);
  assert.equal(withinTwoHexesOfEnemy(surrendered, LINE, mover), false);
});

test('8.2/8.21: first Movement Segment of the phase is unrestricted — far unit may move (cycleIndex 0)', () => {
  const far = syntheticUnit({ id: 'far', hexId: 'C0101' });
  const state = stateAtMovement([far, enemyAt('C0501')], LINE);
  assert.equal(state.phase, 'movement');
  assert.equal(movementCombatCycleIndex(state.cursor), 0);
  const seeds = moveSeeds(state);
  assert.ok(seeds.some(seed => seed.payload.unitId === 'far' && seed.payload.toHexId === 'C0201'),
    'expected the far unit to hold move actions in the first segment (8.2/8.21)');
});

test('8.23: later segment blocks units that finished more than two hexes from an enemy', () => {
  const far = syntheticUnit({ id: 'far', hexId: 'C0101' });
  const state = stateAtMovement([far, enemyAt('C0501')], LINE, cursorAtCycle(1));
  assert.equal(state.phase, 'movement');
  assert.equal(movementCombatCycleIndex(state.cursor), 1);
  const seeds = module_.listLegalActions(state);
  assert.equal(seeds.filter(seed => seed.ruleId === 'cna.8.11').length, 0,
    'expected no move actions for the far unit under 8.23');
  assert.ok(seeds.some(seed => seed.ruleId === 'cna.8.0'),
    'expected the pass action to remain available so the segment can end');
});

test('8.23 boundary: exactly two hexes away stays eligible, three hexes away is blocked', () => {
  const near = syntheticUnit({ id: 'near', hexId: 'C0301' });
  const mid = syntheticUnit({ id: 'mid', hexId: 'C0201' });
  const far = syntheticUnit({ id: 'far', hexId: 'C0101' });
  const state = stateAtMovement([near, mid, far, enemyAt('C0501')], LINE, cursorAtCycle(1));
  const seeds = moveSeeds(state);
  assert.ok(seeds.some(seed => seed.payload.unitId === 'near'),
    'expected the unit two hexes from the enemy to stay eligible (8.23 boundary)');
  assert.ok(!seeds.some(seed => seed.payload.unitId === 'mid'),
    'expected the unit three hexes from the enemy to be blocked (8.23 boundary)');
  assert.ok(!seeds.some(seed => seed.payload.unitId === 'far'),
    'expected the unit four hexes from the enemy to be blocked (8.23)');
});

test('8.23: eligibility earned at the segment start persists for the rest of the segment', () => {
  const near = syntheticUnit({ id: 'near', hexId: 'C0301' });
  const far = syntheticUnit({ id: 'far', hexId: 'C0101' });
  const context = new ScriptedRulesContext([]);
  let state = stateAtMovement([near, far, enemyAt('C0501')], LINE, cursorAtCycle(1));
  const away = moveSeeds(state).find(seed => seed.payload.unitId === 'near' && seed.payload.toHexId === 'C0201');
  assert.ok(away, 'expected the eligible near unit to hold a move away from the enemy');
  state = module_.applyAction(state, toAction(away), context);
  assert.equal(state.units.near?.hasMovedThisSegment, true);
  assert.equal(state.units.near?.hexId, 'C0201');
  const seeds = moveSeeds(state);
  assert.ok(seeds.some(seed => seed.payload.unitId === 'near'),
    'expected the unit to keep moving after moving out to three hexes (eligibility locked at segment start)');
  assert.ok(!seeds.some(seed => seed.payload.unitId === 'far'),
    'expected the unmoved far unit to remain blocked (8.23)');
});

test('8.14/10.23 + 8.23 flow: segment exit clears halt and movement flags', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0301' });
  const context = new ScriptedRulesContext([]);
  let state = stateAtMovement([mover, enemyAt('C0501')], LINE, cursorAtCycle(1));
  const intoZoc = moveSeeds(state).find(seed => seed.payload.unitId === 'mover' && seed.payload.toHexId === 'C0401');
  assert.ok(intoZoc, 'expected a legal move into the enemy ZOC at C0401');
  state = module_.applyAction(state, toAction(intoZoc), context);
  assert.equal(state.units.mover?.haltedByZocThisSegment, true);
  assert.equal(state.units.mover?.hasMovedThisSegment, true);
  const pass = findSeed(module_.listLegalActions(state), 'cna.8.0');
  state = module_.applyAction(state, toAction(pass), context);
  assert.notEqual(state.phase, 'movement');
  assert.equal(state.units.mover?.haltedByZocThisSegment, false,
    'expected the ZOC halt to clear when the Movement Segment ends (10.23)');
  assert.equal(state.units.mover?.hasMovedThisSegment, false,
    'expected the movement flag to clear when the Movement Segment ends');
});

test('isEligibleForContinualMovement: cycleIndex 0 unrestricted, later cycles need proximity or a prior move (8.2/8.21/8.23)', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0101' });
  const state = stateAtMovement([mover, enemyAt('C0501')], LINE);
  assert.equal(isEligibleForContinualMovement(state, LINE, mover, 0), true);
  assert.equal(isEligibleForContinualMovement(state, LINE, mover, 1), false);
  const movedMover = syntheticUnit({ id: 'mover', hexId: 'C0101', hasMovedThisSegment: true });
  const movedState = stateAtMovement([movedMover, enemyAt('C0501')], LINE);
  assert.equal(isEligibleForContinualMovement(movedState, LINE, movedMover, 1), true);
  assert.equal(CONTINUAL_MOVEMENT_RULE_IDS.twoHexRule, 'cna.8.23');
});

test('isEligibleForContinualMovement: 18.25 exception — a unit released from Reserve may move in the immediately subsequent segment even beyond two hexes (S1 PDF 28)', () => {
  // Enemy four hexes away: 8.23 would block every cycle except via the exception.
  const enemy = enemyAt('C0501');
  const released = syntheticUnit({
    id: 'released',
    hexId: 'C0101',
    reserveStatus: null,
    releasedFromReserveStatus: 'reserve-I',
    releasedFromReserveAtCycle: 0,
  });
  const state = stateAtMovement([released, enemy], LINE);
  assert.equal(isEligibleForContinualMovement(state, LINE, released, 1), true,
    '18.25: release cycle 0 → eligible in the immediately subsequent Movement Segment (cycle 1)');
  assert.equal(isEligibleForContinualMovement(state, LINE, released, 0), true, 'cycle 0 is unrestricted (8.2)');
  assert.equal(isEligibleForContinualMovement(state, LINE, released, 2), false,
    '18.25: the exception lapses after the immediately subsequent segment');
  // Same for a Reserve II release recorded at cycle 1 → exception at cycle 2.
  const releasedII = syntheticUnit({
    id: 'released-ii',
    hexId: 'C0101',
    reserveStatus: null,
    releasedFromReserveStatus: 'reserve-II',
    releasedFromReserveAtCycle: 1,
  });
  const stateII = stateAtMovement([releasedII, enemy], LINE);
  assert.equal(isEligibleForContinualMovement(stateII, LINE, releasedII, 2), true);
  assert.equal(isEligibleForContinualMovement(stateII, LINE, releasedII, 1), false);
  // Control: a unit that was never released gets no exception.
  const plain = syntheticUnit({ id: 'plain', hexId: 'C0101' });
  const plainState = stateAtMovement([plain, enemy], LINE);
  assert.equal(isEligibleForContinualMovement(plainState, LINE, plain, 1), false);
});
