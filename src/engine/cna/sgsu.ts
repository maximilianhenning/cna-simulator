/**
 * Squadron Ground Support Units (SGSU) — S1 rule area 35.0.
 *
 * Sources (registered):
 * - S1, PDF page 52: [35.0] heading, commentary, general rule, [35.1]
 *   SGSU CHARACTERISTICS heading and the start of [35.11].
 * - S1, PDF page 53: [35.11] continuation through [35.29] (capacity table
 *   of 35.23, printed golden example, elimination/supply/refuel/reserve/
 *   capture/nationality/type-letter rules).
 *
 * Both page images were rendered at 150 DPI and visually verified.
 *
 * Interpretation notes (recorded, not official errata):
 * - 35.23 prints "⅓ more in reserve" and the table's ready capacities are
 *   all multiples of 3 (9/12/15/18), so the rounding of a non-multiple of 3
 *   is unprinted. `sgsuReserveAllowance` uses Math.ceil because the rule
 *   says a squadron "can always keep ⅓ more in reserve" (at least a third);
 *   the printed rows are unaffected (9→3, 12→4, 15→5, 18→6).
 * - 35.18 bars USAF SGSUs prior to Aug. 1, 1942. The repo has no
 *   Game-Turn→date mapping, so the earliest usable point is kept as the
 *   opaque label cross-referenced from aircraft.ts
 *   (`USAF_SGSU_EARLIEST_TURN_LABEL`, rule cna.34.82(A)).
 * - 35.23's Commonwealth rows depend on a date (1940–June '41 vs July 41–43);
 *   kept as opaque era labels (no turn→date mapping in the repo).
 */

import type { SourceReference } from '../../scenario/campaign.js';

export const SGSU_RULE_IDS = {
  general: 'cna.35.0',
  characteristics: 'cna.35.1',
  baseForSquadronPlanes: 'cna.35.11',
  vehicleMovementAndElimination: 'cna.35.12',
  arrivalAndReentry: 'cna.35.13',
  supplyRequirements: 'cna.35.14',
  firstLineTransportAttachment: 'cna.35.15',
  construction: 'cna.35.16',
  refuelRefit: 'cna.35.17',
  usafEarliestUse: 'cna.35.18',
  squadronComposition: 'cna.35.2',
  oneClassPerSquadron: 'cna.35.21',
  squadronReassignment: 'cna.35.22',
  capacityTable: 'cna.35.23',
  pilotAssignmentToSquadrons: 'cna.35.24',
  transferPhases: 'cna.35.25',
  reserves: 'cna.35.26',
  capturedPlanes: 'cna.35.27',
  italianGermanSeparation: 'cna.35.28',
  typeLetters: 'cna.35.29',
} as const;

export const SGSU_SOURCES: readonly SourceReference[] = [
  { sourceId: 'S1', pdfPage: 52, reference: '35.0 general rule; 35.1 heading; 35.11 start' },
  { sourceId: 'S1', pdfPage: 53, reference: '35.11 cont.; 35.12–35.29 incl. 35.23 capacity table and printed example' },
];

// ---------------------------------------------------------------------------
// 35.0 — General.
// ---------------------------------------------------------------------------

/** SGSUs maintain and supply the aircraft assigned to them. */
export const SGSU_MAINTAINS_AND_SUPPLIES_ASSIGNED_AIRCRAFT = true;
/** A single SGSU is limited to one class of airplane, and to the number of planes it may handle effectively. */
export const SGSU_LIMITED_TO_ONE_CLASS_AND_PLANES_IT_MAY_HANDLE = true;
/** SGSU counters are considered vehicles (medium trucks). */
export const SGSU_VEHICLE_CLASS = 'medium truck';
/** The SGSU's own CPA is printed on the counter. */
export const SGSU_OWN_CPA_PRINTED_ON_COUNTER = true;
/** SGSU counters have no combat values. */
export const SGSU_NO_COMBAT_VALUES = true;

// ---------------------------------------------------------------------------
// 35.11 — The SGSU counter is the base for the squadron's planes.
// ---------------------------------------------------------------------------

export const SGSU_COUNTER_IS_BASE_FOR_ALL_PLANES_OF_SQUADRON = true;
/** The SGSU counter is placed on the map at the squadron's location, usually an air facility. */
export const SGSU_COUNTER_PLACED_ON_MAP_USUALLY_AT_AIR_FACILITY = true;
/** The SGSU counter does not include the airplanes themselves. */
export const SGSU_COUNTER_DOES_NOT_INCLUDE_THE_AIRPLANES = true;

