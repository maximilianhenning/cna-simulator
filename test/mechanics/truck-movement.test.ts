import assert from 'node:assert/strict';
import test from 'node:test';

import type {
  ActionSeed,
  CNAHexState,
  CNAState,
  CNAUnitState,
  CNAMapState,
  HexDirection,
  Side,
} from '../../src/index.js';
import {
  MissingCanonicalDataError,
  StateInvariantError,
  UnimplementedMechanicError,
  validateCNAState,
} from '../../src/index.js';
import { CnaModule, CNA_MODULE_RULE_IDS } from '../../src/engine/cna/module.js';
import { MissingMapDataError } from '../../src/engine/cna/map.js';
import { IllegalActionError } from '../../src/engine/engine.js';
import { computeActionId, createAction } from '../../src/engine/actions.js';
import {
  applyTruckMovementSeed,
  ensureTruckMovementState,
  evaluateTruckConvoyLeg,
  motorizedUnitCpa,
  requireTruckMovementState,
  TRUCK_895_OFFICIAL_EXAMPLE,
  TRUCK_MOVEMENT_SEED_TYPE,
  TRUCK_PASS_SEED_TYPE,
  TRUCK_RULE_IDS,
  TRUCK_SOURCES,
  truckConvoyMoveCpCost,
  truckConvoyMoveSeeds,
  truckConvoyUnitEligibility,
  truckRatingCpa,
  validateTruckMovementSeed,
} from '../../src/engine/cna/truck-movement.js';
import { cursorAt, findSeed, makeCnaState, ScriptedRulesContext, toAction } from '../cna-fixtures.js';

