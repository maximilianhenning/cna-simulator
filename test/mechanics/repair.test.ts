import assert from 'node:assert/strict';
import test from 'node:test';

import type {
  CNAHexState,
  CNAMapState,
  CNARepairState,
  CNARepairVehicleMarker,
  CNARepairVehicleNationality,
  CNAState,
  CNATankDeliverySquadronState,
  CNAUnitState,
  HexDirection,
  Weather,
  WeatherDetermination,
} from '../../src/index.js';
import {
  ALEXANDRIA_HEXES,
  CAIRO_HEXES,
  REPAIR_PHASE_ID,
  TOWING_SEGMENT_ID,
  MAINTENANCE_SEGMENT_ID,
  REPAIR_RULE_IDS,
  REPAIR_SOURCES,
  VEHICLE_TOWING_CP_PER_REPAIR_PHASE,
  TDS_TOWING_CP_PER_REPAIR_PHASE,
  canUndertakeRepairs,
  controlsRepairVehicle,
  TOBRUK_HEXES,
  MAJOR_FACILITY_ALWAYS_HEXES,
  MAJOR_CITY_HEXES,
  repairFacilityAt,
  isMajorCityHex,
  tobrukFacilityAvailableTo,
  effectiveMajorFacilityAt,
  hexWeatherAt,
  foulWeatherBlocksRepair,
  repairProhibitions,
  friendlyUnitPresentInHex,
  fieldRepairProhibitions,
  facilityRepairProhibitions,
  repairGroupKey,
  repairTypeGroupKey,
  validateRepairDie,
  FIELD_TRUCK_REPAIR_SUPPLY_COST,
  fieldTruckRepairOptions,
  FIELD_RECCE_ARMORED_CAR_SUPPLY_COST,
  fieldRecceArmoredCarRepairPoints,
  applyRepairPercentage,
  fieldTankRepairFuelRequired,
  fieldTankRepairAttempts,
  facilityRepairSupplyRequired,
  facilityRepairAttempts,
  destroyedTankRepairSupplyRequired,
  facilityRepairDierollModifier,
  REPAIRED_VEHICLES_SKIP_TRAINING,
  repairedVehicleReturnClass,
  brokenDownVehicleRepairTableResult,
  destroyedTankRepairTableResult,
  TDS_COUNT_COMMONWEALTH,
  GERMAN_MOBILE_TANK_REPAIR_SQUAD_COUNT,
  TDS_CPA,
  TDS_STACKING_POINTS,
  TDS_MAX_RESERVE_TANK_TOE_POINTS,
  TDS_MAX_TOWED_TANK_TOES,
  TDS_ELIMINATION_RETURN_GAME_TURNS,
  TDS_FIELD_REPAIR_DIEROLL_MODIFIER,
  TDS_DESTROYED_COMMONWEALTH_TANK_REPAIR_DIE,
  tdsEliminationReturnTurn,
  tdsRepairsNationality,
  tdsMayAttemptRepairs,
  validateCNAState,
} from '../../src/index.js';
import {
  REPAIR_RULE_IDS as LEAF_RULE_IDS,
  REPAIR_SOURCES as LEAF_SOURCES,
} from '../../src/engine/cna/repair.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import { MissingCanonicalDataError } from '../../src/engine/cna/state.js';
import { cursorAt, makeCnaState, makeWeatherDetermination } from '../cna-fixtures.js';

/**
 * Synthetic fixtures for S1 rule area 22.0 (Repair), S1 PDF pages 34–35
 * (visually verified against the page images). Maps, units, and markers are
 * synthetic; the printed rule values exercised here (22.23 truck results,
 * 22.24 recce result, 22.34a fortification modifiers, 22.35/22.42 supply
 * costs, 22.6/22.7 squadron constants, 21.63/22.65 towing CP costs) are
 * canonical. Repair tables 22.8/22.44 live in Charts and Tables and are
 * deferred to track/data — the leaf fails loudly on them.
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
 * Map with adjacency links so combat units at B0201 / C4908 / E3714 exert
 * ZOC into B0102 / C4807 / E3613 respectively.
 */
const MAP = makeMap(
  { A0101: {}, B0102: {}, B0201: {}, C0101: {}, C4807: {}, C4908: {}, E3613: {}, E3714: {} },
  [
    ['B0102', 'N', 'B0201', 'S'],
    ['C4807', 'NE', 'C4908', 'SW'],
    ['E3613', 'NE', 'E3714', 'SW'],
  ],
);

/** Commonwealth combat unit that exerts ZOC into the linked hex (10.11/10.15). */
function cwZocer(id: string, hexId: string): CNAUnitState {
  return syntheticUnit({ id, side: 'commonwealth', hexId, stackingPoints: 2, combatUnit: true });
}

function marker(overrides: Partial<CNARepairVehicleMarker> = {}): CNARepairVehicleMarker {
  return {
    id: 'v1',
    hexId: 'C0101',
    controlledBy: 'axis',
    nationality: 'german',
    vehicleClass: 'truck-light',
    typeLabel: null,
    toeStrengthPoints: 1,
    destroyed: false,
    towedThisRepairPhase: false,
    towedThisOperationsStage: false,
    ...overrides,
  };
}

