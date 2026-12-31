/**
 * S1 rule area 34.0 — The Aircraft (planes, pilots, squadrons, counters,
 * airforce reinforcements and withdrawals).
 *
 * Source attribution (registered sources only; all text visually verified
 * against rendered page images):
 * - S1 PDF page 51: rule area [34.0] THE AIRCRAFT begins lower-left — 34.0
 *   general (individual aircraft, ~seven plane types, Squadron Ground Support
 *   Unit bases, ratings), 34.11–34.19 (range incl. the printed Me109E example,
 *   multiple range loads, TacAir, bombload, transport capacity, maneuver, fuel
 *   consumption, mission capability, chart 34.6 pointer), 34.2 Fighters
 *   (34.21–34.24), 34.3 Bombers (34.31–34.36), 34.4 Flying-boats, 34.5
 *   Transports (34.51). S1 PDF page 52 begins with 34.52.
 * - S1 PDF page 52: 34.52–34.53 (transport capacity incl. the printed Ju52
 *   example, transport helplessness), [34.6] AIRCRAFT CHARACTERISTICS CHARTS
 *   pointer, [34.7] AIRCRAFT COUNTERS (34.71–34.75), [34.8] AIRFORCE
 *   REINFORCEMENTS AND WITHDRAWALS (34.81–34.85 incl. the printed January 1941
 *   Commonwealth 59-plane example; 34.86–34.89 are charts and deferred to
 *   track/data), and rule area [35.0] begins lower-right.
 * - Aircraft Characteristics Charts: chart 34.6 (German chart [4.44b] and
 *   Commonwealth/Italian [4.44c], S1 PDF 144 ff.) and schedules/tables
 *   34.86–34.89 are DATA owned by track/data and are NOT transcribed here;
 *   every function that would need them fails loudly with
 *   MissingCanonicalDataError instead of inventing ratings.
 *
 * Interpretation notes (recorded, not invented):
 * - 34.11 range is checked INDEPENDENTLY on the outbound leg (base→mission
 *   hex) and the return leg (mission hex→base): "Planes may not save hexes not
 *   flown (within a plane's Range) going out and use them coming back" — the
 *   printed example says an Me109E that flies only 10 hexes out still has a
 *   Range of 41 on return, not 41 + 31 = 72. Transfer missions (moving from
 *   one air facility to the next) may be flown up to twice the listed range.
 *   Generally all planes must return to their Base of origin (the printed
 *   example's second reason for rejecting the A0915 airfield).
 * - 34.81(A) "No more than 10% of a month's airplane reinforcements may be sent
 *   to Malta": implemented as floor(total × 10 / 100) — the largest whole
 *   number of planes that is ≤ 10% of the month's total. The printing does not
 *   state a rounding rule; floor is the conservative reading of "no more
 *   than", recorded here rather than filed as an SI because the ≤ reading is
 *   unambiguous (any rounding up would exceed 10%).
 * - 34.81(B) "No airplane reinforcements may be sent to a Malta/N African
 *   Off-map air facility in excess of the facility's current squadron
 *   capacity": implemented as sentToFacility ≤ facilityCurrentSquadronCapacity.
 * - 34.82(B) Commonwealth SGSU limit: ceil(on-map planes ÷ 12) + 2 — the
 *   printed example "438 ÷ 12 = 36½ + 2 = 39 (rounded up)" confirms ceil on
 *   the division before adding 2. 34.82 Axis A/B: ceil(on-map planes ÷ 10),
 *   printed example 286 → 29.
 * - 34.82(A) USAF SGSUs (historical "USAAF" designations, CPA 30) "may not be
 *   brought in until August, 1942 (9/91 Game-Turn)": the turn label is kept as
 *   the opaque string USAF_SGSU_EARLIEST_TURN_LABEL — the repo has no
 *   turn→date mapping (same precedent as 20.77/28.24), so no turn comparison
 *   is invented.
 * - 34.84 airplane reinforcements "must be divided amongst the weeks as evenly
 *   as possible" and "need only divide the total by four, not twelve":
 *   splitAirplaneReinforcementsEvenly uses the same floor-plus-remainder-to-
 *   earliest-weeks pattern as splitReplacementPointsEvenly (20.74); the
 *   divisor-4 reading of "by four, not twelve" is exported as
 *   AIRPLANE_REINFORCEMENT_GAME_TURN_WEEKS = 4.
 * - 34.85 squadron withdrawal timing "at the beginning of the indicated
 *   month" likewise has no turn→month mapping in the repo; the schedule itself
 *   (chart 34.86) is track/data's, so only the opaque timing string and the
 *   removal rules are modeled here.
 */

import type { Side } from '../types.js';
import type { SourceReference } from '../../scenario/campaign.js';
import { MissingCanonicalDataError } from './state.js';

