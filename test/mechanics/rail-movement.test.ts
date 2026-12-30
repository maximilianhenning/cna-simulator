import assert from 'node:assert/strict';
import test from 'node:test';

import type {
  Action,
  ActionSeed,
  CNAHexState,
  CNAState,
  CNAUnitState,
  CNAMapState,
  HexDirection,
} from '../../src/index.js';
import {
  MissingCanonicalDataError,
  StateInvariantError,
  validateCNAState,
} from '../../src/index.js';
import { CnaModule, CNA_MODULE_RULE_IDS } from '../../src/engine/cna/module.js';
import { MissingMapDataError } from '../../src/engine/cna/map.js';
import { IllegalActionError } from '../../src/engine/engine.js';
import { computeActionId, createAction } from '../../src/engine/actions.js';
import { isHexControlledBy } from '../../src/engine/cna/zoc.js';
import {
  applyRailMovementSeed,
  axisCombatOccupiedRailHexes,
  checkRailMovementEligibility,
  ensureRailMovementState,
  isHexWestOf,
  legalRailEndpoints,
  railDirectionBetween,
  railHexIds,
  railMovementCpCost,
  railMovementSeeds,
  RAIL_MOVEMENT_CP_COST,
  RAIL_MOVEMENT_MAX_STACKING_POINTS,
  RAIL_MOVEMENT_SEED_TYPE,
  RAIL_RULE_IDS,
  RAIL_SOURCES,
  requireRailMovementState,
  validateRailMovementSeed,
} from '../../src/engine/cna/rail-movement.js';
import { cursorAt, makeCnaState } from '../cna-fixtures.js';

/**
 * Synthetic fixtures for S1 case 8.7 (RAIL MOVEMENT OF LAND UNITS):
 * S1 PDF 15 (8.7 heading, 8.71-8.73) and S1 PDF 16 (8.74-8.78), visually
 * verified 2026-12-27; S6.1 PDF 15-16 prints the identical wording
 * (duplicate printing, cross-checked). All maps, units, cursors, and hex
 * IDs below are SYNTHETIC fixtures; the golden vectors are the printed 8.72
 * example (west from Alexandria as far as Tobruk; east from Tobruk to
 * Matruh) and the printed numeric limits of 8.74/8.75 (once per direction,
 * 2 Stacking Points). The synthetic rail line below runs west->east
 * C4117 (Tobruk analog) - C4118 - C4119 (Matruh analog) - C4120 - C4121
 * (Alexandria analog) - C4122 (synthetic UNCONSTRUCTED rail hex, 8.76);
 * C4019 is an off-line hex sharing C4119's east-west coordinate.
 *
 * Engine wiring of rail movement into the movement cycle is deliberately
 * OUT OF SCOPE here (follow-up issue); these tests exercise the rules
 * module only: rail-movement.ts endpoints/costs/validation.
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

// Synthetic west->east rail line (8.71 Alexandria-Mersa Matruh analog).
// C4122 is a synthetic UNCONSTRUCTED rail hex (8.76): terrain-key.ts has an
// 'unfinished-railroad' key but terrain.ts has NO surface-category TEC row
// for it, so an unconstructed rail hex is represented as surface: null and
// the module treats only surface === 'railroad' as usable (8.76).
const RAIL_LINE = makeMap(
  {
    C4117: { surface: 'railroad' },
    C4118: { surface: 'railroad' },
    C4119: { surface: 'railroad' },
    C4120: { surface: 'railroad' },
    C4121: { surface: 'railroad' },
    C4122: { surface: null }, // synthetic unconstructed rail hex (8.76)
    C4019: { surface: null }, // synthetic off-line hex, same eastWest as C4119
  },
  [
    ['C4117', 'NE', 'C4118', 'SW'],
    ['C4118', 'NE', 'C4119', 'SW'],
    ['C4119', 'NE', 'C4120', 'SW'],
    ['C4120', 'NE', 'C4121', 'SW'],
    ['C4121', 'NE', 'C4122', 'SW'],
    ['C4119', 'S', 'C4019', 'N'],
  ],
);

function movementOverrides(units: CNAUnitState[], map: CNAMapState): Partial<CNAState> {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return {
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
  };
}

function stateAtMovement(units: CNAUnitState[], map: CNAMapState): CNAState {
  return makeCnaState(module_, movementOverrides(units, map));
}

/** State with the 8.73 Operations-Stage start snapshot taken (engine wiring deferred). */
function railState(units: CNAUnitState[], map: CNAMapState = RAIL_LINE): CNAState {
  return ensureRailMovementState(stateAtMovement(units, map));
}

