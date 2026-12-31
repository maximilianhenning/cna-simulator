import assert from 'node:assert/strict';
import test from 'node:test';

import type {
  CampaignPosition,
  CNAHexState,
  CNAState,
  CNAUnitState,
  CNAMapState,
  HexDirection,
} from '../../src/index.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import { MissingCanonicalDataError } from '../../src/engine/cna/state.js';
import { makeCnaState } from '../cna-fixtures.js';
import { CAIRO_HEXES, ALEXANDRIA_HEXES } from '../../src/scenario/campaign.js';
import { SEQUENCE_EDITORIAL_RESOLUTIONS } from '../../src/scenario/sequence.js';
import {
  ARMORED_CAR_UPGRADE_EARLIEST_TURN_LABEL,
  ARMORED_CAR_UPGRADE_TANK_TYPES,
  ARRIVING_UNITS_MAY_MOVE_IN_FIRST_STAGE,
  AXIS_INFANTRY_RP_SHIPPING_TONS_DERIVED,
  AXIS_POOL_PLANNING_EXAMPLE_20_63,
  AXIS_RP_PLANNING_LEAD_TURNS,
  AXIS_RP_SHIPPING_EXAMPLE_20_62,
  BENGHAZI_DIVERSION_MAX_TRUCK_POINTS,
  BENGHAZI_HEX,
  CW_INFANTRY_UPGRADE_20_77,
  CW_PRODUCTION_ARRIVAL_HEXES,
  CW_PRODUCTION_PLANNING_EXAMPLE_20_72,
  CW_PRODUCTION_PLANNING_LEAD_MONTHS,
  CW_RECCE_INFANTRY_DIVISION_EXCEPTION_EXAMPLES_20_51,
  MERSA_MATRUH_HEX,
  NAVAL_CONVOY_SCHEDULE_PHASE_ID,
  REINFORCEMENT_ARRIVAL_PHASE_ID,
  REINFORCEMENT_DEBARK_CP_COST,
  REINFORCEMENT_FIRST_HEX_CP_COST,
  REINFORCEMENT_TRACK_EXAMPLE_20_11,
  REINFORCEMENTS_RULE_IDS,
  REINFORCEMENTS_SOURCES,
  RP_ARRIVAL_PHASE_ID,
  RP_BATTALION_EQUIVALENT,
  RP_CLASSES,
  RP_CPA_EXCEEDED_COHESION_LEVEL,
  RP_TRAINING_OPSTAGES,
  RP_UNABSORBED_BASIC_MORALE,
  SPECIAL_ALEXANDRIA_ARRIVALS_20_14,
  TRUCK_CONVOY_MOVEMENT_PHASE_ID,
  UPGRADED_ANTI_ARMOR_RATING,
  UPGRADED_OFFENSIVE_CA_RATING,
  UPGRADABLE_RECCE_ID_CODES,
  WITHDRAWAL_TOE_THRESHOLD,
  absorbedRpAcquires,
  canAbsorbRps,
  canAssignRpToUnit,
  commonwealthLandCombatUnitWestOfMersaMatruh,
  defaultArrivalHexes,
  hasPlaceForRps,
  isCommonwealthRecceExcepted,
  isUpgradableArmoredRecceIdCode,
  isWestOfOrAtMersaMatruh,
  isWithdrawalDestinationHex,
  positionAtOrPast,
  reinforcementArrivalCosts,
  rpCombatUseAllowed,
  rpCpaExceeded,
  rpMayVoluntarilyEnterHex,
  rpTrainingOpStages,
  rpsMoveOnlyInTruckConvoyPhase,
  selectMandatoryWithdrawalUnit,
  splitReplacementPointsEvenly,
  toeRatioAtLeastThreshold,
  validateBenghaziDiversion,
  withdrawalStatusAt,
  parseHexColumnRow,
} from '../../src/index.js';
import {
  REINFORCEMENTS_RULE_IDS as LEAF_RULE_IDS,
  validateBenghaziDiversion as leafValidate,
} from '../../src/engine/cna/reinforcements.js';