// ---------------------------------------------------------------------------
// 35.12 — Movement, stacking, and elimination.
// ---------------------------------------------------------------------------

/** SGSUs move in the Truck Convoy Phase. */
export const SGSU_MOVEMENT_PHASE = 'Truck Convoy Phase';
/** SGSUs have no Stacking Point Value. */
export const SGSU_NO_STACKING_POINT_VALUE = true;
/** SGSUs may stack freely with other units. */
export const SGSU_MAY_STACK_FREELY_WITH_OTHER_UNITS = true;
/** A squadron's plane-handling is limited by the Capacity Level of the air facility the SGSU is based at. */
export const SGSU_PLANE_HANDLING_LIMITED_BY_AIR_FACILITY_CAPACITY_LEVEL = true;
/** SGSUs have no combat strength of any type. */
export const SGSU_COMBAT_STRENGTH = 0;

/**
 * 35.12: if an enemy combat unit moves adjacent to an SGSU that has no
 * friendly combat unit stacked with it, the SGSU may react if possible; if
 * it cannot react, it is eliminated.
 */
export function sgsuEliminatedWhenAdjacentEnemyArrives(params: {
  enemyCombatUnitMovesAdjacent: boolean;
  friendlyCombatUnitStacked: boolean;
  canReact: boolean;
}): boolean {
  const { enemyCombatUnitMovesAdjacent, friendlyCombatUnitStacked, canReact } = params;
  if (!enemyCombatUnitMovesAdjacent) return false;
  if (friendlyCombatUnitStacked) return false;
  return !canReact;
}

// ---------------------------------------------------------------------------
// 35.13 — Arrival and re-entry.
// ---------------------------------------------------------------------------

/** SGSUs arrive per the player's orders (Case 34.8). */
export const SGSU_ARRIVAL_PER_PLAYER_ORDERS_CASE_34_8 = true;
/** The squadron ID designation on an SGSU is historical and not used. */
export const SGSU_SQUADRON_ID_DESIGNATION_HISTORICAL_NOT_USED = true;
/** An eliminated SGSU may be returned to play one Game-Turn later (per Case 34.8). */
export const SGSU_REENTRY_GAME_TURNS_LATER = 1;

export function sgsuMayReturnToPlay(gameTurnsSinceElimination: number): boolean {
  if (!Number.isInteger(gameTurnsSinceElimination) || gameTurnsSinceElimination < 0) {
    throw new RangeError('gameTurnsSinceElimination must be a non-negative integer');
  }
  return gameTurnsSinceElimination >= SGSU_REENTRY_GAME_TURNS_LATER;
}

// ---------------------------------------------------------------------------
// 35.14 — Supply.
// ---------------------------------------------------------------------------

/** Each SGSU must expend one Stores Point per Game-Turn. */
export const SGSU_STORES_POINTS_PER_GAME_TURN = 1;
/** Each SGSU requires one Fuel Point per Operations Stage. */
export const SGSU_FUEL_POINTS_PER_OPERATIONS_STAGE = 1;
/** Each SGSU requires one Water Point per Operations Stage. */
export const SGSU_WATER_POINTS_PER_OPERATIONS_STAGE = 1;

export interface SgsuSupplyAvailability {
  /** Stores Points available to the SGSU this Game-Turn. */
  readonly storesPoints: number;
  /** Fuel Points available to the SGSU this Operations Stage. */
  readonly fuelPoints: number;
  /** Water Points available to the SGSU this Operations Stage. */
  readonly waterPoints: number;
}

/**
 * 35.14: returns the supply categories the SGSU is short of (Stores per
 * Game-Turn; Fuel and Water per Operations Stage). An empty list means the
 * required supplies are present.
 */
export function sgsuMissingSupplies(supplies: SgsuSupplyAvailability): string[] {
  const missing: string[] = [];
  for (const [key, value] of Object.entries(supplies)) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`${key} must be a non-negative integer`);
    }
  }
  if (supplies.storesPoints < SGSU_STORES_POINTS_PER_GAME_TURN) missing.push('stores');
  if (supplies.fuelPoints < SGSU_FUEL_POINTS_PER_OPERATIONS_STAGE) missing.push('fuel');
  if (supplies.waterPoints < SGSU_WATER_POINTS_PER_OPERATIONS_STAGE) missing.push('water');
  return missing;
}