function tds(overrides: Partial<CNATankDeliverySquadronState> = {}): CNATankDeliverySquadronState {
  return {
    kind: 'desert-tank-delivery',
    reserveTankToePoints: 0,
    towedTankToes: 0,
    towedThisTurn: false,
    exceededCpa: false,
    eliminatedAtTurn: null,
    ...overrides,
  };
}

/** State positioned in the Repair Phase of the first Operations Stage (player A = Axis). */
function repairState(overrides: Partial<CNAState> = {}): CNAState {
  // Cursor childIndex is 0-based over the stage's children; 'repair' is the 11th child.
  return makeCnaState(module_, {
    cursor: cursorAt('first-operations-stage', 10),
    map: MAP,
    repair: { vehicles: {}, temporaryFacilityHexIds: [], majorCityFortificationReductions: {} },
    ...overrides,
  });
}

function stateWithRepairVehicle(
  vehicle: CNARepairVehicleMarker,
  overrides: Partial<CNAState> = {},
): CNAState {
  return repairState({
    repair: {
      vehicles: { [vehicle.id]: vehicle },
      temporaryFacilityHexIds: [],
      majorCityFortificationReductions: {},
    },
    ...overrides,
  });
}

test('rule ids and sources are attributed to S1 PDF 34–35; leaf exports match index exports', () => {
  assert.equal(REPAIR_RULE_IDS.general, 'cna.22.0');
  assert.equal(REPAIR_RULE_IDS.controlRequirement, 'cna.22.11');
  assert.equal(REPAIR_RULE_IDS.repairPhaseOnlyPhasingPlayer, 'cna.22.12');
  assert.equal(REPAIR_RULE_IDS.repairProhibitions, 'cna.22.13');
  assert.equal(REPAIR_RULE_IDS.repairGroups, 'cna.22.14');
  assert.equal(REPAIR_RULE_IDS.fieldTruckRepairs, 'cna.22.23');
  assert.equal(REPAIR_RULE_IDS.facilityDierollModifier, 'cna.22.34');
  assert.equal(REPAIR_RULE_IDS.destroyedTankPrePay, 'cna.22.42');
  assert.equal(REPAIR_RULE_IDS.destroyedTankTable, 'cna.22.44');
  assert.equal(REPAIR_RULE_IDS.tdsCount, 'cna.22.61');
  assert.equal(REPAIR_RULE_IDS.germanMobileTankRepairSquad, 'cna.22.7');
  assert.equal(REPAIR_RULE_IDS.brokenDownVehicleRepairTable, 'cna.22.8');
  assert.equal(REPAIR_RULE_IDS.towingMovement, 'cna.21.63');
  assert.deepEqual(LEAF_RULE_IDS, REPAIR_RULE_IDS);
  assert.deepEqual(LEAF_SOURCES, REPAIR_SOURCES);
  assert.ok(REPAIR_SOURCES.some((s) => s.sourceId === 'S1' && s.pdfPage === 34));
  assert.ok(REPAIR_SOURCES.some((s) => s.sourceId === 'S1' && s.pdfPage === 35));
});

test('sequence constants name the Repair Phase and its Towing/Maintenance segments (sequence.ts)', () => {
  assert.equal(REPAIR_PHASE_ID, 'repair');
  assert.equal(TOWING_SEGMENT_ID, 'towing');
  assert.equal(MAINTENANCE_SEGMENT_ID, 'maintenance');
  const state = repairState();
  // The phase cursor resolves to the deepest leaf: the Repair Phase's first
  // segment, Towing (33.0 L.1); 'repair' is the parent phase node (33.0 L).
  assert.equal(state.phase, TOWING_SEGMENT_ID);
  assert.equal(state.activePlayer, 'axis'); // player A defaults to Axis
  assert.equal(canUndertakeRepairs(state, 'axis'), true);
});

test('22.12: only the Phasing Player may repair, and only in the Repair Phase', () => {
  const state = repairState();
  assert.equal(canUndertakeRepairs(state, 'axis'), true);
  assert.equal(canUndertakeRepairs(state, 'commonwealth'), false);
  const notRepairPhase = makeCnaState(module_, { map: MAP });
  assert.equal(notRepairPhase.phase, 'initiative-determination');
  assert.equal(canUndertakeRepairs(notRepairPhase, 'axis'), false);
  assert.equal(canUndertakeRepairs(notRepairPhase, 'commonwealth'), false);
});

test('21.63 vs 22.65: markers move 10 CP per Repair Phase; a TDS tows at 20 CP', () => {
  assert.equal(VEHICLE_TOWING_CP_PER_REPAIR_PHASE, 10);
  assert.equal(TDS_TOWING_CP_PER_REPAIR_PHASE, 20);
});