/** Commonwealth unit on a rail hex (the only side that may use 8.7, per 8.71). */
function cwUnit(id: string, hexId: string, overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({
    id,
    side: 'commonwealth',
    label: `Synthetic ${id} (synthetic fixture)`,
    hexId,
    combatUnit: true,
    stackingPoints: 1,
    rawDefensiveCaPoints: 12,
    capability: { cpa: 8, expendedCp: 0, cohesionLevel: 0 },
    ...overrides,
  });
}

function railSeed(payload: {
  unitIds: string[];
  fromHexId: string;
  toHexId: string;
  direction: 'east' | 'west';
  path: string[];
}): ActionSeed {
  return {
    ruleId: RAIL_RULE_IDS.railMovement,
    type: RAIL_MOVEMENT_SEED_TYPE,
    actor: 'commonwealth',
    payload: { ...payload },
  };
}

test('rule IDs and constants are source-linked (cna.8.7, S1 PDF 15-16)', () => {
  assert.equal(CNA_MODULE_RULE_IDS.moveUnitRail, 'cna.8.7');
  assert.equal(RAIL_RULE_IDS.railMovement, 'cna.8.7');
  for (const [name, ruleId] of Object.entries(RAIL_RULE_IDS)) {
    assert.match(ruleId, /^cna\.8\.7/, `${name} must be under case 8.7`);
  }
  assert.equal(RAIL_RULE_IDS.onceEachDirection, 'cna.8.74');
  assert.equal(RAIL_RULE_IDS.stackingCap, 'cna.8.75');
  assert.equal(RAIL_RULE_IDS.noUseWestOfAxisUnit, 'cna.8.78');
  // 8.75 (S1 PDF 16): max 2 Stacking Points carried; 8.72/8.73: no CPs expended.
  assert.equal(RAIL_MOVEMENT_MAX_STACKING_POINTS, 2);
  assert.equal(RAIL_MOVEMENT_CP_COST, 0);
  assert.equal(RAIL_MOVEMENT_SEED_TYPE, 'move-unit-rail');
  assert.ok(RAIL_SOURCES.some(source => source.sourceId === 'S1' && source.pdfPage === 15));
  assert.ok(RAIL_SOURCES.some(source => source.sourceId === 'S1' && source.pdfPage === 16));
  assert.ok(RAIL_SOURCES.some(source => source.sourceId === 'S6.1' && source.pdfPage === 15));
  assert.ok(RAIL_SOURCES.some(source => source.sourceId === 'S6.1' && source.pdfPage === 16));
});

test('railHexIds: only finished rail hexes are rail (8.76, S1 PDF 16)', () => {
  const rail = railHexIds(RAIL_LINE);
  assert.deepEqual([...rail].sort(), ['C4117', 'C4118', 'C4119', 'C4120', 'C4121']);
  assert.ok(!rail.has('C4122'), 'unconstructed rail hex (surface null) is not a rail hex');
  assert.ok(!rail.has('C4019'), 'off-line hex is not a rail hex');
});

test('isHexWestOf follows the map coordinate system (section letter, then eastWest)', () => {
  assert.ok(isHexWestOf('C4117', 'C4121'));
  assert.ok(!isHexWestOf('C4121', 'C4117'));
  assert.ok(!isHexWestOf('C4119', 'C4119'));
  assert.ok(isHexWestOf('B9999', 'C0101'), 'section B is west of section C regardless of digits');
  assert.ok(!isHexWestOf('C0101', 'B9999'));
  assert.ok(isHexWestOf('C4118', 'C4119'));
  assert.ok(!isHexWestOf('C4119', 'C4018'));
});

test('railDirectionBetween: east/west classification; same east-west key fails loudly (8.74)', () => {
  assert.equal(railDirectionBetween('C4121', 'C4117'), 'west');
  assert.equal(railDirectionBetween('C4117', 'C4121'), 'east');
  assert.equal(railDirectionBetween('C4119', 'C4120'), 'east');
  assert.equal(railDirectionBetween('C4120', 'C4119'), 'west');
  // C4019 shares C4119's east-west coordinate: pure N-S adjacency fits neither
  // 8.74 direction, so classification is a loud StateInvariantError.
  assert.throws(() => railDirectionBetween('C4119', 'C4019'), StateInvariantError);
  assert.throws(() => railDirectionBetween('C4019', 'C4119'), StateInvariantError);
});