export const AIRCRAFT_RULE_IDS = {
  general: 'cna.34.0',
  range: 'cna.34.11',
  multipleRangeLoads: 'cna.34.12',
  tacAirRating: 'cna.34.13',
  bombload: 'cna.34.14',
  transportCapacityRating: 'cna.34.15',
  maneuverRating: 'cna.34.16',
  fuelConsumptionRating: 'cna.34.17',
  missionCapabilityRating: 'cna.34.18',
  ratingsOnChart346: 'cna.34.19',
  fighters: 'cna.34.2',
  fighterAndFighterBomberClasses: 'cna.34.21',
  capAndStrafing: 'cna.34.22',
  pilotAssignment: 'cna.34.23',
  reconnaissanceFighters: 'cna.34.24',
  bombers: 'cna.34.3',
  bomberClasses: 'cna.34.31',
  bombingMissions: 'cna.34.32',
  bomberSubtypes: 'cna.34.33',
  diveBombers: 'cna.34.34',
  bombersNeverInitiateAirToAir: 'cna.34.35',
  bomberTransport: 'cna.34.36',
  flyingBoats: 'cna.34.4',
  transports: 'cna.34.5',
  transportUse: 'cna.34.51',
  transportCapacityRule: 'cna.34.52',
  transportsNeverInitiate: 'cna.34.53',
  characteristicsCharts: 'cna.34.6',
  counters: 'cna.34.7',
  countersNotIndividualPlanes: 'cna.34.71',
  groundPlanesOnCompositionSheet: 'cna.34.72',
  oneCounterPerClassInTargetHex: 'cna.34.73',
  eliminationAdjustsSheetTotal: 'cna.34.74',
  airToAirMayUseIndividualCounters: 'cna.34.75',
  airforceReinforcementsAndWithdrawals: 'cna.34.8',
  reinforcementFacilities: 'cna.34.81',
  sgsuArrivalsAndLimits: 'cna.34.82',
  pilotReinforcements: 'cna.34.83',
  airplaneReinforcements: 'cna.34.84',
  commonwealthSquadronWithdrawals: 'cna.34.85',
} as const;

export const AIRCRAFT_SOURCES: readonly SourceReference[] = [
  {
    sourceId: 'S1',
    pdfPage: 51,
    reference:
      '34.0–34.19 general aircraft/range/ratings (incl. printed 34.11 Me109E example); 34.2 Fighters 34.21–34.24; 34.3 Bombers 34.31–34.36; 34.4 Flying-boats; 34.5 Transports 34.51',
  },
  {
    sourceId: 'S1',
    pdfPage: 52,
    reference:
      '34.52–34.53 transport capacity (printed Ju52 example) and helplessness; 34.6 chart pointer; 34.7 counters 34.71–34.75; 34.8 reinforcements/withdrawals 34.81–34.85 (incl. printed January 1941 CW 59-plane example); 34.86–34.89 charts deferred to track/data',
  },
];

/* ------------------------------------------------ *
 * 34.0 — General aircraft model                    *
 * ------------------------------------------------ */

/** 34.0: CNA models individual aircraft (not squadrons of counters). */
export const INDIVIDUAL_AIRCRAFT_MODELED = true;

/** 34.0: the ~seven plane types (fighters, fighter-bombers, bombers incl. night bombing, dive-bombers, transports, pure reconnaissance, flying boats). */
export const PLANE_TYPE_FAMILIES = [
  'fighter',
  'fighter-bomber',
  'bomber',
  'night-bomber',
  'dive-bomber',
  'torpedo-bomber',
  'transport',
  'reconnaissance',
  'flying-boat',
] as const;

/** 34.73: the three aircraft-counter classes (fighter, bomber, transport). */
export type PlaneClass = 'fighter' | 'bomber' | 'transport';
export const PLANE_CLASSES: readonly PlaneClass[] = ['fighter', 'bomber', 'transport'];

/** 34.0: each plane is assigned to a Squadron Ground Support Unit base on one of these facility types. */
export type AirFacilityType =
  | 'airfield'
  | 'air-landing-strip'
  | 'flying-boat-base'
  | 'flying-boat-alighting-area';
export const AIR_FACILITY_TYPES: readonly AirFacilityType[] = [
  'airfield',
  'air-landing-strip',
  'flying-boat-base',
  'flying-boat-alighting-area',
];

/**
 * 34.0/34.19: shape of a chart-34.6 row (range, TacAir, maneuver, bombload,
 * fuel consumption, mission capability). Declared here as a TYPE only — the
 * actual numbers live on chart 34.6 (S1 PDF 144 ff.), transcribed by
 * track/data; requireAircraftCharacteristics throws until that data exists.
 */
export interface AircraftCharacteristics {
  readonly planeType: string;
  /** 34.11/34.12: listed range(s) in hexes; more than one when the plane has increased fuel capacity or bombload variants. */
  readonly rangeHexes: readonly number[];
  /** 34.13: tactical air combat rating; parenthesized values may not initiate air-to-air. */
  readonly tacAir: number;
  readonly tacAirParenthesized: boolean;
  /** 34.16: abstract maneuver rating, always relative to other planes. */
  readonly maneuver: number;
  /** 34.14: bombload in Bomb Points (tonnage, not actual tons); torpedo capacity listed along with bombload. */
  readonly bombLoadPoints: number;
  readonly torpedoCapacity?: number;
  /** 34.17: Fuel Points required per mission or emergency flight. */
  readonly fuelConsumptionPoints: number;
  /** 34.15/34.52: transport capacity in TOE strength points and/or supply tons. */
  readonly transportCapacity?: TransportCapacity;
  /** 34.18: types of missions the plane may undertake (see 39.0). */
  readonly missionCapabilities: readonly string[];
}

/**
 * 34.19/34.6: all plane ratings are on the Aircraft Characteristics Chart
 * (chart 34.6; German [4.44b] / Commonwealth [4.44c], S1 PDF 144 ff.) — data
 * owned by track/data and not yet transcribed. Loud failure, never invented.
 */
export function requireAircraftCharacteristics(planeType: string): AircraftCharacteristics {
  throw new MissingCanonicalDataError(
    'aircraft-characteristics-chart-34.6',
    AIRCRAFT_RULE_IDS.ratingsOnChart346,
    `plane ratings for '${planeType}' live on chart 34.6 ([4.44b]/[4.44c], S1 PDF 144 ff.), transcribed by track/data and not yet available; refusing to invent range/tacAir/maneuver/bomb/fuel/mission values`,
  );
}

