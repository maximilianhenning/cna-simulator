/**
 * S1 rule area 22.0 — Repair (field repairs, repair facilities, destroyed
 * tanks, repaired vehicles, Desert Tank Delivery Organizations, German Mobile
 * Tank Repair Squads).
 *
 * Source attribution (registered sources only, visually checked against the
 * page images):
 * - S1 PDF page 34: cases 22.0–22.22 (general procedure 22.0, who/when may
 *   repair 22.11–22.14, field repairs 22.2 including 22.21 breakdown vs
 *   destroyed tanks, 22.22 stacking requirement, 22.23 truck results,
 *   22.24 armored-car/recce result, 22.25 tank/gun percentage + fuel 22.26);
 *   cross-references printed on the same page: 21.63 (each Broken Down
 *   Vehicle / Destroyed Tank marker may move 10 CP per Repair Phase) and
 *   21.35 (fractions rounded up, single-TOE-point 10% results ignored).
 * - S1 PDF page 35: cases 22.22 (cont.)–22.8 — facility repairs 22.3
 *   (22.31 facility types incl. Tripoli off-map Box / Tobruk / Alexandria /
 *   Cairo, 22.32 maintenance-segment requirement, 22.33 repair by type,
 *   22.34 dieroll modifier from Fortification Level reduction, 22.35 supplies,
 *   22.36/22.37 weather and enemy ZOC, 22.38 construction cross-ref),
 *   destroyed tanks 22.4 (22.41 facility-only, 22.42 pre-pay 2+2 supplies,
 *   22.43 one die per TOE SP, 22.44 table), repaired vehicles 22.5, Desert
 *   Tank Delivery Organization 22.6 (22.61–22.66), German Mobile Tank Repair
 *   Squad 22.7.
 *
 * Deferred (charts owned by track/data, per docs/rules-coverage.md):
 * - 22.8 Broken Down Vehicle Repair Table and 22.44 Destroyed Tank Repair
 *   Table — both say "see Charts and Tables" on S1 PDF 34–35 and are NOT on
 *   those pages; lookups fail loudly with MissingCanonicalDataError.
 * - Tripoli's Major Repair Facility is the off-map Tripoli Box (22.31); no
 *   map hex is invented for it (Tobruk is C4807 per src/scenario/locations.ts).
 * - 24.8 Temporary Repair Facility construction is out of scope here (22.38).
 *
 * This is a pure rules leaf (issue #151): like reinforcements.ts (issue #150)
 * it is not wired into cna/module.ts; it operates on Readonly<CNAState> and
 * reports rule/data gaps loudly instead of inventing values.
 */

import { otherSide } from '../types.js';
import type { Side } from '../types.js';
import type {
  CNARepairVehicleClass,
  CNARepairVehicleMarker,
  CNARepairVehicleNationality,
  CNAState,
  CNATankDeliverySquadronKind,
  CNATankDeliverySquadronState,
} from './state.js';
import { MissingCanonicalDataError, currentWeather, effectiveHexId } from './state.js';
import { isHexControlledBy } from './zoc.js';
import { ALEXANDRIA_HEXES, CAIRO_HEXES } from '../../scenario/campaign.js';
import type { SourceReference } from '../../scenario/campaign.js';
import { parseHexId } from '../../scenario/map-grid.js';
import type { Weather } from '../../scenario/weather.js';