/**
 * Synthetic fixtures for S1 rule area 20.0 (Reinforcements / Replacement Points /
 * Withdrawals), S1 PDF pages 31–32 (visually verified) plus the S4 PDF page 2
 * "20.72 correction". Maps, units, and positions are synthetic; printed golden
 * examples (20.11, 20.62, 20.63, 20.72) and numeric rule values (CP costs 0,
 * 75% TOE threshold, training OpStages, planning leads) are canonical.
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

/** Map with B0102 -N- B0201 so a combat unit at B0201 exerts ZOC into B0102. */
const ZOC_MAP = makeMap(
  { A4827: {}, B0101: {}, B0102: {}, B0201: {}, C0101: {}, D3714: {}, E0101: {} },
  [['B0102', 'N', 'B0201', 'S']],
);

function stateWith(units: Record<string, CNAUnitState>, map: CNAMapState = ZOC_MAP): CNAState {
  return makeCnaState(module_, { units, map });
}

test('rule ids and sources are attributed to S1 PDF 31–32 and S4 PDF 2', () => {
  assert.equal(REINFORCEMENTS_RULE_IDS.general, 'cna.20.0');
  assert.equal(REINFORCEMENTS_RULE_IDS.benghaziDiversion, 'cna.20.15');
  assert.equal(REINFORCEMENTS_RULE_IDS.withdrawalDeadline, 'cna.20.83');
  assert.deepEqual(LEAF_RULE_IDS, REINFORCEMENTS_RULE_IDS);
  assert.ok(REINFORCEMENTS_SOURCES.some((s) => s.sourceId === 'S1' && s.pdfPage === 31));
  assert.ok(REINFORCEMENTS_SOURCES.some((s) => s.sourceId === 'S1' && s.pdfPage === 32));
  assert.ok(REINFORCEMENTS_SOURCES.some((s) => s.sourceId === 'S4' && s.pdfPage === 2 && s.reference.includes('20.72')));
});

test('20.11 golden: September 3/2 OpStage CW reinforcement-track arrivals', () => {
  assert.equal(REINFORCEMENT_TRACK_EXAMPLE_20_11.opStageLabel, 'September 3/2 OpStage');
  assert.deepEqual(REINFORCEMENT_TRACK_EXAMPLE_20_11.commonwealthArrivals, [
    '6th New Zealand Brigade (+3 battalions)',
    '6th NZ Field Artillery Regiment',
  ]);
});

test('20.12 golden: reinforcements arrive in Naval Convoy Arrival Phase, debark and first hex cost 0 CP, may move in first OpStage', () => {
  assert.equal(REINFORCEMENT_ARRIVAL_PHASE_ID, 'naval-convoy-arrival');
  assert.equal(REINFORCEMENT_DEBARK_CP_COST, 0);
  assert.equal(REINFORCEMENT_FIRST_HEX_CP_COST, 0);
  assert.deepEqual(reinforcementArrivalCosts(), { debarkCp: 0, firstHexCp: 0 });
  assert.equal(ARRIVING_UNITS_MAY_MOVE_IN_FIRST_STAGE, true);
});

test('20.14: default arrival hexes — CW Cairo, special arrivals Alexandria, Axis Tripoli (off-map null)', () => {
  assert.deepEqual(defaultArrivalHexes('commonwealth'), CAIRO_HEXES);
  assert.deepEqual(defaultArrivalHexes('commonwealth', { specialAlexandriaArrival: true }), ALEXANDRIA_HEXES);
  assert.equal(defaultArrivalHexes('axis'), null);
  assert.match(SPECIAL_ALEXANDRIA_ARRIVALS_20_14.layforceCommando, /Layforce Commando \(GT19\)/);
  assert.match(SPECIAL_ALEXANDRIA_ARRIVALS_20_14.tigerConvoyTankRps, /Tiger Convoy \(GT32\)/);
});

test('20.14/20.76/20.83/20.84: Cairo and Alexandria are withdrawal destination hexes; Benghazi is not', () => {
  for (const h of [...CAIRO_HEXES, ...ALEXANDRIA_HEXES]) assert.ok(isWithdrawalDestinationHex(h), h);
  assert.equal(isWithdrawalDestinationHex(BENGHAZI_HEX), false);
  assert.equal(isWithdrawalDestinationHex('B0101'), false);
  assert.deepEqual(CW_PRODUCTION_ARRIVAL_HEXES, [...CAIRO_HEXES, ...ALEXANDRIA_HEXES]);
});

