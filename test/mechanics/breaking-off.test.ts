import assert from 'node:assert/strict';
import test from 'node:test';

import type {
  CNAHexState,
  CNAState,
  CNAUnitState,
  CNAMapState,
  HexDirection,
  OperationsStage,
  RulesContext,
} from '../../src/index.js';
import { StateInvariantError } from '../../src/index.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import type { PhaseCursor } from '../../src/engine/cna/phase-graph.js';
import { MissingCanonicalDataError } from '../../src/engine/cna/state.js';
import {
  BREAKING_OFF_RULE_IDS,
  BREAKING_OFF_SOURCES,
  ensureSegmentBreakingOffState,
  evaluateBreakOffForMove,
  expireEngagedMarkersAtOperationsStageEnd,
  markTruckDetachmentPaid,
  placeEngagedMarker,
  segmentBreakOffCharge,
  truckAttachmentBreakOffCp,
  truckDetachmentBreakOff,
} from '../../src/engine/cna/breaking-off.js';
import { resolveCpCost } from '../../src/engine/cna/cp-economy.js';
import { getCpCostRow } from '../../src/scenario/cp-costs.js';
import {
  cursorAt,
  findSeed,
  makeCnaState,
  ScriptedRulesContext,
  toAction,
} from '../cna-fixtures.js';