/* ------------------------------------------------ *
 * 34.11–34.18 — Ratings                             *
 * ------------------------------------------------ */

/** 34.11 exception: transfer missions (moving between air facilities) may be flown up to twice the listed range. */
export const TRANSFER_MISSION_RANGE_MULTIPLIER = 2;

function requireHexCount(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer (hexes), got ${value}`);
  }
}

/**
 * 34.11: outbound leg — a plane's range is the maximum distance in hexes it
 * may be flown from its base to a hex to perform a mission.
 */
export function missionLegWithinRange(distanceOutHexes: number, rangeHexes: number): boolean {
  requireHexCount(distanceOutHexes, 'distanceOutHexes');
  requireHexCount(rangeHexes, 'rangeHexes');
  return distanceOutHexes <= rangeHexes;
}

/**
 * 34.11: return leg — range is also the maximum distance from which the plane
 * may return to its base from a mission. Hexes not flown going out may NOT be
 * saved and used coming back: each leg is checked independently against the
 * full listed range.
 */
export function returnLegWithinRange(distanceBackHexes: number, rangeHexes: number): boolean {
  requireHexCount(distanceBackHexes, 'distanceBackHexes');
  requireHexCount(rangeHexes, 'rangeHexes');
  return distanceBackHexes <= rangeHexes;
}

/**
 * 34.11 exception: a transfer mission (simply moving from one air facility to
 * the next) may be flown a distance equal to twice the listed range.
 */
export function transferMissionWithinRange(distanceHexes: number, rangeHexes: number): boolean {
  requireHexCount(distanceHexes, 'distanceHexes');
  requireHexCount(rangeHexes, 'rangeHexes');
  return distanceHexes <= TRANSFER_MISSION_RANGE_MULTIPLIER * rangeHexes;
}

/**
 * 34.11: a mission to a hex is legal iff BOTH the outbound leg (base→mission)
 * and the return leg (mission→base of origin) are within range — independent
 * checks, no shared hex pool. Throws RangeError on invalid input.
 */
export function canFlyMissionToHex(
  distanceOutHexes: number,
  distanceBackHexes: number,
  rangeHexes: number,
): boolean {
  return missionLegWithinRange(distanceOutHexes, rangeHexes) && returnLegWithinRange(distanceBackHexes, rangeHexes);
}

/**
 * 34.11 printed example (golden vector): an Me109E based on a Landing Strip
 * in hex C3101 may fly to hex C3133 for a strafing mission — 32 hexes, within
 * its Range of 41 — and then fly back to C3101. It could NOT be flown from
 * the mission hex to an Axis airfield in A0915 (too far away, and generally
 * all planes must return to their Base of origin). It may not save hexes: if
 * it flies only 10 hexes out, its return Range is still 41, not 41 + 31 = 72.
 */
export const RANGE_EXAMPLE_34_11 = {
  plane: 'Me109E',
  baseHex: 'C3101',
  missionHex: 'C3133',
  distanceOutHexes: 32,
  distanceBackHexes: 32,
  rangeHexes: 41,
  alternativeAirfieldHex: 'A0915',
  alternativeAirfieldRejected: true,
  noHexSaving: {
    flownOutHexes: 10,
    returnRangeHexes: 41,
    prohibitedReturnRangeHexes: 72, // 41 + (41 − 10) = 72 is NOT allowed
  },
} as const;

/**
 * 34.12: certain aircraft have more than one listed Range (increased fuel
 * capacity or bombload variants); the player chooses which range load to fly.
 * Returns the chosen listed range; RangeError on empty list or bad index.
 */
export function selectRangeLoad(listedRangesHexes: readonly number[], choiceIndex: number): number {
  if (listedRangesHexes.length === 0) {
    throw new RangeError('listedRangesHexes must be non-empty (34.12: player chooses among listed ranges)');
  }
  listedRangesHexes.forEach((r, i) => requireHexCount(r, `listedRangesHexes[${i}]`));
  if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= listedRangesHexes.length) {
    throw new RangeError(`choiceIndex must be an integer in [0, ${listedRangesHexes.length}), got ${choiceIndex}`);
  }
  const chosen = listedRangesHexes[choiceIndex];
  if (chosen === undefined) {
    throw new RangeError(`choiceIndex ${choiceIndex} has no listed range`);
  }
  return chosen;
}

/** 34.13: a unit with a parenthesized TacAir Rating (e.g. "(3)") may NOT initiate air-to-air combat. */
export const PARENTHESIZED_TACAIR_MAY_NOT_INITIATE_AIR_TO_AIR = true;

/** 34.13: parenthesized TacAir may not initiate air-to-air; unparenthesized may. */
export function tacAirMayInitiateAirToAir(parenthesized: boolean): boolean {
  return !parenthesized;
}

/** 34.14: bombload is a number of Bomb Points (tonnage, not actual tons) a plane can carry. */
export const BOMBLOAD_IN_BOMB_POINTS_TONNAGE_NOT_ACTUAL_TONS = true;
/** 34.14: torpedo capacity is listed along with the bombload. */
export const TORPEDO_CAPACITY_LISTED_WITH_BOMBLOAD = true;

/** 34.15: transport capacity is expressed in TOE Strength Points (infantry) and/or tons of supplies (54.5 tonnage equivalents). */
export const TRANSPORT_CAPACITY_IN_TOE_SP_AND_OR_SUPPLY_TONS = true;

/** 34.16: maneuver is an abstract agility rating, always relative to other planes; it modifies Basic TacAir Differentials. */
export const MANEUVER_MODIFIES_BASIC_TACAIR_DIFFERENTIALS = true;

/**
 * 34.17: fuel consumption is the number of Fuel Points required per mission
 * or emergency flight (37.3); ALL Fuel Points are consumed during a mission
 * regardless of mission type or distance. Throws RangeError on invalid input.
 */
export function fuelPointsConsumedPerMission(
  fuelConsumptionPoints: number,
  missionDistanceHexes?: number,
): number {
  if (!Number.isInteger(fuelConsumptionPoints) || fuelConsumptionPoints < 0) {
    throw new RangeError(`fuelConsumptionPoints must be a non-negative integer, got ${fuelConsumptionPoints}`);
  }
  if (missionDistanceHexes !== undefined) {
    requireHexCount(missionDistanceHexes, 'missionDistanceHexes');
  }
  return fuelConsumptionPoints;
}

/** 34.18: mission capability lists the types of missions the plane may undertake (details in 39.0). */
export const MISSION_CAPABILITY_TYPES_SEE_39_0 = true;

/* ------------------------------------------------ *
 * 34.2 — Fighters (34.21–34.24)                    *
 * ------------------------------------------------ */

/** 34.21: the fighter class comprises fighters (F) and fighter-bombers (FB). */
export type FighterBomberRole = 'fighter' | 'bomber';
export const FIGHTER_BOMBER_ROLES: readonly FighterBomberRole[] = ['fighter', 'bomber'];

/**
 * 34.21: an FB may fly either as a fighter OR as a bomber, but not both at
 * the same time. Returns the role the FB is flying this mission.
 */
export function fighterBomberRoleThisMission(role: FighterBomberRole): FighterBomberRole {
  if (!FIGHTER_BOMBER_ROLES.includes(role)) {
    throw new RangeError(`role must be one of ${FIGHTER_BOMBER_ROLES.join('/')}, got ${String(role)}`);
  }
  return role;
}

/**
 * 34.21: an FB on a bombing mission may NOT break off to initiate air-to-air
 * combat (an FB flying as a fighter may). It may still defend against such
 * attacks normally.
 */
export function fighterBomberMayInitiateAirToAir(role: FighterBomberRole): boolean {
  return fighterBomberRoleThisMission(role) === 'fighter';
}

/** 34.21: an FB on a bombing mission may defend against air-to-air normally. */
export const FB_ON_BOMBING_MAY_DEFEND = true;
export function fighterBomberMayDefend(): boolean {
  return FB_ON_BOMBING_MAY_DEFEND;
}

/** 34.22: F/FB usually fly CAP (protection for bombers or a ground facility). */
export const F_FB_USUAL_MISSION_CAP = true;
/** 34.22: certain fighters may also strafe enemy units or facilities (per-plane, chart 34.6 mission capability). */
export const CERTAIN_FIGHTERS_MAY_STRAFE = true;

/** 34.23: every F/FB is assigned an individual pilot (case 40.1); pilots affect air-to-air capability. */
export const EVERY_FIGHTER_ASSIGNED_A_PILOT = true;
export const PILOTS_AFFECT_AIR_TO_AIR = true;

/** 34.24: certain F/FB may fly reconnaissance missions; a recon F/FB may NOT initiate air-to-air and may NOT bomb. */
export const RECON_FIGHTER_MAY_NOT_INITIATE_AIR_TO_AIR = true;
export const RECON_FIGHTER_MAY_NOT_BOMB = true;
export function reconFighterMayInitiateAirToAir(): boolean {
  return false;
}
export function reconFighterMayBomb(): boolean {
  return false;
}

/* ------------------------------------------------ *
 * 34.3 — Bombers (34.31–34.36)                     *
 * ------------------------------------------------ */

/** 34.31: the bomber class comprises bombers, dive-bombers and fighter-bombers. */
export const BOMBER_CLASS_MEMBERS = ['bomber', 'dive-bomber', 'fighter-bomber'] as const;

/** 34.32: bombing missions are concerned with dropping bombs on targets to destroy, reduce or incapacitate them. */
export const BOMBING_MISSION_PURPOSE = 'destroy, reduce or incapacitate targets by dropping bombs';

/** 34.33: bombers are considered as one or more of Bombers, Night Bombers (NB), Dive Bombers (DB), Torpedo Bombers (TB). */
export type BomberSubtype = 'bomber' | 'night-bomber' | 'dive-bomber' | 'torpedo-bomber';
export const BOMBER_SUBTYPES: readonly BomberSubtype[] = [
  'bomber',
  'night-bomber',
  'dive-bomber',
  'torpedo-bomber',
];

/** 34.34: DBs can perform two missions at once. */
export const DIVE_BOMBER_TWO_MISSIONS_AT_ONCE = true;
/** 34.34: DBs may both bomb AND strafe the same target. */
export const DIVE_BOMBER_MAY_BOMB_AND_STRAFE_SAME_TARGET = true;

/** 34.35: bombers may NEVER initiate air-to-air combat. */
export const BOMBERS_MAY_NEVER_INITIATE_AIR_TO_AIR = true;
export function bomberMayInitiateAirToAir(): boolean {
  return false;
}
/** 34.35: bombers may only defend if attacked; in large formations they may increase TacAir ratings (45.36). */
export const BOMBERS_MAY_DEFEND_WHEN_ATTACKED = true;
export const LARGE_FORMATIONS_MAY_INCREASE_BOMBER_TACAIR_SEE_45_36 = true;

/** 34.36: certain bombers are capable of transporting (TT) personnel or supplies. */
export const CERTAIN_BOMBERS_MAY_TRANSPORT = true;

/* ------------------------------------------------ *
 * 34.4 — Flying-boats / seaplanes                  *
 * ------------------------------------------------ */

/**
 * 34.4: flying-boats have the normal range of capabilities EXCEPT they may
 * not be based in, take off from, or land in airfields or air landing strips;
 * they must use flying boat bases or flying boat alighting areas.
 */
export function flyingBoatMayUseFacility(facilityType: AirFacilityType): boolean {
  if (!AIR_FACILITY_TYPES.includes(facilityType)) {
    throw new RangeError(`facilityType must be one of ${AIR_FACILITY_TYPES.join('/')}, got ${String(facilityType)}`);
  }
  return facilityType === 'flying-boat-base' || facilityType === 'flying-boat-alighting-area';
}

/* ------------------------------------------------ *
 * 34.5 — Transports (34.51–34.53)                 *
 * ------------------------------------------------ */

/** 34.51: both sides have planes of minimal combat value, used for transporting (TT) personnel and/or supplies. */
export const TRANSPORTS_MINIMAL_COMBAT_VALUE = true;

/** 34.52/34.15: transport capacity in supply tons, Fuel Points, or infantry TOE strength points. */
export interface TransportCapacity {
  readonly supplyTons?: number;
  readonly fuelPoints?: number;
  readonly infantryToeSp?: number;
}

/** 34.52: a transport load picks ONE of the listed alternatives ("up to 2½ tons OR 20 Points of Fuel OR 1 TOE point"). */
export interface TransportLoad {
  readonly supplyTons?: number;
  readonly fuelPoints?: number;
  readonly infantryToeSp?: number;
}

function requireNonNegativeNumber(value: number, name: string): void {
  if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative number, got ${value}`);
  }
}