/** 35.14: SGSUs without the required supplies may not repair their planes. */
export function sgsuMayRepairPlanes(supplies: SgsuSupplyAvailability): boolean {
  return sgsuMissingSupplies(supplies).length === 0;
}

// ---------------------------------------------------------------------------
// 35.15 / 35.16 — Transport attachment and construction.
// ---------------------------------------------------------------------------

/** Truck units may be attached to an SGSU as First Line Transport. */
export const TRUCK_UNITS_MAY_ATTACH_TO_SGSU_AS_FIRST_LINE_TRANSPORT = true;
/** SGSUs may be used to construct air landing facilities and flying boat alighting areas (Case 24.7). */
export const SGSU_MAY_CONSTRUCT_AIR_LANDING_FACILITIES_CASE_24_7 = true;

// ---------------------------------------------------------------------------
// 35.17 — Refueling and refitting.
// ---------------------------------------------------------------------------

/** Only SGSUs can refuel or refit aircraft. */
export const ONLY_SGSUS_MAY_REFUEL_OR_REFIT_AIRCRAFT = true;
/** An aircraft may be refueled at ANY SGSU (its own squadron's base or another). */
export const AIRCRAFT_MAY_REFUEL_AT_ANY_SGSU = true;
/** Refitting at the assigned squadron's SGSU is the maximum-efficiency case. */
export const REFIT_AT_ASSIGNED_SGSU_NO_MODIFIER = 0;
/** 35.17: a plane that refits at an SGSU other than its assigned squadron adds one to the refit diroll. */
export const REFIT_AT_NON_ASSIGNED_SGSU_DIROLL_MODIFIER = 1;
/** Planes may not be refueled/refitted beyond the capacity of the air facility (Cases 36.12, 36.2, 36.3, 36.4). */
export const REFUEL_REFIT_LIMITED_BY_AIR_FACILITY_CAPACITY = true;

export function refuelAllowedAtSgsu(_planeAssignedSgsuId: string, refuelSgsuId: string): boolean {
  if (refuelSgsuId.length === 0) throw new RangeError('refuelSgsuId must be non-empty');
  return true; // any SGSU
}

/** 35.17: +1 diroll modifier when refitting at a non-assigned SGSU, else 0. */
export function refitDirollModifier(planeAssignedSgsuId: string, refitSgsuId: string): number {
  if (planeAssignedSgsuId.length === 0) throw new RangeError('planeAssignedSgsuId must be non-empty');
  if (refitSgsuId.length === 0) throw new RangeError('refitSgsuId must be non-empty');
  return planeAssignedSgsuId === refitSgsuId ? REFIT_AT_ASSIGNED_SGSU_NO_MODIFIER : REFIT_AT_NON_ASSIGNED_SGSU_DIROLL_MODIFIER;
}

// ---------------------------------------------------------------------------
// 35.18 — USAF SGSUs.
// ---------------------------------------------------------------------------

/** 35.18: USAF SGSUs may not be used prior to Aug. 1, 1942 (cross-ref Case 34.82(A); see aircraft.ts `USAF_SGSU_EARLIEST_TURN_LABEL`). */
export const USAF_SGSU_NOT_USABLE_PRIOR_TO_LABEL = 'Aug. 1, 1942';
export const USAF_SGSU_BARRED_PRIOR_TO_AUG_1_1942 = true;

// ---------------------------------------------------------------------------
// 35.21 — One class of aircraft per squadron.
// ---------------------------------------------------------------------------

export type SgsuSquadronClass = 'fighter' | 'bomber' | 'transport';
export type AssignablePlaneClass = 'fighter' | 'fighter-bomber' | 'bomber' | 'transport' | 'reconnaissance';

const SGSU_SQUADRON_CLASSES: readonly SgsuSquadronClass[] = ['fighter', 'bomber', 'transport'];
const ASSIGNABLE_PLANE_CLASSES: readonly AssignablePlaneClass[] = ['fighter', 'fighter-bomber', 'bomber', 'transport', 'reconnaissance'];

/**
 * 35.21: each squadron must contain the same class of aircraft (bomber,
 * fighter, or transport). Reconnaissance planes may be assigned anywhere;
 * fighter-bombers may be put into either a fighter or a bomber squadron.
 */