test('22.11: controlling the vehicle is the only requirement — own nationality or not', () => {
  assert.equal(controlsRepairVehicle(marker({ controlledBy: 'axis' }), 'axis'), true);
  assert.equal(controlsRepairVehicle(marker({ controlledBy: 'axis' }), 'commonwealth'), false);
  // Axis may repair captured Italian vehicles (any nationality), per 22.11.
  assert.equal(controlsRepairVehicle(marker({ controlledBy: 'axis', nationality: 'italian' }), 'axis'), true);
  assert.equal(controlsRepairVehicle(marker({ controlledBy: 'commonwealth', nationality: 'german' }), 'commonwealth'), true);
});

test('22.31: Alexandria and Cairo (all hexes) and Tobruk are Major Repair Facilities; Tripoli is the off-map Box (no hex invented)', () => {
  assert.deepEqual(MAJOR_FACILITY_ALWAYS_HEXES, [...ALEXANDRIA_HEXES, ...CAIRO_HEXES]);
  assert.deepEqual([...TOBRUK_HEXES], ['C4807']);
  assert.deepEqual(MAJOR_CITY_HEXES, [...MAJOR_FACILITY_ALWAYS_HEXES, ...TOBRUK_HEXES]);
  const state = repairState();
  for (const h of ALEXANDRIA_HEXES) assert.equal(repairFacilityAt(state, h), 'major', h);
  for (const h of CAIRO_HEXES) assert.equal(repairFacilityAt(state, h), 'major', h);
  assert.equal(repairFacilityAt(state, 'C4807'), 'major');
  assert.equal(repairFacilityAt(state, 'C0101'), null);
  assert.equal(isMajorCityHex('C4807'), true);
  assert.equal(isMajorCityHex('E3613'), true);
  assert.equal(isMajorCityHex('B0102'), false);
  const withTemporary = repairState({
    repair: { vehicles: {}, temporaryFacilityHexIds: ['B0102'], majorCityFortificationReductions: {} },
  });
  assert.equal(repairFacilityAt(withTemporary, 'B0102'), 'temporary');
  assert.equal(repairFacilityAt(withTemporary, 'C0101'), null);
});

test('22.31: Tobruk Major Repair Facility exists only for whoever controls Tobruk', () => {
  const open = repairState();
  assert.equal(tobrukFacilityAvailableTo(open, 'axis'), true);
  assert.equal(tobrukFacilityAvailableTo(open, 'commonwealth'), true);
  assert.equal(effectiveMajorFacilityAt(open, 'C4807', 'axis'), true);
  // Commonwealth ZOC into Tobruk (C4908 -> C4807): Axis loses the facility.
  const contested = repairState({ units: { z: cwZocer('z', 'C4908') } });
  assert.equal(tobrukFacilityAvailableTo(contested, 'axis'), false);
  assert.equal(tobrukFacilityAvailableTo(contested, 'commonwealth'), true);
  assert.equal(effectiveMajorFacilityAt(contested, 'C4807', 'axis'), false);
  assert.equal(effectiveMajorFacilityAt(contested, 'C4807', 'commonwealth'), true);
  // Alexandria is always a Major Facility for either side, even under enemy ZOC.
  const alexContested = repairState({ units: { z: cwZocer('z', 'E3714') } });
  assert.equal(effectiveMajorFacilityAt(alexContested, 'E3613', 'axis'), true);
  const temporary = repairState({
    repair: { vehicles: {}, temporaryFacilityHexIds: ['B0102'], majorCityFortificationReductions: {} },
  });
  assert.equal(effectiveMajorFacilityAt(temporary, 'B0102', 'axis'), false);
});

test('hexWeatherAt reads the current weather determination per map section; null when none recorded', () => {
  const det: WeatherDetermination = {
    ...makeWeatherDetermination(1, 1),
    mapWeather: { A: 'normal', B: 'normal', C: 'rainstorm', D: 'sandstorm', E: 'hot' },
  };
  const state = repairState({ weather: { determinations: [det] } });
  assert.equal(hexWeatherAt(state, 'C0101'), 'rainstorm');
  assert.equal(hexWeatherAt(state, 'D0101'), 'sandstorm');
  assert.equal(hexWeatherAt(state, 'E3613'), 'hot');
  assert.equal(hexWeatherAt(state, 'A0101'), 'normal');
  assert.equal(hexWeatherAt(repairState(), 'C0101'), null);
});

test('22.13d/22.36: Rainstorm/Sandstorm block repairs except at Major Repair Facilities', () => {
  assert.equal(foulWeatherBlocksRepair(null, null), false);
  assert.equal(foulWeatherBlocksRepair('normal', null), false);
  assert.equal(foulWeatherBlocksRepair('hot', 'temporary'), false);
  assert.equal(foulWeatherBlocksRepair('rainstorm', null), true);
  assert.equal(foulWeatherBlocksRepair('sandstorm', 'temporary'), true);
  assert.equal(foulWeatherBlocksRepair('rainstorm', 'major'), false);
  assert.equal(foulWeatherBlocksRepair('sandstorm', 'major'), false);
});