/**
 * 34.52: a load is legal iff exactly one category is loaded and it does not
 * exceed the listed capacity for that category (the alternatives are "OR",
 * not additive). Throws RangeError on negative/non-numeric values.
 */
export function transportLoadWithinCapacity(load: TransportLoad, capacity: TransportCapacity): boolean {
  const categories = ['supplyTons', 'fuelPoints', 'infantryToeSp'] as const;
  const loaded = categories.filter((c) => load[c] !== undefined);
  if (loaded.length !== 1) {
    return false; // 34.52 alternatives are exclusive: tons OR fuel OR TOE, not a mix
  }
  const c = loaded[0];
  if (c === undefined) {
    return false;
  }
  const amount = load[c] as number;
  const cap = capacity[c];
  requireNonNegativeNumber(amount, `load.${c}`);
  if (cap === undefined) {
    return false; // plane has no listed capacity in that category
  }
  requireNonNegativeNumber(cap, `capacity.${c}`);
  return amount <= cap;
}

/**
 * 34.52 printed example (golden vector): a Ju52 can carry up to 2½ tons (or
 * 20 Points) of Fuel or 1 TOE point of infantry. Transports can never
 * transport vehicles or motorized units of any type (except motorcycle units).
 */
export const JU52_TRANSPORT_CAPACITY_EXAMPLE_34_52 = {
  plane: 'Ju52',
  supplyTons: 2.5,
  fuelPoints: 20,
  infantryToeSp: 1,
  vehiclesAllowed: false,
  motorizedUnitsAllowed: false,
  motorcycleUnitsAllowed: true,
} as const;