export const REPAIR_RULE_IDS = {
  general: 'cna.22.0',
  controlRequirement: 'cna.22.11',
  repairPhaseOnlyPhasingPlayer: 'cna.22.12',
  repairProhibitions: 'cna.22.13',
  repairGroups: 'cna.22.14',
  fieldRepairs: 'cna.22.2',
  destroyedTanksNotInField: 'cna.22.21',
  fieldStackingRequirement: 'cna.22.22',
  fieldTruckRepairs: 'cna.22.23',
  fieldArmoredCarRecceRepairs: 'cna.22.24',
  fieldTankGunRepairs: 'cna.22.25',
  fieldTankFuel: 'cna.22.26',
  fieldWeather: 'cna.22.27',
  facilityRepairs: 'cna.22.3',
  facilityTypes: 'cna.22.31',
  facilityBeginMaintenance: 'cna.22.32',
  facilityRepairByType: 'cna.22.33',
  facilityDierollModifier: 'cna.22.34',
  facilitySupplies: 'cna.22.35',
  facilityWeather: 'cna.22.36',
  facilityEnemyZoc: 'cna.22.37',
  destroyedTanks: 'cna.22.4',
  destroyedTankFacilityOnly: 'cna.22.41',
  destroyedTankPrePay: 'cna.22.42',
  destroyedTankDiePerSp: 'cna.22.43',
  destroyedTankTable: 'cna.22.44',
  repairedVehicles: 'cna.22.5',
  desertTankDelivery: 'cna.22.6',
  tdsCount: 'cna.22.61',
  tdsFieldFacility: 'cna.22.62',
  tdsElimination: 'cna.22.63',
  tdsReserves: 'cna.22.64',
  tdsTowing: 'cna.22.65',
  tdsCpaExceeded: 'cna.22.66',
  germanMobileTankRepairSquad: 'cna.22.7',
  brokenDownVehicleRepairTable: 'cna.22.8',
  towingMovement: 'cna.21.63',
} as const;

export const REPAIR_SOURCES: readonly SourceReference[] = [
  {
    sourceId: 'S1',
    pdfPage: 34,
    reference: '22.0–22.22 Repair general procedure, prohibitions (22.13), field repairs 22.2; 21.63/21.65 towing cross-refs',
  },
  {
    sourceId: 'S1',
    pdfPage: 35,
    reference: '22.22 (cont.)–22.8 facility repairs 22.3, destroyed tanks 22.4, repaired vehicles 22.5, TDS 22.6, German squad 22.7; tables 22.8/22.44 deferred',
  },
];

/** Sequence ids (src/scenario/sequence.ts): Repair Phase of each Operations Stage, with Towing and Maintenance segments. */
export const REPAIR_PHASE_ID = 'repair';
export const TOWING_SEGMENT_ID = 'towing';
export const MAINTENANCE_SEGMENT_ID = 'maintenance';

/** 21.63 (S1 PDF 34): each Broken Down Vehicle / Destroyed Tank marker may move 10 CP per Repair Phase (21.65: towing costs no Fuel/Stores/Water). */
export const VEHICLE_TOWING_CP_PER_REPAIR_PHASE = 10;
/** 22.65 (S1 PDF 35): a Tank Delivery Squadron tows at 20 CP per Repair Phase (vs 10 for normal markers, 21.63). */
export const TDS_TOWING_CP_PER_REPAIR_PHASE = 20;

/* ------------------------------------------------------------------ *
 * 22.12 — who and when may repair                                    *
 * ------------------------------------------------------------------ */

/**
 * 22.12 (S1 PDF 34): repairs happen only in the Repair Phase of each
 * Operations Stage, and only the Phasing Player repairs. The Repair Phase
 * node ('repair', 33.0 L) has exactly two segment children, Towing and
 * Maintenance (33.0 L.1/L.2), and the phase cursor resolves to the deepest
 * leaf, so "in the Repair Phase" means phase is 'repair', 'towing', or
 * 'maintenance' (sequence.ts).
 */
export function canUndertakeRepairs(state: Readonly<CNAState>, side: Side): boolean {
  const inRepairPhase =
    state.phase === REPAIR_PHASE_ID ||
    state.phase === TOWING_SEGMENT_ID ||
    state.phase === MAINTENANCE_SEGMENT_ID;
  return inRepairPhase && state.activePlayer === side;
}

/**
 * 22.11 (S1 PDF 34): the Phasing Player may repair all broken-down vehicles
 * and any tanks destroyed in combat, own nationality or not — the only
 * requirement is controlling the vehicles (encoded as marker.controlledBy).
 */