test('22.13a: no repairs in an enemy-controlled hex — EXCEPT when a Major Repair Facility is there', () => {
  const state = repairState({ units: { z1: cwZocer('z1', 'B0201'), z2: cwZocer('z2', 'E3714') } });
  const inContestedField = marker({ id: 'v1', hexId: 'B0102' });
  assert.ok(repairProhibitions(state, inContestedField).includes('enemy-controlled-hex'));
  // Same enemy ZOC situation, but the vehicle sits in Alexandria (Major Facility): exception applies.
  const inMajorCity = marker({ id: 'v2', hexId: 'E3613' });
  assert.ok(!repairProhibitions(state, inMajorCity).includes('enemy-controlled-hex'));
  // Uncontested hex: no prohibition.
  assert.ok(!repairProhibitions(state, marker({ id: 'v3', hexId: 'C0101' })).includes('enemy-controlled-hex'));
});

test('22.13b/22.13c/22.13d: no supplies, towed this Repair Phase, foul weather each block repairs', () => {
  const state = repairState();
  const m = marker({ id: 'v1', hexId: 'C0101' });
  assert.ok(repairProhibitions(state, m, { suppliesAvailable: false }).includes('no-supplies'));
  assert.ok(!repairProhibitions(state, m, { suppliesAvailable: true }).includes('no-supplies'));
  assert.ok(!repairProhibitions(state, m).includes('no-supplies')); // undefined = supplies assumed available
  assert.ok(repairProhibitions(state, marker({ id: 'v2', towedThisRepairPhase: true })).includes('towed-this-repair-phase'));
  assert.ok(!repairProhibitions(state, m).includes('towed-this-repair-phase'));
  // Field hex (no facility): rainstorm blocks.
  assert.ok(repairProhibitions(state, m, { hexWeather: 'rainstorm' }).includes('foul-weather'));
  assert.ok(repairProhibitions(state, m, { hexWeather: 'sandstorm' }).includes('foul-weather'));
  assert.ok(!repairProhibitions(state, m, { hexWeather: 'hot' }).includes('foul-weather'));
  assert.ok(!repairProhibitions(state, m, { hexWeather: 'normal' }).includes('foul-weather'));
  // Major Facility: foul weather does NOT block (22.13d exception).
  const major = marker({ id: 'v3', hexId: 'E3613' });
  assert.ok(!repairProhibitions(state, major, { hexWeather: 'rainstorm' }).includes('foul-weather'));
  // Temporary Facility: foul weather DOES block (22.36).
  const tempState = repairState({
    repair: { vehicles: {}, temporaryFacilityHexIds: ['B0102'], majorCityFortificationReductions: {} },
  });
  const temp = marker({ id: 'v4', hexId: 'B0102' });
  assert.ok(repairProhibitions(tempState, temp, { hexWeather: 'sandstorm' }).includes('foul-weather'));
  // Weather is read from the state determination when not overridden.
  const det: WeatherDetermination = {
    ...makeWeatherDetermination(1, 1),
    mapWeather: { A: 'normal', B: 'normal', C: 'rainstorm', D: 'normal', E: 'normal' },
  };
  const rainy = repairState({ weather: { determinations: [det] } });
  assert.ok(repairProhibitions(rainy, m).includes('foul-weather'));
});

test('22.22: field repair needs a friendly unit of ANY type stacked in the hex', () => {
  const noFriend = repairState();
  const m = marker({ id: 'v1', hexId: 'C0101' });
  assert.equal(friendlyUnitPresentInHex(noFriend, 'C0101', 'axis'), false);
  assert.ok(fieldRepairProhibitions(noFriend, m).includes('no-friendly-unit-stacked'));
  // Even a non-combat friendly unit counts (22.22 "even a Squadron Ground Support Unit").
  const withNonCombat = repairState({
    units: { u1: syntheticUnit({ id: 'u1', side: 'axis', hexId: 'C0101', combatUnit: false }) },
  });
  assert.equal(friendlyUnitPresentInHex(withNonCombat, 'C0101', 'axis'), true);
  assert.ok(!fieldRepairProhibitions(withNonCombat, m).includes('no-friendly-unit-stacked'));
  // A destroyed friendly unit does not count.
  const withDestroyed = repairState({
    units: { u1: syntheticUnit({ id: 'u1', side: 'axis', hexId: 'C0101', status: 'destroyed' }) },
  });
  assert.equal(friendlyUnitPresentInHex(withDestroyed, 'C0101', 'axis'), false);
  // Enemy units do not count.
  const withEnemy = repairState({ units: { u1: syntheticUnit({ id: 'u1', side: 'commonwealth', hexId: 'C0101' }) } });
  assert.equal(friendlyUnitPresentInHex(withEnemy, 'C0101', 'axis'), false);
});

test('22.21/22.41: destroyed tanks are NEVER field-repairable (exceptions 22.6/22.7 are TDS mechanics)', () => {
  const state = repairState({
    units: { u1: syntheticUnit({ id: 'u1', side: 'axis', hexId: 'C0101', combatUnit: false }) },
  });
  const destroyedTank = marker({ id: 'v1', vehicleClass: 'tank', typeLabel: 'PzIV', destroyed: true, toeStrengthPoints: 4 });
  const reasons = fieldRepairProhibitions(state, destroyedTank);
  assert.ok(reasons.includes('destroyed-not-field-repairable'));
  assert.ok(!reasons.includes('no-friendly-unit-stacked'));
  const broken = marker({ id: 'v2', vehicleClass: 'tank', typeLabel: 'PzIV', destroyed: false, toeStrengthPoints: 4 });
  assert.ok(!fieldRepairProhibitions(state, broken).includes('destroyed-not-field-repairable'));
});

