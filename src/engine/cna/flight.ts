/**
 * Flight — S1 rule area 37.0.
 *
 * Sources (registered):
 * - S1, PDF page 54: [37.0] heading and general rule; [37.1] cases 37.11–37.17
 *   (range, moving a plane, counters in the target hex, scramble, fuel/refit
 *   requirements, fuel exhaustion, ammunition); [37.2] cases 37.21–37.24
 *   (range limits, storm hexes, return to base of origin and crash landing,
 *   air-facility/SGSU capability limits); [37.3] cases 37.31–37.35 (emergency
 *   flight: trigger, fueled-only including reserves, escape rolls, out-of-
 *   sequence double range, immediate exercise); [37.4] Distance Charts heading.
 * - S1, PDF page 55: [37.31] continuation ("readied plus reserve … an Italian
 *   SGSU can handle refueling chores for a total of 12 planes … in a given
 *   Operations Stage or 12 planes in a given Strategic Maintenance Phase").
 *
 * Page 54 was rendered at 150 DPI in three column crops (top/bottom halves) and
 * the top strip of page 55; every case transcribed below was visually verified
 * against those page images.
 *
 * Interpretation notes (recorded, not official errata):
 * - 37.23's second crash-landing roll prints only the pilot-survival window
 *   (1 or 2). The 3–6 complement is recorded here as "neither survives", the
 *   only reading consistent with the printed survival condition.
 * - 37.33 names "bomber, recon, or transport" for the 1–2 escape window.
 *   Per 34.0's grouping ("bombers incl. night bombing, dive-bombers"), the
 *   night-bomber, dive-bomber, and torpedo-bomber families are treated as
 *   bombers here. The flying-boat family is not named by 37.33 and is
 *   rejected with a RangeError rather than guessed.
 * - 37.4's Air Distance Table lives on the Charts and Tables (track/data,
 *   untranscribed). `requireAirDistanceTable` throws loudly instead of
 *   inventing distances; hexes are counted by path per 37.12.
 */

import type { SourceReference } from '../../scenario/campaign.js';
import type { Weather } from '../../scenario/weather.js';
import {
  PLANE_TYPE_FAMILIES,
  TRANSFER_MISSION_RANGE_MULTIPLIER,
} from './aircraft.js';
import { MissingCanonicalDataError } from './state.js';
import { SGSU_CAPACITY_TABLE_35_23 } from './sgsu.js';

export const FLIGHT_RULE_IDS = {
  general: 'cna.37.0',
  mechanicsOfFlight: 'cna.37.1',
  range: 'cna.37.11',
  movingAPlane: 'cna.37.12',
  countersInTargetHex: 'cna.37.13',
  scramble: 'cna.37.14',
  fueledAndRefittedToFly: 'cna.37.15',
  fuelExhaustedByAnyFlight: 'cna.37.16',
  ammunitionOptional: 'cna.37.17',
  restrictionsOnFlight: 'cna.37.2',
  neverExceedRange: 'cna.37.21',
  stormHexes: 'cna.37.22',
  returnToBaseOfOrigin: 'cna.37.23',
  capabilityLimits: 'cna.37.24',
  emergencyFlight: 'cna.37.3',
  emergencyTrigger: 'cna.37.31',
  emergencyFueledOnly: 'cna.37.32',
  emergencyEscapeRoll: 'cna.37.33',
  emergencyOutOfSequenceDoubleRange: 'cna.37.34',
  emergencyImmediate: 'cna.37.35',
  distanceCharts: 'cna.37.4',
} as const;

export const FLIGHT_SOURCES: readonly SourceReference[] = [
  {
    sourceId: 'S1',
    pdfPage: 54,
    reference:
      '37.0 general rule; 37.1 cases 37.11-37.17; 37.2 cases 37.21-37.24; 37.3 cases 37.31-37.35; 37.4 Distance Charts',
  },
  {
    sourceId: 'S1',
    pdfPage: 55,
    reference:
      '37.31 continuation (readied plus reserve; Italian SGSU refuels 12 planes per Operations Stage / Strategic Maintenance Phase)',
  },
];

/** A plane family as listed by 34.0 (PLANE_TYPE_FAMILIES). */
type PlaneType = (typeof PLANE_TYPE_FAMILIES)[number];