/**
 * Synthetic fixtures for S1 case 8.9 (TRUCK CONVOY MOVEMENT): S1 PDF 14
 * (8.18 Second/Third Line Trucks move in the Truck Convoy Movement Phase),
 * S1 PDF 16 (8.91-8.99: motorized definition, motorization by Truck Points,
 * 8.95 printed example, 8.98 convoy movement incl. the CPA cap, 8.99 Truck
 * marker), and S1 PDF 12 (printed 6.17 example: Medium Trucks give CPA
 * 20), all visually verified 2026-12-27. All maps, units, cursors, and hex
 * IDs below are SYNTHETIC fixtures; the only golden vectors are the printed
 * 8.95 example (preserved verbatim as TRUCK_895_OFFICIAL_EXAMPLE) and the
 * printed Medium-Truck CPA of 20 from the 6.17 example.
 *
 * The synthetic convoy line runs C2510 -NE- C2515 -NE- C2520 -NE- C2525
 * (all clear: motorized entry cost 2 CP per leg); CITY_LINE runs through
 * major-city hexes (motorized entry 0.5 CP per leg) for half-CP boundary
 * tests (SI-015 half-CP granularity).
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

// Synthetic convoy line, all clear (motorized entry 2 CP/leg): C2510 - C2515 - C2520 - C2525.
const CONVOY_LINE = makeMap(
  { C2510: {}, C2515: {}, C2520: {}, C2525: {} },
  [
    ['C2510', 'NE', 'C2515', 'SW'],
    ['C2515', 'NE', 'C2520', 'SW'],
    ['C2520', 'NE', 'C2525', 'SW'],
  ],
);

// Synthetic major-city line (motorized entry 0.5 CP/leg): C2510 - C2601 - C2602 - C2603.
const CITY_LINE = makeMap(
  {
    C2510: {},
    C2601: { baseTerrain: 'major-city' },
    C2602: { baseTerrain: 'major-city' },
    C2603: { baseTerrain: 'major-city' },
  },
  [
    ['C2510', 'NE', 'C2601', 'SW'],
    ['C2601', 'NE', 'C2602', 'SW'],
    ['C2602', 'NE', 'C2603', 'SW'],
  ],
);

function truckOverrides(
  units: CNAUnitState[],
  map: CNAMapState,
  cursor = cursorAt('first-operations-stage', 8),
): Partial<CNAState> {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return {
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
  };
}

// A synthetic Second/Third Line Truck unit (8.18/8.91: motorized non-combat
// unit on the truck line) with the printed Medium-Truck CPA of 20 (6.17).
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

function truckState(
  units: CNAUnitState[],
  map: CNAMapState = CONVOY_LINE,
  cursor = cursorAt('first-operations-stage', 8),
): CNAState {
  return ensureTruckMovementState(makeCnaState(module_, truckOverrides(units, map, cursor)));
}

function moveSeed(
  actor: Side,
  payload: { unitId: string; fromHexId: string; toHexId: string; direction: HexDirection },
): ActionSeed {
  return { ruleId: TRUCK_RULE_IDS.convoyMovement, type: TRUCK_MOVEMENT_SEED_TYPE, actor, payload: { ...payload } };
}

test('rule IDs and constants are source-linked (cna.8.18, cna.8.91-8.99; S1 PDF 14/16/12)', () => {
  assert.equal(CNA_MODULE_RULE_IDS.moveTruckConvoy, 'cna.8.98');
  assert.equal(CNA_MODULE_RULE_IDS.passTruckConvoy, 'cna.8.98.pass');
  assert.equal(TRUCK_RULE_IDS.truckConvoyPhase, 'cna.8.18');
  assert.equal(TRUCK_RULE_IDS.motorizedDefinition, 'cna.8.91');
  assert.equal(TRUCK_RULE_IDS.motorizationByTruckPoints, 'cna.8.92');
  assert.equal(TRUCK_RULE_IDS.historicallyMotorized, 'cna.8.93');
  assert.equal(TRUCK_RULE_IDS.motorizedCpaRetention, 'cna.8.94');
  assert.equal(TRUCK_RULE_IDS.truckPointTransport, 'cna.8.95');
  assert.equal(TRUCK_RULE_IDS.truckControl, 'cna.8.96');
  assert.equal(TRUCK_RULE_IDS.attachDetachTiming, 'cna.8.97');
  assert.equal(TRUCK_RULE_IDS.convoyMovement, 'cna.8.98');
  assert.equal(TRUCK_RULE_IDS.truckMarker, 'cna.8.99');
  assert.equal(TRUCK_RULE_IDS.passTruckConvoy, 'cna.8.98.pass');
  assert.equal(TRUCK_MOVEMENT_SEED_TYPE, 'move-truck-convoy');
  assert.equal(TRUCK_PASS_SEED_TYPE, 'pass-truck-convoy');
  assert.ok(TRUCK_SOURCES.some(s => s.sourceId === 'S1' && s.pdfPage === 14 && /8\.18/.test(s.reference)), 'S1 PDF 14 (8.18)');
  assert.ok(TRUCK_SOURCES.some(s => s.sourceId === 'S1' && s.pdfPage === 16 && /8\.91/.test(s.reference)), 'S1 PDF 16 (8.91-8.99)');
  assert.ok(TRUCK_SOURCES.some(s => s.sourceId === 'S1' && s.pdfPage === 12 && /6\.17/.test(s.reference)), 'S1 PDF 12 (printed 6.17 example)');
});

test('8.92 + printed 6.17 example (S1 PDF 16 / PDF 12): Medium truck rating CPA is 20; other ratings fail loudly', () => {
  assert.equal(truckRatingCpa('Medium'), 20, 'printed 6.17 example: Medium Trucks CPA = 20');
  assert.equal(motorizedUnitCpa(8, 'Medium'), 20, '8.94: a motorized unit keeps the truck-rating CPA');
  for (const rating of ['Light', 'Heavy'] as const) {
    // Light/Heavy truck-rating CPA values are NOT transcribed (data handoff) — loud failure, no invented value.
    assert.throws(() => truckRatingCpa(rating), (error: unknown) => {
      assert.ok(error instanceof MissingCanonicalDataError);
      assert.equal(error.dataId, 'truck-rating-cpa');
      assert.equal(error.requiredBy, 'cna.8.92');
      return true;
    });
  }
  // motorizedCpa guard (cna.6.17): a Basic CPA above the infantry maximum is not a legal input.
  assert.throws(() => motorizedUnitCpa(11, 'Medium'), RangeError);
});

test('8.95 printed example is preserved verbatim as the golden vector (S1 PDF 16)', () => {
  assert.equal(TRUCK_895_OFFICIAL_EXAMPLE.caseId, 'cna.8.95');
  assert.match(TRUCK_895_OFFICIAL_EXAMPLE.quote, /six TOE Strength Points/);
  assert.match(TRUCK_895_OFFICIAL_EXAMPLE.quote, /completely motorize the unit/);
  assert.equal(TRUCK_895_OFFICIAL_EXAMPLE.toeStrengthPoints, 6);
  assert.deepEqual(TRUCK_895_OFFICIAL_EXAMPLE.availableTruckPoints, { light: 10, medium: 10, heavy: 10 });
  assert.deepEqual(TRUCK_895_OFFICIAL_EXAMPLE.assignedTruckPoints, { light: 4, medium: 2, heavy: 1 });
  assert.equal(TRUCK_895_OFFICIAL_EXAMPLE.result, 'completely motorized');
  assert.deepEqual(TRUCK_895_OFFICIAL_EXAMPLE.source, { sourceId: 'S1', pdfPage: 16, reference: '8.95 printed example' });
});

test('8.18/8.98 eligibility: only active, unattached Second/Third Line Trucks of the acting side qualify', () => {
  const base = truckState([truckUnit('truck-a', 'C2510')]);
  const unit = base.units['truck-a'] as CNAUnitState;

  assert.deepEqual(truckConvoyUnitEligibility(base, unit, 'axis'), { eligible: true, fromHexId: 'C2510' });
  assert.deepEqual(truckConvoyUnitEligibility(base, { ...unit, truckLine: 'second' }, 'axis'), {
    eligible: true,
    fromHexId: 'C2510',
  });

  const wrongSide = truckConvoyUnitEligibility(base, unit, 'commonwealth');
  assert.equal(wrongSide.eligible, false);
  if (!wrongSide.eligible) assert.match(wrongSide.reason, /other side/);

  const destroyed = truckConvoyUnitEligibility(base, { ...unit, status: 'destroyed' }, 'axis');
  assert.equal(destroyed.eligible, false);
  if (!destroyed.eligible) assert.match(destroyed.reason, /status/);

  const attached = truckConvoyUnitEligibility(base, { ...unit, attachedToUnitId: 'parent-1' }, 'axis');
  assert.equal(attached.eligible, false);
  if (!attached.eligible) assert.match(attached.reason, /attached/);

  // 8.18: First Line Trucks (and unclassified truck-line null) move in the Movement Segment, not the convoy phase.
  for (const line of ['first', null] as const) {
    const result = truckConvoyUnitEligibility(base, { ...unit, truckLine: line }, 'axis');
    assert.equal(result.eligible, false, `truckLine ${String(line)}`);
    if (!result.eligible) assert.equal(result.ruleId, 'cna.8.18');
  }

  // A normal combat unit (no truck-line classification needed) is simply not a truck.
  const combatVariant = { ...unit, motorized: false, combatUnit: true };
  delete combatVariant.truckLine;
  const combat = truckConvoyUnitEligibility(base, combatVariant, 'axis');
  assert.equal(combat.eligible, false);

  // A motorized non-combat unit WITHOUT a truck-line classification is a missing-data failure, not a guess.
  const ambiguous = { ...unit };
  delete ambiguous.truckLine;
  assert.throws(() => truckConvoyUnitEligibility(base, ambiguous, 'axis'), (error: unknown) => {
    assert.ok(error instanceof MissingCanonicalDataError);
    assert.equal(error.dataId, 'truck-line-classification');
    assert.equal(error.requiredBy, 'cna.8.18/cna.8.98');
    return true;
  });
});

test('ensureTruckMovementState fails loudly on unclassified motorized non-combat units (8.18)', () => {
  const ambiguous = truckUnit('amb', 'C2510');
  delete ambiguous.truckLine;
  const raw = makeCnaState(module_, truckOverrides([ambiguous], CONVOY_LINE));
  assert.throws(() => ensureTruckMovementState(raw), (error: unknown) => {
    assert.ok(error instanceof MissingCanonicalDataError);
    assert.equal(error.dataId, 'truck-line-classification');
    assert.equal(error.requiredBy, 'cna.8.18/cna.8.98');
    return true;
  });
});

test('8.98 legal seeds: one per truck per adjacent hex, pass appended last; generation is pure; actions serialize', () => {
  const units = [truckUnit('truck-a', 'C2510'), truckUnit('truck-b', 'C2510')];
  const state = truckState(units);
  const frozen = JSON.stringify(state);
  const seeds = truckConvoyMoveSeeds(state, 'axis');
  assert.equal(JSON.stringify(state), frozen, 'seed generation must not mutate state');

  const moves = seeds.filter(seed => seed.ruleId === TRUCK_RULE_IDS.convoyMovement);
  assert.deepEqual(
    moves.map(seed => [seed.payload.unitId, seed.payload.fromHexId, seed.payload.toHexId, seed.payload.direction]),
    [
      ['truck-a', 'C2510', 'C2515', 'NE'],
      ['truck-b', 'C2510', 'C2515', 'NE'],
    ],
  );
  for (const seed of moves) {
    assert.equal(seed.type, TRUCK_MOVEMENT_SEED_TYPE);
    assert.equal(seed.actor, 'axis');
  }
  assert.equal(seeds.length, 3, 'two move seeds plus the pass seed');
  const pass = seeds[seeds.length - 1];
  assert.ok(pass);
  assert.deepEqual(pass, { ruleId: TRUCK_RULE_IDS.passTruckConvoy, type: TRUCK_PASS_SEED_TYPE, actor: 'axis', payload: {} });

  for (const seed of seeds) {
    const action = createAction(seed);
    assert.deepEqual(JSON.parse(JSON.stringify(action)), action, 'action must survive a JSON round-trip');
    assert.equal(action.id, computeActionId(seed), 'action ID is the canonical hash of the seed');
  }
});

test('8.98 applying convoy moves: expends CP, moves the truck, records the hex path', () => {
  let state = truckState([truckUnit('truck-a', 'C2510')]);

  const seed1 = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2515', direction: 'NE' });
  assert.equal(truckConvoyMoveCpCost(state, seed1), 2, 'clear terrain, motorized entry cost 2 (TEC)');
  const s0 = state;
  const frozen = JSON.stringify(s0);
  state = applyTruckMovementSeed(s0, seed1);
  assert.equal(JSON.stringify(s0), frozen, 'apply must be pure');
  assert.equal(state.units['truck-a']?.hexId, 'C2515');
  assert.equal(state.units['truck-a']?.capability.expendedCp, 2);
  assert.equal(state.units['truck-a']?.capability.cohesionLevel, 0, 'in-cap expenditure earns no disorganization');
  assert.deepEqual(state.truckMovement?.pathsByUnitId['truck-a'], ['C2510', 'C2515']);
  assert.doesNotThrow(() => validateCNAState(state));

  const seed2 = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2515', toHexId: 'C2520', direction: 'NE' });
  assert.equal(truckConvoyMoveCpCost(state, seed2), 2);
  state = applyTruckMovementSeed(state, seed2);
  assert.equal(state.units['truck-a']?.hexId, 'C2520');
  assert.equal(state.units['truck-a']?.capability.expendedCp, 4);
  assert.deepEqual(state.truckMovement?.pathsByUnitId['truck-a'], ['C2510', 'C2515', 'C2520']);
  assert.doesNotThrow(() => validateCNAState(state));

  // 8.98 "any order, stops and starts": the generated seeds follow the truck to its current
  // hex and offer every adjacent legal hex — forward (C2525) and back (C2515).
  const seeds = truckConvoyMoveSeeds(state, 'axis');
  assert.deepEqual(
    seeds
      .filter(s => s.ruleId === 'cna.8.98')
      .map(s => [s.payload.unitId, s.payload.fromHexId, s.payload.toHexId, s.payload.direction]),
    [
      ['truck-a', 'C2520', 'C2525', 'NE'],
      ['truck-a', 'C2520', 'C2515', 'SW'],
    ],
  );
  assert.equal(seeds[seeds.length - 1]?.ruleId, 'cna.8.98.pass');
});

test('illegal convoy seeds are rejected with IllegalActionError carrying the action ID (8.98)', () => {
  const state = truckState([
    truckUnit('truck-a', 'C2510'),
    truckUnit('first-line', 'C2510', { truckLine: 'first' }),
  ]);
  const valid = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2515', direction: 'NE' });
  assert.doesNotThrow(() => validateTruckMovementSeed(state, valid), 'the well-formed seed passes');

  const payload = valid.payload as Record<string, unknown>;
  const variants: [string, ActionSeed][] = [
    ['wrong ruleId', { ...valid, ruleId: 'cna.8.11' }],
    ['wrong type', { ...valid, type: 'move-unit' }],
    ['wrong actor (other side)', { ...valid, actor: 'commonwealth' }],
    ['system actor', { ...valid, actor: 'system' }],
    ['null payload', { ...valid, payload: null as unknown as ActionSeed['payload'] }],
    ['empty unitId', { ...valid, payload: { ...payload, unitId: '' } }],
    ['unknown unitId', { ...valid, payload: { ...payload, unitId: 'no-such-unit' } }],
    ['invalid from hex ID', { ...valid, payload: { ...payload, fromHexId: 'XX99' } }],
    ['invalid to hex ID', { ...valid, payload: { ...payload, toHexId: 'XX99' } }],
    ['missing direction', { ...valid, payload: { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2515' } }],
    ['invalid direction', { ...valid, payload: { ...payload, direction: 'E' } }],
    ['toHexId === fromHexId', { ...valid, payload: { ...payload, toHexId: 'C2510' } }],
    ['wrong direction', { ...valid, payload: { ...payload, direction: 'S' } }],
    ['non-adjacent destination', { ...valid, payload: { ...payload, toHexId: 'C2525' } }],
    ['ineligible first-line truck', { ...valid, payload: { ...payload, unitId: 'first-line' } }],
  ];
  for (const [name, seed] of variants) {
    try {
      validateTruckMovementSeed(state, seed);
      assert.fail(`expected IllegalActionError for ${name}`);
    } catch (error) {
      assert.ok(error instanceof IllegalActionError, `${name}: expected IllegalActionError, got ${String(error)}`);
      assert.equal((error as IllegalActionError).actionId, computeActionId(seed), name);
    }
  }
});

test('8.98 path bookkeeping: fromHexId must be the last hex of the recorded path', () => {
  const base = truckState([truckUnit('truck-a', 'C2510')]);
  const key = base.truckMovement?.operationStageKey;
  assert.ok(key);
  // Structurally valid state (path begins at the snapshotted start hex) whose path end
  // does not match the truck's current hex: the seed must still be rejected.
  const crafted: CNAState = {
    ...base,
    truckMovement: {
      operationStageKey: key,
      startHexIdByUnitId: { 'truck-a': 'C2510' },
      pathsByUnitId: { 'truck-a': ['C2510', 'C2515'] },
    },
  };
  assert.doesNotThrow(() => validateCNAState(crafted));
  const seed = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2515', direction: 'NE' });
  try {
    validateTruckMovementSeed(crafted, seed);
    assert.fail('expected IllegalActionError for stale path end');
  } catch (error) {
    assert.ok(error instanceof IllegalActionError);
    assert.equal((error as IllegalActionError).actionId, computeActionId(seed));
  }
});

test('loud missing-data failures: map, truck stage state, stale stage, vehicle terrain data', () => {
  const base = truckState([truckUnit('truck-a', 'C2510')]);
  const valid = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2515', direction: 'NE' });

  const noMap: CNAState = { ...base, map: null };
  assert.throws(() => truckConvoyMoveSeeds(noMap, 'axis'), (error: unknown) => {
    assert.ok(error instanceof MissingMapDataError);
    assert.equal(error.requiredBy, 'cna.8.98');
    return true;
  });
  assert.throws(() => validateTruckMovementSeed(noMap, valid), (error: unknown) => {
    assert.ok(error instanceof MissingMapDataError);
    assert.equal(error.requiredBy, 'cna.8.98');
    return true;
  });

  const noTruck = makeCnaState(module_, truckOverrides([truckUnit('truck-a', 'C2510')], CONVOY_LINE));
  assert.throws(() => truckConvoyMoveSeeds(noTruck, 'axis'), StateInvariantError);
  assert.throws(() => requireTruckMovementState(noTruck), StateInvariantError);

  const stale: CNAState = { ...base, cursor: cursorAt('second-operations-stage', 8) };
  assert.throws(() => truckConvoyMoveSeeds(stale, 'axis'), StateInvariantError);
  assert.throws(() => requireTruckMovementState(stale), StateInvariantError);

  // Vehicle-class TEC data (8.44/8.45) is not transcribed: desert / salt-marsh destinations fail loudly.
  const rough = makeMap(
    { C2510: {}, C2515: { baseTerrain: 'desert' }, C2520: { baseTerrain: 'salt-marsh' } },
    [
      ['C2510', 'NE', 'C2515', 'SW'],
      ['C2510', 'SE', 'C2520', 'NW'],
    ],
  );
  const roughState = truckState([truckUnit('truck-a', 'C2510')], rough);
  const truck = roughState.units['truck-a'] as CNAUnitState;
  assert.throws(
    () => evaluateTruckConvoyLeg(roughState, rough, truck, 'C2510', 'C2515', 'NE'),
    (error: unknown) => {
      assert.ok(error instanceof MissingCanonicalDataError);
      assert.equal(error.dataId, 'counter-characteristics');
      assert.equal(error.requiredBy, 'cna.8.44/8.45');
      return true;
    },
  );
  assert.throws(() => truckConvoyMoveSeeds(roughState, 'axis'), (error: unknown) => {
    assert.ok(error instanceof MissingCanonicalDataError);
    assert.equal(error.dataId, 'counter-characteristics');
    return true;
  });
});

test('8.98 enemy-occupied destination is not offered and is rejected (involuntary capture is combat, out of scope)', () => {
  const enemy = syntheticUnit({ id: 'enemy-1', side: 'commonwealth', hexId: 'C2515', combatUnit: true });
  const state = truckState([truckUnit('truck-a', 'C2510'), enemy]);
  const seeds = truckConvoyMoveSeeds(state, 'axis');
  assert.equal(seeds.filter(s => s.ruleId === 'cna.8.98').length, 0, 'no move seeds into an enemy-occupied hex');
  assert.equal(seeds.length, 1, 'only the pass seed remains');

  const crafted = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2515', direction: 'NE' });
  try {
    validateTruckMovementSeed(state, crafted);
    assert.fail('expected IllegalActionError for enemy-occupied destination');
  } catch (error) {
    assert.ok(error instanceof IllegalActionError);
    assert.equal((error as IllegalActionError).actionId, computeActionId(crafted));
  }
  const truck = state.units['truck-a'] as CNAUnitState;
  const leg = evaluateTruckConvoyLeg(state, state.map as CNAMapState, truck, 'C2510', 'C2515', 'NE');
  assert.equal(leg.legal, false);
  if (!leg.legal) assert.match(leg.reason, /enemy-occupied/);

  // Boundary: a DESTROYED enemy unit neither blocks (8.98) nor counts for stacking (9.14).
  const deadEnemy = syntheticUnit({ id: 'enemy-dead', side: 'commonwealth', hexId: 'C2515', status: 'destroyed' });
  const stateDead = truckState([truckUnit('truck-a', 'C2510'), deadEnemy]);
  assert.ok(
    truckConvoyMoveSeeds(stateDead, 'axis').some(s => s.ruleId === 'cna.8.98' && s.payload.toHexId === 'C2515'),
    'destroyed enemy at destination does not block the convoy leg',
  );
});

test('8.98 prohibited terrain (motorized up-escarpment hexside) blocks the leg', () => {
  const escarpment = makeMap(
    { C2510: { hexsides: { NE: 'up-escarpment' } }, C2515: {} },
    [['C2510', 'NE', 'C2515', 'SW']],
  );
  const state = truckState([truckUnit('truck-a', 'C2510')], escarpment);
  const seeds = truckConvoyMoveSeeds(state, 'axis');
  assert.equal(seeds.filter(s => s.ruleId === 'cna.8.98').length, 0, 'no move seeds across a prohibited hexside');
  assert.equal(seeds.length, 1, 'only the pass seed remains');
  const truck = state.units['truck-a'] as CNAUnitState;
  const leg = evaluateTruckConvoyLeg(state, escarpment, truck, 'C2510', 'C2515', 'NE');
  assert.equal(leg.legal, false);
  if (!leg.legal) assert.match(leg.reason, /prohibited/i);
  const crafted = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2515', direction: 'NE' });
  assert.throws(() => validateTruckMovementSeed(state, crafted), IllegalActionError);
});

test('9.14 destination stacking boundary on clear terrain (limit 6 SP)', () => {
  const fiveFriends = [1, 2, 3, 4, 5].map(i => syntheticUnit({ id: `friend-${i}`, hexId: 'C2515', stackingPoints: 1 }));
  const state5 = truckState([truckUnit('truck-a', 'C2510'), ...fiveFriends]);
  assert.ok(
    truckConvoyMoveSeeds(state5, 'axis').some(s => s.ruleId === 'cna.8.98' && s.payload.toHexId === 'C2515'),
    '5 friendly SP + 1 truck SP = 6 = clear-terrain limit: legal (boundary)',
  );

  const sixFriends = [1, 2, 3, 4, 5, 6].map(i => syntheticUnit({ id: `friend-${i}`, hexId: 'C2515', stackingPoints: 1 }));
  const state6 = truckState([truckUnit('truck-a', 'C2510'), ...sixFriends]);
  assert.ok(
    !truckConvoyMoveSeeds(state6, 'axis').some(s => s.ruleId === 'cna.8.98'),
    '6 friendly SP + 1 truck SP = 7 > 6: illegal',
  );
  const truck = state6.units['truck-a'] as CNAUnitState;
  const leg = evaluateTruckConvoyLeg(state6, state6.map as CNAMapState, truck, 'C2510', 'C2515', 'NE');
  assert.equal(leg.legal, false);
  if (!leg.legal) assert.match(leg.reason, /stacking/);
  const crafted = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2515', direction: 'NE' });
  assert.throws(() => validateTruckMovementSeed(state6, crafted), IllegalActionError);
});

test('8.98 CPA cap (S1 PDF 16): trucks moved in the Truck Convoy Phase may NOT exceed their CPA (clear, 2 CP/leg)', () => {
  let state = truckState([truckUnit('truck-a', 'C2510', { capability: { cpa: 4, expendedCp: 0, cohesionLevel: 0 } })]);
  // Two legs of 2 CP fit exactly (expended 4 = CPA 4).
  state = applyTruckMovementSeed(state, moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2515', direction: 'NE' }));
  state = applyTruckMovementSeed(state, moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2515', toHexId: 'C2520', direction: 'NE' }));
  assert.equal(state.units['truck-a']?.capability.expendedCp, 4);

  // A third leg would exceed the CPA: no seed offered, crafted seed rejected, leg reports the cap.
  const seeds = truckConvoyMoveSeeds(state, 'axis');
  assert.ok(!seeds.some(s => s.ruleId === 'cna.8.98'), 'no move seeds once the CPA is exhausted (8.98)');
  assert.equal(seeds.length, 1, 'only the pass seed remains');
  const over = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2520', toHexId: 'C2525', direction: 'NE' });
  try {
    validateTruckMovementSeed(state, over);
    assert.fail('expected IllegalActionError beyond the CPA cap');
  } catch (error) {
    assert.ok(error instanceof IllegalActionError);
    assert.equal((error as IllegalActionError).actionId, computeActionId(over));
  }
  const truck = state.units['truck-a'] as CNAUnitState;
  const leg = evaluateTruckConvoyLeg(state, state.map as CNAMapState, truck, 'C2520', 'C2525', 'NE');
  assert.equal(leg.legal, false);
  if (!leg.legal) assert.match(leg.reason, /CPA cap/);
});

test('8.98 CPA cap with half-CP legs (SI-015 granularity): major-city entry costs 0.5 for motorized, boundary at CPA 1', () => {
  let state = truckState(
    [truckUnit('truck-a', 'C2510', { capability: { cpa: 1, expendedCp: 0, cohesionLevel: 0 } })],
    CITY_LINE,
  );
  const leg1 = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2601', direction: 'NE' });
  assert.equal(truckConvoyMoveCpCost(state, leg1), 0.5);
  state = applyTruckMovementSeed(state, leg1);
  const leg2 = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2601', toHexId: 'C2602', direction: 'NE' });
  assert.equal(truckConvoyMoveCpCost(state, leg2), 0.5);
  state = applyTruckMovementSeed(state, leg2);
  assert.equal(state.units['truck-a']?.capability.expendedCp, 1);
  assert.equal(state.units['truck-a']?.capability.cohesionLevel, 0, 'in-cap expenditure earns no disorganization');

  // Third 0.5 CP leg would exceed CPA 1: rejected and not offered.
  const leg3 = moveSeed('axis', { unitId: 'truck-a', fromHexId: 'C2602', toHexId: 'C2603', direction: 'NE' });
  assert.throws(() => validateTruckMovementSeed(state, leg3), IllegalActionError);
  assert.ok(!truckConvoyMoveSeeds(state, 'axis').some(s => s.ruleId === 'cna.8.98'));
});

test('ensureTruckMovementState: snapshots all sides’ convoy trucks, idempotent per stage, refreshes on stage change', () => {
  const units = [
    truckUnit('truck-a', 'C2510'),
    truckUnit('truck-c', 'C2510', { side: 'commonwealth' }),
    truckUnit('truck-first', 'C2515', { truckLine: 'first' }),
    syntheticUnit({ id: 'infantry', hexId: 'C2520' }),
  ];
  const raw = makeCnaState(module_, truckOverrides(units, CONVOY_LINE));
  const ensured = ensureTruckMovementState(raw);
  assert.equal(ensured.truckMovement?.operationStageKey, '1:first-operations-stage');
  assert.deepEqual(
    ensured.truckMovement?.startHexIdByUnitId,
    { 'truck-a': 'C2510', 'truck-c': 'C2510' },
    'both sides’ Second/Third Line Trucks are snapshotted (8.98: trucks may move on either player’s convoy half); First Line trucks (8.18) and combat units excluded',
  );
  assert.deepEqual(ensured.truckMovement?.pathsByUnitId, {});
  assert.strictEqual(ensureTruckMovementState(ensured), ensured, 'idempotent within one Operations Stage');
  assert.doesNotThrow(() => validateCNAState(ensured));

  const next = ensureTruckMovementState({
    ...ensured,
    cursor: cursorAt('second-operations-stage', 8),
    operationStage: 2,
  });
  assert.equal(next.truckMovement?.operationStageKey, '1:second-operations-stage');
  assert.deepEqual(next.truckMovement?.pathsByUnitId, {}, 'paths reset for the new Operations Stage');
  assert.doesNotThrow(() => validateCNAState(next));
});

test('validateCNAState rejects malformed truck-movement stage state', () => {
  const base = truckState([truckUnit('truck-a', 'C2510')]);
  const key = base.truckMovement?.operationStageKey;
  assert.ok(key);

  const badPathLength: CNAState = {
    ...base,
    truckMovement: { operationStageKey: key, startHexIdByUnitId: { 'truck-a': 'C2510' }, pathsByUnitId: { 'truck-a': ['C2510'] } },
  };
  assert.throws(() => validateCNAState(badPathLength), StateInvariantError, 'path shorter than 2 hexes');

  const badPathStart: CNAState = {
    ...base,
    truckMovement: { operationStageKey: key, startHexIdByUnitId: { 'truck-a': 'C2510' }, pathsByUnitId: { 'truck-a': ['C2515', 'C2520'] } },
  };
  assert.throws(() => validateCNAState(badPathStart), StateInvariantError, 'path does not begin at the snapshotted start hex');

  const badUnknownStart: CNAState = {
    ...base,
    truckMovement: { operationStageKey: key, startHexIdByUnitId: { ghost: 'C2510' }, pathsByUnitId: {} },
  };
  assert.throws(() => validateCNAState(badUnknownStart), StateInvariantError, 'start snapshot references an unknown unit');

  const badUnknownPath: CNAState = {
    ...base,
    truckMovement: { operationStageKey: key, startHexIdByUnitId: {}, pathsByUnitId: { ghost: ['C2510', 'C2515'] } },
  };
  assert.throws(() => validateCNAState(badUnknownPath), StateInvariantError, 'path references an unknown unit');
});

test('module wiring: Truck Convoy Movement Phase serves convoy seeds, a move emits an event and keeps the phase, pass swaps the player (8.18/8.98)', () => {
  // truck-c starts at the far end of the line so the axis truck's move to C2515 cannot
  // enemy-block the commonwealth truck's only exit (8.98 enemy-occupied destination).
  const units = [truckUnit('truck-a', 'C2510'), truckUnit('truck-c', 'C2525', { side: 'commonwealth' })];
  let state = makeCnaState(module_, truckOverrides(units, CONVOY_LINE));
  assert.equal(state.phase, 'truck-convoy-movement');
  assert.equal(state.activePlayer, 'axis');

  let seeds = module_.listLegalActions(state);
  const axisMoves = seeds.filter(s => s.ruleId === 'cna.8.98');
  assert.deepEqual(
    axisMoves.map(s => [s.actor, s.payload.unitId, s.payload.fromHexId, s.payload.toHexId, s.payload.direction]),
    [['axis', 'truck-a', 'C2510', 'C2515', 'NE']],
  );
  const axisPass = findSeed(seeds, 'cna.8.98.pass');
  assert.equal(axisPass.actor, 'axis');

  // Move the axis truck: CP is expended, the event is recorded, the node stays open (any order, 8.98).
  const context = new ScriptedRulesContext([]);
  state = module_.applyAction(state, toAction(axisMoves[0] as ActionSeed), context);
  assert.equal(state.units['truck-a']?.hexId, 'C2515');
  assert.equal(state.units['truck-a']?.capability.expendedCp, 2);
  assert.deepEqual(state.truckMovement?.pathsByUnitId['truck-a'], ['C2510', 'C2515']);
  assert.equal(state.phase, 'truck-convoy-movement', 'a convoy move does not end the phase (8.98)');
  assert.equal(state.activePlayer, 'axis');
  assert.deepEqual(context.events.filter(entry => entry.type === 'truck-convoy.moved'), [
    {
      ruleId: 'cna.8.98',
      type: 'truck-convoy.moved',
      data: { unitId: 'truck-a', fromHexId: 'C2510', toHexId: 'C2515', cp: 2, disorganizationPointsEarned: 0 },
    },
  ]);
  assert.doesNotThrow(() => module_.validateState(state));

  // Passing ends the axis half of the phase; the node repeats for the other player (playerBSwap).
  state = module_.applyAction(state, toAction(axisPass), new ScriptedRulesContext([]));
  assert.equal(state.activePlayer, 'commonwealth');
  assert.equal(state.phase, 'truck-convoy-movement');
  seeds = module_.listLegalActions(state);
  const cwMoves = seeds.filter(s => s.ruleId === 'cna.8.98');
  assert.deepEqual(
    cwMoves.map(s => [s.actor, s.payload.unitId, s.payload.fromHexId, s.payload.toHexId, s.payload.direction]),
    [['commonwealth', 'truck-c', 'C2525', 'C2520', 'SW']],
  );

  // The commonwealth pass completes the phase node; the next actionable leaf (Towing Segment,
  // Repair Phase) has no implemented mechanic yet and fails loudly.
  const cwPass = findSeed(seeds, 'cna.8.98.pass');
  state = module_.applyAction(state, toAction(cwPass), new ScriptedRulesContext([]));
  assert.throws(() => module_.listLegalActions(state), (error: unknown) => {
    assert.ok(error instanceof UnimplementedMechanicError);
    assert.equal(error.nodeId, 'towing');
    assert.match(error.message, /towing/);
    return true;
  });
});

test('8.18 wiring: Second/Third Line Trucks are excluded from Movement Segment seeds; unclassified motorized non-combat units fail loudly', () => {
  const truck = truckUnit('truck-a', 'C2510');
  const infantry = syntheticUnit({ id: 'infantry', hexId: 'C2510' });
  const state = makeCnaState(module_, truckOverrides([truck, infantry], CONVOY_LINE, cursorAt('first-operations-stage', 7)));
  assert.equal(state.phase, 'movement');
  const moveSeeds = module_.listLegalActions(state).filter(s => s.ruleId === 'cna.8.11');
  assert.ok(moveSeeds.some(s => s.payload.unitId === 'infantry'), 'normal combat units still move (8.11)');
  assert.ok(!moveSeeds.some(s => s.payload.unitId === 'truck-a'), 'Third Line trucks do not move in the Movement Segment (8.18)');

  const ambiguous = truckUnit('amb', 'C2510');
  delete ambiguous.truckLine;
  const stateAmb = makeCnaState(module_, truckOverrides([ambiguous], CONVOY_LINE, cursorAt('first-operations-stage', 7)));
  assert.throws(() => module_.listLegalActions(stateAmb), (error: unknown) => {
    assert.ok(error instanceof MissingCanonicalDataError);
    assert.equal(error.dataId, 'truck-line-classification');
    assert.equal(error.requiredBy, 'cna.8.18');
    return true;
  });
});