/** 34.52: transports can never transport vehicles of any type. */
export const TRANSPORTS_NEVER_CARRY_VEHICLES = true;
/** 34.52 exception: motorcycle units may be transported. */
export const TRANSPORTS_MAY_CARRY_MOTORCYCLE_UNITS = true;
/** 34.52: transports can never transport motorized units of any type (except motorcycle units). */
export const TRANSPORTS_NEVER_CARRY_MOTORIZED_UNITS = true;

/** 34.53: transports may never initiate air-to-air combat. */
export const TRANSPORTS_NEVER_INITIATE_AIR_TO_AIR = true;
export function transportMayInitiateAirToAir(): boolean {
  return false;
}
/** 34.53: transports receive no benefit from formation flying (as do bombers). */
export const TRANSPORTS_NO_FORMATION_BENEFIT = true;
/** 34.53: transports are relatively helpless in the air and must have heavy CAP to insure arrival. */
export const TRANSPORTS_HELPLESS_NEED_HEAVY_CAP = true;

/* ------------------------------------------------ *
 * 34.7 — Aircraft counters (34.71–34.75)           *
 * ------------------------------------------------ */

/** 34.71: aircraft counters do NOT represent individual planes; they note the location of planes and facilitate air-to-air combat. */
export const COUNTERS_DO_NOT_REPRESENT_INDIVIDUAL_PLANES = true;
/** 34.72: planes on the ground are NOT represented by the SGSU counter; types/numbers are kept on the Squadron Composition Sheet — no aircraft counters needed. */
export const GROUND_PLANES_TRACKED_ON_SQUADRON_COMPOSITION_SHEET = true;

/**
 * 34.73: when squadron(s) are placed in a target hex, the player places ONE
 * lettered aircraft counter for each CLASS of plane (fighter, bomber,
 * transport) present in the hex. Returns the deduplicated class list = the
 * counters to place. Throws RangeError on an unknown class.
 */