test('22.31/22.32/22.37: facility repair needs a facility, no towing this Operations Stage, and (temporary) no enemy ZOC', () => {
  const zocState = repairState({ units: { z: cwZocer('z', 'B0201') } });
  const tempState = repairState({
    units: { z: cwZocer('z', 'B0201') },
    repair: { vehicles: {}, temporaryFacilityHexIds: ['B0102'], majorCityFortificationReductions: {} },
  });
  // No facility at all.
  assert.ok(facilityRepairProhibitions(zocState, marker({ id: 'v1', hexId: 'C0101' })).includes('no-repair-facility'));
  // Temporary facility under enemy ZOC: both 22.13a and 22.37 fire.
  const tempReasons = facilityRepairProhibitions(tempState, marker({ id: 'v2', hexId: 'B0102' }));
  assert.ok(tempReasons.includes('facility-in-enemy-zoc'));
  assert.ok(tempReasons.includes('enemy-controlled-hex'));
  // Same temporary facility without enemy ZOC: usable.
  const tempOpen = repairState({
    repair: { vehicles: {}, temporaryFacilityHexIds: ['B0102'], majorCityFortificationReductions: {} },
  });
  const openReasons = facilityRepairProhibitions(tempOpen, marker({ id: 'v3', hexId: 'B0102' }));
  assert.ok(!openReasons.includes('facility-in-enemy-zoc'));
  assert.ok(!openReasons.includes('no-repair-facility'));
  // Major Facility under enemy ZOC: usable (22.37).
  const majorContested = repairState({ units: { z: cwZocer('z', 'E3714') } });
  const majorReasons = facilityRepairProhibitions(majorContested, marker({ id: 'v4', hexId: 'E3613' }));
  assert.ok(!majorReasons.includes('facility-in-enemy-zoc'));
  assert.ok(!majorReasons.includes('enemy-controlled-hex'));
  assert.ok(!majorReasons.includes('no-repair-facility'));
  // 22.32: towed during this Operations Stage -> no facility repair.
  assert.ok(
    facilityRepairProhibitions(majorContested, marker({ id: 'v5', hexId: 'E3613', towedThisOperationsStage: true }))
      .includes('towed-this-operations-stage'),
  );
  // 22.13c towing this Repair Phase blocks both field and facility repairs.
  assert.ok(repairProhibitions(majorContested, marker({ id: 'v6', hexId: 'E3613', towedThisRepairPhase: true })).includes('towed-this-repair-phase'));
});

test('22.14: Commonwealth repairs all together; Axis separates German, Italian, and captured vehicles', () => {
  assert.equal(repairGroupKey(marker({ controlledBy: 'commonwealth', nationality: 'commonwealth' })), 'commonwealth:all');
  assert.equal(repairGroupKey(marker({ controlledBy: 'commonwealth', nationality: 'german' })), 'commonwealth:all');
  assert.equal(repairGroupKey(marker({ controlledBy: 'axis', nationality: 'german' })), 'axis:german');
  assert.equal(repairGroupKey(marker({ controlledBy: 'axis', nationality: 'italian' })), 'axis:italian');
  assert.equal(repairGroupKey(marker({ controlledBy: 'axis', nationality: 'captured' })), 'axis:captured');
  const keys = new Set([
    repairGroupKey(marker({ controlledBy: 'axis', nationality: 'german' })),
    repairGroupKey(marker({ controlledBy: 'axis', nationality: 'italian' })),
    repairGroupKey(marker({ controlledBy: 'axis', nationality: 'captured' })),
  ]);
  assert.equal(keys.size, 3);
});

test('22.23/22.24/22.25/22.33: repair type groups — trucks and recce/AC pool, tanks/guns by type', () => {
  assert.equal(repairTypeGroupKey(marker({ vehicleClass: 'truck-light' })), 'truck-points');
  assert.equal(repairTypeGroupKey(marker({ vehicleClass: 'truck-medium' })), 'truck-points');
  assert.equal(repairTypeGroupKey(marker({ vehicleClass: 'truck-heavy' })), 'truck-points');
  assert.equal(repairTypeGroupKey(marker({ vehicleClass: 'armored-car' })), 'recce-ac-points');
  assert.equal(repairTypeGroupKey(marker({ vehicleClass: 'recce' })), 'recce-ac-points');
  assert.equal(repairTypeGroupKey(marker({ vehicleClass: 'tank', typeLabel: 'PzIV Special' })), 'tank:PzIV Special');
  assert.equal(
    repairTypeGroupKey(marker({ vehicleClass: 'tank', typeLabel: 'PzIV Special', destroyed: true })),
    'destroyed-tank:PzIV Special',
  );
  assert.equal(repairTypeGroupKey(marker({ vehicleClass: 'tank', typeLabel: 'PzII' })), 'tank:PzII');
  assert.equal(repairTypeGroupKey(marker({ vehicleClass: 'gun', typeLabel: '88mm' })), 'gun:88mm');
  assert.equal(repairTypeGroupKey(marker({ vehicleClass: 'sp-artillery', typeLabel: '150mm' })), 'sp-artillery:150mm');
  // Per-type grouping fails loudly when the type label is missing (table lookup would need it).
  assert.throws(
    () => repairTypeGroupKey(marker({ vehicleClass: 'tank', typeLabel: null })),
    (error: unknown) =>
      error instanceof MissingCanonicalDataError &&
      error.dataId === 'repair-vehicle-type-label' &&
      error.requiredBy === 'cna.22.25',
  );
});

