import assert from 'node:assert/strict';
import test from 'node:test';

import type {
  CNAHexState,
  CNAState,
  CNAUnitState,
  CNAMapState,
  HexDirection,
  PrisonerStack,
} from '../../src/index.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import { MissingCanonicalDataError } from '../../src/engine/cna/state.js';
import { makeCnaState } from '../cna-fixtures.js';
import {
  CAPTURED_EQUIPMENT_USABLE_AGAINST_FORMER_OWNER_AFTER_REPAIR,
  DETENTION_CAMP_GUARD_POINTS,
  ESCAPE_FRIENDLY_UNIT_CP_RANGE,
  ESCAPEE_RP_CONVERSION_MONTHS_LATER,
  ESCAPEE_WATERLESS_STRENGTH_LOSS_PERCENT,
  ESCAPEES_NEVER_ATTACKABLE,
  GUARD_ASSAULT_RATINGS,
  GUARD_POINT_CPA,
  GUARD_POINTS_PER_PRISONER_POINT_WHEN_MOVING,
  GUARD_POINT_USUAL_MOVE_RATE,
  MAX_PRISONER_POINTS_PER_HEX,
  POW_DETENTION_CAMP_MIN_STANDING_POINTS,
  PRISONER_CPA,
  PRISONER_FREE_MOVE_MAX_HEXES,
  PRISONER_POINTS_PER_INFANTRY_TOE_SP,
  PRISONERS_MAY_NOT_BE_MASSACRED,
  PRISONERS_MOVE_IN_CONVOY_MOVEMENT_SEGMENT,
  PRISONERS_NEVER_IN_COMBAT,
  PRISONERS_RULE_IDS,
  PRISONERS_SOURCES,
  PRISONERS_STAND_STILL_WHEN_GUARDS_RETREAT,
  PRISONERS_TRANSPORTABLE_BY_TRUCK,
  STORE_POINTS_PER_PRISONER_GROUP,
  canPrisonerFreeMove,
  departurePointHexes,
  detentionCampMarkerAllowed,
  determineEscapes,
  escapeeStrengthLossWithoutWater,
  formGuardPoint,
  guardPointsRequiredForStack,
  isDeparturePointHex,
  isHexImpassableToPrisoners,
  nearestFriendlyUnitCpDistance,
  prisonerFreeMoveDestinations,
  prisonerFreeMoveViolations,
  prisonerHexCapacityOk,
  prisonerMovementCpBudget,
  prisonerStorePointsPerOpStage,
  recaptureEscapeesAtHex,
  removePrisonersAtDeparturePoint,
  returnGuardPointToUnit,
  surrenderedUnitPrisonerPoints,
} from '../../src/index.js';

/**
 * Synthetic fixtures for S1 rule area 28.0 (Prisoners), S1 PDF page 40
 * (visually verified: 28.0–28.18 and 28.2–28.3 all print on page 40; page 41
 * begins 29.0 Weather). Maps, units, and positions are synthetic; the rule
 * values exercised (CPA 8, free move 3 hexes, cap 40, camp at >5, one Store
 * Point per five prisoners, one Guard Point per prisoner when moving / per
 * camp, guard CPA 10, escape range 8 CP, 10% waterless loss) are canonical.
 */

const module_ = new CnaModule();

