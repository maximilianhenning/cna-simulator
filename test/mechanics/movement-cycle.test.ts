import assert from 'node:assert/strict';
import test from 'node:test';

import { COMBINED_SEQUENCE_NODES } from '../../src/index.js';
import type { CNAHexState, CNAState, CNAUnitState, CNAMapState, HexDirection } from '../../src/index.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import type { GraphContext, PhaseCursor } from '../../src/engine/cna/phase-graph.js';
import { completeActionable, currentActionable, currentActivePlayer, currentPhaseId } from '../../src/engine/cna/phase-graph.js';
import {
  CONTACT_BREAK_OFF_CP,
  MOVEMENT_CYCLE_IMPLEMENTATION_STATUS,
  MOVEMENT_CYCLE_RULE_IDS,
  breakOffCpForMove,
} from '../../src/engine/cna/movement-cycle.js';
import {
  cursorAt,
  makeCnaState,
  makeGraphContext,
  ScriptedRulesContext,
  toAction,
} from '../cna-fixtures.js';

/**
 * Tests for S1 8.22 / 8.24 / 8.25 movement-cycle decisions and limits
 * (source: S1 PDF 14 column 1; duplicate printing S6.1 PDF 14 cross-checked
 * 2026-12-27, identical wording). All fixtures are explicitly synthetic
 * (synthetic maps, units, cursors); the mechanics exercised are canonical.
 * No official rules example attaches to these cases in the rulebook.
 * Deferred to #72 (8.22 supplying player action), #73 (8.24 Engaged variant),
 * and #74 (8.25 ammunition/CP checks); see docs/mechanics-progress.md.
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

/** Line map: C0101 - C0201 - C0301 (north to south). */
const LINE = makeMap(
  { C0101: {}, C0201: {}, C0301: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0301', 'S'],
  ],
);

/** Synthetic cursor with a materialized movement-combat frame at the given cycle/swap. */
function cursorAtCycle(cycleIndex: number, swapIndex = 0, childIndex = 0): PhaseCursor {
  return {
    stageInstanceId: 'first-operations-stage',
    path: [
      { nodeId: 'first-operations-stage', childIndex: 7, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
      { nodeId: 'movement-combat', childIndex, swapIndex, cycleIndex, completedChildren: [] },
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

test('8.24: breaking Contact at phase start charges 2 CP on top of the TEC cost and emits rule-attributed events', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const state = stateAtMovement([mover, enemyAt('C0301')], LINE);
  assert.equal(state.phase, 'movement');
  const seed = moveSeeds(state).find(candidate => candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0101');
  assert.ok(seed, 'expected a legal move out of the enemy ZOC at C0201');
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(seed), context);
  assert.equal(next.units.mover?.capability.expendedCp, 4, 'expected TEC cost 2 + 8.24 break-off 2');
  assert.equal(next.units.mover?.capability.cohesionLevel, 0, 'expected no DP within CPA');
  const moved = context.events.find(entry => entry.type === 'movement.moved');
  assert.ok(moved);
  assert.equal(moved.data?.cp, 2);
  assert.equal(moved.data?.breakOffCp, CONTACT_BREAK_OFF_CP);
  const breakContact = context.events.find(entry => entry.type === 'movement.break-contact');
  assert.ok(breakContact, 'expected a cna.8.24 break-contact event');
  assert.equal(breakContact.ruleId, 'cna.8.24');
  assert.equal(breakContact.data?.cp, 2);
});

test('8.24 negative: no charge when the source hex is not enemy-controlled', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0101' });
  const state = stateAtMovement([mover, enemyAt('C0301')], LINE);
  const seed = moveSeeds(state).find(candidate => candidate.payload.toHexId === 'C0201');
  assert.ok(seed);
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(seed), context);
  assert.equal(next.units.mover?.capability.expendedCp, 2, 'expected only the TEC cost');
  assert.equal(context.events.some(entry => entry.type === 'movement.break-contact'), false);
  const moved = context.events.find(entry => entry.type === 'movement.moved');
  assert.equal(moved?.data?.breakOffCp, 0);
});

test('8.24/8.65 boundary: cycleIndex 1 uses the segment Contact charge instead of the phase-start charge', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const state = stateAtMovement([mover, enemyAt('C0301')], LINE, cursorAtCycle(1));
  const seed = moveSeeds(state).find(candidate => candidate.payload.toHexId === 'C0101');
  assert.ok(seed, 'expected the mover to stay eligible at cycleIndex 1 (within two hexes of the enemy)');
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(seed), context);
  assert.equal(next.units.mover?.capability.expendedCp, 4, 'expected TEC 2 + 8.65 segment Contact 2, with no additional 8.24 charge');
  assert.equal(context.events.some(entry => entry.type === 'movement.break-contact'), false);
  const segmentEvent = context.events.find(entry => entry.type === 'movement.break-off');
  assert.equal(segmentEvent?.ruleId, 'cna.8.65');
  assert.equal(segmentEvent?.data?.cp, 2);
});