test('20.15: hex column/row parsing and west-of-Mersa-Matruh (D3714 inclusive)', () => {
  assert.deepEqual(parseHexColumnRow('D3714'), { column: 'D', row: 3714 });
  assert.equal(MERSA_MATRUH_HEX, 'D3714');
  assert.equal(BENGHAZI_HEX, 'A4827'); // SI-001 resolution
  assert.ok(isWestOfOrAtMersaMatruh('D3714')); // inclusive
  assert.ok(isWestOfOrAtMersaMatruh('D3713'));
  assert.ok(isWestOfOrAtMersaMatruh('C9999'));
  assert.ok(isWestOfOrAtMersaMatruh('A0101'));
  assert.equal(isWestOfOrAtMersaMatruh('D3715'), false);
  assert.equal(isWestOfOrAtMersaMatruh('E0101'), false);
  assert.throws(() => parseHexColumnRow('not-a-hex'), RangeError);
});

test('20.15: no CW land combat unit west of Mersa Matruh → diversion precondition holds', () => {
  const cwEast = syntheticUnit({ id: 'cw-east', side: 'commonwealth', hexId: 'E0101', combatUnit: true });
  const cwNonCombat = syntheticUnit({ id: 'cw-noncombat', side: 'commonwealth', hexId: 'C0101', combatUnit: false });
  const state = stateWith({ 'cw-east': cwEast, 'cw-noncombat': cwNonCombat });
  assert.equal(commonwealthLandCombatUnitWestOfMersaMatruh(state), false);
});

test('20.15: CW land combat unit west of (or at) Mersa Matruh blocks diversion', () => {
  const at = syntheticUnit({ id: 'cw-at', side: 'commonwealth', hexId: 'D3714', combatUnit: true });
  assert.equal(commonwealthLandCombatUnitWestOfMersaMatruh(stateWith({ 'cw-at': at })), true);
  const west = syntheticUnit({ id: 'cw-west', side: 'commonwealth', hexId: 'C0101', combatUnit: true });
  assert.equal(commonwealthLandCombatUnitWestOfMersaMatruh(stateWith({ 'cw-west': west })), true);
});

test('20.15: loud on unresolved combatUnit flag (never guess)', () => {
  const u = syntheticUnit({ id: 'cw-null', side: 'commonwealth', hexId: 'C0101', combatUnit: null });
  assert.throws(() => commonwealthLandCombatUnitWestOfMersaMatruh(stateWith({ 'cw-null': u })), MissingCanonicalDataError);
});

test('20.15: validateBenghaziDiversion positive — 1 battalion + 10 trucks, stacking and Level 4 efficiency ok', () => {
  const state = stateWith({}); // no CW units west of Mersa Matruh
  const result = validateBenghaziDiversion(
    state,
    { battalionEquivalentCombatUnits: 1, companyEquivalentCombatUnits: 0, truckOrMotorizationPoints: 10, additionalStackingPoints: 4 },
    4,
    10,
  );
  assert.deepEqual(result, { allowed: true, reasons: [] });
  assert.equal(leafValidate, validateBenghaziDiversion);
});

test('20.15: diversion composition — two company-equivalents allowed, 2 battalions + 3 companies not', () => {
  const state = stateWith({});
  const twoCompanies = validateBenghaziDiversion(
    state,
    { battalionEquivalentCombatUnits: 0, companyEquivalentCombatUnits: 2, truckOrMotorizationPoints: 0, additionalStackingPoints: 0 },
    3,
    10,
  );
  assert.equal(twoCompanies.allowed, true);
  const tooBig = validateBenghaziDiversion(
    state,
    { battalionEquivalentCombatUnits: 2, companyEquivalentCombatUnits: 3, truckOrMotorizationPoints: 0, additionalStackingPoints: 0 },
    3,
    10,
  );
  assert.equal(tooBig.allowed, false);
  assert.ok(tooBig.reasons.includes('composition-exceeds-one-battalion-or-two-company-equivalents'));
});

test('20.15: truck points cap is exactly 10; 11 rejected', () => {
  assert.equal(BENGHAZI_DIVERSION_MAX_TRUCK_POINTS, 10);
  const state = stateWith({});
  const ten = validateBenghaziDiversion(
    state,
    { battalionEquivalentCombatUnits: 1, companyEquivalentCombatUnits: 0, truckOrMotorizationPoints: 10, additionalStackingPoints: 0 },
    3,
    10,
  );
  assert.equal(ten.allowed, true);
  const eleven = validateBenghaziDiversion(
    state,
    { battalionEquivalentCombatUnits: 1, companyEquivalentCombatUnits: 0, truckOrMotorizationPoints: 11, additionalStackingPoints: 0 },
    3,
    10,
  );
  assert.equal(eleven.allowed, false);
  assert.ok(eleven.reasons.includes('truck-points-exceed-10'));
});