test('repair dierolls must be integers 1..6', () => {
  for (const die of [1, 2, 3, 4, 5, 6]) validateRepairDie(die);
  for (const bad of [0, 7, -1, 2.5, Number.NaN]) {
    assert.throws(() => validateRepairDie(bad), RangeError);
  }
});

test('22.23 golden: one die for the broken trucks in the hex — 2 repairs one Light/Medium, 1 repairs two Light/Medium or one Heavy; no supplies', () => {
  assert.deepEqual(fieldTruckRepairOptions(2), [{ lightOrMediumTruckPoints: 1, heavyTruckPoints: 0 }]);
  assert.deepEqual(fieldTruckRepairOptions(1), [
    { lightOrMediumTruckPoints: 2, heavyTruckPoints: 0 },
    { lightOrMediumTruckPoints: 0, heavyTruckPoints: 1 },
  ]);
  for (const die of [3, 4, 5, 6]) assert.deepEqual(fieldTruckRepairOptions(die), []);
  assert.throws(() => fieldTruckRepairOptions(0), RangeError);
  assert.throws(() => fieldTruckRepairOptions(7), RangeError);
  assert.deepEqual(FIELD_TRUCK_REPAIR_SUPPLY_COST, { stores: 0, fuel: 0 });
});

test('22.24 golden: one die for all armored cars + recce in the hex — a 1 repairs one TOE SP; no supplies', () => {
  assert.equal(fieldRecceArmoredCarRepairPoints(1), 1);
  for (const die of [2, 3, 4, 5, 6]) assert.equal(fieldRecceArmoredCarRepairPoints(die), 0);
  assert.throws(() => fieldRecceArmoredCarRepairPoints(0), RangeError);
  assert.deepEqual(FIELD_RECCE_ARMORED_CAR_SUPPLY_COST, { stores: 0, fuel: 0 });
});

test('22.25 with 21.35: percentage results round UP, except a 10% result on a single TOE point is ignored', () => {
  assert.equal(applyRepairPercentage(0, 50), 0);
  assert.equal(applyRepairPercentage(3, 0), 0);
  assert.equal(applyRepairPercentage(1, 10), 0); // single point: 10% ignored
  assert.equal(applyRepairPercentage(1, 20), 1);
  assert.equal(applyRepairPercentage(1, 100), 1);
  assert.equal(applyRepairPercentage(3, 10), 1); // ceil(0.3)
  assert.equal(applyRepairPercentage(4, 50), 2);
  assert.equal(applyRepairPercentage(10, 33), 4); // ceil(3.3)
  assert.equal(applyRepairPercentage(7, 100), 7);
  assert.throws(() => applyRepairPercentage(-1, 50), RangeError);
  assert.throws(() => applyRepairPercentage(3, -1), RangeError);
  assert.throws(() => applyRepairPercentage(3, 101), RangeError);
  assert.throws(() => applyRepairPercentage(3, Number.NaN), RangeError);
  assert.throws(() => applyRepairPercentage(3, Number.POSITIVE_INFINITY), RangeError);
});

test('22.26: each tank TOE SP field-repaired needs 1 Fuel Point in the hex, expended BEFORE rolling; only paid points attempted', () => {
  assert.equal(fieldTankRepairFuelRequired(3), 3);
  assert.equal(fieldTankRepairFuelRequired(0), 0);
  assert.equal(fieldTankRepairAttempts(5, 3), 3);
  assert.equal(fieldTankRepairAttempts(3, 5), 3);
  assert.equal(fieldTankRepairAttempts(0, 5), 0);
  assert.throws(() => fieldTankRepairFuelRequired(-1), RangeError);
  assert.throws(() => fieldTankRepairAttempts(5, -1), RangeError);
});

test('22.35: each facility-repaired Truck/Gun/Tank TOE SP costs 1 Store + 1 Fuel, expended BEFORE rolling', () => {
  assert.deepEqual(facilityRepairSupplyRequired(3), { stores: 3, fuel: 3 });
  assert.deepEqual(facilityRepairSupplyRequired(0), { stores: 0, fuel: 0 });
  assert.equal(facilityRepairAttempts(5, 2, 4), 2);
  assert.equal(facilityRepairAttempts(5, 4, 2), 2);
  assert.equal(facilityRepairAttempts(5, 5, 5), 5);
  assert.throws(() => facilityRepairSupplyRequired(-1), RangeError);
  assert.throws(() => facilityRepairAttempts(5, -1, 5), RangeError);
});