test('8.24 with 10.26: a friendly combat unit in the source hex negates the ZOC, so no break-off charge', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const friend = syntheticUnit({ id: 'friend', hexId: 'C0201' });
  const state = stateAtMovement([mover, friend, enemyAt('C0301')], LINE);
  const seed = moveSeeds(state).find(candidate => candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0101');
  assert.ok(seed);
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(seed), context);
  assert.equal(next.units.mover?.capability.expendedCp, 2, 'expected no charge under 10.26 negation');
  assert.equal(context.events.some(entry => entry.type === 'movement.break-contact'), false);
});

test('8.24 regression: phase-start Contact survives a friendly unit entering the mover hex before exit', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const friend = syntheticUnit({ id: 'friend', hexId: 'C0101' });
  const initial = stateAtMovement([mover, friend, enemyAt('C0301')], LINE);
  const friendSeed = moveSeeds(initial).find(candidate =>
    candidate.payload.unitId === 'friend' && candidate.payload.toHexId === 'C0201');
  assert.ok(friendSeed);
  const friendContext = new ScriptedRulesContext([]);
  const afterFriend = module_.applyAction(initial, toAction(friendSeed), friendContext);
  assert.equal(afterFriend.units.mover?.capability.expendedCp, 0);
  assert.equal(afterFriend.movementCycle?.phaseStartContact?.contactByUnitId.mover, true);
  assert.deepEqual(afterFriend.movementCycle?.phaseStartContact?.paidUnitIds, []);

  const moverSeed = moveSeeds(afterFriend).find(candidate =>
    candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0101');
  assert.ok(moverSeed, 'expected current 10.26 negation to permit the move while the snapshot preserves the charge');
  const moverContext = new ScriptedRulesContext([]);
  const afterMover = module_.applyAction(afterFriend, toAction(moverSeed), moverContext);
  assert.equal(afterMover.units.mover?.capability.expendedCp, 4, 'expected TEC 2 + preserved phase-start Contact 2');
  assert.deepEqual(afterMover.movementCycle?.phaseStartContact?.paidUnitIds, ['mover']);
  assert.equal(moverContext.events.filter(entry => entry.type === 'movement.break-contact').length, 1);
});

test('8.24 regression: preserved Contact still counts toward the cap after current ZOC negation', () => {
  const mover = syntheticUnit({
    id: 'mover',
    hexId: 'C0201',
    capability: { cpa: 8, expendedCp: 9, cohesionLevel: -1 },
  });
  const friend = syntheticUnit({ id: 'friend', hexId: 'C0101' });
  const initial = stateAtMovement([mover, friend, enemyAt('C0301')], LINE);
  const friendSeed = moveSeeds(initial).find(candidate =>
    candidate.payload.unitId === 'friend' && candidate.payload.toHexId === 'C0201');
  assert.ok(friendSeed);
  const afterFriend = module_.applyAction(initial, toAction(friendSeed), new ScriptedRulesContext([]));
  assert.equal(afterFriend.movementCycle?.phaseStartContact?.contactByUnitId.mover, true);
  assert.equal(moveSeeds(afterFriend).some(candidate => candidate.payload.unitId === 'mover'), false,
    'expected 9 expended + TEC 2 + preserved Contact 2 to exceed the 12 CP cap');
});

test('8.24 counts toward the 8.17 voluntary cap: boundary at exactly 150% of base CPA', () => {
  const capped = syntheticUnit({ id: 'capped', hexId: 'C0201', capability: { cpa: 8, expendedCp: 10, cohesionLevel: 0 } });
  const state = stateAtMovement([capped, enemyAt('C0301')], LINE);
  assert.ok(!moveSeeds(state).some(seed => seed.payload.unitId === 'capped'),
    'expected no move: 10 expended + TEC 2 + 8.24 break-off 2 exceeds the 12 CP cap');
  const atBoundary = syntheticUnit({ id: 'boundary', hexId: 'C0201', capability: { cpa: 8, expendedCp: 8, cohesionLevel: 0 } });
  const boundaryState = stateAtMovement([atBoundary, enemyAt('C0301')], LINE);
  assert.ok(moveSeeds(boundaryState).some(seed => seed.payload.unitId === 'boundary' && seed.payload.toHexId === 'C0101'),
    'expected a legal move at exactly the cap: 8 + 2 + 2 = 12');
});