test('20.15: stacking limit and efficiency level enforced; null canonical data is loud', () => {
  const state = stateWith({
    occupant: syntheticUnit({ id: 'occupant', side: 'axis', hexId: BENGHAZI_HEX, stackingPoints: 8 }),
  });
  const stackingBlocked = validateBenghaziDiversion(
    state,
    { battalionEquivalentCombatUnits: 1, companyEquivalentCombatUnits: 0, truckOrMotorizationPoints: 0, additionalStackingPoints: 3 },
    3,
    10,
  );
  assert.equal(stackingBlocked.allowed, false);
  assert.ok(stackingBlocked.reasons.includes('exceeds-benghazi-stacking-limit'));
  const efficiencyBlocked = validateBenghaziDiversion(
    stateWith({}),
    { battalionEquivalentCombatUnits: 1, companyEquivalentCombatUnits: 0, truckOrMotorizationPoints: 0, additionalStackingPoints: 0 },
    2, // worse than Level 3
    10,
  );
  assert.equal(efficiencyBlocked.allowed, false);
  assert.ok(efficiencyBlocked.reasons.includes('benghazi-efficiency-worse-than-level-3'));
  const base = { battalionEquivalentCombatUnits: 1, companyEquivalentCombatUnits: 0, truckOrMotorizationPoints: 0, additionalStackingPoints: 0 };
  assert.throws(() => validateBenghaziDiversion(stateWith({}), base, 3, null), MissingCanonicalDataError);
  assert.throws(() => validateBenghaziDiversion(stateWith({}), base, null, 10), MissingCanonicalDataError);
});

test('20.15: CW land combat unit west of Mersa Matruh blocks the diversion', () => {
  const cwWest = syntheticUnit({ id: 'cw-west', side: 'commonwealth', hexId: 'C0101', combatUnit: true });
  const result = validateBenghaziDiversion(
    stateWith({ 'cw-west': cwWest }),
    { battalionEquivalentCombatUnits: 1, companyEquivalentCombatUnits: 0, truckOrMotorizationPoints: 0, additionalStackingPoints: 0 },
    4,
    10,
  );
  assert.equal(result.allowed, false);
  assert.ok(result.reasons.includes('commonwealth-land-combat-unit-west-of-mersa-matruh'));
});

test('20.2/20.21: RP classes and arrival phase', () => {
  assert.deepEqual([...RP_CLASSES], ['infantry', 'gun', 'tank', 'recce']);
  assert.equal(RP_ARRIVAL_PHASE_ID, 'naval-convoy-arrival');
});

test('20.43/20.45 golden: training OpStages per class and 5 RPs = 1 battalion', () => {
  assert.deepEqual({ ...RP_TRAINING_OPSTAGES }, { gun: 1, infantry: 3, tank: 6, recce: 6 });
  assert.equal(rpTrainingOpStages('gun'), 1);
  assert.equal(rpTrainingOpStages('infantry'), 3);
  assert.equal(rpTrainingOpStages('tank'), 6);
  assert.equal(rpTrainingOpStages('recce'), 6);
  assert.equal(RP_BATTALION_EQUIVALENT, 5);
  assert.throws(() => rpTrainingOpStages('bogus' as never), RangeError);
});

test('20.41: RP assignment requires both units active in the same hex', () => {
  const rp = syntheticUnit({ id: 'rp', hexId: 'C0101' });
  const receiver = syntheticUnit({ id: 'recv', hexId: 'C0101' });
  const state = stateWith({ rp, recv: receiver });
  assert.deepEqual(canAssignRpToUnit(state, 'rp', 'recv'), { ok: true, reason: null });
  const far = stateWith({ rp, recv: syntheticUnit({ id: 'recv', hexId: 'E0101' }) });
  assert.deepEqual(canAssignRpToUnit(far, 'rp', 'recv'), { ok: false, reason: 'not-same-hex' });
  const gone = stateWith({ rp });
  assert.deepEqual(canAssignRpToUnit(gone, 'rp', 'recv'), { ok: false, reason: 'receiver-not-present' });
  const dead = stateWith({ rp, recv: syntheticUnit({ id: 'recv', hexId: 'C0101', status: 'destroyed' }) });
  assert.deepEqual(canAssignRpToUnit(dead, 'rp', 'recv'), { ok: false, reason: 'receiver-not-active' });
  const offMap = stateWith({ rp: syntheticUnit({ id: 'rp', hexId: null }), recv: receiver });
  assert.deepEqual(canAssignRpToUnit(offMap, 'rp', 'recv'), { ok: false, reason: 'not-on-map' });
});