/**
 * Synthetic fixtures for S1 8.6. Maps, units, cursors, and marker placements
 * are synthetic; printed mechanics and CP values are canonical, while
 * simultaneous-obligation composition follows the SI-016 project ruling.
 * S1 PDF 14-15/96 and S6.1 PDF 14-15 were visually checked. No official rules
 * example attaches to these cases, so no golden example is applicable.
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

const LINE = makeMap(
  { C0101: {}, C0201: {}, C0301: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0301', 'S'],
  ],
);

const LINE_FOUR = makeMap(
  { C0101: {}, C0201: {}, C0301: {}, C0401: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0301', 'S'],
    ['C0301', 'N', 'C0401', 'S'],
  ],
);

const CROSS = makeMap(
  { C0101: {}, C0201: {}, C0301: {}, C0401: {} },
  [
    ['C0201', 'N', 'C0101', 'S'],
    ['C0201', 'S', 'C0301', 'N'],
    ['C0201', 'SE', 'C0401', 'NW'],
  ],
);

function cursorAtCycle(cycleIndex: number, swapIndex = 0, childIndex = 0): PhaseCursor {
  return cursorAtStage('first-operations-stage', cycleIndex, swapIndex, childIndex);
}

function cursorAtStage(stageInstanceId: string, cycleIndex: number, swapIndex = 0, childIndex = 0): PhaseCursor {
  return {
    stageInstanceId,
    path: [
      { nodeId: stageInstanceId, childIndex: 7, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
      { nodeId: 'movement-combat', childIndex, swapIndex, cycleIndex, completedChildren: [] },
    ],
  };
}

function stateAtMovement(
  units: CNAUnitState[],
  map: CNAMapState,
  cursor: PhaseCursor = cursorAt('first-operations-stage', 7),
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

test('8.62/8.65/8.67: segment Contact costs 2 CP once and clears after the last friendly breaks off', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0301');
  const initial = stateAtMovement([mover, enemy], LINE, cursorAtCycle(1));
  const ensured = ensureSegmentBreakingOffState(initial, 'axis');
  assert.equal(ensured.units.mover?.breakOffMarkers?.[0]?.status, 'contact');
  const seed = moveSeeds(ensured).find(candidate => candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0101');
  assert.ok(seed);
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(ensured, toAction(seed), context);
  assert.equal(next.units.mover?.capability.expendedCp, 4);
  const charge = context.events.find(entry => entry.type === 'movement.break-off');
  assert.equal(charge?.ruleId, BREAKING_OFF_RULE_IDS.contact);
  assert.equal(charge?.data?.cp, 2);
  const cleared = context.events.filter(entry => entry.type === 'movement.break-off-cleared');
  assert.equal(cleared.length, 1);
  assert.equal(cleared[0]?.ruleId, BREAKING_OFF_RULE_IDS.cleared);
  assert.equal(cleared[0]?.data?.enemyUnitId, enemy.id);
  assert.deepEqual(next.units.mover?.breakOffMarkers ?? [], []);
  assert.doesNotThrow(() => module_.validateState(next));
});

test('8.62/8.68 negative: no segment-start Contact away from enemy ZOC and no new marker after moving', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0101' });
  const state = stateAtMovement([mover, enemyAt('C0301')], LINE, cursorAtCycle(1));
  const seed = moveSeeds(state).find(candidate => candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0201');
  assert.ok(seed);
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(seed), context);
  assert.equal(next.units.mover?.capability.expendedCp, 2);
  assert.equal(context.events.some(entry => entry.type === 'movement.break-off'), false);
  assert.deepEqual(next.units.mover?.breakOffMarkers ?? [], []);
});

test('8.68: non-combat units are not marked and missing classification fails loudly', () => {
  const nonCombat = syntheticUnit({ id: 'noncombat', hexId: 'C0201', combatUnit: false });
  const nonCombatState = stateAtMovement([nonCombat, enemyAt('C0301')], LINE, cursorAtCycle(1));
  const ensured = ensureSegmentBreakingOffState(nonCombatState, 'axis');
  assert.deepEqual(ensured.units.noncombat?.breakOffMarkers ?? [], []);
  const seed = moveSeeds(ensured).find(candidate => candidate.payload.unitId === 'noncombat' && candidate.payload.toHexId === 'C0101');
  assert.ok(seed);
  const next = module_.applyAction(ensured, toAction(seed), new ScriptedRulesContext([]));
  assert.equal(next.units.noncombat?.capability.expendedCp, 2);

  const unknown = syntheticUnit({ id: 'unknown', hexId: 'C0201', combatUnit: null });
  const unknownState = stateAtMovement([unknown, enemyAt('C0301')], LINE, cursorAtCycle(1));
  assert.throws(
    () => ensureSegmentBreakingOffState(unknownState, 'axis'),
    (error: unknown) => error instanceof MissingCanonicalDataError && error.dataId === 'counter-characteristics',
  );
});

test('8.63/8.66: Engaged costs 4 CP even without enemy ZOC', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const initial = stateAtMovement([mover, enemy], LINE_FOUR, cursorAtCycle(1));
  const placed = placeEngagedMarker(initial, 'C0201', 'axis', enemy.id);
  assert.equal(placed.units.mover?.breakOffMarkers?.[0]?.status, 'engaged');
  const seed = moveSeeds(placed).find(candidate => candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0101');
  assert.ok(seed);
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(placed, toAction(seed), context);
  assert.equal(next.units.mover?.capability.expendedCp, 6);
  const charge = context.events.find(entry => entry.type === 'movement.break-off');
  assert.equal(charge?.ruleId, BREAKING_OFF_RULE_IDS.engaged);
  assert.equal(charge?.data?.cp, 4);
  assert.equal(context.events.some(entry => entry.type === 'movement.break-off-cleared'), true);
});

test('8.68: units entering a hex later do not inherit its Engaged marker', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const friend = syntheticUnit({ id: 'friend', hexId: 'C0101' });
  const enemy = enemyAt('C0401');
  const initial = stateAtMovement([mover, friend, enemy], LINE_FOUR, cursorAtCycle(0));
  const placed = placeEngagedMarker(initial, 'C0201', 'axis', enemy.id);
  assert.deepEqual(placed.units.friend?.breakOffMarkers ?? [], []);
  const friendSeed = moveSeeds(placed).find(candidate => candidate.payload.unitId === 'friend' && candidate.payload.toHexId === 'C0201');
  assert.ok(friendSeed);
  const friendContext = new ScriptedRulesContext([]);
  const afterFriend = module_.applyAction(placed, toAction(friendSeed), friendContext);
  assert.equal(afterFriend.units.friend?.capability.expendedCp, 2);
  assert.equal(friendContext.events.some(entry => entry.type === 'movement.break-off'), false);
  assert.deepEqual(afterFriend.units.friend?.breakOffMarkers ?? [], []);

  const moverSeed = moveSeeds(afterFriend).find(candidate => candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0101');
  assert.ok(moverSeed);
  const moverContext = new ScriptedRulesContext([]);
  const afterMover = module_.applyAction(afterFriend, toAction(moverSeed), moverContext);
  assert.equal(afterMover.units.mover?.capability.expendedCp, 6);
  assert.equal(moverContext.events.find(entry => entry.type === 'movement.break-off')?.ruleId, BREAKING_OFF_RULE_IDS.engaged);
});

test('8.67: a shared Engaged relationship clears only after every affected friendly unit pays', () => {
  const first = syntheticUnit({ id: 'first', hexId: 'C0201' });
  const second = syntheticUnit({ id: 'second', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const initial = stateAtMovement([first, second, enemy], LINE_FOUR, cursorAtCycle(1));
  const placed = placeEngagedMarker(initial, 'C0201', 'axis', enemy.id);
  assert.equal(placed.units.first?.breakOffMarkers?.[0]?.id, placed.units.second?.breakOffMarkers?.[0]?.id);

  const firstSeed = moveSeeds(placed).find(candidate => candidate.payload.unitId === 'first' && candidate.payload.toHexId === 'C0101');
  assert.ok(firstSeed);
  const firstContext = new ScriptedRulesContext([]);
  const afterFirst = module_.applyAction(placed, toAction(firstSeed), firstContext);
  assert.equal(afterFirst.units.first?.capability.expendedCp, 6);
  assert.equal(afterFirst.units.second?.breakOffMarkers?.[0]?.paid, false);
  assert.equal(firstContext.events.some(entry => entry.type === 'movement.break-off-cleared'), false);

  const secondSeed = moveSeeds(afterFirst).find(candidate => candidate.payload.unitId === 'second' && candidate.payload.toHexId === 'C0301');
  assert.ok(secondSeed);
  const secondContext = new ScriptedRulesContext([]);
  const afterSecond = module_.applyAction(afterFirst, toAction(secondSeed), secondContext);
  assert.equal(afterSecond.units.second?.capability.expendedCp, 6);
  assert.equal(secondContext.events.filter(entry => entry.type === 'movement.break-off-cleared').length, 1);
  assert.deepEqual(afterSecond.units.first?.breakOffMarkers ?? [], []);
  assert.deepEqual(afterSecond.units.second?.breakOffMarkers ?? [], []);
});

test('8.65: multiple enemy Contacts require one 2 CP payment, not one payment per enemy', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const state = stateAtMovement([mover, enemyAt('C0101'), enemyAt('C0301')], CROSS, cursorAtCycle(1));
  const ensured = ensureSegmentBreakingOffState(state, 'axis');
  assert.equal(ensured.units.mover?.breakOffMarkers?.length, 2);
  const seed = moveSeeds(ensured).find(candidate => candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0401');
  assert.ok(seed);
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(ensured, toAction(seed), context);
  assert.equal(next.units.mover?.capability.expendedCp, 4);
  assert.equal(context.events.filter(entry => entry.type === 'movement.break-off').length, 1);
  assert.equal(context.events.filter(entry => entry.type === 'movement.break-off-cleared').length, 2);
});

test('SI-016/8.15/8.24/8.64-8.66 boundary: cycle-0 phase Contact and segment Engaged use higher cost only', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const contactEnemy = enemyAt('C0301', { id: 'contact-enemy' });
  const engagedEnemy = enemyAt('C0401', { id: 'engaged-enemy' });
  const initial = stateAtMovement([mover, contactEnemy, engagedEnemy], LINE_FOUR, cursorAtCycle(0));
  const placed = placeEngagedMarker(initial, 'C0201', 'axis', engagedEnemy.id);
  const evaluation = evaluateBreakOffForMove(placed, placed.units.mover as CNAUnitState, 'C0201', 0);
  assert.equal(evaluation.phaseStartCp, 2);
  assert.equal(evaluation.segmentCp, 4);
  assert.equal(evaluation.cp, 4, 'expected one Engaged break-off payment, not 2 + 4 CP');

  const seed = moveSeeds(placed).find(candidate => candidate.payload.unitId === 'mover' && candidate.payload.toHexId === 'C0101');
  assert.ok(seed);
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(placed, toAction(seed), context);
  assert.equal(next.units.mover?.capability.expendedCp, 6, 'expected TEC 2 + break-off 4; additive break-off would total 8');
  const moved = context.events.find(entry => entry.type === 'movement.moved');
  assert.equal(moved?.data?.phaseStartCp, 2);
  assert.equal(moved?.data?.segmentCp, 4);
  assert.equal(moved?.data?.breakOffCp, 4);
  const charge = context.events.find(entry => entry.type === 'movement.break-off');
  assert.equal(charge?.ruleId, BREAKING_OFF_RULE_IDS.engaged);
  assert.equal(charge?.data?.cp, 4);
  assert.ok(next.movementCycle?.phaseStartContact?.paidUnitIds.includes('mover'));
  assert.deepEqual(next.units.mover?.breakOffMarkers ?? [], []);
});

test('8.15/8.17: segment break-off counts toward the voluntary cap boundary', () => {
  const exact = syntheticUnit({
    id: 'exact',
    hexId: 'C0201',
    capability: { cpa: 8, expendedCp: 8, cohesionLevel: -1 },
  });
  const exactState = stateAtMovement([exact, enemyAt('C0301')], LINE, cursorAtCycle(1));
  assert.ok(moveSeeds(exactState).some(candidate => candidate.payload.unitId === 'exact' && candidate.payload.toHexId === 'C0101'));

  const over = syntheticUnit({
    id: 'over',
    hexId: 'C0201',
    capability: { cpa: 8, expendedCp: 8.5, cohesionLevel: -1 },
  });
  const overState = stateAtMovement([over, enemyAt('C0301')], LINE, cursorAtCycle(1));
  assert.equal(moveSeeds(overState).some(candidate => candidate.payload.unitId === 'over'), false);
});

test('8.64 invariant: an unpaid marker cannot be carried to a different hex', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const initial = stateAtMovement([mover, enemy], LINE_FOUR, cursorAtCycle(1));
  const placed = placeEngagedMarker(initial, 'C0201', 'axis', enemy.id);
  const invalid = {
    ...placed,
    units: { ...placed.units, mover: { ...placed.units.mover as CNAUnitState, hexId: 'C0101' } },
  };
  assert.throws(
    () => segmentBreakOffCharge(invalid, invalid.units.mover as CNAUnitState, 'C0101'),
    /moved with unpaid break-off marker/,
  );
});

test('6.3/8.65/8.66: chart rows retain canonical costs and case sources', () => {
  const contact = getCpCostRow('break-contact');
  const engaged = getCpCostRow('disengage');
  assert.equal(resolveCpCost(contact.cost, { cpa: 8 }), 2);
  assert.equal(resolveCpCost(engaged.cost, { cpa: 8 }), 4);
  assert.ok(contact.additionalSources.some(source => source.reference === '8.65'));
  assert.ok(engaged.additionalSources.some(source => source.reference === '8.66'));
  assert.ok(contact.additionalSources.some(source => source.reference === '8.15'));
  assert.ok(engaged.additionalSources.some(source => source.reference === '8.15'));
});

test('8.64/8.18/8.97: First Line CP evaluation does not create an independent movement detachment', () => {
  const parent = syntheticUnit({ id: 'parent', hexId: 'C0201', stackingPoints: 2 });
  const truck = syntheticUnit({
    id: 'truck',
    hexId: null,
    assignedToUnitId: 'parent',
    attachedToUnitId: 'parent',
    truckLine: 'first',
    combatUnit: false,
    stackingPoints: 0,
  });
  const initial = stateAtMovement([parent, truck, enemyAt('C0301')], LINE, cursorAtCycle(1));
  const ensured = ensureSegmentBreakingOffState(initial, 'axis');
  const charge = truckDetachmentBreakOff(
    ensured,
    ensured.units.truck as CNAUnitState,
    ensured.units.parent as CNAUnitState,
  );
  assert.equal(charge.cp, 2);
  assert.equal(charge.status, 'contact');
  assert.equal(module_.listLegalActions(ensured).some(seed =>
    seed.ruleId === 'cna.6.3.detach-unit' && seed.payload.unitId === 'truck'), false,
  'expected no independent movement detachment outside the 8.18/8.97 timing rules');

  const transition = markTruckDetachmentPaid(ensured, 'truck', 'parent');
  assert.equal(transition.state.units.truck?.breakOffMarkers?.[0]?.paid, true);
  assert.equal(transition.state.units.parent?.breakOffMarkers?.[0]?.paid, false);
  assert.equal(segmentBreakOffCharge(
    transition.state,
    transition.state.units.truck as CNAUnitState,
    'C0201',
  ).cp, 0, 'expected the paid marker not to charge a second time');
});

test('8.64/8.18/8.97: an Organization Segment detachment pays normal detach CP plus Engaged break-off', () => {
  const parent = syntheticUnit({ id: 'parent', hexId: 'C0201', stackingPoints: 2 });
  const truck = syntheticUnit({
    id: 'truck',
    hexId: null,
    assignedToUnitId: 'parent',
    attachedToUnitId: 'parent',
    truckLine: 'first',
    combatUnit: false,
    stackingPoints: 0,
  });
  const enemy = enemyAt('C0301');
  const initial = stateAtMovement([parent, truck, enemy], LINE, cursorAt('first-operations-stage', 2));
  const placed = placeEngagedMarker(initial, 'C0201', 'axis', enemy.id);
  const detach = module_.listLegalActions(placed).find(seed =>
    seed.ruleId === 'cna.6.3.detach-unit' && seed.payload.unitId === 'truck');
  assert.ok(detach, 'expected the already-legal Organization Segment detachment');
  const context = new ScriptedRulesContext([]);
  const detached = module_.applyAction(placed, toAction(detach), context);
  assert.equal(detached.units.truck?.capability.expendedCp, 5, 'expected detach 1 + Engaged 4');
  assert.equal(detached.units.parent?.capability.expendedCp, 1);
  assert.equal(context.events.find(entry => entry.type === 'organization.detached')?.data?.breakOffCp, 4);
  assert.equal(context.events.find(entry => entry.type === 'movement.break-off')?.ruleId, BREAKING_OFF_RULE_IDS.engaged);
  assert.equal(detached.units.truck?.breakOffMarkers?.[0]?.paid, true);
  assert.equal(detached.units.parent?.breakOffMarkers?.[0]?.paid, false);
});

test('8.64: missing truck-line classification fails loudly when Contacted-parent CP is evaluated', () => {
  const parent = syntheticUnit({ id: 'parent', hexId: 'C0201', stackingPoints: 2 });
  const truck = syntheticUnit({
    id: 'truck',
    hexId: null,
    attachedToUnitId: 'parent',
    combatUnit: false,
    stackingPoints: 0,
  });
  const initial = stateAtMovement([parent, truck, enemyAt('C0301')], LINE, cursorAtCycle(1));
  const ensured = ensureSegmentBreakingOffState(initial, 'axis');
  assert.throws(
    () => truckDetachmentBreakOff(
      ensured,
      ensured.units.truck as CNAUnitState,
      ensured.units.parent as CNAUnitState,
    ),
    (error: unknown) => error instanceof MissingCanonicalDataError && error.dataId === 'truck-line-classification',
  );
});

test('8.64: Second/Third Line attachment adds no CP and Engaged First Line detachment costs 4 CP', () => {
  const parent = syntheticUnit({ id: 'parent', hexId: 'C0201', stackingPoints: 2 });
  const secondLine = syntheticUnit({
    id: 'second-line',
    hexId: 'C0201',
    assignedToUnitId: 'parent',
    truckLine: 'second',
    combatUnit: false,
    stackingPoints: 0,
  });
  const firstLine = syntheticUnit({
    id: 'first-line',
    hexId: null,
    attachedToUnitId: 'parent',
    truckLine: 'first',
    combatUnit: false,
    stackingPoints: 0,
  });
  const enemy = enemyAt('C0401');
  const initial = stateAtMovement([parent, secondLine, firstLine, enemy], LINE_FOUR, cursorAtCycle(1));
  const placed = placeEngagedMarker(initial, 'C0201', 'axis', enemy.id);
  const placedParent = placed.units.parent as CNAUnitState;
  const placedFirstLine = placed.units['first-line'] as CNAUnitState;
  assert.equal(truckAttachmentBreakOffCp(placed, secondLine, placedParent), 0);
  assert.equal(truckDetachmentBreakOff(placed, placedFirstLine, placedParent).cp, 4);

  const unknown = { ...secondLine, id: 'unknown' };
  delete unknown.truckLine;
  const withUnknown = { ...placed, units: { ...placed.units, unknown } };
  assert.throws(
    () => truckAttachmentBreakOffCp(withUnknown, unknown, placedParent),
    (error: unknown) => error instanceof MissingCanonicalDataError && error.dataId === 'truck-line-classification',
  );
});

/**
 * S1 15.81 (PDF 24, visually verified 2026-12-27; S6.1 PDF 24 duplicate
 * printing identical; S1 8.61 PDF 15 cross-reference "see also Case 15.81"):
 * Engaged markers are removed at the end of the Operations Stage. No
 * official rules example attaches to case 15.81, so every test below is
 * synthetic.
 */