test('legal endpoints from the east end are all westerly (8.72/8.74)', () => {
  const state = railState([cwUnit('cw-1', 'C4121')]);
  const map = state.map as CNAMapState;
  const endpoints = legalRailEndpoints(state, map, 'commonwealth', 'C4121');
  assert.deepEqual(
    endpoints.map(endpoint => [endpoint.toHexId, endpoint.direction]),
    [
      ['C4117', 'west'],
      ['C4118', 'west'],
      ['C4119', 'west'],
      ['C4120', 'west'],
    ],
  );
  const toWestEnd = endpoints.find(endpoint => endpoint.toHexId === 'C4117');
  assert.ok(toWestEnd);
  assert.deepEqual(toWestEnd.path, ['C4121', 'C4120', 'C4119', 'C4118', 'C4117']);
});

test('legal endpoints from the west end are easterly; from the middle both directions (8.74)', () => {
  const state = railState([cwUnit('cw-1', 'C4117'), cwUnit('cw-2', 'C4119')]);
  const map = state.map as CNAMapState;
  const fromWest = legalRailEndpoints(state, map, 'commonwealth', 'C4117');
  assert.deepEqual(
    fromWest.map(endpoint => [endpoint.toHexId, endpoint.direction]),
    [
      ['C4118', 'east'],
      ['C4119', 'east'],
      ['C4120', 'east'],
      ['C4121', 'east'],
    ],
  );
  const fromMiddle = legalRailEndpoints(state, map, 'commonwealth', 'C4119');
  assert.deepEqual(
    fromMiddle.map(endpoint => [endpoint.toHexId, endpoint.direction]),
    [
      ['C4117', 'west'],
      ['C4118', 'west'],
      ['C4120', 'east'],
      ['C4121', 'east'],
    ],
  );
  // The off-line hex C4019 is never a rail endpoint (8.76: not a rail hex).
  assert.ok(!fromMiddle.some(endpoint => endpoint.toHexId === 'C4019'));
  // A non-rail start hex yields no endpoints.
  assert.deepEqual(legalRailEndpoints(state, map, 'commonwealth', 'C4019'), []);
});

test('seeds are serializable ActionSeeds with deterministic action IDs (8.72)', () => {
  const state = railState([cwUnit('cw-1', 'C4121')]);
  const seeds = railMovementSeeds(state);
  assert.equal(seeds.length, 4, 'one stack x four westerly endpoints');
  for (const seed of seeds) {
    assert.equal(seed.ruleId, 'cna.8.7');
    assert.equal(seed.type, 'move-unit-rail');
    assert.equal(seed.actor, 'commonwealth', '8.71: only the Commonwealth Player');
    const payload = seed.payload as { unitIds: string[]; fromHexId: string; toHexId: string };
    assert.deepEqual(payload.unitIds, ['cw-1']);
    assert.equal(payload.fromHexId, 'C4121');
  }
  // Deterministic: repeated enumeration is identical.
  assert.deepEqual(railMovementSeeds(state), seeds);
  // Serializable: createAction round-trips through JSON and hashes the seed semantics.
  const firstSeed = seeds[0];
  assert.ok(firstSeed);
  const action: Action = createAction(firstSeed);
  assert.deepEqual(JSON.parse(JSON.stringify(action)), action);
  assert.equal(action.id, computeActionId(firstSeed));
});

test('golden printed example 8.72 (S1 PDF 15): west from Alexandria as far as Tobruk, east from Tobruk to Matruh', () => {
  // Printed example: "a unit may be moved west from Alexandria to any rail hex
  // along a finished rail line as far as (eventually) Tobruk". Synthetic
  // analog: C4121 = Alexandria analog (east end), C4117 = Tobruk analog.
  const eastEnd = railState([cwUnit('cw-1', 'C4121')]);
  const goldenWest = railMovementSeeds(eastEnd).find(seed => {
    const payload = seed.payload as { toHexId: string };
    return payload.toHexId === 'C4117';
  });
  assert.ok(goldenWest, 'expected a westerly seed all the way to the west end');
  const westPayload = goldenWest.payload as {
    unitIds: string[]; fromHexId: string; toHexId: string; direction: string; path: string[];
  };
  assert.equal(westPayload.direction, 'west');
  assert.deepEqual(westPayload.path, ['C4121', 'C4120', 'C4119', 'C4118', 'C4117']);
  assert.doesNotThrow(() => validateRailMovementSeed(eastEnd, goldenWest));

  // Printed example: "supplies in Tobruk may be moved east to Matruh".
  // Supply maximums (49.3) are NOT transcribed, so the module moves land
  // units only; the synthetic analog moves a unit C4117 (Tobruk) -> C4119
  // (Matruh) easterly.
  const westEnd = railState([cwUnit('cw-2', 'C4117')]);
  const goldenEast = railMovementSeeds(westEnd).find(seed => {
    const payload = seed.payload as { toHexId: string };
    return payload.toHexId === 'C4119';
  });
  assert.ok(goldenEast, 'expected an easterly seed to the Matruh analog');
  const eastPayload = goldenEast.payload as { direction: string; path: string[] };
  assert.equal(eastPayload.direction, 'east');
  assert.deepEqual(eastPayload.path, ['C4117', 'C4118', 'C4119']);
  assert.doesNotThrow(() => validateRailMovementSeed(westEnd, goldenEast));
});