/** 37.13: the segments in which flight missions are flown (ids per src/scenario/sequence.ts). */
export const FLIGHT_SEGMENT_NODE_IDS_37_13 = [
  'mission-deployment',
  'malta-raid',
  'convoy-bombing',
] as const;

// ---------------------------------------------------------------------------
// 37.0 general rule
// ---------------------------------------------------------------------------

/** 37.0: a flight is an operational movement of planes from a given hex to a given hex. */
export const FLIGHT_IS_OPERATIONAL_MOVEMENT_BETWEEN_GIVEN_HEXES = true;
/** 37.0: the flight path (in hexes) is noted so CAP can intercept (see 41.0). */
export const FLIGHT_PATH_NOTED_FOR_CAP_INTERCEPTION = true;
/** 37.0: planes must be refueled in order to fly (see 37.15/37.16). */
export const PLANES_MUST_BE_REFUELED_TO_FLY = true;
/** 37.0: except transfer missions, planes must be refitted to fly again after any other mission. */
export const NON_TRANSFER_PLANES_MUST_BE_REFITTED_TO_FLY_AGAIN = true;
/** 37.0: flight is never affected by ground units, except flak fire (see 46.0). */
export const FLIGHT_NEVER_AFFECTED_BY_GROUND_UNITS_EXCEPT_FLAK = true;

// ---------------------------------------------------------------------------
// 37.1 mechanics of flight
// ---------------------------------------------------------------------------

/** 37.11: every plane has a range (Case 34.11) — how far it may fly in any one direction. */
export const EVERY_PLANE_HAS_A_RANGE_37_11 = true;

/** Kind of flight: a normal mission, a transfer mission (37.11/37.21/37.31), or an emergency flight (37.31: a transfer mission flown out of sequence). */
export type FlightMissionKind = 'mission' | 'transfer' | 'emergency';

/**
 * 37.11 + 37.21 + 37.34: effective one-way range in hexes.
 * A transfer mission may double the range for the one-way flight (37.11/37.21);
 * an emergency flight is a transfer mission and may be flown up to double range (37.31/37.34).
 */
export function effectiveFlightRangeHexes(rangeHexes: number, missionKind: FlightMissionKind): number {
  requireHexCount(rangeHexes, 'rangeHexes');
  if (missionKind === 'mission') return rangeHexes;
  if (missionKind === 'transfer' || missionKind === 'emergency') {
    return TRANSFER_MISSION_RANGE_MULTIPLIER * rangeHexes;
  }
  throw new RangeError(`unknown FlightMissionKind: ${String(missionKind)}`);
}

/**
 * 37.0 + 37.12 + 37.21: a flight path of `distanceHexes` hexes (counted using ANY
 * path from the base/air facility, 37.12) may not exceed the range in any one
 * direction unless it is a transfer mission (37.21).
 */
export function flightPathWithinRange(
  distanceHexes: number,
  rangeHexes: number,
  missionKind: FlightMissionKind,
): boolean {
  requireHexCount(distanceHexes, 'distanceHexes');
  return distanceHexes <= effectiveFlightRangeHexes(rangeHexes, missionKind);
}

/**
 * 37.13: one aircraft counter per CLASS of plane is placed in the target hex
 * (see aircraft.ts `aircraftCountersForTargetHex`, rule cna.34.73); missions are
 * recorded per squadron. Flight takes place in the Mission Deployment Segment of
 * the Land Support Air Phase, or the Malta and Convoy Bombing Segments of the
 * Strategic Air Stage (FLIGHT_SEGMENT_NODE_IDS_37_13).
 */
export const ONE_AIRCRAFT_COUNTER_PER_PLANE_CLASS_IN_TARGET_HEX_37_13 = true;
export const MISSIONS_RECORDED_PER_SQUADRON_37_13 = true;

/** 37.14: a scramble is planes on the ground taking off to counterattack a nearby air threat (Case 40.3, not yet implemented). */
export const SCRAMBLE_IS_A_FORM_OF_FLIGHT_37_14 = true;

/**
 * 37.0 + 37.15: no plane may fly unless it has been fueled; other than units
 * flying transfer missions, no plane may fly unless it has been refitted
 * (see 37.32; an emergency flight is a transfer mission per 37.31, so it
 * needs fuel but not a refit).
 */