test('15.81 positive: an Engaged marker expires at the end of its Operations Stage (synthetic)', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const initial = stateAtMovement([mover, enemy], LINE_FOUR, cursorAtCycle(1));
  const placed = placeEngagedMarker(initial, 'C0201', 'axis', enemy.id);
  const marker = placed.units.mover?.breakOffMarkers?.[0];
  assert.equal(marker?.status, 'engaged');
  assert.equal(marker?.operationStageKey, '1:first-operations-stage');

  const transition = expireEngagedMarkersAtOperationsStageEnd(placed, 'first-operations-stage');
  assert.deepEqual(transition.expired, [{
    unitId: 'mover',
    markerId: marker?.id,
    hexId: 'C0201',
    enemyUnitId: enemy.id,
    operationStageKey: '1:first-operations-stage',
  }]);
  assert.deepEqual(transition.state.units.mover?.breakOffMarkers ?? [], []);
  assert.doesNotThrow(() => module_.validateState(transition.state));
});

test('15.81 positive: a shared Engaged marker on stacked units expires once per unit in sorted order (synthetic)', () => {
  const alpha = syntheticUnit({ id: 'alpha', hexId: 'C0201' });
  const beta = syntheticUnit({ id: 'beta', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const initial = stateAtMovement([alpha, beta, enemy], LINE_FOUR, cursorAtCycle(1));
  const placed = placeEngagedMarker(initial, 'C0201', 'axis', enemy.id);
  const markerId = placed.units.alpha?.breakOffMarkers?.[0]?.id;
  assert.equal(placed.units.beta?.breakOffMarkers?.[0]?.id, markerId);

  const transition = expireEngagedMarkersAtOperationsStageEnd(placed, 'first-operations-stage');
  assert.deepEqual(transition.expired.map(entry => entry.unitId), ['alpha', 'beta']);
  assert.ok(transition.expired.every(entry =>
    entry.markerId === markerId &&
    entry.hexId === 'C0201' &&
    entry.enemyUnitId === enemy.id &&
    entry.operationStageKey === '1:first-operations-stage'));
  assert.deepEqual(transition.state.units.alpha?.breakOffMarkers ?? [], []);
  assert.deepEqual(transition.state.units.beta?.breakOffMarkers ?? [], []);
  assert.doesNotThrow(() => module_.validateState(transition.state));
});

test('15.81 negative: Contact markers are segment-scoped and survive the Operations Stage end (synthetic)', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const ensured = ensureSegmentBreakingOffState(
    stateAtMovement([mover, enemyAt('C0301')], LINE, cursorAtCycle(1)),
    'axis',
  );
  assert.equal(ensured.units.mover?.breakOffMarkers?.[0]?.status, 'contact');

  const transition = expireEngagedMarkersAtOperationsStageEnd(ensured, 'first-operations-stage');
  assert.deepEqual(transition.expired, []);
  assert.equal(transition.state, ensured, 'expected the identical state reference when nothing expires');
  assert.equal(transition.state.units.mover?.breakOffMarkers?.[0]?.status, 'contact');
  assert.doesNotThrow(() => module_.validateState(transition.state));
});

test('15.81 negative: no expiry when the ending stage is not one of the three Operations Stages (synthetic)', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const placed = placeEngagedMarker(
    stateAtMovement([mover, enemy], LINE_FOUR, cursorAtCycle(1)),
    'C0201', 'axis', enemy.id,
  );

  for (const endingStage of ['strategic-air-recovery', 'end-of-game-turn', 'naval-convoy-stage']) {
    const transition = expireEngagedMarkersAtOperationsStageEnd(placed, endingStage);
    assert.deepEqual(transition.expired, []);
    assert.equal(transition.state, placed, `expected no-op for ending stage ${endingStage}`);
    assert.equal(transition.state.units.mover?.breakOffMarkers?.[0]?.status, 'engaged');
  }
});