test('rail movement costs 0 CP; apply moves the stack, records the direction, stays pure (8.72/8.73/8.74)', () => {
  const state = railState([cwUnit('cw-1', 'C4121')]);
  const seed = railMovementSeeds(state).find(candidate => {
    return (candidate.payload as { toHexId: string }).toHexId === 'C4117';
  });
  assert.ok(seed);
  assert.equal(railMovementCpCost(state, seed), 0);
  const next = applyRailMovementSeed(state, seed);
  const moved = next.units['cw-1'];
  const original = state.units['cw-1'];
  assert.ok(moved);
  assert.ok(original);
  assert.equal(moved.hexId, 'C4117');
  assert.deepEqual(next.railMovement?.usedDirections, ['west']);
  assert.equal(moved.capability.expendedCp, 0, '8.72/8.73: no CPs expended by rail movement');
  // Purity: the original state is untouched.
  assert.equal(original.hexId, 'C4121');
  assert.deepEqual(state.railMovement?.usedDirections, []);
  // 8.73: a unit that has moved no longer starts the Operations Stage where
  // it began, so it is not eligible again this stage.
  const map = state.map as CNAMapState;
  const after = checkRailMovementEligibility(next, map, moved);
  assert.equal(after.eligible, false);
  if (!after.eligible) {
    assert.equal(after.ruleId, 'cna.8.73');
  }
  assert.deepEqual(railMovementSeeds(next), []);
});

test('8.74 (S1 PDF 16): each direction usable once per Operations Stage', () => {
  const state = railState([
    cwUnit('cw-1', 'C4121'),
    cwUnit('cw-2', 'C4121'),
    cwUnit('cw-3', 'C4117'),
  ]);
  // Stacks: [cw-1], [cw-2], [cw-1, cw-2] (2 SP <= 8.75 cap) at C4121 = 3 x 4
  // westerly endpoints, plus [cw-3] at C4117 = 1 x 4 easterly endpoints.
  const seeds = railMovementSeeds(state);
  assert.equal(seeds.length, 16);

  const westMove = seeds.find(candidate => {
    const payload = candidate.payload as { unitIds: string[]; toHexId: string };
    return payload.unitIds.length === 1 && payload.unitIds[0] === 'cw-1' && payload.toHexId === 'C4117';
  });
  assert.ok(westMove);
  const afterWest = applyRailMovementSeed(state, westMove);
  assert.deepEqual(afterWest.railMovement?.usedDirections, ['west']);

  const remaining = railMovementSeeds(afterWest);
  assert.ok(remaining.length > 0);
  assert.ok(
    remaining.every(candidate => (candidate.payload as { direction: string }).direction === 'east'),
    'after the westerly use, only easterly rail movement remains (8.74)',
  );
  assert.deepEqual(
    remaining.map(candidate => (candidate.payload as { unitIds: string[] }).unitIds),
    [['cw-3'], ['cw-3'], ['cw-3'], ['cw-3']],
  );

  // A crafted westerly seed for cw-2 is now illegal (8.74).
  const craftedWest = railSeed({
    unitIds: ['cw-2'],
    fromHexId: 'C4121',
    toHexId: 'C4118',
    direction: 'west',
    path: ['C4121', 'C4120', 'C4119', 'C4118'],
  });
  assert.throws(() => validateRailMovementSeed(afterWest, craftedWest), IllegalActionError);
  try {
    validateRailMovementSeed(afterWest, craftedWest);
    assert.fail('expected IllegalActionError');
  } catch (error) {
    assert.ok(error instanceof IllegalActionError);
    assert.equal(error.actionId, computeActionId(craftedWest));
  }

  // Use the easterly direction too: afterwards no seeds remain (8.74).
  const eastMove = remaining.find(candidate => {
    return (candidate.payload as { toHexId: string }).toHexId === 'C4121';
  });
  assert.ok(eastMove);
  const afterBoth = applyRailMovementSeed(afterWest, eastMove);
  assert.deepEqual(afterBoth.railMovement?.usedDirections, ['west', 'east']);
  assert.deepEqual(railMovementSeeds(afterBoth), []);
});