export function controlsRepairVehicle(
  marker: Readonly<CNARepairVehicleMarker>,
  side: Side,
): boolean {
  return marker.controlledBy === side;
}

/* ------------------------------------------------------------------ *
 * 22.13 — prohibitions; 22.22/22.32/22.37 — eligibility             *
 * ------------------------------------------------------------------ */

/** S1 PDF 35, 22.31: Tobruk (locations.ts tobruk entry) — Major Repair Facility for whoever controls it. */
export const TOBRUK_HEXES = ['C4807'] as const;

/** S1 PDF 35, 22.31: Alexandria and Cairo are Major Repair Facilities in ALL of their hexes. Tripoli is the off-map Tripoli Box (no hex invented). */
export const MAJOR_FACILITY_ALWAYS_HEXES: readonly string[] = [...ALEXANDRIA_HEXES, ...CAIRO_HEXES];

/** Major-city hexes that can hold a Major Repair Facility (22.31; used by the 22.37 Major City exception). */
export const MAJOR_CITY_HEXES: readonly string[] = [...MAJOR_FACILITY_ALWAYS_HEXES, ...TOBRUK_HEXES];

export type RepairFacilityKind = 'temporary' | 'major';

/**
 * S1 PDF 35, 22.31: the Repair Facility kind at a hex, or null. Temporary
 * Facilities are constructed per 24.8 / scenario-designated (22.38) and
 * recorded in state.repair.temporaryFacilityHexIds.
 */
export function repairFacilityAt(state: Readonly<CNAState>, hexId: string): RepairFacilityKind | null {
  if (
    (MAJOR_FACILITY_ALWAYS_HEXES as readonly string[]).includes(hexId) ||
    (TOBRUK_HEXES as readonly string[]).includes(hexId)
  ) {
    return 'major';
  }
  if (state.repair !== undefined && state.repair.temporaryFacilityHexIds.includes(hexId)) {
    return 'temporary';
  }
  return null;
}

export function isMajorCityHex(hexId: string): boolean {
  return (MAJOR_CITY_HEXES as readonly string[]).includes(hexId);
}

/**
 * S1 PDF 35, 22.31: Tobruk's Major Repair Facility exists only for whoever
 * controls Tobruk.
 */
export function tobrukFacilityAvailableTo(state: Readonly<CNAState>, side: Side): boolean {
  return !isHexControlledBy(state, TOBRUK_HEXES[0], otherSide(side));
}

/**
 * The Major Repair Facility that actually serves `side` at `hexId` (22.13a
 * exception, 22.31 Tobruk control rule, 22.37). False for Temporary
 * Facilities and for Tobruk when the enemy controls it.
 */
export function effectiveMajorFacilityAt(state: Readonly<CNAState>, hexId: string, side: Side): boolean {
  if (repairFacilityAt(state, hexId) !== 'major') {
    return false;
  }
  if ((TOBRUK_HEXES as readonly string[]).includes(hexId)) {
    return tobrukFacilityAvailableTo(state, side);
  }
  return true;
}

/** Weather for a hex from the current weather determination (null when none recorded). */
export function hexWeatherAt(state: Readonly<CNAState>, hexId: string): Weather | null {
  const determination = currentWeather(state);
  if (determination === null) {
    return null;
  }
  return determination.mapWeather[parseHexId(hexId).mapSection] ?? null;
}

/**
 * 22.13d / 22.36 (S1 PDF 34–35): Rainstorm or Sandstorm for the hex blocks
 * repairs; the exception does NOT apply to Temporary Facilities but DOES
 * apply to Major Repair Facilities.
 */
export function foulWeatherBlocksRepair(weather: Weather | null, facility: RepairFacilityKind | null): boolean {
  if (weather === null || facility === 'major') {
    return false;
  }
  return weather === 'rainstorm' || weather === 'sandstorm';
}

