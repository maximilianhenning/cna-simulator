import assert from 'node:assert/strict';
import test from 'node:test';

import type {
  ActionSeed,
  CNAHexState,
  CNAState,
  CNAUnitState,
  CNAMapState,
  HexDirection,
} from '../../src/index.js';
import { CnaModule, StateInvariantError } from '../../src/index.js';
import { IllegalActionError } from '../../src/engine/engine.js';
import { createAction } from '../../src/engine/actions.js';
import { getTerrainRow } from '../../src/scenario/terrain.js';
import {
  evaluateRoadSpaceForEntry,
  isRoadSpaceSurface,
  roadSpaceLimitAt,
  roadSpaceStackingAt,
  ROAD_SPACE_RULE_ID,
  ROAD_SPACE_SOURCES,
} from '../../src/engine/cna/road-space.js';
import {
  ensureTruckMovementState,
  evaluateTruckConvoyLeg,
  truckConvoyMoveSeeds,
} from '../../src/engine/cna/truck-movement.js';
import { cursorAt, makeCnaState, ScriptedRulesContext, toAction } from '../cna-fixtures.js';

/**
 * Synthetic fixtures for S1 case 9.33 ROAD/TRACK STACKING LIMIT (S1 PDF 17,
 * visually verified 2026-12-27): a motorized unit using a Road or Track may
 * not exceed the five-point Road/Track Stacking Limit (8.37 chart footnote
 * 7, S1 PDF 70) by moving through Friendly units on that Road/Track; Trucks
 * in Convoy count against it, first-line attached trucks do not (9.29, S1
 * PDF 17). All maps, units, cursors, and hex IDs below are SYNTHETIC
 * fixtures; the only canonical values are the transcribed rule text and the
 * Road/Track stacking-limit value of 5 already pinned in terrain.ts.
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

// Movement-phase map: clear C0101 with a road hex C0201 to the N and a clear
// alternative C0301 to the SE. The road hex has base terrain 'clear', so the
// 9.14 destination limit is 6 while the 9.33 Road/Track limit is 5 — the two
// checks are distinguishable (5 SP present + 1 SP mover = 6 is 9.14-legal but
// 9.33-illegal).
const ROAD_MAP = makeMap(
  { C0101: {}, C0201: { surface: 'road' }, C0301: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0101', 'SE', 'C0301', 'NW'],
  ],
);

const TRACK_MAP = makeMap(
  { C0101: {}, C0201: { surface: 'track' }, C0301: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0101', 'SE', 'C0301', 'NW'],
  ],
);

// Reaction map: commonwealth reactor at C0101; axis mover starts at C0401 and
// moves to C0201 (adjacent to C0101, recording an 8.51 trigger). The only
// other reaction destination is the road hex C0301 (not adjacent to C0201, so
// the mover's ZOC does not reach it — 8.55 stays out of the way).
const REACT_MAP = makeMap(
  { C0101: {}, C0201: {}, C0301: { surface: 'road' }, C0401: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0101', 'SE', 'C0301', 'NW'],
    ['C0201', 'N', 'C0401', 'S'],
  ],
);

// Truck convoy line with a road hex in the middle: C2510 -NE- C2515(road) -NE- C2520.
const CONVOY_ROAD = makeMap(
  { C2510: {}, C2515: { surface: 'road' }, C2520: {} },
  [
    ['C2510', 'NE', 'C2515', 'SW'],
    ['C2515', 'NE', 'C2520', 'SW'],
  ],
);

function unitsRecord(units: CNAUnitState[]): Record<string, CNAUnitState> {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return record;
}

function stateAtMovement(units: CNAUnitState[], map: CNAMapState): CNAState {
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
    units: unitsRecord(units),
    map,
  });
}

function truckState(units: CNAUnitState[], map: CNAMapState = CONVOY_ROAD): CNAState {
  return ensureTruckMovementState(makeCnaState(module_, {
    cursor: cursorAt('first-operations-stage', 8),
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
    units: unitsRecord(units),
    map,
  }));
}

function moveSeeds(state: CNAState): readonly ActionSeed[] {
  return module_.listLegalActions(state).filter(seed => seed.ruleId === 'cna.8.11');
}

function reactionSeeds(state: CNAState): readonly ActionSeed[] {
  return module_.listLegalActions(state).filter(seed => seed.ruleId === 'cna.8.5');
}

// A synthetic motorized mover (1 SP unless overridden).
function moverAt(hexId: string, overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({ id: 'mover', side: 'axis', hexId, motorized: true, ...overrides });
}

// A synthetic same-side stacking blocker of the given SP at a hex.
function blockerAt(id: string, hexId: string, stackingPoints: number, overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({ id, side: 'axis', hexId, stackingPoints, ...overrides });
}

// A synthetic Second/Third Line Truck (8.18/8.91) with the printed Medium-Truck CPA of 20.
function truckUnit(id: string, hexId: string, overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({
    id,
    side: 'axis',
    label: `Synthetic ${id} (synthetic fixture)`,
    hexId,
    motorized: true,
    combatUnit: false,
    truckLine: 'third',
    capability: { cpa: 20, expendedCp: 0, cohesionLevel: 0 },
    stackingPoints: 1,
    ...overrides,
  });
}

test('9.33 rule ID, source attribution, and the transcribed 8.37 Road/Track limit of 5', () => {
  assert.equal(ROAD_SPACE_RULE_ID, 'cna.9.33');
  assert.ok(ROAD_SPACE_SOURCES.some(source => source.sourceId === 'S1' && source.pdfPage === 17 && /9\.33/.test(source.reference)));
  assert.ok(ROAD_SPACE_SOURCES.some(source => source.sourceId === 'S1' && source.pdfPage === 17 && /9\.29/.test(source.reference)));
  assert.ok(ROAD_SPACE_SOURCES.some(source => source.sourceId === 'S1' && source.pdfPage === 70 && /8\.37/.test(source.reference)));
  // 8.37 Terrain Effects Chart (S1 PDF 70): Road and Track rows, stacking-limit
  // column, printed footnote 7 -> 5 (transcribed in src/scenario/terrain.ts).
  for (const id of ['road', 'track'] as const) {
    const row = getTerrainRow(id);
    assert.equal(row.stackingLimit, 5, `${id} stacking limit`);
    assert.ok(row.printedFootnoteIds?.includes(7), `${id} carries printed footnote 7 (road/track stacking)`);
  }
  assert.ok(isRoadSpaceSurface('road'));
  assert.ok(isRoadSpaceSurface('track'));
  assert.ok(!isRoadSpaceSurface(null));
  assert.ok(!isRoadSpaceSurface('railroad'));
});

test('roadSpaceLimitAt fails loudly on surfaces without a numeric 9.33 limit', () => {
  assert.equal(roadSpaceLimitAt(hex('C0201', { surface: 'road' })), 5);
  assert.equal(roadSpaceLimitAt(hex('C0201', { surface: 'track' })), 5);
  // 'railroad' carries stackingLimit 'same-as-terrain' (not numeric) — loud failure.
  assert.throws(() => roadSpaceLimitAt(hex('C0201', { surface: 'railroad' })), StateInvariantError);
  assert.throws(() => roadSpaceLimitAt(hex('C0201', { surface: null })), StateInvariantError);
});

test('roadSpaceStackingAt counts only friendly parent units at the effective hex (9.29 attached trucks excluded)', () => {
  const parent = blockerAt('parent', 'C0201', 4);
  const attachedTruck = syntheticUnit({
    id: 'attached-truck', side: 'axis', hexId: null, attachedToUnitId: 'parent', stackingPoints: 1, motorized: true, combatUnit: false, truckLine: 'first',
  });
  const destroyed = blockerAt('destroyed', 'C0201', 5, { status: 'destroyed' });
  const surrendered = blockerAt('surrendered', 'C0201', 5, { status: 'surrendered' });
  const enemy = blockerAt('enemy', 'C0201', 5, { side: 'commonwealth' });
  const elsewhere = blockerAt('elsewhere', 'C0101', 5);
  const state = makeCnaState(module_, {
    units: unitsRecord([parent, attachedTruck, destroyed, surrendered, enemy, elsewhere]),
    map: ROAD_MAP,
  });
  // Only 'parent' (4 SP) counts: attached/destroyed/surrendered/enemy/other-hex all excluded.
  assert.equal(roadSpaceStackingAt(state, 'C0201', 'axis'), 4);
  assert.equal(roadSpaceStackingAt(state, 'C0201', 'commonwealth'), 5);
  assert.equal(roadSpaceStackingAt(state, 'C0101', 'axis'), 5);
});

test('evaluateRoadSpaceForEntry: 9.33 applies only to motorized units entering a Road/Track hex', () => {
  const roadHex = ROAD_MAP;
  const state = makeCnaState(module_, { units: unitsRecord([blockerAt('b', 'C0201', 5)]), map: roadHex });
  const motorized = moverAt('C0101');
  const nonMotorized = syntheticUnit({ id: 'foot', side: 'axis', hexId: 'C0101', motorized: false });

  const na1 = evaluateRoadSpaceForEntry(state, roadHex, nonMotorized, 'C0201');
  assert.equal(na1.applies, false);
  assert.equal(na1.legal, true);

  const na2 = evaluateRoadSpaceForEntry(state, roadHex, motorized, 'C0101');
  assert.equal(na2.applies, false, 'clear hex (no surface) is not road space');
  assert.equal(na2.legal, true);

  const empty = evaluateRoadSpaceForEntry(
    makeCnaState(module_, { units: unitsRecord([motorized]), map: roadHex }),
    roadHex, motorized, 'C0201',
  );
  assert.equal(empty.applies, true);
  assert.equal(empty.surface, 'road');
  assert.equal(empty.limit, 5);
  assert.equal(empty.usedStackingPoints, 0);
  assert.equal(empty.legal, true);
});

test('evaluateRoadSpaceForEntry: boundary 4+1=5 legal, 5+1=6 illegal (9.33), track same as road, enemies not counted', () => {
  const mover = moverAt('C0101');
  const four = makeCnaState(module_, { units: unitsRecord([mover, blockerAt('b', 'C0201', 4)]), map: ROAD_MAP });
  const boundary = evaluateRoadSpaceForEntry(four, ROAD_MAP, mover, 'C0201');
  assert.equal(boundary.applies, true);
  assert.equal(boundary.usedStackingPoints, 4);
  assert.equal(boundary.limit, 5);
  assert.equal(boundary.legal, true, '4 friendly SP + 1 SP mover = 5 does not exceed the five-point limit');

  const five = makeCnaState(module_, { units: unitsRecord([mover, blockerAt('b', 'C0201', 5)]), map: ROAD_MAP });
  const over = evaluateRoadSpaceForEntry(five, ROAD_MAP, mover, 'C0201');
  assert.equal(over.legal, false);
  assert.match(over.reason ?? '', /9\.33/);
  assert.match(over.reason ?? '', /C0201/);

  const twoSpMover = moverAt('C0101', { stackingPoints: 2 });
  const fourPlusTwo = makeCnaState(module_, { units: unitsRecord([twoSpMover, blockerAt('b', 'C0201', 4)]), map: ROAD_MAP });
  assert.equal(evaluateRoadSpaceForEntry(fourPlusTwo, ROAD_MAP, twoSpMover, 'C0201').legal, false, '4+2=6 exceeds the five-point limit');

  // Track surface behaves like Road.
  const trackState = makeCnaState(module_, { units: unitsRecord([mover, blockerAt('b', 'C0201', 5)]), map: TRACK_MAP });
  const trackOver = evaluateRoadSpaceForEntry(trackState, TRACK_MAP, mover, 'C0201');
  assert.equal(trackOver.applies, true);
  assert.equal(trackOver.surface, 'track');
  assert.equal(trackOver.legal, false);

  // 9.33 counts only Friendly units: 5 enemy SP in the destination do not count.
  const enemyState = makeCnaState(module_, {
    units: unitsRecord([mover, blockerAt('e', 'C0201', 5, { side: 'commonwealth' })]),
    map: ROAD_MAP,
  });
  const enemyEval = evaluateRoadSpaceForEntry(enemyState, ROAD_MAP, mover, 'C0201');
  assert.equal(enemyEval.usedStackingPoints, 0);
  assert.equal(enemyEval.legal, true);
});

test('9.33 positive/boundary via 8.11 move seeds: 4 SP on the road hex allows the motorized move and pays the road cost', () => {
  const state = stateAtMovement([moverAt('C0101'), blockerAt('b', 'C0201', 4)], ROAD_MAP);
  const seeds = moveSeeds(state).filter(seed => seed.payload.unitId === 'mover');
  const roadSeed = seeds.find(seed => seed.payload.toHexId === 'C0201');
  assert.ok(roadSeed, '4 friendly SP + 1 SP motorized mover = 5 is within the 9.33 limit');
  const next = module_.applyAction(state, toAction(roadSeed), new ScriptedRulesContext([]));
  assert.equal(next.units.mover?.hexId, 'C0201');
  assert.equal(next.units.mover?.capability.expendedCp, 0.5, 'road motorized entry cost (8.37)');
});

test('9.33 negative via 8.11 move seeds: 5 SP on the road hex blocks the motorized move (9.14 limit 6 would allow it)', () => {
  const state = stateAtMovement([moverAt('C0101'), blockerAt('b', 'C0201', 5)], ROAD_MAP);
  const moverSeeds = moveSeeds(state).filter(seed => seed.payload.unitId === 'mover');
  assert.ok(!moverSeeds.some(seed => seed.payload.toHexId === 'C0201'), '5+1=6 exceeds the five-point Road/Track limit');
  assert.ok(moverSeeds.some(seed => seed.payload.toHexId === 'C0301'), 'the clear alternative destination stays legal');
});

test('9.33 isolates from 9.14: a 2 SP motorized mover into 4 friendly SP (total 6) is rejected although the clear-terrain 9.14 limit is 6', () => {
  const state = stateAtMovement([moverAt('C0101', { stackingPoints: 2 }), blockerAt('b', 'C0201', 4)], ROAD_MAP);
  const moverSeeds = moveSeeds(state).filter(seed => seed.payload.unitId === 'mover');
  assert.ok(!moverSeeds.some(seed => seed.payload.toHexId === 'C0201'), '9.33 rejects 6 > 5 even though 9.14 (limit 6) allows 6');
});

test('9.33 does not apply to non-motorized units or to Track/Road-adjacent clear hexes', () => {
  const foot = syntheticUnit({ id: 'mover', side: 'axis', hexId: 'C0101', motorized: false });
  const state = stateAtMovement([foot, blockerAt('b', 'C0201', 5)], ROAD_MAP);
  const moverSeeds = moveSeeds(state).filter(seed => seed.payload.unitId === 'mover');
  assert.ok(moverSeeds.some(seed => seed.payload.toHexId === 'C0201'), 'non-motorized units are not restricted by 9.33');
});

test('9.33 applies on Track surfaces the same as on Road surfaces', () => {
  const blocked = stateAtMovement([moverAt('C0101'), blockerAt('b', 'C0201', 5)], TRACK_MAP);
  assert.ok(!moveSeeds(blocked).some(seed => seed.payload.unitId === 'mover' && seed.payload.toHexId === 'C0201'));
  const allowed = stateAtMovement([moverAt('C0101'), blockerAt('b', 'C0201', 4)], TRACK_MAP);
  assert.ok(moveSeeds(allowed).some(seed => seed.payload.unitId === 'mover' && seed.payload.toHexId === 'C0201'));
});

test('negative: a hand-crafted move-unit action over the 9.33 limit is rejected; actions stay JSON-serializable', () => {
  const state = stateAtMovement([moverAt('C0101'), blockerAt('b', 'C0201', 5)], ROAD_MAP);
  const action = createAction({
    ruleId: 'cna.8.11',
    type: 'move-unit',
    actor: 'axis',
    payload: { unitId: 'mover', fromHexId: 'C0101', toHexId: 'C0201', direction: 'N' },
  });
  assert.deepEqual(JSON.parse(JSON.stringify(action)), action);
  assert.throws(
    () => module_.applyAction(state, action, new ScriptedRulesContext([])),
    (error: unknown) => error instanceof IllegalActionError,
  );
});

test('9.33 via 8.5 reaction seeds: a reacting motorized unit may not exceed the road limit at its destination', () => {
  const reactor = syntheticUnit({
    id: 'reactor', side: 'commonwealth', hexId: 'C0101', motorized: true, truckLine: null,
  });
  const mover = syntheticUnit({ id: 'mover', side: 'axis', hexId: 'C0401', stackingPoints: 2 });

  // 5 commonwealth SP already on the road destination: 9.14 (clear, limit 6)
  // would allow 5+1=6, but 9.33 rejects 6 > 5, so no react seed exists.
  const blocked = stateAtMovement([reactor, mover, blockerAt('b', 'C0301', 5, { side: 'commonwealth' })], REACT_MAP);
  const moveSeed = moveSeeds(blocked).find(seed => seed.payload.unitId === 'mover' && seed.payload.toHexId === 'C0201');
  assert.ok(moveSeed);
  const afterMove = module_.applyAction(blocked, toAction(moveSeed), new ScriptedRulesContext([]));
  assert.equal(afterMove.reaction?.pending.length, 1);
  const blockedReactions = reactionSeeds(afterMove).filter(seed => seed.payload.unitId === 'reactor');
  assert.equal(blockedReactions.length, 0, 'road destination at 5+1=6 SP is 9.33-illegal for the reacting unit');

  // Boundary: 4 commonwealth SP on the road destination -> 4+1=5 legal.
  const allowed = stateAtMovement([reactor, mover, blockerAt('b', 'C0301', 4, { side: 'commonwealth' })], REACT_MAP);
  const moveSeed2 = moveSeeds(allowed).find(seed => seed.payload.unitId === 'mover' && seed.payload.toHexId === 'C0201');
  assert.ok(moveSeed2);
  const afterMove2 = module_.applyAction(allowed, toAction(moveSeed2), new ScriptedRulesContext([]));
  const allowedReactions = reactionSeeds(afterMove2).filter(seed => seed.payload.unitId === 'reactor');
  assert.equal(allowedReactions.length, 1);
  assert.equal(allowedReactions[0]?.payload.toHexId, 'C0301');
  assert.equal(allowedReactions[0]?.payload.direction, 'SE');
  assert.equal(allowedReactions[0]?.actor, 'commonwealth');
});

test('9.33/9.29 truck convoy: Trucks in Convoy count against the road limit at the leg destination', () => {
  const convoy = truckUnit('convoy', 'C2510');

  const blocked = truckState([convoy, blockerAt('b', 'C2515', 5)]);
  const blockedLeg = evaluateTruckConvoyLeg(blocked, CONVOY_ROAD, blocked.units.convoy as CNAUnitState, 'C2510', 'C2515', 'NE');
  assert.equal(blockedLeg.legal, false);
  assert.match((blockedLeg as { reason?: string }).reason ?? '', /9\.33/);
  // The convoy sits at C2510 whose only neighbor is the road hex C2515, so with
  // C2515 full the convoy has no movement seed at all (only the pass seed remains).
  const blockedSeeds = truckConvoyMoveSeeds(blocked, 'axis').filter(seed => seed.payload.unitId === 'convoy');
  assert.equal(blockedSeeds.length, 0, 'no convoy seed into the full road hex');

  const allowed = truckState([convoy, blockerAt('b', 'C2515', 4)]);
  const allowedLeg = evaluateTruckConvoyLeg(allowed, CONVOY_ROAD, allowed.units.convoy as CNAUnitState, 'C2510', 'C2515', 'NE');
  assert.equal(allowedLeg.legal, true);
  if (allowedLeg.legal) {
    assert.equal(allowedLeg.cost, 0.5, 'road motorized leg cost (8.37)');
  }
  assert.ok(truckConvoyMoveSeeds(allowed, 'axis').some(seed => seed.payload.unitId === 'convoy' && seed.payload.toHexId === 'C2515'));
});

test('9.29: a first-line truck attached in the destination does not count against the road limit', () => {
  const parent = blockerAt('parent', 'C2515', 4);
  const attachedTruck = syntheticUnit({
    id: 'first-line-truck', side: 'axis', hexId: null, attachedToUnitId: 'parent',
    stackingPoints: 1, motorized: true, combatUnit: false, truckLine: 'first',
  });
  const convoy = truckUnit('convoy', 'C2510');
  const state = truckState([convoy, parent, attachedTruck]);
  // Counted: parent 4 SP only (attached truck excluded) + convoy 1 SP = 5 <= 5.
  assert.equal(roadSpaceStackingAt(state, 'C2515', 'axis'), 4);
  const leg = evaluateTruckConvoyLeg(state, CONVOY_ROAD, state.units.convoy as CNAUnitState, 'C2510', 'C2515', 'NE');
  assert.equal(leg.legal, true, 'attached first-line truck (9.29) does not count; 4+1=5 is within the limit');
});