test('8.75 (S1 PDF 16): at most 2 Stacking Points per rail move — boundary and rejections', () => {
  // Boundary: a 2-SP stack alone is legal.
  const twoSp = railState([cwUnit('cw-2sp', 'C4121', { stackingPoints: 2 })]);
  const twoSpSeeds = railMovementSeeds(twoSp);
  assert.equal(twoSpSeeds.length, 4);
  const twoSpFirst = twoSpSeeds[0];
  assert.ok(twoSpFirst);
  assert.doesNotThrow(() => validateRailMovementSeed(twoSp, twoSpFirst));
  assert.equal(railMovementCpCost(twoSp, twoSpFirst), 0);

  // Negative: a 3-SP stack alone exceeds the 8.75 cap -> no seeds.
  const threeSp = railState([cwUnit('cw-3sp', 'C4121', { stackingPoints: 3 })]);
  assert.deepEqual(railMovementSeeds(threeSp), []);
  const craftedThree = railSeed({
    unitIds: ['cw-3sp'],
    fromHexId: 'C4121',
    toHexId: 'C4117',
    direction: 'west',
    path: ['C4121', 'C4120', 'C4119', 'C4118', 'C4117'],
  });
  assert.throws(() => validateRailMovementSeed(threeSp, craftedThree), IllegalActionError);

  // Co-located 2 SP + 1 SP: singles are fine, the combined 3-SP stack is not.
  const mixed = railState([
    cwUnit('cw-a', 'C4121', { stackingPoints: 2 }),
    cwUnit('cw-b', 'C4121', { stackingPoints: 1 }),
  ]);
  const mixedSeeds = railMovementSeeds(mixed);
  assert.equal(mixedSeeds.length, 8, 'two single-unit stacks x four endpoints');
  assert.ok(
    mixedSeeds.every(candidate => (candidate.payload as { unitIds: string[] }).unitIds.length === 1),
    'no combined 3-SP stack seed may be generated (8.75)',
  );
  const craftedCombined = railSeed({
    unitIds: ['cw-a', 'cw-b'],
    fromHexId: 'C4121',
    toHexId: 'C4117',
    direction: 'west',
    path: ['C4121', 'C4120', 'C4119', 'C4118', 'C4117'],
  });
  assert.throws(() => validateRailMovementSeed(mixed, craftedCombined), IllegalActionError);
});

test('8.71 (S1 PDF 15): only the Commonwealth Player may use rail movement', () => {
  const axisOnRail = syntheticUnit({ id: 'axis-1', side: 'axis', hexId: 'C4121' });
  const state = railState([axisOnRail]);
  const map = state.map as CNAMapState;
  const eligibility = checkRailMovementEligibility(state, map, axisOnRail);
  assert.equal(eligibility.eligible, false);
  if (!eligibility.eligible) {
    assert.equal(eligibility.ruleId, 'cna.8.71');
  }
  assert.deepEqual(railMovementSeeds(state), [], 'an Axis unit never produces rail seeds');

  const craftedAxis = railSeed({
    unitIds: ['axis-1'],
    fromHexId: 'C4121',
    toHexId: 'C4117',
    direction: 'west',
    path: ['C4121', 'C4120', 'C4119', 'C4118', 'C4117'],
  });
  assert.throws(
    () => validateRailMovementSeed(state, { ...craftedAxis, actor: 'axis' }),
    IllegalActionError,
  );
});