export function planeClassAllowedInSquadron(planeClass: AssignablePlaneClass, squadronClass: SgsuSquadronClass): boolean {
  if (!ASSIGNABLE_PLANE_CLASSES.includes(planeClass)) {
    throw new RangeError(`unknown planeClass: ${String(planeClass)}`);
  }
  if (!SGSU_SQUADRON_CLASSES.includes(squadronClass)) {
    throw new RangeError(`unknown squadronClass: ${String(squadronClass)}`);
  }
  if (planeClass === 'reconnaissance') return true;
  if (planeClass === 'fighter-bomber') return squadronClass === 'fighter' || squadronClass === 'bomber';
  return planeClass === squadronClass;
}

// ---------------------------------------------------------------------------
// 35.22 — Squadron reassignment.
// ---------------------------------------------------------------------------

/** Planes may not change squadron assignments except under 35.22(a)/(b). */
export const SQUADRON_REASSIGNMENT_FORBIDDEN_BY_DEFAULT = true;
/** 35.22(b) threshold: a squadron "falls below 50% ready Capacity". */
export const SQUADRON_READY_CAPACITY_TRANSFER_THRESHOLD = 0.5;

/** 35.22(b): strictly below 50% ready capacity (exactly 50% does not qualify). */
export function squadronFallsBelowHalfReadyCapacity(readyPlanes: number, readyCapacity: number): boolean {
  if (!Number.isInteger(readyPlanes) || readyPlanes < 0) throw new RangeError('readyPlanes must be a non-negative integer');
  if (!Number.isInteger(readyCapacity) || readyCapacity <= 0) throw new RangeError('readyCapacity must be a positive integer');
  return readyPlanes * 2 < readyCapacity;
}

/** 35.22(b): transfers may bring the squadron back to more than 50% capacity. */
export function squadronAboveHalfReadyCapacity(readyPlanes: number, readyCapacity: number): boolean {
  if (!Number.isInteger(readyPlanes) || readyPlanes < 0) throw new RangeError('readyPlanes must be a non-negative integer');
  if (!Number.isInteger(readyCapacity) || readyCapacity <= 0) throw new RangeError('readyCapacity must be a positive integer');
  return readyPlanes * 2 > readyCapacity;
}

export interface SquadronReassignmentException {
  /** (a) The squadron's SGSU has been eliminated → free transfer to any other squadron or to the reserve. */
  readonly sgsuEliminated: boolean;
  /** (b) The squadron falls below 50% ready capacity → planes may be transferred in from other squadrons. */
  readonly squadronBelowHalfReadyCapacity: boolean;
}

/** 35.22: a plane may change squadron assignment only under exception (a) or (b). */
export function planeMayChangeSquadronAssignment(exception: SquadronReassignmentException): boolean {
  return exception.sgsuEliminated || exception.squadronBelowHalfReadyCapacity;
}

/** 35.22: a reassigned plane gets a transfer mission unless the new SGSU is in the same hex. */
export function transferMissionRequiredForReassignment(planeHex: string, newSgsuHex: string): boolean {
  if (planeHex.length === 0) throw new RangeError('planeHex must be non-empty');
  if (newSgsuHex.length === 0) throw new RangeError('newSgsuHex must be non-empty');
  return planeHex !== newSgsuHex;
}

// ---------------------------------------------------------------------------
// 35.23 — Squadron capacity table (printed) and golden example.
// ---------------------------------------------------------------------------

export const CW_SGSU_ERA_EARLY_LABEL = "1940-June '41";
export const CW_SGSU_ERA_LATE_LABEL = 'July 41-43';
export type CommonwealthSgsuEraLabel = typeof CW_SGSU_ERA_EARLY_LABEL | typeof CW_SGSU_ERA_LATE_LABEL;
export type SgsuNationality = 'italian' | 'german' | 'commonwealth';

export interface SgsuCapacityRow {
  readonly label: string;
  readonly nationality: SgsuNationality;
  /** Opaque era label for Commonwealth rows (no Game-Turn→date mapping in the repo); undefined otherwise. */
  readonly eraLabel?: CommonwealthSgsuEraLabel;
  readonly readyCapacity: number;
  readonly reserveCapacity: number;
  readonly totalCapacity: number;
}

