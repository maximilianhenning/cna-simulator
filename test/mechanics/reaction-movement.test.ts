import assert from 'node:assert/strict';
import test from 'node:test';

import type { CNAHexState, CNAState, CNAUnitState, CNAMapState, HexDirection } from '../../src/index.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import { MissingCanonicalDataError } from '../../src/engine/cna/state.js';
import { IllegalActionError } from '../../src/engine/engine.js';
import { createAction } from '../../src/engine/actions.js';
import { breakingOffKeys, placeEngagedMarker } from '../../src/engine/cna/breaking-off.js';
import {
  mergeReactionTriggers,
  REACTION_RULE_IDS,
  REACTION_SOURCES,
} from '../../src/engine/cna/reaction-movement.js';
import { DISABLED_COHESION_LEVEL } from '../../src/scenario/cohesion.js';
import {
  cursorAt,
  findSeed,
  makeCnaState,
  ScriptedRulesContext,
  toAction,
} from '../cna-fixtures.js';

/**
 * Synthetic fixtures for S1 case 8.5 (Reaction), 8.51-8.56. Maps, units,
 * cursors, and marker placements are synthetic; the CP cost of clear
 * terrain (2 CP) and the printed 8.53b CPA-difference boundaries are
 * canonical. S1 PDF 14-16 was visually checked; S6.1 PDF 15 prints the same
 * 8.5-8.56 wording (duplicate printing, cross-checked identical). The 8.53b
 * CPA boundaries below are the printed-example values from S1 PDF 15.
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

// C0101 -N- C0201 -N- C0401, plus C0101 -SE- C0301 (no C0201-C0301 link).
const STAR = makeMap(
  { C0101: {}, C0201: {}, C0301: {}, C0401: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0401', 'S'],
    ['C0101', 'SE', 'C0301', 'NW'],
  ],
);

// STAR plus the C0201 -SW- C0301 link.
const TRI = makeMap(
  { C0101: {}, C0201: {}, C0301: {}, C0401: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0401', 'S'],
    ['C0101', 'SE', 'C0301', 'NW'],
    ['C0201', 'SW', 'C0301', 'NE'],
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

function stateAtMovement(units: CNAUnitState[], map: CNAMapState): CNAState {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return makeCnaState(module_, {
    cursor: cursorAt('first-operations-stage', 7),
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

function reactionSeeds(state: CNAState) {
  return module_.listLegalActions(state).filter(seed => seed.ruleId === 'cna.8.5');
}

function doMove(state: CNAState, toHexId: string, unitId = 'mover'): CNAState {
  const seed = moveSeeds(state).find(
    candidate => candidate.payload.unitId === unitId && candidate.payload.toHexId === toHexId,
  );
  assert.ok(seed, `expected a cna.8.11 seed ${unitId} -> ${toHexId}`);
  return module_.applyAction(state, toAction(seed), new ScriptedRulesContext([]));
}

// The moving (phasing) unit: Axis, 2 SP so it exerts ZOC per 10.11.
function moverAt(hexId: string, overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({ id: 'mover', side: 'axis', hexId, stackingPoints: 2, ...overrides });
}

// The potential reacting unit: Commonwealth, motorized, no truck convoy.
function reactorAt(hexId: string, overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({
    id: 'reactor',
    side: 'commonwealth',
    hexId,
    motorized: true,
    truckLine: null,
    ...overrides,
  });
}

function pendingTriggers(state: CNAState): readonly { unitId: string; enemyUnitId: string }[] {
  return state.reaction?.pending ?? [];
}

function missingDataGuard(dataId: string, messagePattern?: RegExp) {
  return (error: unknown): boolean => {
    if (!(error instanceof MissingCanonicalDataError) || error.dataId !== dataId) {
      return false;
    }
    return messagePattern === undefined || messagePattern.test(error.message);
  };
}

test('8.5 rule IDs and source attribution: cna.8.5-8.56 cite S1 PDF 15 (S6.1 PDF 15 duplicate printing)', () => {
  assert.deepEqual(REACTION_RULE_IDS, {
    reaction: 'cna.8.5',
    definition: 'cna.8.51',
    unlimitedRepeats: 'cna.8.52',
    exceptions: 'cna.8.53',
    pinningLimits: 'cna.8.54',
    noEnemyZoc: 'cna.8.55',
    attached: 'cna.8.56',
  });
  assert.ok(REACTION_SOURCES.some(source => source.sourceId === 'S1' && source.pdfPage === 15));
  assert.ok(REACTION_SOURCES.some(source => source.sourceId === 'S6.1' && source.pdfPage === 15));

  const trigger = { unitId: 'reactor', enemyUnitId: 'mover', operationStageKey: '1:first-operations-stage' };
  const other = { unitId: 'friend', enemyUnitId: 'mover', operationStageKey: '1:first-operations-stage' };
  const merged = mergeReactionTriggers({ pending: [trigger] }, [trigger, other]);
  assert.deepEqual(merged.pending, [trigger, other]);
});

test('8.51 positive: an enemy combat unit moving adjacent records a trigger; 8.5 reacts one hex and expends only the move CPs', () => {
  const state = stateAtMovement([moverAt('C0401'), reactorAt('C0101')], STAR);
  const next = doMove(state, 'C0201');
  assert.deepEqual(pendingTriggers(next), [
    { unitId: 'reactor', enemyUnitId: 'mover', operationStageKey: '1:first-operations-stage' },
  ]);

  const seeds = reactionSeeds(next);
  assert.equal(seeds.length, 1);
  const seed = seeds[0];
  assert.equal(seed?.type, 'react-unit');
  assert.equal(seed?.actor, 'commonwealth');
  assert.deepEqual(seed?.payload, {
    unitId: 'reactor',
    fromHexId: 'C0101',
    toHexId: 'C0301',
    direction: 'SE',
  });

  const context = new ScriptedRulesContext([]);
  const reacted = module_.applyAction(next, toAction(seed), context);
  const reactor = reacted.units.reactor;
  assert.equal(reactor?.hexId, 'C0301');
  assert.equal(reactor?.capability.expendedCp, 2);
  assert.equal(reactor?.hasMovedThisSegment, undefined);
  assert.equal(reactor?.haltedByZocThisSegment, false);
  // 8.52: the trigger is not consumed by reacting.
  assert.equal(pendingTriggers(reacted).length, 1);
  assert.doesNotThrow(() => module_.validateState(reacted));

  const event = context.events.find(entry => entry.type === 'movement.reacted');
  assert.equal(event?.ruleId, 'cna.8.5');
  assert.deepEqual(event?.data, {
    unitId: 'reactor',
    fromHexId: 'C0101',
    toHexId: 'C0301',
    cp: 2,
    enemyUnitId: 'mover',
    disorganizationPointsEarned: 0,
  });

  const view = module_.getPlayerView(reacted, 'commonwealth') as {
    reaction?: { pending: readonly unknown[] };
  };
  assert.equal(view.reaction?.pending.length, 1);
});

test('8.52: reaction may be repeated without limit within the Operations Stage (SP-1 mover exerts no ZOC per 10.11)', () => {
  const mover = moverAt('C0401', { stackingPoints: 1 });
  const state = stateAtMovement([mover, reactorAt('C0101')], STAR);
  const afterMove = doMove(state, 'C0201');
  assert.equal(pendingTriggers(afterMove).length, 1);

  const firstSeeds = reactionSeeds(afterMove);
  assert.equal(firstSeeds.length, 1);
  const firstSeed = firstSeeds[0];
  assert.ok(firstSeed);
  const firstContext = new ScriptedRulesContext([]);
  const first = module_.applyAction(afterMove, toAction(firstSeed), firstContext);
  assert.equal(first.units.reactor?.hexId, 'C0301');
  assert.equal(first.units.reactor?.capability.expendedCp, 2);
  assert.equal(pendingTriggers(first).length, 1);

  // The unit may react again from its new hex back toward the enemy.
  const secondSeeds = reactionSeeds(first);
  assert.equal(secondSeeds.length, 1);
  const secondSeed = secondSeeds[0];
  assert.ok(secondSeed);
  assert.deepEqual(secondSeed.payload, {
    unitId: 'reactor',
    fromHexId: 'C0301',
    toHexId: 'C0101',
    direction: 'NW',
  });
  const secondContext = new ScriptedRulesContext([]);
  const second = module_.applyAction(first, toAction(secondSeed), secondContext);
  assert.equal(second.units.reactor?.hexId, 'C0101');
  assert.equal(second.units.reactor?.capability.expendedCp, 4);
  assert.equal(pendingTriggers(second).length, 1);
  assert.doesNotThrow(() => module_.validateState(second));

  const events = [...firstContext.events, ...secondContext.events].filter(
    entry => entry.type === 'movement.reacted',
  );
  assert.equal(events.length, 2);
  assert.ok(events.every(entry => entry.ruleId === 'cna.8.5'));
});

test('8.52: reaction never charges Breaking Contact or Engaged CPs', () => {
  const state = stateAtMovement([moverAt('C0401'), reactorAt('C0101')], STAR);
  const afterMove = doMove(state, 'C0201');
  const keys = breakingOffKeys(afterMove);
  const marker = {
    id: 'contact-1',
    status: 'contact' as const,
    hexId: 'C0101',
    enemyUnitId: 'mover',
    segmentKey: keys.segmentKey,
    operationStageKey: keys.operationStageKey,
    paid: false,
  };
  const withMarker: CNAState = {
    ...afterMove,
    units: {
      ...afterMove.units,
      reactor: { ...afterMove.units.reactor as CNAUnitState, breakOffMarkers: [marker] },
    },
  };
  assert.doesNotThrow(() => module_.validateState(withMarker));

  const seeds = reactionSeeds(withMarker);
  assert.equal(seeds.length, 1);
  const seed = seeds[0];
  assert.ok(seed);
  const context = new ScriptedRulesContext([]);
  const reacted = module_.applyAction(withMarker, toAction(seed), context);
  // Only the 2 CP move cost: no segment-Contact charge on top.
  assert.equal(reacted.units.reactor?.capability.expendedCp, 2);
  assert.deepEqual(reacted.units.reactor?.breakOffMarkers ?? [], [marker]);
  assert.equal(context.events.some(entry => entry.type === 'movement.break-off'), false);
  assert.doesNotThrow(() => module_.validateState(reacted));
});

test('8.53a negative: a non-motorized unit may not react (trigger recorded, no reaction seeds)', () => {
  const state = stateAtMovement([moverAt('C0401'), reactorAt('C0101', { motorized: false })], STAR);
  const next = doMove(state, 'C0201');
  assert.equal(pendingTriggers(next).length, 1);
  assert.equal(reactionSeeds(next).length, 0);
});

test('8.53a truck convoy: alone it may not react; stacked with a Friendly combat unit it may', () => {
  const alone = stateAtMovement(
    [moverAt('C0401'), reactorAt('C0101', { truckLine: 'first' })],
    STAR,
  );
  const aloneNext = doMove(alone, 'C0201');
  assert.equal(pendingTriggers(aloneNext).length, 1);
  assert.equal(reactionSeeds(aloneNext).length, 0);

  const friend = syntheticUnit({
    id: 'friend',
    side: 'commonwealth',
    hexId: 'C0101',
    motorized: false,
    truckLine: null,
  });
  const stacked = stateAtMovement(
    [moverAt('C0401'), reactorAt('C0101', { truckLine: 'second' }), friend],
    STAR,
  );
  const stackedNext = doMove(stacked, 'C0201');
  // Both stacked Commonwealth combat units record a trigger against the mover.
  assert.equal(pendingTriggers(stackedNext).length, 2);
  const seeds = reactionSeeds(stackedNext);
  assert.equal(seeds.length, 1);
  assert.equal(seeds[0]?.payload.unitId, 'reactor');
});

test('8.53a loud: a motorized unit with missing truck-line classification fails loudly', () => {
  const reactor = reactorAt('C0101');
  delete reactor.truckLine;
  const state = stateAtMovement([moverAt('C0401'), reactor], STAR);
  const next = doMove(state, 'C0201');
  assert.equal(pendingTriggers(next).length, 1);
  assert.throws(
    () => module_.listLegalActions(next),
    missingDataGuard('truck-line-classification', /8\.53/),
  );
});

test('8.53b printed-example boundary: reacting when the enemy CPA is 6+ greater fails loudly (Close Assault not representable)', () => {
  // S1 PDF 15 printed example: enemy CPA 6+ above the reacting unit's CPA.
  const below = stateAtMovement(
    [moverAt('C0401', { capability: { cpa: 25, expendedCp: 0, cohesionLevel: 0 } }), reactorAt('C0101', { capability: { cpa: 20, expendedCp: 0, cohesionLevel: 0 } })],
    STAR,
  );
  const belowNext = doMove(below, 'C0201');
  assert.equal(reactionSeeds(belowNext).length, 1);

  const atThreshold = stateAtMovement(
    [moverAt('C0401', { capability: { cpa: 26, expendedCp: 0, cohesionLevel: 0 } }), reactorAt('C0101', { capability: { cpa: 20, expendedCp: 0, cohesionLevel: 0 } })],
    STAR,
  );
  const atThresholdNext = doMove(atThreshold, 'C0201');
  assert.equal(pendingTriggers(atThresholdNext).length, 1);
  assert.throws(
    () => module_.listLegalActions(atThresholdNext),
    missingDataGuard('close-assault-announcement', /8\.53/),
  );

  // With a Friendly combat unit stacked (truck convoy, 8.53a), the printed
  // example's 45 vs 40 still reacts, but 46 vs 40 fails loudly.
  const friend = syntheticUnit({
    id: 'friend',
    side: 'commonwealth',
    hexId: 'C0101',
    motorized: false,
    truckLine: null,
  });
  const convoyBelow = stateAtMovement(
    [
      moverAt('C0401', { capability: { cpa: 45, expendedCp: 0, cohesionLevel: 0 } }),
      reactorAt('C0101', { truckLine: 'second', capability: { cpa: 40, expendedCp: 0, cohesionLevel: 0 } }),
      friend,
    ],
    STAR,
  );
  const convoyBelowNext = doMove(convoyBelow, 'C0201');
  assert.equal(reactionSeeds(convoyBelowNext).length, 1);

  const convoyAt = stateAtMovement(
    [
      moverAt('C0401', { capability: { cpa: 46, expendedCp: 0, cohesionLevel: 0 } }),
      reactorAt('C0101', { truckLine: 'second', capability: { cpa: 40, expendedCp: 0, cohesionLevel: 0 } }),
      friend,
    ],
    STAR,
  );
  const convoyAtNext = doMove(convoyAt, 'C0201');
  assert.throws(
    () => module_.listLegalActions(convoyAtNext),
    missingDataGuard('close-assault-announcement', /8\.53/),
  );
});

test('8.53c/8.54 loud: a unit already in enemy ZOC fails loudly (unit-size data missing; pinning limits)', () => {
  // Another Axis 2-SP unit at C0301 puts C0101 into enemy ZOC (10.11).
  const pin = syntheticUnit({ id: 'pin', side: 'axis', hexId: 'C0301', stackingPoints: 2 });
  const state = stateAtMovement([moverAt('C0401'), reactorAt('C0101'), pin], STAR);
  const next = doMove(state, 'C0201');
  assert.equal(pendingTriggers(next).length, 1);
  assert.throws(
    () => module_.listLegalActions(next),
    missingDataGuard('unit-size-classification', /8\.53[\s\S]*8\.54|8\.54[\s\S]*8\.53/),
  );
});

test('8.53d negative: a unit already Engaged may not react', () => {
  const state = stateAtMovement([moverAt('C0401'), reactorAt('C0101')], STAR);
  const afterMove = doMove(state, 'C0201');
  const engaged = placeEngagedMarker(afterMove, 'C0101', 'commonwealth', 'mover');
  assert.doesNotThrow(() => module_.validateState(engaged));
  assert.equal(pendingTriggers(engaged).length, 1);
  assert.equal(reactionSeeds(engaged).length, 0);
});

test('8.55 negative: a reaction may never enter a hex in enemy ZOC', () => {
  // TRI: after the 2-SP mover reaches C0201, C0301 is both adjacent to the
  // reactor and in the mover's ZOC (C0201 -SW- C0301), and C0201 itself is
  // enemy-occupied, so no reaction destination survives 8.55.
  const state = stateAtMovement([moverAt('C0401'), reactorAt('C0101')], TRI);
  const next = doMove(state, 'C0201');
  assert.equal(pendingTriggers(next).length, 1);
  assert.equal(reactionSeeds(next).length, 0);
});

test('8.17 boundary: reaction obeys the 1.5x CPA expenditure cap exactly', () => {
  const withinCap = stateAtMovement(
    [moverAt('C0401'), reactorAt('C0101', { capability: { cpa: 8, expendedCp: 10, cohesionLevel: 0 } })],
    STAR,
  );
  // 10 + 2 = 12 is not > 8 * 1.5 = 12, so the reaction is still legal.
  const withinNext = doMove(withinCap, 'C0201');
  assert.equal(reactionSeeds(withinNext).length, 1);

  const overCap = stateAtMovement(
    [moverAt('C0401'), reactorAt('C0101', { capability: { cpa: 8, expendedCp: 10.5, cohesionLevel: 0 } })],
    STAR,
  );
  // 10.5 + 2 = 12.5 > 12, so the reaction is capped out.
  const overNext = doMove(overCap, 'C0201');
  assert.equal(pendingTriggers(overNext).length, 1);
  assert.equal(reactionSeeds(overNext).length, 0);
});

test('8.51 negative: no trigger without NEW adjacency, a combat-unit mover, or a combat-unit reactor', () => {
  // Distant move: C0301 is not adjacent to C0101 on LINE_FOUR.
  const distant = stateAtMovement([moverAt('C0401'), reactorAt('C0101')], LINE_FOUR);
  const distantNext = doMove(distant, 'C0301');
  assert.deepEqual(pendingTriggers(distantNext), []);
  assert.equal(reactionSeeds(distantNext).length, 0);

  // Already adjacent: C0201 and C0301 are both adjacent to C0101 on TRI, so
  // moving C0201 -> C0301 creates no NEW adjacency.
  const adjacent = stateAtMovement([moverAt('C0201'), reactorAt('C0101')], TRI);
  const adjacentNext = doMove(adjacent, 'C0301');
  assert.deepEqual(pendingTriggers(adjacentNext), []);
  assert.equal(reactionSeeds(adjacentNext).length, 0);

  // Non-combat mover records no trigger.
  const nonCombatMover = stateAtMovement(
    [moverAt('C0401', { combatUnit: false }), reactorAt('C0101')],
    STAR,
  );
  const nonCombatMoverNext = doMove(nonCombatMover, 'C0201');
  assert.deepEqual(pendingTriggers(nonCombatMoverNext), []);

  // Non-combat reactor records no trigger.
  const nonCombatReactor = stateAtMovement(
    [moverAt('C0401'), reactorAt('C0101', { combatUnit: false })],
    STAR,
  );
  const nonCombatReactorNext = doMove(nonCombatReactor, 'C0201');
  assert.deepEqual(pendingTriggers(nonCombatReactorNext), []);
  assert.equal(reactionSeeds(nonCombatReactorNext).length, 0);
});

test('8.51 loud: missing combat-unit classification fails loudly on the move', () => {
  const moverUnknown = stateAtMovement(
    [moverAt('C0401', { combatUnit: null }), reactorAt('C0101')],
    STAR,
  );
  assert.throws(
    () => doMove(moverUnknown, 'C0201'),
    missingDataGuard('counter-characteristics'),
  );

  // The reactor's missing classification also fails loudly from the 8.51
  // trigger path (and earlier from ZOC evaluation, 10.11); both are loud.
  const reactorUnknown = stateAtMovement(
    [moverAt('C0401'), reactorAt('C0101', { combatUnit: null })],
    STAR,
  );
  assert.throws(
    () => doMove(reactorUnknown, 'C0201'),
    missingDataGuard('counter-characteristics', /8\.51|10\.11/),
  );
});

test('8.56 loud: a unit attached to a parent that becomes adjacent fails loudly (detachment during reaction not representable)', () => {
  const hq = syntheticUnit({ id: 'hq', side: 'commonwealth', hexId: 'C0101', motorized: false, truckLine: null });
  const attached = syntheticUnit({
    id: 'attached',
    side: 'commonwealth',
    hexId: null,
    attachedToUnitId: 'hq',
    motorized: true,
    truckLine: null,
  });
  const state = stateAtMovement([moverAt('C0401'), hq, attached], STAR);
  assert.doesNotThrow(() => module_.validateState(state));
  assert.throws(
    () => doMove(state, 'C0201'),
    missingDataGuard('unit-size-classification', /8\.56/),
  );
});

test('8.5 negative: a cohesion-disabled unit records the trigger but yields no reaction seeds', () => {
  const state = stateAtMovement(
    [moverAt('C0401'), reactorAt('C0101', { capability: { cpa: 8, expendedCp: 0, cohesionLevel: DISABLED_COHESION_LEVEL } })],
    STAR,
  );
  const next = doMove(state, 'C0201');
  assert.equal(pendingTriggers(next).length, 1);
  assert.equal(reactionSeeds(next).length, 0);
});

test('8.52/8.0: pending reaction triggers do not survive leaving the Movement and Combat Phase', () => {
  const state = stateAtMovement([moverAt('C0401'), reactorAt('C0101')], STAR);
  const next = doMove(state, 'C0201');
  assert.equal(pendingTriggers(next).length, 1);

  const pass = findSeed(module_.listLegalActions(next), 'cna.8.0');
  assert.equal(pass?.actor, 'axis');
  const passed = module_.applyAction(next, toAction(pass), new ScriptedRulesContext([]));
  assert.equal(passed.phase, 'breakdown-determination');
  assert.deepEqual(passed.reaction?.pending ?? [], []);
  assert.equal(passed.units.mover?.hasMovedThisSegment, false);
  assert.equal(passed.units.mover?.haltedByZocThisSegment, false);
  assert.doesNotThrow(() => module_.validateState(passed));
});

test('negative: a hand-crafted react-unit action with no matching legal seed is rejected; actions stay JSON-serializable', () => {
  const state = stateAtMovement([moverAt('C0401'), reactorAt('C0101')], STAR);
  const action = createAction({
    ruleId: 'cna.8.5',
    type: 'react-unit',
    actor: 'commonwealth',
    payload: { unitId: 'reactor', fromHexId: 'C0101', toHexId: 'C0301', direction: 'SE' },
  });
  assert.deepEqual(JSON.parse(JSON.stringify(action)), action);
  assert.throws(
    () => module_.applyAction(state, action, new ScriptedRulesContext([])),
    (error: unknown) => error instanceof IllegalActionError,
  );
});