test('8.73/8.76 (S1 PDF 15-16): start-hex eligibility — rail hex, no expended CPs, active, not attached', () => {
  const map = RAIL_LINE;
  const cases: { name: string; unit: CNAUnitState; ruleId: string }[] = [
    {
      name: 'off-line hex (not a rail hex)',
      unit: cwUnit('cw-off', 'C4019'),
      ruleId: 'cna.8.76',
    },
    {
      name: 'unconstructed rail hex (surface null, 8.76)',
      unit: cwUnit('cw-unfinished', 'C4122'),
      ruleId: 'cna.8.76',
    },
    {
      name: 'already expended CPs this Operations Stage (8.73)',
      unit: cwUnit('cw-cp', 'C4121', { capability: { cpa: 8, expendedCp: 2, cohesionLevel: 0 } }),
      ruleId: 'cna.8.73',
    },
    {
      name: 'not active',
      unit: cwUnit('cw-off2', 'C4121', { status: 'disabled' }),
      ruleId: 'cna.8.7',
    },
  ];
  for (const { name, unit, ruleId } of cases) {
    const state = railState([unit]);
    const eligibility = checkRailMovementEligibility(state, map, unit);
    assert.equal(eligibility.eligible, false, name);
    if (!eligibility.eligible) {
      assert.equal(eligibility.ruleId, ruleId, name);
    }
    assert.deepEqual(railMovementSeeds(state), [], name);
  }

  // Attached units travel with their parent and have no counter of their own.
  const parent = cwUnit('cw-parent', 'C4121');
  const attached = cwUnit('cw-att', null as unknown as string, {
    hexId: null,
    attachedToUnitId: 'cw-parent',
  });
  const state = railState([parent, attached]);
  const eligibility = checkRailMovementEligibility(state, map, attached);
  assert.equal(eligibility.eligible, false, 'attached unit is ineligible');
  const seeds = railMovementSeeds(state);
  assert.ok(
    seeds.every(seed => !(seed.payload as { unitIds: string[] }).unitIds.includes('cw-att')),
    'attached unit never appears in a rail stack',
  );

  // An unconstructed rail hex yields no endpoints even for a would-be start.
  const unfinished = railState([cwUnit('cw-u', 'C4122')]);
  assert.deepEqual(legalRailEndpoints(unfinished, map, 'commonwealth', 'C4122'), []);
});

test('8.73 (S1 PDF 15): no enemy ZOC at start and no enemy-occupied hex along the line', () => {
  // Axis 2-SP combat unit with CA 12 on C4019 (adjacent to C4119) exerts a ZOC
  // into C4119 (10.11/10.15 thresholds met).
  const axisZoc = syntheticUnit({
    id: 'axis-zoc',
    side: 'axis',
    hexId: 'C4019',
    stackingPoints: 2,
    rawDefensiveCaPoints: 12,
    combatUnit: true,
  });
  const cwMid = cwUnit('cw-mid', 'C4119');
  const cwEast = cwUnit('cw-east', 'C4121');
  const state = railState([cwMid, cwEast, axisZoc]);
  const map = state.map as CNAMapState;

  assert.ok(isHexControlledBy(state, 'C4119', 'axis'));
  const midEligibility = checkRailMovementEligibility(state, map, cwMid);
  assert.equal(midEligibility.eligible, false, '8.73: may not be in an Enemy ZOC');
  if (!midEligibility.eligible) {
    assert.equal(midEligibility.ruleId, 'cna.8.73');
  }
  // C4119 is pruned, so from C4121 only C4120 remains reachable.
  const endpoints = legalRailEndpoints(state, map, 'commonwealth', 'C4121');
  assert.deepEqual(
    endpoints.map(endpoint => endpoint.toHexId),
    ['C4120'],
  );

  // Enemy-OCCUPIED rail hex (8.73): a non-combat Axis unit on C4119 blocks
  // the line there without any ZOC (combatUnit false exerts none).
  const axisOccupier = syntheticUnit({
    id: 'axis-nc',
    side: 'axis',
    hexId: 'C4119',
    stackingPoints: 1,
    rawDefensiveCaPoints: null,
    combatUnit: false,
  });
  const state2 = railState([cwUnit('cw-2', 'C4121'), axisOccupier]);
  const endpoints2 = legalRailEndpoints(state2, state2.map as CNAMapState, 'commonwealth', 'C4121');
  assert.deepEqual(
    endpoints2.map(endpoint => endpoint.toHexId),
    ['C4120'],
    'enemy-occupied rail hex and everything beyond it are unreachable (8.73)',
  );
  assert.deepEqual(axisCombatOccupiedRailHexes(state2, state2.map as CNAMapState), []);
});

test('8.76 (S1 PDF 16): destroyed/unfinished rail hexes are unusable', () => {
  const state = railState([cwUnit('cw-1', 'C4121')]);
  const map = state.map as CNAMapState;
  const endpoints = legalRailEndpoints(state, map, 'commonwealth', 'C4121');
  assert.ok(!endpoints.some(endpoint => endpoint.toHexId === 'C4122'), 'C4122 (unconstructed) is never an endpoint');
  assert.ok(!railMovementSeeds(state).some(seed => (seed.payload as { toHexId: string }).toHexId === 'C4122'));

  // Crafted seed onto the unconstructed hex is illegal.
  const crafted = railSeed({
    unitIds: ['cw-1'],
    fromHexId: 'C4121',
    toHexId: 'C4122',
    direction: 'east',
    path: ['C4121', 'C4122'],
  });
  assert.throws(() => validateRailMovementSeed(state, crafted), IllegalActionError);
});