/** 35.23 capacity table (printed verbatim). */
export const SGSU_CAPACITY_TABLE_35_23: readonly SgsuCapacityRow[] = [
  { label: 'Italian Squadriglia', nationality: 'italian', readyCapacity: 9, reserveCapacity: 3, totalCapacity: 12 },
  { label: 'German Staffel', nationality: 'german', readyCapacity: 12, reserveCapacity: 4, totalCapacity: 16 },
  { label: "Commonwealth Squadron (1940-June '41)", nationality: 'commonwealth', eraLabel: CW_SGSU_ERA_EARLY_LABEL, readyCapacity: 15, reserveCapacity: 5, totalCapacity: 20 },
  { label: 'Commonwealth Squadron (July 41-43)', nationality: 'commonwealth', eraLabel: CW_SGSU_ERA_LATE_LABEL, readyCapacity: 18, reserveCapacity: 6, totalCapacity: 24 },
];

export function sgsuCapacityRow(nationality: SgsuNationality, eraLabel?: CommonwealthSgsuEraLabel): SgsuCapacityRow {
  if (nationality !== 'italian' && nationality !== 'german' && nationality !== 'commonwealth') {
    throw new RangeError(`unknown nationality: ${String(nationality)}`);
  }
  const rows = SGSU_CAPACITY_TABLE_35_23.filter((row) => row.nationality === nationality);
  if (rows.length === 1) {
    if (eraLabel !== undefined) throw new RangeError('eraLabel only applies to commonwealth rows');
    const only = rows[0];
    if (!only) throw new RangeError(`no capacity row for nationality: ${String(nationality)}`);
    return only;
  }
  if (eraLabel === undefined) throw new RangeError('commonwealth capacity requires an eraLabel');
  const row = rows.find((r) => r.eraLabel === eraLabel);
  if (!row) throw new RangeError(`unknown eraLabel: ${String(eraLabel)}`);
  return row;
}

/** 35.23: a squadron can always keep ⅓ more in reserve. Printed ready capacities are multiples of 3; ceil chosen for non-multiples (recorded interpretation). */
export function sgsuReserveAllowance(readyCapacity: number): number {
  if (!Number.isInteger(readyCapacity) || readyCapacity <= 0) throw new RangeError('readyCapacity must be a positive integer');
  return Math.ceil(readyCapacity / 3);
}

/** 35.23: maximum total planes (ready + reserve) for a given ready capacity. */
export function sgsuMaxTotalPlanes(readyCapacity: number): number {
  return readyCapacity + sgsuReserveAllowance(readyCapacity);
}

/** 35.23: is a total plane count within the squadron's limit for the given ready capacity? */
export function withinSgsuPlaneLimit(totalPlanes: number, readyCapacity: number): boolean {
  if (!Number.isInteger(totalPlanes) || totalPlanes < 0) throw new RangeError('totalPlanes must be a non-negative integer');
  return totalPlanes <= sgsuMaxTotalPlanes(readyCapacity);
}

/** 35.23 printed golden example: a squadron with a capacity of 12 may contain 16 planes — 12 ready and 4 (⅓ of 12) in reserve (incapable of performing a mission). */
export const SGSU_CAPACITY_EXAMPLE_35_23 = {
  readyCapacity: 12,
  readyPlanes: 12,
  reservePlanes: 4,
  maxTotalPlanes: 16,
} as const;

// ---------------------------------------------------------------------------
// 35.24 / 35.25 — Pilots and transfer phases.
// ---------------------------------------------------------------------------

/** 35.24: pilots of fighter and fighter-bomber planes are assigned to squadrons, not to specific planes. */
export const FIGHTER_AND_FB_PILOTS_ASSIGNED_TO_SQUADRONS_NOT_PLANES = true;
/** 35.24: pilots are given specific planes when they fly missions. */
export const PILOTS_GIVEN_SPECIFIC_PLANES_WHEN_FLYING_MISSIONS = true;

/** 35.25: assignment/transfer without flying is done in the Organization Phase. */
export const PLANE_TRANSFER_WHEN_NO_FLYING_NEEDED_PHASE = 'Organization Phase';
/** 35.25: assignment/transfer where flying is necessary is done in the Mission Deployment Segment as a transfer mission. */
export const PLANE_TRANSFER_WHEN_FLYING_NEEDED_PHASE = 'Mission Deployment Segment (as a transfer mission)';

export function planeTransferPhase(flyingNecessary: boolean): string {
  return flyingNecessary ? PLANE_TRANSFER_WHEN_FLYING_NEEDED_PHASE : PLANE_TRANSFER_WHEN_NO_FLYING_NEEDED_PHASE;
}