export function planeMayFly(fueled: boolean, refitted: boolean, missionKind: FlightMissionKind): boolean {
  if (!fueled) return false;
  if (missionKind === 'transfer' || missionKind === 'emergency') return true;
  if (missionKind === 'mission') return refitted;
  throw new RangeError(`unknown FlightMissionKind: ${String(missionKind)}`);
}

/**
 * 37.16: a fueled plane that flies ANY distance uses ALL its Fuel (see
 * aircraft.ts `fuelPointsConsumedPerMission`, rule cna.34.17) and must be
 * refueled in order to fly again. A plane that flies zero hexes keeps its fuel.
 */
export function fueledAfterFlight(wasFueled: boolean, distanceFlownHexes: number): boolean {
  requireHexCount(distanceFlownHexes, 'distanceFlownHexes');
  if (wasFueled && distanceFlownHexes > 0) return false;
  return wasFueled;
}

/** 37.17: planes may be flown without Ammunition (dangerous). */
export const AMMUNITION_NOT_REQUIRED_TO_FLY_37_17 = true;

// ---------------------------------------------------------------------------
// 37.2 restrictions on flight
// ---------------------------------------------------------------------------

/**
 * 37.22: no plane may fly into or out of a sandstorm or rainstorm hex.
 * Only 'normal' and 'hot' weather allow flight through a hex.
 */
export function flightAllowedInWeather(weather: Weather): boolean {
  return weather === 'normal' || weather === 'hot';
}

/** 37.23: planes must return to their base of origin. */
export const PLANES_MUST_RETURN_TO_BASE_OF_ORIGIN_37_23 = true;

/**
 * 37.23: ONLY if the base of origin has been so reduced that it cannot hold the
 * returning planes may they attempt to land elsewhere; if such a plane cannot
 * land at any air facility it must crash land as close to an air facility as it can get.
 */
export function mayAttemptToLandElsewhere(baseOfOriginCanHoldReturningPlanes: boolean): boolean {
  return !baseOfOriginCanHoldReturningPlanes;
}

/** 37.23 crash-landing die-roll outcomes. */
export type CrashLandOutcome =
  | 'plane-and-pilot-survive'
  | 'pilot-survives-plane-lost'
  | 'neither-survives';

/** 37.23: plane and pilot recovered during the NEXT Operations Stage. */
export const CRASH_LAND_RECOVERY_OPSTAGES_LATER = 1;
/** 37.23: after recovery, plane and pilot may be ready to fly in the FOLLOWING Operations Stage (pending refitting etc.). */
export const CRASH_LAND_READY_AGAIN_OPSTAGES_LATER = 2;
/** 37.23: a pilot who survives alone may return to play ONE Game-Turn following his crash. */
export const CRASH_PILOT_RETURN_GAME_TURNS_LATER = 1;

/**
 * 37.23 crash-landing roll: roll one die — 1/2/3 the plane AND pilot survive;
 * 4/5/6 roll again — 1/2 the pilot survives the crash (plane lost); any other
 * second roll means neither survives (complement of the printed 1–2 window;
 * see interpretation notes).
 */
export function crashLandOutcome(firstRoll: number, secondRoll?: number): CrashLandOutcome {
  requireDieRoll(firstRoll, 'firstRoll');
  if (firstRoll <= 3) return 'plane-and-pilot-survive';
  if (secondRoll === undefined) {
    throw new RangeError('secondRoll is required when the first roll is 4-6 (plane does not survive)');
  }
  requireDieRoll(secondRoll, 'secondRoll');
  return secondRoll <= 2 ? 'pilot-survives-plane-lost' : 'neither-survives';
}

/**
 * 37.24: no planes may fly in excess of an air facility's capability level, nor
 * in excess of an SGSU's ready capacity (Case 33.23). Printed example: five
 * SGSUs on an airfield whose capability level has been reduced to two — only
 * two may refit/ready planes, the other three are forced inactive.
 */