test('breakOffCpForMove: charge only at cycleIndex 0 with pending phase-start Contact (8.24)', () => {
  assert.equal(breakOffCpForMove(true, 0), 2);
  assert.equal(breakOffCpForMove(true, 1), 0);
  assert.equal(breakOffCpForMove(false, 0), 0);
  assert.equal(MOVEMENT_CYCLE_RULE_IDS.breakContactAtPhaseStart, 'cna.8.24');
});

test('8.24 boundary: preserved Contact is charged only once across multiple moves', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const initial = stateAtMovement([mover, enemyAt('C0301')], LINE);
  const firstSeed = moveSeeds(initial).find(candidate =>
    candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0101');
  assert.ok(firstSeed);
  const firstContext = new ScriptedRulesContext([]);
  const afterFirst = module_.applyAction(initial, toAction(firstSeed), firstContext);
  assert.equal(afterFirst.units.mover?.capability.expendedCp, 4);

  const secondSeed = moveSeeds(afterFirst).find(candidate =>
    candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0201');
  assert.ok(secondSeed);
  const secondContext = new ScriptedRulesContext([]);
  const afterSecond = module_.applyAction(afterFirst, toAction(secondSeed), secondContext);
  assert.equal(afterSecond.units.mover?.capability.expendedCp, 6, 'expected only the second TEC cost after the one-time charge');
  assert.equal(secondContext.events.some(entry => entry.type === 'movement.break-contact'), false);
  assert.deepEqual(afterSecond.movementCycle?.phaseStartContact?.paidUnitIds, ['mover']);
});

test('8.22: the segment-cycle decision requirement is rule-attributed and continue/exit behave canonically', () => {
  const context: GraphContext = makeGraphContext();
  // Movement-combat frame at its decision point: last child (reserve-release)
  // actionable, player-b swap already consumed (swapIndex 1).
  const cursor = cursorAtCycle(0, 1, 3);
  const actionable = currentActionable(cursor, context);
  assert.equal(actionable[0]?.node.id, 'reserve-release');
  const nodePath = actionable[0]?.nodePath ?? [];
  assert.throws(
    () => completeActionable(cursor, nodePath, context),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /cycleContinue/);
      assert.match(error.message, /cna\.8\.22/, 'expected the decision requirement to cite rule ID cna.8.22');
      assert.match(error.message, /8\.22/, 'expected the decision requirement to cite S1 case 8.22');
      return true;
    },
  );
  const continued = completeActionable(cursor, nodePath, context, { cycleContinue: true });
  assert.equal(currentPhaseId(continued, context), 'movement');
  assert.equal(currentActivePlayer(continued, context), 'axis', 'expected the cycle to restart with the first player');
  const exited = completeActionable(cursor, nodePath, context, { cycleContinue: false });
  assert.equal(currentPhaseId(exited, context), 'truck-convoy-movement', 'expected the phase to end after the cycle');
});

test('8.22/8.25: the sequence graph encodes combat after all movement and an unbounded segment cycle', () => {
  const movementCombat = COMBINED_SEQUENCE_NODES.find(node => node.id === 'movement-combat');
  assert.ok(movementCombat);
  assert.ok(movementCombat.repeats.some(repeat => repeat.type === 'segment-cycle'),
    'expected the segment-cycle repeat (8.22 cycle repetition, 8.25 combat without movement)');
  const children = COMBINED_SEQUENCE_NODES
    .filter(node => node.parentId === 'movement-combat')
    .sort((a, b) => a.order - b.order)
    .map(node => node.id);
  assert.deepEqual(children, ['movement', 'breakdown-determination', 'combat', 'reserve-release'],
    'expected combat to follow movement within each cycle (8.22/8.25: no combat until all movement ceases)');
  assert.equal(MOVEMENT_CYCLE_RULE_IDS.cycleDecisions, 'cna.8.22');
  assert.equal(MOVEMENT_CYCLE_RULE_IDS.repeatedCombatWithoutMovement, 'cna.8.25');
  assert.ok(MOVEMENT_CYCLE_IMPLEMENTATION_STATUS['cna.8.22'].blockedOn.includes('breakdown'),
    'expected the 8.22 status metadata to name its blocker');
});