export function aircraftCountersForTargetHex(classesPresent: readonly string[]): PlaneClass[] {
  const result: PlaneClass[] = [];
  for (const c of classesPresent) {
    if (!PLANE_CLASSES.includes(c as PlaneClass)) {
      throw new RangeError(`plane class must be one of ${PLANE_CLASSES.join('/')}, got ${String(c)}`);
    }
    if (!result.includes(c as PlaneClass)) {
      result.push(c as PlaneClass);
    }
  }
  return result;
}

/** 34.74: if planes are eliminated, the player adjusts the total on his sheet; the counter REMAINS in place (counters are not changed). */
export const ELIMINATION_ADJUSTS_SHEET_TOTAL_COUNTER_STAYS = true;

/** 34.75: when resolving air-to-air combat, players MAY use aircraft counters (even off-map ones) to represent individual planes. */
export const AIR_TO_AIR_MAY_USE_INDIVIDUAL_PLANE_COUNTERS = true;

/* ------------------------------------------------ *
 * 34.8 — Airforce reinforcements and withdrawals   *
 * ------------------------------------------------ */

/** 34.81: Commonwealth airforce reinforcements may be placed in any air facility in Malta, Cairo, Alexandria, or Off-map EXCEPT Ethiopia. */
export const COMMONWEALTH_REINFORCEMENT_REGIONS = ['Malta', 'Cairo', 'Alexandria', 'off-map'] as const;
export const ETHIOPIA_EXCLUDED_FROM_CW_REINFORCEMENT_FACILITIES = true;

/** 34.81: is this region an allowed Commonwealth reinforcement facility? */
export function commonwealthReinforcementFacilityAllowed(region: string): boolean {
  if (region === 'Ethiopia') {
    return false; // 34.81 explicit exception
  }
  return (COMMONWEALTH_REINFORCEMENT_REGIONS as readonly string[]).includes(region);
}

/**
 * 34.81(A): no more than 10% of a month's airplane reinforcements may be sent
 * to Malta → the largest whole number of planes ≤ 10% of the month's total,
 * i.e. floor(total × 10 / 100). Throws RangeError on invalid input.
 */
export function maxMaltaShareOfMonthAirplaneReinforcements(totalMonthPlanes: number): number {
  if (!Number.isInteger(totalMonthPlanes) || totalMonthPlanes < 0) {
    throw new RangeError(`totalMonthPlanes must be a non-negative integer, got ${totalMonthPlanes}`);
  }
  return Math.floor((totalMonthPlanes * 10) / 100);
}

/**
 * 34.81(B): no airplane reinforcements may be sent to a Malta/N African
 * Off-map air facility in excess of the facility's CURRENT squadron capacity.
 */
export function airplaneReinforcementsToOffMapFacilityAllowed(
  sentToFacility: number,
  facilityCurrentSquadronCapacity: number,
): boolean {
  if (!Number.isInteger(sentToFacility) || sentToFacility < 0) {
    throw new RangeError(`sentToFacility must be a non-negative integer, got ${sentToFacility}`);
  }
  if (!Number.isInteger(facilityCurrentSquadronCapacity) || facilityCurrentSquadronCapacity < 0) {
    throw new RangeError(
      `facilityCurrentSquadronCapacity must be a non-negative integer, got ${facilityCurrentSquadronCapacity}`,
    );
  }
  return sentToFacility <= facilityCurrentSquadronCapacity;
}

/** 34.81: Axis reinforcements may be divided amongst the Tripoli/Tunisia boxes and Italy/Sicily/Crete, within the 43.1 Mediterranean basing restrictions for German bombers. */
export const AXIS_REINFORCEMENT_REGIONS = ['Tripoli box', 'Tunisia box', 'Italy', 'Sicily', 'Crete'] as const;
export const AXIS_BASING_RESTRICTIONS_SEE_43_1 = true;

/** 34.82: SGSUs arrive in the Naval Convoy Arrival Phase of the Operations Stage. */
export const SGSU_ARRIVAL_PHASE = 'Naval Convoy Arrival Phase of the Operations Stage';
/** 34.82: an Axis SGSU may arrive in any Tripoli/Tunisia box; a Commonwealth SGSU in any Alexandria/Cairo hex. */
export const AXIS_SGSU_ARRIVAL_REGIONS = ['Tripoli box', 'Tunisia box'] as const;
export const CW_SGSU_ARRIVAL_REGIONS = ['Alexandria', 'Cairo'] as const;

/** 34.82 (both players): an SGSU lost through enemy action may not be replaced for one complete Game-Turn. */
export const LOST_SGSU_REPLACEMENT_BAN_GAME_TURNS = 1;

/** 34.82(A): USAAF-designated SGSUs have CPA 30 and may not be brought in until the printed turn label (kept opaque — no turn→date mapping in the repo). */
export const USAF_SGSU_CPA = 30;
export const USAF_SGSU_EARLIEST_TURN_LABEL = 'August, 1942 (9/91 Game-Turn)';

/** 34.82(B): Commonwealth divisor — total on-map planes ÷ 12, plus two. */
export const CW_SGSU_PLANES_DIVISOR = 12;
export const CW_SGSU_PLUS = 2;

/**
 * 34.82(B) printed example (golden): if the Commonwealth Player has 438 planes
 * at on-map facilities he may have 39 SGSUs — 438 ÷ 12 = 36½ + 2 = 39
 * (rounded up). Throws RangeError on invalid input.
 */