test('8.78 (S1 PDF 16): no rail hex west of an Axis combat unit may be used', () => {
  // Axis combat unit on C4119 with CA 5: occupies C4119 (8.73) but exerts NO
  // ZOC (10.15 threshold 10 not met), so the blocking of C4117/C4118 is purely 8.78.
  const axisBlock = syntheticUnit({
    id: 'axis-block',
    side: 'axis',
    hexId: 'C4119',
    stackingPoints: 2,
    rawDefensiveCaPoints: 5,
    combatUnit: true,
  });
  const state = railState([cwUnit('cw-1', 'C4121'), axisBlock]);
  const map = state.map as CNAMapState;

  assert.deepEqual(axisCombatOccupiedRailHexes(state, map), ['C4119']);
  assert.ok(!isHexControlledBy(state, 'C4118', 'axis'), 'CA 5 < 10: no ZOC (synthetic isolation of 8.78)');
  assert.ok(!isHexControlledBy(state, 'C4117', 'axis'));

  const endpoints = legalRailEndpoints(state, map, 'commonwealth', 'C4121');
  assert.deepEqual(
    endpoints.map(endpoint => [endpoint.toHexId, endpoint.direction]),
    [['C4120', 'west']],
    'C4118/C4117 are rail hexes, unoccupied and not in ZOC, yet barred by 8.78',
  );

  const crafted = railSeed({
    unitIds: ['cw-1'],
    fromHexId: 'C4121',
    toHexId: 'C4117',
    direction: 'west',
    path: ['C4121', 'C4120', 'C4119', 'C4118', 'C4117'],
  });
  assert.throws(() => validateRailMovementSeed(state, crafted), IllegalActionError);

  // A Commonwealth unit starting west of the Axis combat unit gets no endpoints at all.
  const stateWest = railState([cwUnit('cw-w', 'C4117'), axisBlock]);
  assert.deepEqual(legalRailEndpoints(stateWest, map, 'commonwealth', 'C4117'), []);
  assert.deepEqual(railMovementSeeds(stateWest), []);
});

test('malformed seeds are rejected with IllegalActionError carrying the action ID', () => {
  const state = railState([cwUnit('cw-1', 'C4121')]);
  const valid = railMovementSeeds(state).find(seed => {
    return (seed.payload as { toHexId: string }).toHexId === 'C4117';
  });
  assert.ok(valid);
  const validPayload = valid.payload as Record<string, unknown>;

  const variants: [string, ActionSeed][] = [
    ['wrong ruleId', { ...valid, ruleId: 'cna.8.11' }],
    ['wrong type', { ...valid, type: 'move-unit' }],
    ['wrong actor', { ...valid, actor: 'axis' }],
    ['null payload', { ...valid, payload: null as unknown as ActionSeed['payload'] }],
    ['empty unitIds', { ...valid, payload: { ...validPayload, unitIds: [] } }],
    ['duplicate unitIds', { ...valid, payload: { ...validPayload, unitIds: ['cw-1', 'cw-1'] } }],
    ['unknown unitId', { ...valid, payload: { ...validPayload, unitIds: ['no-such-unit'] } }],
    ['toHexId === fromHexId', { ...valid, payload: { ...validPayload, toHexId: 'C4121' } }],
    ['wrong direction label', { ...valid, payload: { ...validPayload, direction: 'east' } }],
    ['reversed path', { ...valid, payload: { ...validPayload, path: [...(validPayload.path as string[])].reverse() } }],
    ['path with invalid hex', { ...valid, payload: { ...validPayload, path: ['C4121', 'XX99'] } }],
    ['non-rail destination', railSeed({ unitIds: ['cw-1'], fromHexId: 'C4121', toHexId: 'C4019', direction: 'west', path: ['C4121', 'C4019'] })],
    ['non-rail start', railSeed({ unitIds: ['cw-1'], fromHexId: 'C4019', toHexId: 'C4121', direction: 'east', path: ['C4019', 'C4121'] })],
  ];
  for (const [name, seed] of variants) {
    try {
      validateRailMovementSeed(state, seed);
      assert.fail(`expected IllegalActionError for ${name}`);
    } catch (error) {
      assert.ok(error instanceof IllegalActionError, `${name}: expected IllegalActionError, got ${error}`);
      assert.equal((error as IllegalActionError).actionId, computeActionId(seed), name);
    }
  }
  // The valid seed still passes.
  assert.doesNotThrow(() => validateRailMovementSeed(state, valid));
});