test('22.42: each destroyed tank TOE SP costs 2 Stores + 2 Fuel, ALL pre-paid before any die', () => {
  assert.deepEqual(destroyedTankRepairSupplyRequired(1), { stores: 2, fuel: 2 });
  assert.deepEqual(destroyedTankRepairSupplyRequired(2), { stores: 4, fuel: 4 });
  assert.deepEqual(destroyedTankRepairSupplyRequired(0), { stores: 0, fuel: 0 });
  assert.throws(() => destroyedTankRepairSupplyRequired(-1), RangeError);
});

test('22.34a: Major City fortification reduced by one -> +1 dieroll; by two or three -> +2', () => {
  assert.equal(facilityRepairDierollModifier(0), 0);
  assert.equal(facilityRepairDierollModifier(1), 1);
  assert.equal(facilityRepairDierollModifier(2), 2);
  assert.equal(facilityRepairDierollModifier(3), 2);
  for (const bad of [-1, 4, 1.5, Number.NaN]) {
    assert.throws(() => facilityRepairDierollModifier(bad), RangeError);
  }
});

test('22.5 with 20.2: repaired vehicles return as Truck Points or Replacement Points; all RP rules except Training', () => {
  assert.equal(REPAIRED_VEHICLES_SKIP_TRAINING, true);
  for (const cls of ['truck-light', 'truck-medium', 'truck-heavy'] as const) {
    assert.equal(repairedVehicleReturnClass({ vehicleClass: cls }), 'truck-points', cls);
  }
  for (const cls of ['armored-car', 'recce', 'tank', 'gun', 'sp-artillery'] as const) {
    assert.equal(repairedVehicleReturnClass({ vehicleClass: cls }), 'replacement-points', cls);
  }
});

test('22.8/22.44: repair tables live in Charts and Tables — deferred to track/data, fail loudly, never invented', () => {
  assert.throws(
    () => brokenDownVehicleRepairTableResult({ repairType: 'field', die: 3, vehicleClass: 'tank' }),
    (error: unknown) =>
      error instanceof MissingCanonicalDataError &&
      error.dataId === 'broken-down-vehicle-repair-table-22.8' &&
      error.requiredBy === 'cna.22.8',
  );
  assert.throws(
    () => brokenDownVehicleRepairTableResult({ repairType: 'major-facility', die: 5, vehicleClass: 'truck-heavy' }),
    (error: unknown) => error instanceof MissingCanonicalDataError && error.dataId === 'broken-down-vehicle-repair-table-22.8',
  );
  assert.throws(
    () => destroyedTankRepairTableResult('PzIV Special', 2),
    (error: unknown) =>
      error instanceof MissingCanonicalDataError &&
      error.dataId === 'destroyed-tank-repair-table-22.44' &&
      error.requiredBy === 'cna.22.44',
  );
  // Die validation still runs before the deferral throw.
  assert.throws(() => brokenDownVehicleRepairTableResult({ repairType: 'field', die: 7, vehicleClass: 'tank' }), RangeError);
  assert.throws(() => destroyedTankRepairTableResult('PzIV', 0), RangeError);
});

test('22.61/22.7/22.62/22.63/22.64/22.65: TDS and German Mobile Tank Repair Squad constants', () => {
  assert.equal(TDS_COUNT_COMMONWEALTH, 3); // 22.61: THREE Tank Delivery Squadrons
  assert.equal(GERMAN_MOBILE_TANK_REPAIR_SQUAD_COUNT, 1); // 22.7: ONE German Mobile Tank Repair Squad
  assert.equal(TDS_CPA, 25); // 22.63
  assert.equal(TDS_STACKING_POINTS, 0); // 22.63/22.64/22.65: stacking value '0'
  assert.equal(TDS_MAX_RESERVE_TANK_TOE_POINTS, 3); // 22.64
  assert.equal(TDS_MAX_TOWED_TANK_TOES, 3); // 22.65
  assert.equal(TDS_ELIMINATION_RETURN_GAME_TURNS, 8); // 22.63
  assert.equal(TDS_FIELD_REPAIR_DIEROLL_MODIFIER, -1); // 22.62
  assert.equal(TDS_DESTROYED_COMMONWEALTH_TANK_REPAIR_DIE, 1); // 22.62
  assert.equal(TDS_TOWING_CP_PER_REPAIR_PHASE, 20); // 22.65 (vs 10 per 21.63)
});

test('22.63: an eliminated TDS returns 8 Game-Turns after elimination', () => {
  assert.equal(tdsEliminationReturnTurn(1), 9);
  assert.equal(tdsEliminationReturnTurn(10), 18);
  for (const bad of [0, -1, 1.5, Number.NaN]) {
    assert.throws(() => tdsEliminationReturnTurn(bad), RangeError);
  }
});