export function commonwealthMaxSgsuInPlay(onMapPlanes: number): number {
  if (!Number.isInteger(onMapPlanes) || onMapPlanes < 0) {
    throw new RangeError(`onMapPlanes must be a non-negative integer, got ${onMapPlanes}`);
  }
  return Math.ceil(onMapPlanes / CW_SGSU_PLANES_DIVISOR) + CW_SGSU_PLUS;
}

/** 34.82(C): because of a counter shortage (enough CW counters to hold approximately 1,200 planes), additional SGSU counters may be created ONLY at the maximum number of planes possibly based at CW N. Africa off-map air facilities (printed base capacity, not current); they may not be U.S. SGSUs, and limit (B) still binds. */
export const CW_SGSU_COUNTER_SHORTAGE_APPROX_PLANES = 1200;
export const CW_EXTRA_SGSU_COUNTERS_ONLY_AT_MAX_OFF_MAP_CAPACITY = true;
export const CW_EXTRA_SGSU_COUNTERS_MAY_NOT_BE_US = true;

/** 34.82 Axis A/B: divisor — total nation's on-map planes ÷ 10 (German example: 286 → 29; Italian same). */
export const AXIS_SGSU_PLANES_DIVISOR = 10;

/**
 * 34.82 Axis A/B printed example (golden): 286 German planes based at on-map
 * facilities → 29 German SGSUs (ceil(286/10)); the same restriction applies
 * to Italian SGSUs. Throws RangeError on invalid input.
 */
export function axisMaxSgsuInPlay(onMapPlanesOfNation: number): number {
  if (!Number.isInteger(onMapPlanesOfNation) || onMapPlanesOfNation < 0) {
    throw new RangeError(`onMapPlanesOfNation must be a non-negative integer, got ${onMapPlanesOfNation}`);
  }
  return Math.ceil(onMapPlanesOfNation / AXIS_SGSU_PLANES_DIVISOR);
}

/** 34.82 Axis C: captured Commonwealth planes count as part of the on-map planes of the Axis nation to whose SGSU they are assigned. */
export const CAPTURED_CW_PLANES_COUNT_FOR_AXIS_SGSU_LIMIT = true;

/**
 * 34.82 Axis D: the Axis may create more SGSU counters for a nation only if at
 * least 30% of that nation's TOTAL airforce is based at off-map (N. African
 * and/or Mediterranean) air facilities — percentage of total planes, not by
 * types. Exactly 30% qualifies ("at least 30%"). Uses integer math
 * (offMap × 100 ≥ total × 30) to avoid float error. Returns false when the
 * nation has no planes at all.
 */
export function axisMayCreateExtraSgsuCounters(offMapPlanes: number, totalPlanes: number): boolean {
  if (!Number.isInteger(offMapPlanes) || offMapPlanes < 0) {
    throw new RangeError(`offMapPlanes must be a non-negative integer, got ${offMapPlanes}`);
  }
  if (!Number.isInteger(totalPlanes) || totalPlanes < 0) {
    throw new RangeError(`totalPlanes must be a non-negative integer, got ${totalPlanes}`);
  }
  if (totalPlanes === 0) {
    return false;
  }
  if (offMapPlanes > totalPlanes) {
    throw new RangeError(`offMapPlanes (${offMapPlanes}) cannot exceed totalPlanes (${totalPlanes})`);
  }
  return offMapPlanes * 100 >= totalPlanes * 30;
}

/** 34.83: 1–6 rated pilot reinforcements arrive in the Naval Convoy Arrival Phase of the First Op Stage of each month. */
export const PILOT_ARRIVAL_PHASE = 'Naval Convoy Arrival Phase of the First Operations Stage of each month';
/** 34.83: players always possess as many zero-rated pilots as needed for any situation (including emergency flight). */
export const ZERO_RATED_PILOTS_UNLIMITED = true;
/** 34.83: pilot ratings run 1–6. */
export const PILOT_RATING_MIN = 1;
export const PILOT_RATING_MAX = 6;
/**
 * 34.83: the owning player makes a single roll of TWO dice once a month per
 * nationality (separate rolls for German and Italian pilots) and cross-
 * indexes the sum on the Pilot Arrival Tables 34.88 (Commonwealth) / 34.89
 * (Axis). The tables are charts (S1 PDF 144 ff.) owned by track/data.
 */
export const PILOT_ARRIVAL_DICE_PER_ROLL = 2;
export function pilotArrivalDicePerMonth(nation: 'german' | 'italian'): number {
  if (nation !== 'german' && nation !== 'italian') {
    throw new RangeError(`nation must be 'german' or 'italian' (separate Axis rolls, 34.83), got ${String(nation)}`);
  }
  return PILOT_ARRIVAL_DICE_PER_ROLL;
}
export const PILOT_ARRIVAL_TABLES = { commonwealth: '34.88', axisGerman: '34.89', axisItalian: '34.89' } as const;
/** 34.83: Hauptmann Hans-Joachim Marseille arrives automatically. */
export const MARSEILLE_ARRIVES_AUTOMATICALLY = 'Hauptmann Hans-Joachim Marseille';

/**
 * 34.83/34.88/34.89: cross-indexing a two-dice sum on the Pilot Arrival
 * Tables. The tables are charts (S1 PDF 144 ff.) not yet transcribed by
 * track/data — loud failure, never invented.
 */
export function pilotArrivalsForDiceSum(diceSum: number, table: '34.88' | '34.89'): never {
  if (!Number.isInteger(diceSum) || diceSum < 2 || diceSum > 12) {
    throw new RangeError(`diceSum must be an integer in [2, 12] (two dice), got ${diceSum}`);
  }
  throw new MissingCanonicalDataError(
    `pilot-arrival-table-${table}`,
    AIRCRAFT_RULE_IDS.pilotReinforcements,
    `pilot arrival table ${table} (S1 PDF 144 ff.) is a chart owned by track/data and not yet transcribed; refusing to invent pilot counts for dice sum ${diceSum}`,
  );
}