test('20.42(a): RP may not voluntarily enter enemy ZOC unless a friendly unit occupies the hex', () => {
  const rp = syntheticUnit({ id: 'rp', side: 'axis', hexId: 'B0101' });
  // Enemy combat unit at B0201 is adjacent to B0102, so B0102 is in the CW
  // enemy's ZOC (ZOC projects into adjacent hexes).
  // stackingPoints 2 → above battalion-equivalent, so it exerts ZOC (10.11).
  const enemy = syntheticUnit({ id: 'enemy', side: 'commonwealth', hexId: 'B0201', combatUnit: true, stackingPoints: 2 });
  assert.equal(rpMayVoluntarilyEnterHex(stateWith({ rp, enemy }), rp, 'B0102'), false);
  // A friendly unit in the enemy-controlled hex makes entry legal (20.42a).
  const friend = syntheticUnit({ id: 'friend', side: 'axis', hexId: 'B0102', combatUnit: true });
  assert.equal(rpMayVoluntarilyEnterHex(stateWith({ rp, enemy, friend }), rp, 'B0102'), true);
  // A hex not in enemy ZOC is always fine.
  assert.equal(rpMayVoluntarilyEnterHex(stateWith({ rp, enemy }), rp, 'E0101'), true);
});

test('20.42(b)/(c)/(d): combat use, morale, CPA', () => {
  assert.equal(rpCombatUseAllowed('close-assault-defense'), true);
  assert.equal(rpCombatUseAllowed('offensive'), false);
  assert.equal(rpCombatUseAllowed('barrage'), false);
  assert.equal(rpCombatUseAllowed('other'), false);
  assert.equal(RP_UNABSORBED_BASIC_MORALE, -3);
  assert.equal(RP_CPA_EXCEEDED_COHESION_LEVEL, -26);
  assert.equal(rpCpaExceeded(8, 9), true);
  assert.equal(rpCpaExceeded(8, 8), false); // boundary: equal is not exceeded
  assert.equal(rpCpaExceeded(8, 0), false);
});

test('20.46/20.49/20.65: RP truck-convoy movement, absorption only in Reorganization, TOE space', () => {
  assert.equal(TRUCK_CONVOY_MOVEMENT_PHASE_ID, 'truck-convoy-movement');
  assert.equal(rpsMoveOnlyInTruckConvoyPhase('truck-convoy-movement'), true);
  assert.equal(rpsMoveOnlyInTruckConvoyPhase('naval-convoy-arrival'), false);
  assert.equal(canAbsorbRps('reorganization'), true);
  assert.equal(canAbsorbRps('naval-convoy-arrival'), false);
  const unit = syntheticUnit({ id: 'u', capability: { cpa: 8, expendedCp: 0, cohesionLevel: 12 } });
  assert.deepEqual(absorbedRpAcquires(unit), { cohesionLevel: 12 });
  assert.equal(hasPlaceForRps(5, 5), true); // boundary
  assert.equal(hasPlaceForRps(6, 5), false);
  assert.throws(() => hasPlaceForRps(1, null), MissingCanonicalDataError);
});