export type RepairBlockReason =
  | 'enemy-controlled-hex' // cna.22.13a
  | 'no-supplies' // cna.22.13b
  | 'towed-this-repair-phase' // cna.22.13c
  | 'foul-weather' // cna.22.13d
  | 'destroyed-not-field-repairable' // cna.22.21 / cna.22.41
  | 'no-friendly-unit-stacked' // cna.22.22
  | 'no-repair-facility' // cna.22.31 / cna.22.32
  | 'towed-this-operations-stage' // cna.22.32
  | 'facility-in-enemy-zoc'; // cna.22.37

export interface RepairEligibilityOptions {
  /** Overrides hexWeatherAt(state, marker.hexId); pass null to mean "no determination". */
  hexWeather?: Weather | null;
  /** 22.13b: pass false when no supplies are available for the attempt. */
  suppliesAvailable?: boolean;
}

/**
 * 22.13 (S1 PDF 34): NO repairs when (a) the vehicles are in an
 * enemy-controlled hex regardless of friendly units — EXCEPTION: in a Major
 * Repair Facility the enemy ZOC has no effect; (b) no supplies are available
 * (22.2/22.3); (c) the vehicles were towed during that Repair Phase; (d) the
 * weather for that hex is Rainstorm or Sandstorm — which does NOT apply to
 * Major Repair Facilities.
 */
export function repairProhibitions(
  state: Readonly<CNAState>,
  marker: Readonly<CNARepairVehicleMarker>,
  options: RepairEligibilityOptions = {},
): RepairBlockReason[] {
  const reasons: RepairBlockReason[] = [];
  const enemy = otherSide(marker.controlledBy);
  const major = effectiveMajorFacilityAt(state, marker.hexId, marker.controlledBy);
  if (isHexControlledBy(state, marker.hexId, enemy) && !major) {
    reasons.push('enemy-controlled-hex');
  }
  if (options.suppliesAvailable === false) {
    reasons.push('no-supplies');
  }
  if (marker.towedThisRepairPhase) {
    reasons.push('towed-this-repair-phase');
  }
  const weather = options.hexWeather !== undefined ? options.hexWeather : hexWeatherAt(state, marker.hexId);
  if (foulWeatherBlocksRepair(weather, major ? 'major' : repairFacilityAt(state, marker.hexId))) {
    reasons.push('foul-weather');
  }
  return reasons;
}

/**
 * 22.22 (S1 PDF 34): a field repair requires a Broken Down vehicle stacked in
 * the hex with a Friendly unit of ANY type (even a Squadron Ground Support
 * Unit) — any non-destroyed, non-surrendered friendly unit counts.
 */
export function friendlyUnitPresentInHex(state: Readonly<CNAState>, hexId: string, side: Side): boolean {
  for (const unit of Object.values(state.units)) {
    if (unit.side !== side || unit.status === 'destroyed' || unit.status === 'surrendered') {
      continue;
    }
    if (effectiveHexId(state, unit.id) === hexId) {
      return true;
    }
  }
  return false;
}

/**
 * Field repair eligibility (22.2, S1 PDF 34–35): base 22.13 prohibitions plus
 * 22.21/22.41 (destroyed tanks are NEVER field-repaired; exceptions 22.6/22.7
 * are TDS mechanics handled by the caller) and 22.22 (friendly unit stacked).
 */
export function fieldRepairProhibitions(
  state: Readonly<CNAState>,
  marker: Readonly<CNARepairVehicleMarker>,
  options: RepairEligibilityOptions = {},
): RepairBlockReason[] {
  const reasons = repairProhibitions(state, marker, options);
  if (marker.destroyed) {
    reasons.push('destroyed-not-field-repairable');
  }
  if (!friendlyUnitPresentInHex(state, marker.hexId, marker.controlledBy)) {
    reasons.push('no-friendly-unit-stacked');
  }
  return reasons;
}

/**
 * Facility repair eligibility (22.3, S1 PDF 35): base 22.13 prohibitions plus
 * 22.31/22.32 (a Repair Facility must be present and the vehicle must not
 * have been towed during that Operations Stage — 22.32: the vehicle must
 * BEGIN a Maintenance Segment in the facility hex) and 22.37 (a Temporary
 * Facility in an enemy ZOC is unusable unless in a Major City; Major
 * Facilities are always usable in an enemy ZOC).
 */