function syntheticUnit(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return {
    id: 'u1',
    side: 'commonwealth',
    label: 'Synthetic unit (fixture)',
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
  links: readonly (readonly [string, HexDirection, string, HexDirection])[] = [],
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

/**
 * Free-move map: origin H00 with a 4-hex clear chain north (H01..H04), one
 * clear hex south (S01), an enemy-controlled hex NE (Z1, ZOC from axis unit at
 * Z0), an enemy-occupied hex SE (O1, axis unit at O1), a swamp hex SW (W1),
 * and a sea hex NW (SEA1).
 */
const FREE_MAP = makeMap(
  {
    H00: {}, H01: {}, H02: {}, H03: {}, H04: {}, S01: {},
    Z0: {}, Z1: {}, O1: {}, W1: { surface: 'swamp' }, SEA1: { baseTerrain: 'sea' },
  },
  [
    ['H00', 'N', 'H01', 'S'],
    ['H01', 'N', 'H02', 'S'],
    ['H02', 'N', 'H03', 'S'],
    ['H03', 'N', 'H04', 'S'],
    ['H00', 'S', 'S01', 'N'],
    ['H00', 'NE', 'Z1', 'SW'],
    ['Z0', 'S', 'Z1', 'N'],
    ['H00', 'SE', 'O1', 'NW'],
    ['H00', 'SW', 'W1', 'NE'],
    ['H00', 'NW', 'SEA1', 'SE'],
  ],
);

function freeMoveState(): CNAState {
  return makeCnaState(module_, {
    map: FREE_MAP,
    units: {
      captor: syntheticUnit({ id: 'captor', side: 'commonwealth', hexId: 'H00' }),
      zocEnemy: syntheticUnit({ id: 'zocEnemy', side: 'axis', hexId: 'Z0', combatUnit: true, stackingPoints: 2 }),
      occupyingEnemy: syntheticUnit({ id: 'occupyingEnemy', side: 'axis', hexId: 'O1', combatUnit: true }),
    },
  });
}

function stack(overrides: Partial<PrisonerStack> = {}): PrisonerStack {
  return {
    id: 'p1',
    captorSide: 'commonwealth',
    prisonerPoints: 5,
    hexId: 'H00',
    guardPoints: 1,
    detentionCampMarker: true,
    status: 'held',
    ...overrides,
  };
}

/* ---------------------------------------------------------------- *
 * Rule IDs and source attribution                                   *
 * ---------------------------------------------------------------- */

test('28.0 rule IDs and S1 source pin (S1 PDF page 40)', () => {
  assert.equal(PRISONERS_RULE_IDS.general, 'cna.28.0');
  assert.equal(PRISONERS_RULE_IDS.prisonerPoints, 'cna.28.11');
  assert.equal(PRISONERS_RULE_IDS.freeMoveOnSurrender, 'cna.28.12');
  assert.equal(PRISONERS_RULE_IDS.prisonerCpaAndMovement, 'cna.28.13');
  assert.equal(PRISONERS_RULE_IDS.hexCapAndDetentionCamp, 'cna.28.14');
  assert.equal(PRISONERS_RULE_IDS.storePointsPerOpStage, 'cna.28.15');
  assert.equal(PRISONERS_RULE_IDS.departurePoints, 'cna.28.16');
  assert.equal(PRISONERS_RULE_IDS.guardRequirements, 'cna.28.17');
  assert.equal(PRISONERS_RULE_IDS.truckTransport, 'cna.28.18');
  assert.equal(PRISONERS_RULE_IDS.guardsNeeded, 'cna.28.21');
  assert.equal(PRISONERS_RULE_IDS.guardFormation, 'cna.28.22');
  assert.equal(PRISONERS_RULE_IDS.escapeOnUnguarded, 'cna.28.23');
  assert.equal(PRISONERS_RULE_IDS.escapeesNearFriendlyUnit, 'cna.28.24');
  assert.equal(PRISONERS_RULE_IDS.escapeesNoCombat, 'cna.28.25');
  assert.equal(PRISONERS_RULE_IDS.capturedEquipment, 'cna.28.3');
  assert.equal(PRISONERS_SOURCES.length, 1);
  assert.equal(PRISONERS_SOURCES[0]?.sourceId, 'S1');
  assert.equal(PRISONERS_SOURCES[0]?.pdfPage, 40);
});

test('28.0 / 28.13 / 28.18 / 28.25 / 28.3 canonical flags', () => {
  assert.equal(PRISONERS_MAY_NOT_BE_MASSACRED, true);
  assert.equal(PRISONER_CPA, 8);
  assert.equal(PRISONERS_MOVE_IN_CONVOY_MOVEMENT_SEGMENT, true);
  assert.equal(PRISONERS_NEVER_IN_COMBAT, true);
  assert.equal(PRISONERS_STAND_STILL_WHEN_GUARDS_RETREAT, true);
  assert.equal(PRISONERS_TRANSPORTABLE_BY_TRUCK, true);
  assert.equal(ESCAPEES_NEVER_ATTACKABLE, true);
  assert.equal(CAPTURED_EQUIPMENT_USABLE_AGAINST_FORMER_OWNER_AFTER_REPAIR, true);
  assert.equal(GUARD_ASSAULT_RATINGS, '0/1');
  assert.equal(GUARD_POINT_CPA, 10);
  assert.equal(GUARD_POINT_USUAL_MOVE_RATE, 8);
  assert.equal(ESCAPE_FRIENDLY_UNIT_CP_RANGE, 8);
  assert.equal(ESCAPEE_WATERLESS_STRENGTH_LOSS_PERCENT, 10);
  assert.equal(ESCAPEE_RP_CONVERSION_MONTHS_LATER, 1);
  assert.equal(MAX_PRISONER_POINTS_PER_HEX, 40);
  assert.equal(POW_DETENTION_CAMP_MIN_STANDING_POINTS, 6);
  assert.equal(STORE_POINTS_PER_PRISONER_GROUP, 5);
  assert.equal(DETENTION_CAMP_GUARD_POINTS, 1);
  assert.equal(GUARD_POINTS_PER_PRISONER_POINT_WHEN_MOVING, 1);
  assert.equal(PRISONER_FREE_MOVE_MAX_HEXES, 3);
  assert.equal(PRISONER_POINTS_PER_INFANTRY_TOE_SP, 1);
});

/* ---------------------------------------------------------------- *
 * 28.11 — Prisoner Points per surrendering Infantry TOE SP         *
 * ---------------------------------------------------------------- */

test('28.11: one Prisoner Point per Infantry TOE Strength Point', () => {
  const state = makeCnaState(module_, {
    units: { u1: syntheticUnit({ id: 'u1', status: 'surrendered' }) },
  });
  assert.equal(surrenderedUnitPrisonerPoints(state, 'u1', 7), 7);
  assert.equal(surrenderedUnitPrisonerPoints(state, 'u1', 0), 0);
  assert.equal(surrenderedUnitPrisonerPoints(state, 'u1', 1), 1);
});

test('28.11: missing infantry TOE SP or unit fails loudly, never guessed', () => {
  const state = makeCnaState(module_, {
    units: { u1: syntheticUnit({ id: 'u1', status: 'surrendered' }) },
  });
  assert.throws(
    () => surrenderedUnitPrisonerPoints(state, 'u1'),
    (error: unknown) => {
      assert.ok(error instanceof MissingCanonicalDataError);
      assert.equal(error.dataId, 'infantry-toe-strength-points');
      assert.equal(error.requiredBy, 'cna.28.11');
      return true;
    },
  );
  assert.throws(
    () => surrenderedUnitPrisonerPoints(state, 'no-such-unit', 3),
    (error: unknown) => {
      assert.ok(error instanceof MissingCanonicalDataError);
      assert.equal(error.dataId, 'unit');
      return true;
    },
  );
  assert.throws(() => surrenderedUnitPrisonerPoints(state, 'u1', -1), RangeError);
  assert.throws(() => surrenderedUnitPrisonerPoints(state, 'u1', 2.5), RangeError);
});

/* ---------------------------------------------------------------- *
 * 28.12 — Free move of up to three hexes on surrender               *
 * ---------------------------------------------------------------- */

test('28.12: impassable terrain test (sea, swamp surface, prohibited base)', () => {
  assert.equal(isHexImpassableToPrisoners(FREE_MAP, 'SEA1'), true);
  assert.equal(isHexImpassableToPrisoners(FREE_MAP, 'W1'), true);
  assert.equal(isHexImpassableToPrisoners(FREE_MAP, 'H00'), false);
  assert.equal(isHexImpassableToPrisoners(FREE_MAP, 'H04'), false);
});

test('28.12: destinations are up to three hexes, excluding enemy-controlled/occupied and impassable', () => {
  const state = freeMoveState();
  const destinations = prisonerFreeMoveDestinations(state, 'commonwealth', 'H00');
  const byHex = new Map(destinations.map(d => [d.hexId, d.hexes]));
  assert.deepEqual(
    [...byHex.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    [['H01', 1], ['H02', 2], ['H03', 3], ['S01', 1]],
  );
  // H04 is four hexes away — beyond the free move.
  assert.equal(byHex.has('H04'), false);
  // Z1 is enemy-controlled (axis ZOC from Z0), O1 is enemy-occupied,
  // W1 is swamp, SEA1 is sea — none may be entered.
  for (const excluded of ['Z1', 'O1', 'W1', 'SEA1']) {
    assert.equal(byHex.has(excluded), false, `${excluded} must be excluded`);
  }
});

test('28.12: violation detection for paths', () => {
  const state = freeMoveState();
  assert.deepEqual(canPrisonerFreeMove(state, 'commonwealth', 'H00', ['H01', 'H02', 'H03']), true);
  assert.deepEqual(prisonerFreeMoveViolations(state, 'commonwealth', 'H00', ['H01', 'H02']), []);
  assert.ok(
    prisonerFreeMoveViolations(state, 'commonwealth', 'H00', ['H01', 'H02', 'H03', 'H04'])
      .includes('free-move-exceeds-3-hexes'),
  );
  assert.ok(
    prisonerFreeMoveViolations(state, 'commonwealth', 'H00', ['Z1']).includes('enemy-controlled-hex:Z1'),
  );
  assert.ok(
    prisonerFreeMoveViolations(state, 'commonwealth', 'H00', ['O1']).includes('enemy-occupied-hex:O1'),
  );
  assert.ok(
    prisonerFreeMoveViolations(state, 'commonwealth', 'H00', ['W1']).includes('impassable-terrain:W1'),
  );
  assert.ok(
    prisonerFreeMoveViolations(state, 'commonwealth', 'H00', ['SEA1']).includes('impassable-terrain:SEA1'),
  );
  assert.ok(
    prisonerFreeMoveViolations(state, 'commonwealth', 'H00', ['H02']).includes('path-not-adjacent:H00->H02'),
  );
  assert.equal(canPrisonerFreeMove(state, 'commonwealth', 'H00', ['H01', 'H02', 'H03', 'H04']), false);
  assert.equal(canPrisonerFreeMove(state, 'commonwealth', 'H00', ['Z1']), false);
});

/* ---------------------------------------------------------------- *
 * 28.13 — CPA budget                                                 *
 * ---------------------------------------------------------------- */

test('28.13: prisoner movement budget is CPA 8 minus expended CPs, floored at zero', () => {
  assert.equal(prisonerMovementCpBudget(0), 8);
  assert.equal(prisonerMovementCpBudget(3), 5);
  assert.equal(prisonerMovementCpBudget(8), 0);
  assert.equal(prisonerMovementCpBudget(9), 0);
  assert.throws(() => prisonerMovementCpBudget(-1), RangeError);
});

/* ---------------------------------------------------------------- *
 * 28.14 — Hex cap 40 and POW Detention Camp marker (>5 standing)    *
 * ---------------------------------------------------------------- */

test('28.14: hex cap is 40 prisoner points', () => {
  assert.equal(prisonerHexCapacityOk(0, 40), true);
  assert.equal(prisonerHexCapacityOk(39, 1), true);
  assert.equal(prisonerHexCapacityOk(40, 0), true);
  assert.equal(prisonerHexCapacityOk(40, 1), false);
  assert.equal(prisonerHexCapacityOk(20, 21), false);
  assert.throws(() => prisonerHexCapacityOk(-1, 0), RangeError);
  assert.throws(() => prisonerHexCapacityOk(0, 1.5), RangeError);
});

test('28.14: detention camp marker allowed only above five standing points', () => {
  assert.equal(detentionCampMarkerAllowed(0), false);
  assert.equal(detentionCampMarkerAllowed(5), false);
  assert.equal(detentionCampMarkerAllowed(6), true);
  assert.equal(detentionCampMarkerAllowed(40), true);
  assert.throws(() => detentionCampMarkerAllowed(-1), RangeError);
});

/* ---------------------------------------------------------------- *
 * 28.15 — Store Points per Operations Stage                           *
 * ---------------------------------------------------------------- */

test('28.15: one Store Point per five Prisoner Points per Operations Stage (ceil; SI-021)', () => {
  assert.equal(prisonerStorePointsPerOpStage(0), 0);
  assert.equal(prisonerStorePointsPerOpStage(1), 1);
  assert.equal(prisonerStorePointsPerOpStage(5), 1);
  assert.equal(prisonerStorePointsPerOpStage(6), 2);
  assert.equal(prisonerStorePointsPerOpStage(10), 2);
  assert.equal(prisonerStorePointsPerOpStage(41), 9);
  assert.throws(() => prisonerStorePointsPerOpStage(-1), RangeError);
});

/* ---------------------------------------------------------------- *
 * 28.16 — Points of Departure                                        *
 * ---------------------------------------------------------------- */

test('28.16: Commonwealth departure hexes are Alexandria and Cairo; Axis Sirte box is off-map (null)', () => {
  const cw = departurePointHexes('commonwealth');
  assert.ok(cw !== null);
  assert.deepEqual([...cw].sort(), ['E1730', 'E1829', 'E1830', 'E1930', 'E1931', 'E3613', 'E3714']);
  assert.equal(departurePointHexes('axis'), null);
  assert.equal(isDeparturePointHex('commonwealth', 'E3613'), true);
  assert.equal(isDeparturePointHex('commonwealth', 'E1730'), true);
  assert.equal(isDeparturePointHex('commonwealth', 'H00'), false);
  assert.equal(isDeparturePointHex('axis', 'E3613'), false);
});

test('28.16: prisoners entering their departure point are removed permanently', () => {
  const atDeparture = removePrisonersAtDeparturePoint(stack({ hexId: 'E3613', captorSide: 'commonwealth' }));
  assert.equal(atDeparture.status, 'departed');
  const elsewhere = removePrisonersAtDeparturePoint(stack({ hexId: 'H00', captorSide: 'commonwealth' }));
  assert.equal(elsewhere.status, 'held');
  const alreadyDeparted = removePrisonersAtDeparturePoint(
    stack({ hexId: 'E3613', captorSide: 'commonwealth', status: 'departed' }),
  );
  assert.equal(alreadyDeparted.status, 'departed');
  // An axis stack at a Commonwealth departure hex is NOT removed (28.16: their own departure point).
  const axisStack = removePrisonersAtDeparturePoint(stack({ hexId: 'E3613', captorSide: 'axis' }));
  assert.equal(axisStack.status, 'held');
});

/* ---------------------------------------------------------------- *
 * 28.17 / 28.23 — Guard requirements and escapes                      *
 * ---------------------------------------------------------------- */

test('28.17: one Guard Point per Prisoner Point when moving, one per camp when standing', () => {
  assert.equal(guardPointsRequiredForStack(stack({ prisonerPoints: 3, detentionCampMarker: false }), true), 3);
  assert.equal(guardPointsRequiredForStack(stack({ prisonerPoints: 3, detentionCampMarker: true }), false), 1);
  assert.equal(guardPointsRequiredForStack(stack({ prisonerPoints: 3, detentionCampMarker: false }), false), 0);
});

test('28.23: unguarded excess escapes when moving', () => {
  const result = determineEscapes(stack({ prisonerPoints: 3, guardPoints: 2 }), true, false);
  assert.deepEqual(result, { escapedPoints: 1, remainingPoints: 2, allEscaped: false });
});

test('28.23: all prisoners escape when moving with no guards, or when guards abandon them', () => {
  assert.deepEqual(
    determineEscapes(stack({ prisonerPoints: 3, guardPoints: 0 }), true, false),
    { escapedPoints: 3, remainingPoints: 0, allEscaped: true },
  );
  assert.deepEqual(
    determineEscapes(stack({ prisonerPoints: 3, guardPoints: 3 }), true, true),
    { escapedPoints: 3, remainingPoints: 0, allEscaped: true },
  );
});

test('28.23: standing camp loses all prisoners without its guard; guarded camp holds', () => {
  assert.deepEqual(
    determineEscapes(stack({ prisonerPoints: 5, guardPoints: 1, detentionCampMarker: true }), false, false),
    { escapedPoints: 0, remainingPoints: 5, allEscaped: false },
  );
  assert.deepEqual(
    determineEscapes(stack({ prisonerPoints: 5, guardPoints: 0, detentionCampMarker: true }), false, false),
    { escapedPoints: 5, remainingPoints: 0, allEscaped: true },
  );
  assert.deepEqual(
    determineEscapes(stack({ prisonerPoints: 0, guardPoints: 0, detentionCampMarker: false }), false, true),
    { escapedPoints: 0, remainingPoints: 0, allEscaped: false },
  );
});

/* ---------------------------------------------------------------- *
 * 28.22 — Guard formation                                            *
 * ---------------------------------------------------------------- */

test('28.22: forming a guard subtracts one TOE SP and yields a CPA-10 guard counter', () => {
  const state = makeCnaState(module_, {
    units: { u1: syntheticUnit({ id: 'u1', side: 'axis', hexId: 'H00' }) },
  });
  const result = formGuardPoint(state, 'u1', 'g1', 4);
  assert.equal(result.guard.id, 'g1');
  assert.equal(result.guard.side, 'axis');
  assert.equal(result.guard.sourceUnitId, 'u1');
  assert.equal(result.guard.cpa, 10);
  assert.equal(result.remainingToeStrengthPoints, 3);
});

test('28.22: missing TOE SP / unknown unit fail loudly; fewer than one TOE SP is illegal', () => {
  const state = makeCnaState(module_, {
    units: { u1: syntheticUnit({ id: 'u1' }) },
  });
  assert.throws(
    () => formGuardPoint(state, 'u1', 'g1'),
    (error: unknown) => {
      assert.ok(error instanceof MissingCanonicalDataError);
      assert.equal(error.dataId, 'infantry-toe-strength-points');
      assert.equal(error.requiredBy, 'cna.28.22');
      return true;
    },
  );
  assert.throws(
    () => formGuardPoint(state, 'no-such-unit', 'g1', 2),
    (error: unknown) => error instanceof MissingCanonicalDataError && error.dataId === 'unit',
  );
  assert.throws(() => formGuardPoint(state, 'u1', 'g1', 0), RangeError);
});

test('28.22: an unused guard point returns to its unit of origin, restoring one TOE SP', () => {
  const state = makeCnaState(module_, { units: { u1: syntheticUnit({ id: 'u1' }) } });
  const { guard } = formGuardPoint(state, 'u1', 'g1', 2);
  const returned = returnGuardPointToUnit(guard);
  assert.equal(returned.sourceUnitId, 'u1');
  assert.equal(returned.restoredToeStrengthPoints, 1);
});

/* ---------------------------------------------------------------- *
 * 28.24 — Escapees within 8 CP of a friendly unit; water attrition   *
 * ---------------------------------------------------------------- */

/** Chain map: A0-A1-A2-A3-A4 all clear (2 CP each => 8 CP end to end);
 *  B0-B1(clear)-B2(clear)-B3(rough, 3 CP)-B4(clear) => 9 CP end to end. */
const CHAIN_MAP = makeMap(
  {
    A0: {}, A1: {}, A2: {}, A3: {}, A4: {},
    B0: {}, B1: {}, B2: {}, B3: { baseTerrain: 'rough' }, B4: {},
    X0: {}, // enemy ZOC source adjacent to A2, to prove ZOCs are ignored
  },
  [
    ['A0', 'N', 'A1', 'S'],
    ['A1', 'N', 'A2', 'S'],
    ['A2', 'N', 'A3', 'S'],
    ['A3', 'N', 'A4', 'S'],
    ['B0', 'N', 'B1', 'S'],
    ['B1', 'N', 'B2', 'S'],
    ['B2', 'N', 'B3', 'S'],
    ['B3', 'N', 'B4', 'S'],
    ['X0', 'SW', 'A2', 'NE'],
  ],
);

test('28.24: friendly unit exactly 8 CP away (four clear hexes) is within range; 9 CP is not', () => {
  const atEight = makeCnaState(module_, {
    map: CHAIN_MAP,
    units: {
      friendly: syntheticUnit({ id: 'friendly', side: 'commonwealth', hexId: 'A4' }),
      enemyZoc: syntheticUnit({ id: 'enemyZoc', side: 'axis', hexId: 'X0', combatUnit: true }),
    },
  });
  // Enemy ZOC into A2 and any enemy units are ignored per 28.24 — still exactly 8.
  assert.equal(nearestFriendlyUnitCpDistance(atEight, 'A0', 'commonwealth'), 8);
  assert.equal(nearestFriendlyUnitCpDistance(atEight, 'A0', 'commonwealth', 7), null);

  const atNine = makeCnaState(module_, {
    map: CHAIN_MAP,
    units: { friendly: syntheticUnit({ id: 'friendly', side: 'commonwealth', hexId: 'B4' }) },
  });
  assert.equal(nearestFriendlyUnitCpDistance(atNine, 'B0', 'commonwealth'), null);

  const sameHex = makeCnaState(module_, {
    map: CHAIN_MAP,
    units: { friendly: syntheticUnit({ id: 'friendly', side: 'commonwealth', hexId: 'A0' }) },
  });
  assert.equal(nearestFriendlyUnitCpDistance(sameHex, 'A0', 'commonwealth'), 0);

  const noFriendly = makeCnaState(module_, {
    map: CHAIN_MAP,
    units: { enemy: syntheticUnit({ id: 'enemy', side: 'axis', hexId: 'A4' }) },
  });
  assert.equal(nearestFriendlyUnitCpDistance(noFriendly, 'A0', 'commonwealth'), null);
});

test('28.24: one Operations Stage without water costs 10% of strength, rounded up', () => {
  assert.equal(escapeeStrengthLossWithoutWater(0), 0);
  assert.equal(escapeeStrengthLossWithoutWater(1), 1);
  assert.equal(escapeeStrengthLossWithoutWater(10), 1);
  assert.equal(escapeeStrengthLossWithoutWater(11), 2);
  assert.equal(escapeeStrengthLossWithoutWater(100), 10);
  assert.throws(() => escapeeStrengthLossWithoutWater(-1), RangeError);
});

/* ---------------------------------------------------------------- *
 * 28.25 — Automatic recapture of escapees                           *
 * ---------------------------------------------------------------- */

test('28.25: escapees in a hex entered by an enemy unit alone are recaptured', () => {
  const state = makeCnaState(module_, {
    map: FREE_MAP,
    units: {
      enemy: syntheticUnit({ id: 'enemy', side: 'axis', hexId: 'H02' }),
      captorElsewhere: syntheticUnit({ id: 'captorElsewhere', side: 'commonwealth', hexId: 'H00' }),
    },
  });
  const stacks: PrisonerStack[] = [
    stack({ id: 'p1', status: 'escaped', hexId: 'H02', captorSide: 'commonwealth' }),
    stack({ id: 'p2', status: 'escaped', hexId: 'H03', captorSide: 'commonwealth' }),
    stack({ id: 'p3', status: 'held', hexId: 'H02', captorSide: 'commonwealth' }),
  ];
  const result = recaptureEscapeesAtHex(state, 'H02', stacks);
  assert.equal(result[0]?.status, 'held'); // enemy present, no captor unit at H02 -> recaptured
  assert.equal(result[1]?.status, 'escaped'); // different hex -> untouched
  assert.equal(result[2]?.status, 'held'); // not escaped -> untouched
});

test('28.25: no recapture when a captor-side unit shares the hex (not "just them")', () => {
  const state = makeCnaState(module_, {
    map: FREE_MAP,
    units: {
      enemy: syntheticUnit({ id: 'enemy', side: 'axis', hexId: 'H02' }),
      captor: syntheticUnit({ id: 'captor', side: 'commonwealth', hexId: 'H02' }),
    },
  });
  const result = recaptureEscapeesAtHex(state, 'H02', [
    stack({ id: 'p1', status: 'escaped', hexId: 'H02', captorSide: 'commonwealth' }),
  ]);
  assert.equal(result[0]?.status, 'escaped');
});