test('15.81 invariant: an Engaged marker from a different Operations Stage fails loudly at stage end (synthetic)', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const placed = placeEngagedMarker(
    stateAtMovement([mover, enemy], LINE_FOUR, cursorAtCycle(1)),
    'C0201', 'axis', enemy.id,
  );

  const otherTurn = { ...placed, turn: 2 };
  assert.throws(
    () => expireEngagedMarkersAtOperationsStageEnd(otherTurn, 'second-operations-stage'),
    (error: unknown) => error instanceof StateInvariantError && /survived its Operations Stage/.test(error.message),
  );

  const otherStage = { ...placed, cursor: cursorAtStage('second-operations-stage', 1) };
  assert.throws(
    () => expireEngagedMarkersAtOperationsStageEnd(otherStage, 'second-operations-stage'),
    (error: unknown) => error instanceof StateInvariantError && /survived its Operations Stage/.test(error.message),
  );
});

test('15.81 boundary: any cycle of an Operations Stage expires at its end; later stages carry their own key (synthetic)', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');

  // A marker placed late in the same Operations Stage still expires at that stage's end.
  const lateCycle = placeEngagedMarker(
    stateAtMovement([mover, enemy], LINE_FOUR, cursorAtCycle(3)),
    'C0201', 'axis', enemy.id,
  );
  assert.equal(lateCycle.units.mover?.breakOffMarkers?.[0]?.operationStageKey, '1:first-operations-stage');
  const lateTransition = expireEngagedMarkersAtOperationsStageEnd(lateCycle, 'first-operations-stage');
  assert.equal(lateTransition.expired.length, 1);
  assert.deepEqual(lateTransition.state.units.mover?.breakOffMarkers ?? [], []);

  // The Second Operations Stage of the same turn carries its own operationStageKey.
  const secondBase = stateAtMovement([mover, enemy], LINE_FOUR, cursorAtStage('second-operations-stage', 1));
  const second = { ...secondBase, operationStage: 2 as OperationsStage };
  const secondPlaced = placeEngagedMarker(second, 'C0201', 'axis', enemy.id);
  assert.equal(secondPlaced.units.mover?.breakOffMarkers?.[0]?.operationStageKey, '1:second-operations-stage');
  assert.doesNotThrow(() => module_.validateState(secondPlaced));
  const secondTransition = expireEngagedMarkersAtOperationsStageEnd(secondPlaced, 'second-operations-stage');
  assert.equal(secondTransition.expired.length, 1);
  assert.deepEqual(secondTransition.state.units.mover?.breakOffMarkers ?? [], []);
  assert.doesNotThrow(() => module_.validateState(secondTransition.state));
  assert.throws(
    () => expireEngagedMarkersAtOperationsStageEnd(secondPlaced, 'first-operations-stage'),
    (error: unknown) => error instanceof StateInvariantError && /survived its Operations Stage/.test(error.message),
  );
});