export function sgsusThatMayRefitAndReadyPlanes(
  airFacilityCapabilityLevel: number,
  sgsusOnAirfield: number,
): number {
  requireNonNegativeInt(airFacilityCapabilityLevel, 'airFacilityCapabilityLevel');
  requireNonNegativeInt(sgsusOnAirfield, 'sgsusOnAirfield');
  return Math.min(airFacilityCapabilityLevel, sgsusOnAirfield);
}

/** 37.24 printed example: five SGSUs, facility capability level two. */
export const SGSU_CAPACITY_REDUCED_EXAMPLE_37_24 = {
  sgsusOnAirfield: 5,
  airFacilityCapabilityLevel: 2,
  sgsusThatMayRefitAndReadyPlanes: 2,
  forcedInactive: 3,
} as const;

/**
 * 37.24: no more planes may fly on a mission than the SGSU's ready capacity,
 * regardless of ready reserves. Printed example: an Italian squadron could send
 * no more than NINE planes on a mission regardless of how many it has ready in reserve.
 */
export function maxPlanesOnMissionFromSgsu(
  sgsuReadyCapacity: number,
  planesReadyIncludingReserves: number,
): number {
  requireNonNegativeInt(sgsuReadyCapacity, 'sgsuReadyCapacity');
  requireNonNegativeInt(planesReadyIncludingReserves, 'planesReadyIncludingReserves');
  return Math.min(sgsuReadyCapacity, planesReadyIncludingReserves);
}

function italianSgsuCapacityRow(): (typeof SGSU_CAPACITY_TABLE_35_23)[number] {
  const row = SGSU_CAPACITY_TABLE_35_23.find((r) => r.nationality === 'italian');
  if (!row) {
    throw new MissingCanonicalDataError(
      'sgsu-capacity-35.23-italian-row',
      'cna.37.24',
      'Italian Squadriglia row missing from SGSU_CAPACITY_TABLE_35_23 (rule cna.35.23)',
    );
  }
  return row;
}

/** 37.24 printed example derived from the 35.23 capacity table: Italian Squadriglia (9 ready / 3 reserve / 12 total) may send at most 9 planes on a mission. */
export const ITALIAN_SGSU_MISSION_LIMIT_EXAMPLE_37_24 = (() => {
  const row = italianSgsuCapacityRow();
  return {
    sgsuReadyCapacity: row.readyCapacity,
    sgsuReserveCapacity: row.reserveCapacity,
    planesReadyIncludingReserves: row.totalCapacity,
    maxPlanesOnOneMission: maxPlanesOnMissionFromSgsu(row.readyCapacity, row.totalCapacity),
  } as const;
})();

// ---------------------------------------------------------------------------
// 37.3 emergency flight
// ---------------------------------------------------------------------------

/** 37.31: if an enemy land combat unit moves adjacent to a friendly air facility with readied planes in danger of destruction/capture, the readied planes may attempt an emergency flight — and an emergency flight IS a transfer mission (readied plus reserve). */
export const EMERGENCY_FLIGHT_IS_A_TRANSFER_MISSION_37_31 = true;

/**
 * 37.31 (S1 PDF 55): an emergency flight may use readied PLUS reserve planes, so
 * an SGSU can handle the refueling chores for ready + reserve planes in a given
 * Operations Stage (or Strategic Maintenance Phase), regardless of squadron assignment.
 */
export function sgsuEmergencyFlightRefuelTotal(sgsuReadyCapacity: number, sgsuReserveCapacity: number): number {
  requireNonNegativeInt(sgsuReadyCapacity, 'sgsuReadyCapacity');
  requireNonNegativeInt(sgsuReserveCapacity, 'sgsuReserveCapacity');
  return sgsuReadyCapacity + sgsuReserveCapacity;
}

/** 37.31 printed example (S1 PDF 55): an Italian SGSU refuels 12 planes per Operations Stage / per Strategic Maintenance Phase. */
export const ITALIAN_SGSU_EMERGENCY_REFUEL_EXAMPLE_37_31 = (() => {
  const row = italianSgsuCapacityRow();
  const total = sgsuEmergencyFlightRefuelTotal(row.readyCapacity, row.reserveCapacity);
  return {
    sgsuReadyCapacity: row.readyCapacity,
    sgsuReserveCapacity: row.reserveCapacity,
    planesRefuelablePerOperationsStage: total,
    planesRefuelablePerStrategicMaintenancePhase: total,
  } as const;
})();