test('20.51–20.55 golden: upgradable ID codes, tank types, ratings, earliest turn, CW exception examples', () => {
  assert.ok(isUpgradableArmoredRecceIdCode('italian', 'ww'));
  assert.ok(isUpgradableArmoredRecceIdCode('german', 'gg'));
  assert.ok(isUpgradableArmoredRecceIdCode('commonwealth', 'hh'));
  assert.ok(isUpgradableArmoredRecceIdCode('commonwealth', 'tt'));
  assert.ok(isUpgradableArmoredRecceIdCode('commonwealth', 'WW'.toLowerCase()) === false); // WW is Italian-only
  assert.equal(isUpgradableArmoredRecceIdCode('commonwealth', 'uu'), false);
  assert.equal(isUpgradableArmoredRecceIdCode('italian', 'gg'), false);
  assert.equal(UPGRADABLE_RECCE_ID_CODES.commonwealth.length, 13); // hh..tt inclusive = 13 codes
  assert.deepEqual([...ARMORED_CAR_UPGRADE_TANK_TYPES.commonwealth], ['Stuart']);
  assert.deepEqual([...ARMORED_CAR_UPGRADE_TANK_TYPES.german], ['Pz II']);
  assert.deepEqual([...ARMORED_CAR_UPGRADE_TANK_TYPES.italian], ['M/11', 'L6/40']);
  assert.equal(UPGRADED_ANTI_ARMOR_RATING, 1);
  assert.equal(UPGRADED_OFFENSIVE_CA_RATING, 3);
  assert.equal(ARMORED_CAR_UPGRADE_EARLIEST_TURN_LABEL, '1/39');
  assert.equal(CW_RECCE_INFANTRY_DIVISION_EXCEPTION_EXAMPLES_20_51.length, 2);
  for (const ex of CW_RECCE_INFANTRY_DIVISION_EXCEPTION_EXAMPLES_20_51) {
    assert.equal(ex.assignedToInfantryDivision, true);
    assert.equal(ex.upgradable, false);
  }
  assert.equal(isCommonwealthRecceExcepted(true), true);
  assert.equal(isCommonwealthRecceExcepted(false), false);
  assert.throws(() => isCommonwealthRecceExcepted(null), MissingCanonicalDataError);
});

test('20.62/20.63 golden: Axis pool shipping example (10 Italian Infantry RPs = 350 tons) and two-turn planning lead', () => {
  assert.equal(AXIS_RP_PLANNING_LEAD_TURNS, 2);
  assert.deepEqual({ ...AXIS_RP_SHIPPING_EXAMPLE_20_62 }, { italianInfantryRps: 10, tons: 350 });
  assert.equal(AXIS_INFANTRY_RP_SHIPPING_TONS_DERIVED * AXIS_RP_SHIPPING_EXAMPLE_20_62.italianInfantryRps, AXIS_RP_SHIPPING_EXAMPLE_20_62.tons);
  assert.equal(AXIS_INFANTRY_RP_SHIPPING_TONS_DERIVED, 35);
  assert.match(AXIS_POOL_PLANNING_EXAMPLE_20_63.plannedIn, /1\/III Game-Turn of June, 1941/);
  assert.match(AXIS_POOL_PLANNING_EXAMPLE_20_63.mayArriveIn, /July, 1941/);
});

test('20.72/20.74/20.76/20.77 golden: one-month CW production lead (S4 correction), even split, arrival hexes, infantry upgrade', () => {
  assert.equal(NAVAL_CONVOY_SCHEDULE_PHASE_ID, 'naval-convoy-schedule');
  assert.equal(CW_PRODUCTION_PLANNING_LEAD_MONTHS, 1);
  assert.equal(CW_PRODUCTION_PLANNING_LEAD_MONTHS, SEQUENCE_EDITORIAL_RESOLUTIONS.commonwealthProductionPlanningLeadMonths.months);
  assert.equal(CW_PRODUCTION_PLANNING_EXAMPLE_20_72.requiredFor, 'August, 1942');
  assert.match(CW_PRODUCTION_PLANNING_EXAMPLE_20_72.plannedIn, /first Naval Convoy Schedule Phase of July, 1942/);
  assert.deepEqual(splitReplacementPointsEvenly(20, 2), [10, 10]); // printed 20.74 shape
  assert.deepEqual(splitReplacementPointsEvenly(10, 3), [4, 3, 3]);
  assert.deepEqual(splitReplacementPointsEvenly(0, 3), [0, 0, 0]);
  assert.deepEqual(splitReplacementPointsEvenly(7, 1), [7]);
  assert.deepEqual(splitReplacementPointsEvenly(5, 5), [1, 1, 1, 1, 1]);
  assert.throws(() => splitReplacementPointsEvenly(5, 0), RangeError);
  assert.throws(() => splitReplacementPointsEvenly(-1, 2), RangeError);
  assert.throws(() => splitReplacementPointsEvenly(1.5, 2), RangeError);
  assert.deepEqual(CW_INFANTRY_UPGRADE_20_77, {
    irpsPerToeStrengthPoint: 1,
    allToePointsAtSameTime: true,
    closeAssaultBefore: '1/2',
    closeAssaultAfter: '2/2',
    doesNotIncreaseToeStrength: true,
    earliestTurnLabel: 'July 1/1, 1942',
    irpsPerToePointAfterUpgrade: 1,
    trainingNotRequired: true,
  });
});