test('15.81 negative: a pass inside the Operations Stage does not end the stage, so Engaged markers persist (synthetic)', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const placed = placeEngagedMarker(
    stateAtMovement([mover, enemy], LINE_FOUR),
    'C0201', 'axis', enemy.id,
  );
  const pass = findSeed(module_.listLegalActions(placed), 'cna.8.0');
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(placed, toAction(pass), context);
  assert.equal(next.units.mover?.breakOffMarkers?.[0]?.status, 'engaged');
  assert.equal(
    context.events.some(entry => entry.type === 'breaking-off.engaged-marker-expired'),
    false,
    'expected no 15.81 expiry event without an Operations Stage boundary',
  );
  assert.doesNotThrow(() => module_.validateState(next));
});

test('15.81 module wiring: stage boundaries expire Engaged markers and emit cna.15.81 events (synthetic)', () => {
  const applyStageBoundary = (module_ as unknown as {
    applyStageBoundary(state: CNAState, nextStageId: string, context: RulesContext): CNAState;
  }).applyStageBoundary.bind(module_);

  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemyClose = enemyAt('C0301');
  const enemyFar = enemyAt('C0401');
  const initial = stateAtMovement([mover, enemyClose, enemyFar], LINE_FOUR, cursorAtCycle(1));
  const ensured = ensureSegmentBreakingOffState(initial, 'axis');
  assert.equal(ensured.units.mover?.breakOffMarkers?.[0]?.status, 'contact');
  const placed = placeEngagedMarker(ensured, 'C0201', 'axis', enemyFar.id);
  assert.equal(placed.units.mover?.breakOffMarkers?.length, 2);

  // First -> Second Operations Stage boundary expires the shared Engaged marker on both units.
  const context = new ScriptedRulesContext([]);
  const boundary = applyStageBoundary(placed, 'second-operations-stage', context);
  const expiryEvents = context.events.filter(entry => entry.type === 'breaking-off.engaged-marker-expired');
  assert.equal(expiryEvents.length, 1);
  const expiryEvent = expiryEvents[0];
  assert.equal(expiryEvent?.ruleId, 'cna.15.81');
  assert.equal(expiryEvent?.data?.leavingStageId, 'first-operations-stage');
  assert.equal(expiryEvent?.data?.turn, 1);
  assert.equal(expiryEvent?.data?.unitId, 'mover');
  assert.equal(expiryEvent?.data?.hexId, 'C0201');
  assert.equal(expiryEvent?.data?.enemyUnitId, enemyFar.id);
  assert.equal(expiryEvent?.data?.operationStageKey, '1:first-operations-stage');
  assert.deepEqual(
    boundary.units.mover?.breakOffMarkers?.map(marker => marker.status) ?? [],
    ['contact'],
    'expected only the segment-scoped Contact marker to survive the Operations Stage end',
  );
  // applyAction moves the cursor after the boundary and the next Movement
  // Segment entry re-keys segment-scoped state; mirror both before validating.
  const finalized = ensureSegmentBreakingOffState(
    { ...boundary, cursor: cursorAtStage('second-operations-stage', 0) },
    'axis',
  );
  assert.doesNotThrow(() => module_.validateState(finalized));

  // Third Operations Stage -> Strategic Air Recovery boundary expires markers keyed to the third stage.
  const friend = syntheticUnit({ id: 'friend', hexId: 'C0201' });
  const thirdBase = stateAtMovement([mover, friend, enemyFar], LINE_FOUR, cursorAtStage('third-operations-stage', 1));
  const third = { ...thirdBase, operationStage: 3 as OperationsStage };
  const thirdPlaced = placeEngagedMarker(third, 'C0201', 'axis', enemyFar.id);
  assert.equal(thirdPlaced.units.mover?.breakOffMarkers?.length, 1);
  assert.equal(thirdPlaced.units.friend?.breakOffMarkers?.length, 1);
  const thirdContext = new ScriptedRulesContext([]);
  const thirdBoundary = applyStageBoundary(thirdPlaced, 'strategic-air-recovery', thirdContext);
  const thirdEvents = thirdContext.events.filter(entry => entry.type === 'breaking-off.engaged-marker-expired');
  assert.equal(thirdEvents.length, 2);
  assert.ok(thirdEvents.every(entry =>
    entry.ruleId === 'cna.15.81' &&
    entry.data?.leavingStageId === 'third-operations-stage' &&
    entry.data?.operationStageKey === '1:third-operations-stage'));
  assert.deepEqual(thirdBoundary.units.mover?.breakOffMarkers ?? [], []);
  assert.deepEqual(thirdBoundary.units.friend?.breakOffMarkers ?? [], []);

  // A boundary whose outgoing stage is not an Operations Stage expires nothing.
  const recoveryBase = stateAtMovement([mover, enemyFar], LINE_FOUR, cursorAt('strategic-air-recovery', 0));
  const recovery = { ...recoveryBase, operationStage: 3 as OperationsStage };
  const recoveryPlaced = placeEngagedMarker(recovery, 'C0201', 'axis', enemyFar.id);
  const recoveryContext = new ScriptedRulesContext([]);
  const recoveryBoundary = applyStageBoundary(recoveryPlaced, 'end-of-game-turn', recoveryContext);
  assert.equal(
    recoveryContext.events.some(entry => entry.type === 'breaking-off.engaged-marker-expired'),
    false,
  );
  assert.equal(recoveryBoundary.units.mover?.breakOffMarkers?.[0]?.status, 'engaged');
});

test('15.81: rule ID and source attribution (S1 PDF 24 case 15.81, S1 PDF 15 case 8.61 cross-reference, S6.1 PDF 24)', () => {
  assert.equal(BREAKING_OFF_RULE_IDS.engagedExpiry, 'cna.15.81');
  assert.ok(BREAKING_OFF_SOURCES.some(entry =>
    entry.sourceId === 'S1' && entry.pdfPage === 24 && entry.reference.includes('15.81')));
  assert.ok(BREAKING_OFF_SOURCES.some(entry =>
    entry.sourceId === 'S1' && entry.pdfPage === 15 && entry.reference.includes('see also Case 15.81')));
  assert.ok(BREAKING_OFF_SOURCES.some(entry =>
    entry.sourceId === 'S6.1' && entry.pdfPage === 24 && entry.reference.includes('15.81')));
});