/**
 * 37.32: only fueled planes — INCLUDING reserves — may make an emergency flight.
 * The reserve flag does not relax the fuel requirement.
 */
export function onlyFueledPlanesMayMakeEmergencyFlight(fueled: boolean): boolean {
  return fueled;
}

/** 37.33 escape windows: fighter or fighter-bomber escapes on 1/2/3; bomber, recon, or transport escapes on 1/2; any other roll the plane must remain on the ground. */
export const EMERGENCY_FLIGHT_ESCAPE_ROLLS_37_33 = {
  fighterOrFighterBomberEscapesOn: [1, 2, 3],
  bomberReconOrTransportEscapesOn: [1, 2],
} as const;

/**
 * 37.33: assign pilots and roll once per plane (one die). A fighter or
 * fighter-bomber rolling 1/2/3 escapes; a bomber, recon, or transport rolling
 * 1/2 escapes; any other roll the plane must remain on the ground.
 * Bomber sub-families (night/dive/torpedo) count as bombers per 34.0's
 * grouping; the flying-boat family is not named by 37.33 and is rejected.
 */
export function emergencyFlightEscapeRoll(planeType: PlaneType, dieRoll: number): boolean {
  if (!PLANE_TYPE_FAMILIES.includes(planeType)) {
    throw new RangeError(`unknown plane type for 37.33: ${String(planeType)}`);
  }
  requireDieRoll(dieRoll, 'dieRoll');
  if (planeType === 'fighter' || planeType === 'fighter-bomber') return dieRoll <= 3;
  if (
    planeType === 'bomber' ||
    planeType === 'night-bomber' ||
    planeType === 'dive-bomber' ||
    planeType === 'torpedo-bomber' ||
    planeType === 'reconnaissance' ||
    planeType === 'transport'
  ) {
    return dieRoll <= 2;
  }
  throw new RangeError(`plane type not named by 37.33: ${String(planeType)}`);
}

/** 37.34: an emergency flight follows all normal flight rules except that it is out of sequence. */
export const EMERGENCY_FLIGHT_FOLLOWS_NORMAL_FLIGHT_RULES_OUT_OF_SEQUENCE_37_34 = true;
/** 37.34: an emergency flight may be flown up to DOUBLE range (handled by effectiveFlightRangeHexes with kind 'emergency'). */
export const EMERGENCY_FLIGHT_MAX_RANGE_MULTIPLIER_37_34 = TRANSFER_MISSION_RANGE_MULTIPLIER;

/**
 * 37.35: the emergency-flight option must be exercised immediately — if the
 * enemy unit moves adjacent and the player does not roll for emergency flight
 * prior to the movement of another enemy unit, all planes are stuck on the ground.
 */
export function emergencyFlightOptionAvailable(
  enemyLandCombatUnitMovedAdjacent: boolean,
  rolledBeforeNextEnemyUnitMoved: boolean,
): boolean {
  return enemyLandCombatUnitMovedAdjacent && rolledBeforeNextEnemyUnitMoved;
}

/** 37.35: when the option is missed, all planes on that air facility are stuck on the ground. */
export const PLANES_STUCK_ON_GROUND_WHEN_OPTION_MISSED_37_35 = true;

// ---------------------------------------------------------------------------
// 37.4 distance charts
// ---------------------------------------------------------------------------

/**
 * 37.4: the Air Distance Table is on the Charts and Tables (track/data has not
 * transcribed it). Counting hexes is a chore (37.4), so hexes are counted by
 * path per 37.12; this accessor throws loudly rather than inventing distances.
 */
export function requireAirDistanceTable(): never {
  throw new MissingCanonicalDataError(
    'air-distance-table',
    'cna.37.4',
    '37.4: the Air Distance Table is printed on the Charts and Tables (track/data, untranscribed); count hexes using any path from the base/air facility per 37.12 instead',
  );
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function requireHexCount(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer (hexes), got ${String(value)}`);
  }
}

function requireNonNegativeInt(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer, got ${String(value)}`);
  }
}

function requireDieRoll(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 1 || value > 6) {
    throw new RangeError(`${name} must be an integer die roll in [1,6], got ${String(value)}`);
  }
}