test('loud missing-data failures: map, rail stage state, untranscribed counter characteristics', () => {
  // Missing map: requireMap fails loudly naming cna.8.7.
  const noMap = { ...railState([cwUnit('cw-1', 'C4121')]), map: null };
  assert.throws(() => railMovementSeeds(noMap), (error: unknown) => {
    assert.ok(error instanceof MissingMapDataError);
    assert.equal(error.requiredBy, 'cna.8.7');
    return true;
  });

  // Missing rail stage state (ensureRailMovementState not yet called): loud.
  const noRailState = stateAtMovement([cwUnit('cw-1', 'C4121')], RAIL_LINE);
  assert.throws(() => railMovementSeeds(noRailState), StateInvariantError);
  assert.throws(() => requireRailMovementState(noRailState), StateInvariantError);

  // Stale rail stage state (cursor advanced to another Operations Stage): loud.
  const stale = { ...railState([cwUnit('cw-1', 'C4121')]), cursor: cursorAt('second-operations-stage', 7) };
  assert.throws(() => railMovementSeeds(stale), StateInvariantError);
  assert.throws(() => requireRailMovementState(stale), StateInvariantError);

  // Axis unit on a rail hex with combat-unit classification NOT transcribed:
  // 8.78 cannot be evaluated -> MissingCanonicalDataError('counter-characteristics').
  const isolatedRail = makeMap({ C4199: { surface: 'railroad' }, C4121: { surface: 'railroad' } }, []);
  const axisUnknown = syntheticUnit({ id: 'axis-x', side: 'axis', hexId: 'C4199', combatUnit: null });
  const stateUnknown = railState([cwUnit('cw-1', 'C4121'), axisUnknown], isolatedRail);
  assert.throws(() => axisCombatOccupiedRailHexes(stateUnknown, isolatedRail), (error: unknown) => {
    assert.ok(error instanceof MissingCanonicalDataError);
    assert.equal(error.dataId, 'counter-characteristics');
    assert.equal(error.requiredBy, 'cna.8.78');
    return true;
  });
  assert.throws(() => railMovementSeeds(stateUnknown), MissingCanonicalDataError);

  // Axis combat unit adjacent to a rail hex with raw defensive CA points NOT
  // transcribed: the 8.73 ZOC check (10.15) fails loudly.
  const axisCaNull = syntheticUnit({
    id: 'axis-ca',
    side: 'axis',
    hexId: 'C4019',
    stackingPoints: 2,
    rawDefensiveCaPoints: null,
    combatUnit: true,
  });
  const stateCaNull = railState([cwUnit('cw-1', 'C4121'), axisCaNull]);
  assert.throws(() => railMovementSeeds(stateCaNull), (error: unknown) => {
    assert.ok(error instanceof MissingCanonicalDataError);
    assert.equal(error.dataId, 'counter-characteristics');
    assert.equal(error.requiredBy, 'cna.10.15');
    return true;
  });
});

test('validateCNAState accepts a well-formed rail stage state; rejects duplicate used directions (8.74)', () => {
  const good = railState([cwUnit('cw-1', 'C4121')]);
  assert.doesNotThrow(() => module_.validateState(good));
  assert.doesNotThrow(() => validateCNAState(good));

  const bad = makeCnaState(module_, {
    ...movementOverrides([cwUnit('cw-1', 'C4121')], RAIL_LINE),
    railMovement: {
      operationStageKey: '1:first-operations-stage',
      startHexIdByUnitId: {},
      usedDirections: ['east', 'east'],
    },
  });
  assert.throws(() => validateCNAState(bad), (error: unknown) => {
    assert.ok(error instanceof StateInvariantError);
    assert.match(error.message, /8\.74|twice/);
    return true;
  });
});

test('ensureRailMovementState: 8.73 start snapshot, idempotent within a stage, refreshed on stage change', () => {
  const state = railState([cwUnit('cw-1', 'C4121')]);
  assert.ok(state.railMovement);
  assert.equal(state.railMovement.operationStageKey, '1:first-operations-stage');
  assert.deepEqual(state.railMovement.startHexIdByUnitId, { 'cw-1': 'C4121' });
  assert.deepEqual(state.railMovement.usedDirections, []);
  // Idempotent: same stage key returns the same state object.
  assert.strictEqual(ensureRailMovementState(state), state);

  // New Operations Stage: snapshot refreshes, used directions reset (8.74 per stage).
  const next = ensureRailMovementState({ ...state, cursor: cursorAt('second-operations-stage', 7) });
  assert.ok(next.railMovement);
  assert.equal(next.railMovement.operationStageKey, '1:second-operations-stage');
  assert.deepEqual(next.railMovement.startHexIdByUnitId, { 'cw-1': 'C4121' });
  assert.deepEqual(next.railMovement.usedDirections, []);
});