/** 34.84: airplane reinforcements arrive in the Naval Convoy Arrival Phase. */
export const AIRPLANE_REINFORCEMENT_ARRIVAL_PHASE = 'Naval Convoy Arrival Phase';
/** 34.84: all of a game-turn's planes may arrive in the First Op Stage — the players divide the total by four, not twelve. */
export const AIRPLANE_REINFORCEMENT_GAME_TURN_WEEKS = 4;

/**
 * 34.84: planes arriving during a game-turn must be divided amongst the weeks
 * as evenly as possible — same floor-plus-remainder-to-earliest-weeks pattern
 * as splitReplacementPointsEvenly (20.74). Throws RangeError on invalid input.
 */
export function splitAirplaneReinforcementsEvenly(totalPlanes: number, weeks: number): number[] {
  if (!Number.isInteger(totalPlanes) || totalPlanes < 0) {
    throw new RangeError(`totalPlanes must be a non-negative integer, got ${totalPlanes}`);
  }
  if (!Number.isInteger(weeks) || weeks < 1) {
    throw new RangeError(`weeks must be a positive integer, got ${weeks}`);
  }
  const base = Math.floor(totalPlanes / weeks);
  const remainder = totalPlanes - base * weeks;
  return Array.from({ length: weeks }, (_, i) => base + (i < remainder ? 1 : 0));
}

/**
 * 34.84 printed example (golden vector): in January 1941 the Commonwealth
 * Player receives 59 planes (44 Hurricanes, 12 Blenheims, 2 Wellingtons,
 * 1 Maryland). Valid split: GT1 15 Hurricanes; GT2 10 Hurricanes + 2
 * Blenheims + the Maryland + both Wellingtons; GT3 15 Hurricanes; GT4 10
 * Blenheims + 4 Hurricanes. Individual planes arriving are determined freely
 * by the owning player.
 */
export const JANUARY_1941_CW_REINFORCEMENT_EXAMPLE_34_84 = {
  monthLabel: 'January 1941',
  totals: { Hurricane: 44, Blenheim: 12, Wellington: 2, Maryland: 1 },
  totalPlanes: 59,
  gameTurns: [
    { Hurricane: 15 },
    { Hurricane: 10, Blenheim: 2, Wellington: 2, Maryland: 1 },
    { Hurricane: 15 },
    { Hurricane: 4, Blenheim: 10 },
  ],
} as const;

/**
 * 34.84: checks that a per-game-turn split sums back to the monthly totals,
 * per plane type. Returns true iff every type's sum equals its total (types
 * missing from the totals or from the split are mismatches). Throws
 * RangeError on negative/non-integer counts.
 */
export function reinforcementSplitMatchesTotals(
  totals: Readonly<Record<string, number>>,
  perGameTurn: readonly Readonly<Record<string, number>>[],
): boolean {
  const sums: Record<string, number> = {};
  for (const turn of perGameTurn) {
    for (const [type, count] of Object.entries(turn)) {
      if (!Number.isInteger(count) || count < 0) {
        throw new RangeError(`per-game-turn count for '${type}' must be a non-negative integer, got ${count}`);
      }
      sums[type] = (sums[type] ?? 0) + count;
    }
  }
  for (const [type, total] of Object.entries(totals)) {
    if (!Number.isInteger(total) || total < 0) {
      throw new RangeError(`total for '${type}' must be a non-negative integer, got ${total}`);
    }
    if ((sums[type] ?? 0) !== total) {
      return false;
    }
  }
  for (const type of Object.keys(sums)) {
    if (!(type in totals)) {
      return false;
    }
  }
  return true;
}

/** 34.85: Commonwealth squadron withdrawals are performed at the beginning of the indicated month (schedule = chart 34.86, track/data). */
export const CW_SQUADRON_WITHDRAWAL_TIMING = 'beginning of the indicated month';
/** 34.85: squadrons may be withdrawn from any air facility on Malta or game map section "E". */
export const CW_SQUADRON_WITHDRAWAL_FACILITIES = ['any air facility on Malta', 'game map section "E"'] as const;
/** 34.85: the Commonwealth Player removes from play ALL planes AND pilots assigned to the withdrawn squadron. */
export const WITHDRAWAL_REMOVES_ALL_PLANES_AND_PILOTS = true;

/**
 * 34.85: SGSUs are NOT removed by a squadron withdrawal unless they now
 * exceed the 34.82 limit for the side. Returns true when the SGSU count
 * exceeds the limit (i.e. the SGSU must go). Throws RangeError on invalid input.
 */
export function sgsuExceedsLimitAfterWithdrawal(side: Side, sgsuInPlay: number, onMapPlanes: number): boolean {
  if (side !== 'axis' && side !== 'commonwealth') {
    throw new RangeError(`side must be 'axis' or 'commonwealth', got ${String(side)}`);
  }
  if (!Number.isInteger(sgsuInPlay) || sgsuInPlay < 0) {
    throw new RangeError(`sgsuInPlay must be a non-negative integer, got ${sgsuInPlay}`);
  }
  const limit = side === 'commonwealth' ? commonwealthMaxSgsuInPlay(onMapPlanes) : axisMaxSgsuInPlay(onMapPlanes);
  return sgsuInPlay > limit;
}