test('20.82/20.85: 75% TOE threshold, boundary at exactly 0.75', () => {
  assert.equal(WITHDRAWAL_TOE_THRESHOLD, 0.75);
  assert.equal(toeRatioAtLeastThreshold(75, 100), true);
  assert.equal(toeRatioAtLeastThreshold(74, 100), false);
  assert.equal(toeRatioAtLeastThreshold(3, 4), true); // exactly 0.75
  assert.throws(() => toeRatioAtLeastThreshold(1, 0), RangeError);
});

test('20.82: mandatory withdrawal by type — prefer >=75% TOE, else highest TOE level', () => {
  const preferred = selectMandatoryWithdrawalUnit([
    { unitId: 'a', toeStrength: 60, maxToeStrength: 100 }, // 0.60
    { unitId: 'b', toeStrength: 80, maxToeStrength: 100 }, // 0.80 → eligible
    { unitId: 'c', toeStrength: 76, maxToeStrength: 100 }, // 0.76 → eligible
  ]);
  assert.deepEqual(preferred, { kind: 'at-least-75-percent', unitIds: ['b', 'c'] });
  const fallback = selectMandatoryWithdrawalUnit([
    { unitId: 'a', toeStrength: 60, maxToeStrength: 100 }, // 0.60
    { unitId: 'b', toeStrength: 70, maxToeStrength: 100 }, // 0.70 → highest
    { unitId: 'c', toeStrength: 40, maxToeStrength: 100 }, // 0.40
  ]);
  assert.deepEqual(fallback, { kind: 'highest-toe-level', unitIds: ['b'] });
  const tie = selectMandatoryWithdrawalUnit([
    { unitId: 'a', toeStrength: 50, maxToeStrength: 100 },
    { unitId: 'b', toeStrength: 50, maxToeStrength: 100 },
  ]);
  assert.deepEqual(tie, { kind: 'highest-toe-level', unitIds: ['a', 'b'] });
  assert.throws(() => selectMandatoryWithdrawalUnit([]), RangeError);
  assert.throws(
    () => selectMandatoryWithdrawalUnit([{ unitId: 'a', toeStrength: 1, maxToeStrength: 0 }]),
    RangeError,
  );
});

const pos = (turn: number, operationStage: number): CampaignPosition => ({
  turn,
  operationStage: operationStage as CampaignPosition['operationStage'],
});

test('20.83/20.84: withdrawal status — arrived at Cairo/Alexandria, pending before deadline, eliminated at/past deadline', () => {
  const deadline = pos(10, 2);
  const atCairo = syntheticUnit({ id: 'w', hexId: CAIRO_HEXES[0] });
  assert.equal(withdrawalStatusAt(stateWith({ w: atCairo }), 'w', deadline, pos(1, 1)), 'arrived');
  const atAlex = syntheticUnit({ id: 'w', hexId: ALEXANDRIA_HEXES[0] });
  assert.equal(withdrawalStatusAt(stateWith({ w: atAlex }), 'w', deadline, pos(1, 1)), 'arrived');
  const inField = syntheticUnit({ id: 'w', hexId: 'B0101' });
  assert.equal(withdrawalStatusAt(stateWith({ w: inField }), 'w', deadline, pos(9, 3)), 'pending');
  assert.equal(withdrawalStatusAt(stateWith({ w: inField }), 'w', deadline, deadline), 'eliminated'); // boundary: at deadline
  assert.equal(withdrawalStatusAt(stateWith({ w: inField }), 'w', deadline, pos(11, 1)), 'eliminated');
  // Arrived beats deadline even if the deadline already passed (20.84 removal from play).
  assert.equal(withdrawalStatusAt(stateWith({ w: atCairo }), 'w', deadline, pos(12, 1)), 'arrived');
  assert.throws(() => withdrawalStatusAt(stateWith({}), 'missing', deadline, deadline), MissingCanonicalDataError);
});

test('positionAtOrPast: turn dominates, then operation stage', () => {
  assert.equal(positionAtOrPast(pos(2, 1), pos(1, 3)), true);
  assert.equal(positionAtOrPast(pos(1, 3), pos(2, 1)), false);
  assert.equal(positionAtOrPast(pos(2, 1), pos(2, 1)), true);
  assert.equal(positionAtOrPast(pos(2, 2), pos(2, 1)), true);
  assert.equal(positionAtOrPast(pos(2, 1), pos(2, 2)), false);
});