// ---------------------------------------------------------------------------
// 35.26 — Reserve planes.
// ---------------------------------------------------------------------------

/** 35.26: reserve planes may be readied and armed but cannot fly if the ready capacity of that squadron is flying. */
export function reservePlaneMayFlyWhileReadyCapacityFlying(readyCapacityOfSquadronFlying: boolean): boolean {
  return !readyCapacityOfSquadronFlying;
}
/** 35.26: reserves may not scramble. */
export const RESERVE_PLANES_MAY_NOT_SCRAMBLE = true;
/** 35.26: reserves may use emergency flight (Case 37.3). */
export const RESERVE_PLANES_MAY_USE_EMERGENCY_FLIGHT_CASE_37_3 = true;
/** 35.23 parenthetical: reserve planes are incapable of performing a mission. */
export const RESERVE_PLANES_INCAPABLE_OF_PERFORMING_A_MISSION = true;

// ---------------------------------------------------------------------------
// 35.27 — Captured planes.
// ---------------------------------------------------------------------------

/** 35.27: if an SGSU is eliminated and planes are on the ground with it, the planes are captured. */
export function planesCapturedWhenSgsuEliminated(sgsuEliminated: boolean, planesOnGroundWithSgsu: number): number {
  if (!Number.isInteger(planesOnGroundWithSgsu) || planesOnGroundWithSgsu < 0) {
    throw new RangeError('planesOnGroundWithSgsu must be a non-negative integer');
  }
  return sgsuEliminated ? planesOnGroundWithSgsu : 0;
}

/** 35.27: captured planes may be used by the opposing player one Game-Turn later. */
export const CAPTURED_PLANES_USABLE_BY_OPPONENT_GAME_TURNS_LATER = 1;

export function capturedPlanesUsableByOpponentAfter(gameTurnsSinceCapture: number): boolean {
  if (!Number.isInteger(gameTurnsSinceCapture) || gameTurnsSinceCapture < 0) {
    throw new RangeError('gameTurnsSinceCapture must be a non-negative integer');
  }
  return gameTurnsSinceCapture >= CAPTURED_PLANES_USABLE_BY_OPPONENT_GAME_TURNS_LATER;
}

/** 35.27: alternatively the opponent may destroy captured planes as he sees fit. */
export const CAPTURED_PLANES_MAY_BE_DESTROYED_AT_OPPONENTS_OPTION = true;

// ---------------------------------------------------------------------------
// 35.28 — Italian/German separation.
// ---------------------------------------------------------------------------

export type SquadronNationality = 'italian' | 'german';

/**
 * 35.28: Italian and German planes may not coexist in the same squadron;
 * an Italian squadron may consist entirely of German planes (not vice versa).
 */
export function sgsuNationalityCompositionAllowed(squadronNationality: SquadronNationality, planeNationality: SquadronNationality): boolean {
  if (squadronNationality !== 'italian' && squadronNationality !== 'german') {
    throw new RangeError(`unknown squadronNationality: ${String(squadronNationality)}`);
  }
  if (planeNationality !== 'italian' && planeNationality !== 'german') {
    throw new RangeError(`unknown planeNationality: ${String(planeNationality)}`);
  }
  if (planeNationality === squadronNationality) return true;
  return squadronNationality === 'italian' && planeNationality === 'german';
}

// ---------------------------------------------------------------------------
// 35.29 — Historical type letters (flavor; no game effect).
// ---------------------------------------------------------------------------

/** 35.29: German SGSUs are distinguishable by type letters: JG=Fighters, St.G=Dive Bombers, KG=Bombers, ZG=Fighter-Bombers, H/F=Recon. */
export const GERMAN_SGSU_TYPE_LETTERS_35_29 = {
  JG: 'Fighters',
  'St.G': 'Dive Bombers',
  KG: 'Bombers',
  ZG: 'Fighter-Bombers',
  H: 'Recon',
  F: 'Recon',
} as const;
/** 35.29: Commonwealth and Italian SGSUs are indistinguishable as to the type of plane handled. */
export const CW_AND_ITALIAN_SGSU_TYPE_INDISTINGUISHABLE = true;
/** 35.29: German SGSUs are distinguishable by type letters. */
export const GERMAN_SGSU_TYPE_DISTINGUISHABLE = true;