test('22.62/22.7: a TDS repairs only Commonwealth tanks; the German squad only German tanks (never Italian/captured/enemy)', () => {
  assert.equal(tdsRepairsNationality('desert-tank-delivery', 'commonwealth'), true);
  assert.equal(tdsRepairsNationality('desert-tank-delivery', 'german'), false);
  assert.equal(tdsRepairsNationality('desert-tank-delivery', 'italian'), false);
  assert.equal(tdsRepairsNationality('desert-tank-delivery', 'captured'), false);
  assert.equal(tdsRepairsNationality('german-mobile-tank-repair', 'german'), true);
  assert.equal(tdsRepairsNationality('german-mobile-tank-repair', 'italian'), false);
  assert.equal(tdsRepairsNationality('german-mobile-tank-repair', 'commonwealth'), false);
  assert.equal(tdsRepairsNationality('german-mobile-tank-repair', 'captured'), false);
});

test('22.65/22.66: no repair attempts in a turn the squadron tows, nor after exceeding CPA (towing still allowed)', () => {
  assert.equal(tdsMayAttemptRepairs(tds()), true);
  assert.equal(tdsMayAttemptRepairs(tds({ towedThisTurn: true })), false);
  assert.equal(tdsMayAttemptRepairs(tds({ exceededCpa: true })), false);
  assert.equal(tdsMayAttemptRepairs(tds({ towedThisTurn: true, exceededCpa: true })), false);
});

test('validateCNAState accepts well-formed repair state (vehicles, temporary facilities, fortification reductions, TDS)', () => {
  const vehicle = marker({ id: 'v1', hexId: 'C0101' });
  const state = stateWithRepairVehicle(vehicle, {
    repair: {
      vehicles: { v1: vehicle },
      temporaryFacilityHexIds: ['B0102'],
      majorCityFortificationReductions: { E3613: 2 },
    },
    units: { tds1: syntheticUnit({ id: 'tds1', side: 'commonwealth', tankDeliverySquadron: tds({ reserveTankToePoints: 3 }) }) },
  });
  validateCNAState(state);
  // No repair state at all is also valid (optional).
  validateCNAState(repairState({ repair: undefined }));
});

test('validateCNAState rejects malformed repair vehicle markers', () => {
  const base: CNARepairState = {
    vehicles: { v1: marker({ id: 'v1' }) },
    temporaryFacilityHexIds: [],
    majorCityFortificationReductions: {},
  };
  const withVehicles = (vehicles: CNARepairState['vehicles']): CNAState =>
    repairState({ repair: { ...base, vehicles } });
  assert.throws(
    () => validateCNAState(withVehicles({ wrong: marker({ id: 'v1' }) })),
    /repair vehicle key mismatch/,
  );
  assert.throws(
    () => validateCNAState(withVehicles({ v1: marker({ id: 'v1', hexId: 'nope' }) })),
    /invalid hex ID/,
  );
  assert.throws(
    () => validateCNAState(withVehicles({ v1: marker({ id: 'v1', nationality: 'french' as CNARepairVehicleNationality }) })),
    /invalid nationality/,
  );
  assert.throws(
    () => validateCNAState(withVehicles({ v1: marker({ id: 'v1', toeStrengthPoints: -1 }) })),
    /toeStrengthPoints/,
  );
  assert.throws(
    () => validateCNAState(withVehicles({ v1: marker({ id: 'v1', destroyed: 'yes' as unknown as boolean }) })),
    /destroyed\/towed flags must be boolean/,
  );
});

test('validateCNAState rejects malformed facility lists and fortification reductions', () => {
  assert.throws(
    () =>
      validateCNAState(
        repairState({
          repair: { vehicles: {}, temporaryFacilityHexIds: ['B0102', 'B0102'], majorCityFortificationReductions: {} },
        }),
      ),
    /invalid or duplicate hex/,
  );
  assert.throws(
    () =>
      validateCNAState(
        repairState({
          repair: { vehicles: {}, temporaryFacilityHexIds: [], majorCityFortificationReductions: { E3613: 4 } },
        }),
      ),
    /integer 0\.\.3/,
  );
  assert.throws(
    () =>
      validateCNAState(
        repairState({
          repair: { vehicles: {}, temporaryFacilityHexIds: [], majorCityFortificationReductions: { nope: 1 } },
        }),
      ),
    /not a valid hex ID/,
  );
});

test('validateCNAState rejects malformed tank delivery squadron state on a unit', () => {
  const bad = repairState({
    units: {
      tds1: syntheticUnit({
        id: 'tds1',
        tankDeliverySquadron: tds({ kind: 'bogus' as unknown as CNATankDeliverySquadronState['kind'] }),
      }),
    },
  });
  assert.throws(() => validateCNAState(bad), /invalid tank delivery squadron kind/);
  const badReserve = repairState({
    units: { tds1: syntheticUnit({ id: 'tds1', tankDeliverySquadron: tds({ reserveTankToePoints: -1 }) }) },
  });
  assert.throws(() => validateCNAState(badReserve), /reserveTankToePoints/);
  const badTurn = repairState({
    units: { tds1: syntheticUnit({ id: 'tds1', tankDeliverySquadron: tds({ eliminatedAtTurn: 0 }) }) },
  });
  assert.throws(() => validateCNAState(badTurn), /eliminatedAtTurn/);
});