export function facilityRepairProhibitions(
  state: Readonly<CNAState>,
  marker: Readonly<CNARepairVehicleMarker>,
  options: RepairEligibilityOptions = {},
): RepairBlockReason[] {
  const reasons = repairProhibitions(state, marker, options);
  const facility = repairFacilityAt(state, marker.hexId);
  if (facility === null) {
    reasons.push('no-repair-facility');
  } else if (facility === 'temporary') {
    if (isHexControlledBy(state, marker.hexId, otherSide(marker.controlledBy)) && !isMajorCityHex(marker.hexId)) {
      reasons.push('facility-in-enemy-zoc');
    }
  }
  if (marker.towedThisOperationsStage) {
    reasons.push('towed-this-operations-stage');
  }
  return reasons;
}

/* ------------------------------------------------------------------ *
 * 22.14 / 22.25 / 22.33 — repair grouping (one die per group)         *
 * ------------------------------------------------------------------ */

/**
 * 22.14 (S1 PDF 34): the Commonwealth repairs all vehicles together; the
 * Axis must repair German vehicles separately from Italian, and captured
 * vehicles separately.
 */
export function repairGroupKey(marker: Readonly<CNARepairVehicleMarker>): string {
  if (marker.controlledBy === 'commonwealth') {
    return 'commonwealth:all';
  }
  return `axis:${marker.nationality}`;
}

function requiredTypeLabel(marker: Readonly<CNARepairVehicleMarker>): string {
  if (marker.typeLabel === null || marker.typeLabel.length === 0) {
    throw new MissingCanonicalDataError(
      'repair-vehicle-type-label',
      'cna.22.25',
      `repairs are rolled per tank/gun type (22.25/22.33) but repair vehicle ${marker.id} ` +
        `of class ${marker.vehicleClass} carries no type label`,
    );
  }
  return marker.typeLabel;
}

/**
 * 22.23/22.24/22.25 (S1 PDF 34) and 22.33 (S1 PDF 35): the repair type group
 * — one die is rolled per group. Trucks form one "truck-points" group
 * (22.23: one die for the broken trucks in the hex), armored cars and recce
 * units one "recce-ac-points" group (22.24: one die for all A/C's + Recce in
 * the hex); tanks, guns, SP artillery and destroyed tanks are grouped BY TYPE
 * (22.25: e.g. PzII's and PzIV Specials roll separately; 22.33: Breakdown
 * Tanks and Guns by Type, Destroyed Tanks by Type).
 */
export function repairTypeGroupKey(marker: Readonly<CNARepairVehicleMarker>): string {
  switch (marker.vehicleClass) {
    case 'truck-light':
    case 'truck-medium':
    case 'truck-heavy':
      return 'truck-points';
    case 'armored-car':
    case 'recce':
      return 'recce-ac-points';
    case 'tank':
      return marker.destroyed ? `destroyed-tank:${requiredTypeLabel(marker)}` : `tank:${requiredTypeLabel(marker)}`;
    case 'gun':
      return `gun:${requiredTypeLabel(marker)}`;
    case 'sp-artillery':
      return `sp-artillery:${requiredTypeLabel(marker)}`;
  }
}

/* ------------------------------------------------------------------ *
 * Dice helpers and printed results (22.23–22.26, 22.34, 22.42)        *
 * ------------------------------------------------------------------ */

export function validateRepairDie(die: number): void {
  if (!Number.isInteger(die) || die < 1 || die > 6) {
    throw new RangeError(`repair die roll must be an integer in 1..6, got ${die}`);
  }
}

function assertNonNegativeSafeInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative safe integer, got ${value}`);
  }
}

export interface FieldTruckRepairOption {
  /** Light or Medium Truck Points repaired (any combination totalling this many). */
  lightOrMediumTruckPoints: number;
  heavyTruckPoints: number;
}

/** 22.23 (S1 PDF 34): field truck repairs expend NO supplies. */
export const FIELD_TRUCK_REPAIR_SUPPLY_COST = Object.freeze({ stores: 0, fuel: 0 });

/**
 * 22.23 (S1 PDF 34): roll 1 die for the broken trucks in the hex.
 * A roll of 2 repairs one Light or one Medium Truck Point; a roll of 1
 * repairs two Light, two Medium, or any combination totalling 2, OR one
 * Heavy Truck. No supply expenditure.
 */
export function fieldTruckRepairOptions(die: number): readonly FieldTruckRepairOption[] {
  validateRepairDie(die);
  if (die === 2) {
    return [{ lightOrMediumTruckPoints: 1, heavyTruckPoints: 0 }];
  }
  if (die === 1) {
    return [
      { lightOrMediumTruckPoints: 2, heavyTruckPoints: 0 },
      { lightOrMediumTruckPoints: 0, heavyTruckPoints: 1 },
    ];
  }
  return [];
}

/** 22.24 (S1 PDF 34): field armored-car/recce repairs expend NO supplies. */
export const FIELD_RECCE_ARMORED_CAR_SUPPLY_COST = Object.freeze({ stores: 0, fuel: 0 });

/**
 * 22.24 (S1 PDF 34): roll 1 die for all armored cars + recce units in the
 * hex; a roll of 1 repairs one such TOE SP. No supply expenditure.
 */
export function fieldRecceArmoredCarRepairPoints(die: number): number {
  validateRepairDie(die);
  return die === 1 ? 1 : 0;
}

/**
 * 22.25 (S1 PDF 34) with 21.35 (S1 PDF 34): the table result is a percentage
 * of the TOE SPs of that type under repair; fractions are rounded UP, unless
 * only one TOE point is under repair, in which case a 10% result is ignored.
 */
export function applyRepairPercentage(toeStrengthPoints: number, percent: number): number {
  assertNonNegativeSafeInteger(toeStrengthPoints, 'toeStrengthPoints');
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new RangeError(`repair percent must be a finite number in 0..100, got ${percent}`);
  }
  if (toeStrengthPoints === 0 || percent === 0) {
    return 0;
  }
  if (toeStrengthPoints === 1 && percent === 10) {
    return 0;
  }
  return Math.ceil((toeStrengthPoints * percent) / 100);
}

/**
 * 22.26 (S1 PDF 34): each tank TOE SP field-repaired requires 1 Fuel Point
 * present in the hex, expended BEFORE rolling.
 */
export function fieldTankRepairFuelRequired(toeStrengthPoints: number): number {
  assertNonNegativeSafeInteger(toeStrengthPoints, 'toeStrengthPoints');
  return toeStrengthPoints;
}

/**
 * 22.26 (S1 PDF 34): only points for which fuel was expended may be
 * attempted — attempts are capped by the fuel actually available.
 */
export function fieldTankRepairAttempts(toeStrengthPoints: number, fuelPointsAvailable: number): number {
  assertNonNegativeSafeInteger(toeStrengthPoints, 'toeStrengthPoints');
  assertNonNegativeSafeInteger(fuelPointsAvailable, 'fuelPointsAvailable');
  return Math.min(toeStrengthPoints, fuelPointsAvailable);
}

export interface RepairSupplyCost {
  stores: number;
  fuel: number;
}

/**
 * 22.35 (S1 PDF 35): each Truck Point / Gun / Tank TOE SP under facility
 * repair requires 1 Store Point + 1 Fuel Point present in the hex, expended
 * BEFORE rolling.
 */
export function facilityRepairSupplyRequired(toeStrengthPoints: number): RepairSupplyCost {
  assertNonNegativeSafeInteger(toeStrengthPoints, 'toeStrengthPoints');
  return { stores: toeStrengthPoints, fuel: toeStrengthPoints };
}

/**
 * 22.35 (S1 PDF 35): only paid-for points may be attempted — attempts are
 * capped by the stores and fuel actually available.
 */
export function facilityRepairAttempts(
  toeStrengthPoints: number,
  storesAvailable: number,
  fuelAvailable: number,
): number {
  assertNonNegativeSafeInteger(toeStrengthPoints, 'toeStrengthPoints');
  assertNonNegativeSafeInteger(storesAvailable, 'storesAvailable');
  assertNonNegativeSafeInteger(fuelAvailable, 'fuelAvailable');
  return Math.min(toeStrengthPoints, storesAvailable, fuelAvailable);
}

/**
 * 22.42 (S1 PDF 35): each destroyed tank TOE SP attempt costs 2 Stores + 2
 * Fuel Points (Logistics Game only), present in the hex, ALL expended BEFORE
 * ANY repair die is rolled ("pre-pay").
 */
export function destroyedTankRepairSupplyRequired(toeStrengthPoints: number): RepairSupplyCost {
  assertNonNegativeSafeInteger(toeStrengthPoints, 'toeStrengthPoints');
  return { stores: 2 * toeStrengthPoints, fuel: 2 * toeStrengthPoints };
}

/**
 * 22.34(a) (S1 PDF 35): if the facility is in a Major City and the enemy
 * reduced its Fortification Level by one, +1 to the dieroll; by two or
 * three, +2.
 */
export function facilityRepairDierollModifier(fortificationReduction: number): number {
  if (!Number.isSafeInteger(fortificationReduction) || fortificationReduction < 0 || fortificationReduction > 3) {
    throw new RangeError(`fortificationReduction must be an integer in 0..3, got ${fortificationReduction}`);
  }
  if (fortificationReduction === 1) {
    return 1;
  }
  if (fortificationReduction >= 2) {
    return 2;
  }
  return 0;
}

/* ------------------------------------------------------------------ *
 * 22.5 — repaired vehicles                                           *
 * ------------------------------------------------------------------ */

/** 22.5 (S1 PDF 35): repaired vehicles follow all RP rules EXCEPT no Training. */
export const REPAIRED_VEHICLES_SKIP_TRAINING = true;

export type RepairedVehicleReturnClass = 'truck-points' | 'replacement-points';

/**
 * 22.5 with 22.0 (S1 PDF 34–35): repaired vehicles return as Truck Points or
 * Replacement Points (Tanks and Recce units) per 20.2 — trucks return as
 * Truck Points, everything else as Replacement Points for that unit type.
 */
export function repairedVehicleReturnClass(
  marker: Pick<CNARepairVehicleMarker, 'vehicleClass'>,
): RepairedVehicleReturnClass {
  return marker.vehicleClass.startsWith('truck') ? 'truck-points' : 'replacement-points';
}

/* ------------------------------------------------------------------ *
 * 22.8 / 22.44 — repair tables (DEFERRED to track/data)              *
 * ------------------------------------------------------------------ */

export interface BrokenDownVehicleRepairTableQuery {
  /** 22.25 "Field Repair" column vs 22.34 Temporary / Major facility columns. */
  repairType: 'field' | 'temporary-facility' | 'major-facility';
  die: number;
  vehicleClass: CNARepairVehicleClass;
}

/**
 * 22.8 (S1 PDF 34–35): the Broken Down Vehicle Repair Table lives in Charts
 * and Tables, not on the rule pages; track/data has not transcribed it yet.
 * Fails loudly rather than inventing percentages.
 */
export function brokenDownVehicleRepairTableResult(query: BrokenDownVehicleRepairTableQuery): never {
  validateRepairDie(query.die);
  throw new MissingCanonicalDataError(
    'broken-down-vehicle-repair-table-22.8',
    'cna.22.8',
    `S1 PDF 34–35 defer the Broken Down Vehicle Repair Table (22.8) to Charts and Tables; ` +
      `track/data has not transcribed it yet (query: ${JSON.stringify(query)})`,
  );
}

/**
 * 22.44 (S1 PDF 35): the Destroyed Tank Repair Table lives in Charts and
 * Tables; track/data has not transcribed it yet. Fails loudly.
 */
export function destroyedTankRepairTableResult(tankTypeLabel: string, die: number): never {
  validateRepairDie(die);
  throw new MissingCanonicalDataError(
    'destroyed-tank-repair-table-22.44',
    'cna.22.44',
    `S1 PDF 35 defers the Destroyed Tank Repair Table (22.44) to Charts and Tables; ` +
      `track/data has not transcribed it yet (tank type '${tankTypeLabel}', die ${die})`,
  );
}

/* ------------------------------------------------------------------ *
 * 22.6 / 22.7 — Desert Tank Delivery Organization / German squad     *
 * ------------------------------------------------------------------ */

/** 22.61 (S1 PDF 35): the Commonwealth receives THREE Tank Delivery Squadrons over the game (a name, not an HQ unit). */
export const TDS_COUNT_COMMONWEALTH = 3;
/** 22.7 (S1 PDF 35): the Germans have ONE Mobile Tank Repair Squad counter. */
export const GERMAN_MOBILE_TANK_REPAIR_SQUAD_COUNT = 1;
/** 22.63 (S1 PDF 35): CPA 25 as vehicles. */
export const TDS_CPA = 25;
/** 22.63/22.64/22.65 (S1 PDF 35): stacking value '0' (counter, reserves and towed tanks). */
export const TDS_STACKING_POINTS = 0;
/** 22.64 (S1 PDF 35): each TDS may hold up to 3 TOE SPs of tanks as Reserves (Reserve TOE Tank Points treated as Tank RPs). */
export const TDS_MAX_RESERVE_TANK_TOE_POINTS = 3;
/** 22.65 (S1 PDF 35): a TDS may tow up to 3 TOE's of tanks in addition to Reserves. */
export const TDS_MAX_TOWED_TANK_TOES = 3;
/** 22.63 (S1 PDF 35): an eliminated TDS returns 8 Game-Turns after elimination. */
export const TDS_ELIMINATION_RETURN_GAME_TURNS = 8;
/** 22.62 (S1 PDF 35): a broken-down tank in the same hex as a TDS lets the Commonwealth subtract 1 from the Field Repair dieroll. */
export const TDS_FIELD_REPAIR_DIEROLL_MODIFIER = -1;
/** 22.62 (S1 PDF 35): destroyed Commonwealth tanks are repaired by a TDS on a die roll of '1'; no 'junk'. */
export const TDS_DESTROYED_COMMONWEALTH_TANK_REPAIR_DIE = 1;

/** 22.63 (S1 PDF 35): the game-turn on which an eliminated TDS returns (8 Game-Turns after elimination). */
export function tdsEliminationReturnTurn(eliminatedAtTurn: number): number {
  if (!Number.isSafeInteger(eliminatedAtTurn) || eliminatedAtTurn < 1) {
    throw new RangeError(`eliminatedAtTurn must be a positive safe integer game-turn, got ${eliminatedAtTurn}`);
  }
  return eliminatedAtTurn + TDS_ELIMINATION_RETURN_GAME_TURNS;
}

/**
 * 22.62 (S1 PDF 35): a TDS may NOT repair Enemy tanks — Commonwealth only.
 * 22.7 (S1 PDF 35): the German Mobile Tank Repair Squad repairs only German
 * tanks (not Italian or captured Commonwealth).
 */
export function tdsRepairsNationality(
  kind: CNATankDeliverySquadronKind,
  nationality: CNARepairVehicleNationality,
): boolean {
  return kind === 'desert-tank-delivery' ? nationality === 'commonwealth' : nationality === 'german';
}

/**
 * 22.65/22.66 (S1 PDF 35): a TDS may not attempt Field Repair in a turn in
 * which it tows, and a TDS that exceeded its CPA may not attempt repairs in
 * the ensuing Operations Stage (it may still tow).
 */
export function tdsMayAttemptRepairs(tds: Readonly<CNATankDeliverySquadronState>): boolean {
  return !tds.towedThisTurn && !tds.exceededCpa;
}
