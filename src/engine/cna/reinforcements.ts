/**
 * S1 rule area 20.0 — Reinforcements, Replacement Points (RPs), and withdrawals.
 *
 * Source attribution (registered sources only):
 * - S1 PDF page 31: cases 20.0–20.49 (reinforcement arrivals 20.11–20.15,
 *   RP classes/arrival 20.2–20.24, RP conversion chart 20.3 DEFERRED,
 *   trained-RP assignment 20.41–20.49).
 * - S1 PDF page 32: cases 20.5–20.9 (armored recce/armored-car upgrades 20.51–20.55,
 *   Axis Replacement Pool 20.61–20.67, Commonwealth Production 20.71–20.78,
 *   withdrawals 20.81–20.85; charts 20.66/20.67/20.78 DEFERRED).
 * - S4 PDF page 2: official "20.72 correction" — Commonwealth production planning
 *   lead is ONE month (not two), already encoded as
 *   SEQUENCE_EDITORIAL_RESOLUTIONS.commonwealthProductionPlanningLeadMonths in
 *   src/scenario/sequence.ts; reused here, not re-decided.
 *
 * Deferred (charts owned by track/data, per docs/rules-coverage.md):
 * - 20.3 RP Conversion Chart; 20.66 Pool Table; 20.67 Type Limitations;
 *   20.78 Commonwealth Production System chart.
 *
 * Turn labels: the printed rules use date-like labels ("1/39" in 20.55,
 * "July 1/1, 1942" in 20.77, "1/III Game-Turn of June, 1941" in 20.63). The repo
 * has no turn→date mapping (campaign turns are integers 1..111 with
 * operationStage 1..3, see src/scenario/campaign.ts and initiative.ts), so these
 * are transcribed as opaque printed label strings plus unambiguous numeric
 * constants (planning lead in turns/months). No turn→date mapping is invented.
 */

import { otherSide } from '../types.js';
import type { Side } from '../types.js';
import type { CNAState, CNAUnitState } from './state.js';
import { MissingCanonicalDataError, effectiveHexId } from './state.js';
import { isHexControlledBy, stackingPointsAt } from './zoc.js';
import { DISABLED_COHESION_LEVEL } from '../../scenario/cohesion.js';
import {
  ALEXANDRIA_HEXES,
  CAIRO_HEXES,
} from '../../scenario/campaign.js';
import type { CampaignPosition, SourceReference } from '../../scenario/campaign.js';
import { SEQUENCE_EDITORIAL_RESOLUTIONS } from '../../scenario/sequence.js';

export const REINFORCEMENTS_RULE_IDS = {
  general: 'cna.20.0',
  reinforcementUnits: 'cna.20.11',
  arrivalTimingAndCosts: 'cna.20.12',
  ordinaryUnitsAfterArrival: 'cna.20.13',
  arrivalHexes: 'cna.20.14',
  benghaziDiversion: 'cna.20.15',
  rpClasses: 'cna.20.2',
  rpArrivalPhase: 'cna.20.21',
  rpTraining: 'cna.20.43',
  rpAssignment: 'cna.20.41',
  rpRestrictions: 'cna.20.42',
  rpMovement: 'cna.20.46',
  rpAbsorption: 'cna.20.49',
  rpPoolLimit: 'cna.20.65',
  armoredCarUpgrade: 'cna.20.5',
  armoredCarUpgradeEarliest: 'cna.20.55',
  axisPoolPlanning: 'cna.20.63',
  axisPoolShipping: 'cna.20.62',
  cwProductionPlanning: 'cna.20.72',
  cwProductionSplit: 'cna.20.74',
  cwProductionArrival: 'cna.20.76',
  cwInfantryUpgrade: 'cna.20.77',
  mandatoryWithdrawalSelection: 'cna.20.82',
  withdrawalDeadline: 'cna.20.83',
  withdrawalRemoval: 'cna.20.84',
  withdrawalToeThreshold: 'cna.20.85',
} as const;

export const REINFORCEMENTS_SOURCES: readonly SourceReference[] = [
  { sourceId: 'S1', pdfPage: 31, reference: '20.0–20.49 Reinforcements / Replacement Points' },
  { sourceId: 'S1', pdfPage: 32, reference: '20.5–20.9 Upgrades, Axis Pool, CW Production, Withdrawals' },
  { sourceId: 'S4', pdfPage: 2, reference: '20.72 correction (one-month CW production planning lead)' },
];

/* ------------------------------------------------------------------ *
 * 20.11 — Reinforcements are entire units per the Reinforcement Track *
 * ------------------------------------------------------------------ */

/** Printed example (S1 p.31, 20.11): September 3/2 OpStage Commonwealth arrivals. */
export const REINFORCEMENT_TRACK_EXAMPLE_20_11 = {
  opStageLabel: 'September 3/2 OpStage',
  commonwealthArrivals: [
    '6th New Zealand Brigade (+3 battalions)',
    '6th NZ Field Artillery Regiment',
  ],
} as const;

/* ------------------------------------------------------- *
 * 20.12–20.13 — Arrival timing, CP costs, first-stage move *
 * ------------------------------------------------------- */

/** Phase id of the Naval Convoy Arrival Phase (sequence.ts node id). */
export const REINFORCEMENT_ARRIVAL_PHASE_ID = 'naval-convoy-arrival';

/** 20.12: no CP cost for debarking reinforcements. */
export const REINFORCEMENT_DEBARK_CP_COST = 0;

/** 20.12: arriving units do not pay CP for the first hex placed in. */
export const REINFORCEMENT_FIRST_HEX_CP_COST = 0;

/** 20.12: arriving units MAY move in the first OpStage of arrival. */
export const ARRIVING_UNITS_MAY_MOVE_IN_FIRST_STAGE = true;

/** 20.12 CP costs for a reinforcement arriving this OpStage. */
export function reinforcementArrivalCosts(): { debarkCp: number; firstHexCp: number } {
  return { debarkCp: REINFORCEMENT_DEBARK_CP_COST, firstHexCp: REINFORCEMENT_FIRST_HEX_CP_COST };
}

/* --------------------------------------- *
 * 20.14 — Default arrival hexes by side *
 * --------------------------------------- */

/** 20.14: special CW arrivals that come in at Alexandria instead of Cairo. */
export const SPECIAL_ALEXANDRIA_ARRIVALS_20_14 = {
  layforceCommando: 'Layforce Commando (GT19) — Alexandria',
  tigerConvoyTankRps: 'Tiger Convoy (GT32) Tank RPs — Alexandria',
} as const;

/**
 * 20.14: CW reinforcements (unless noted) arrive at Cairo; Layforce Commando
 * (GT19) and Tiger Convoy (GT32) Tank RPs arrive in Alexandria; returning
 * withdrawn units arrive Cairo or Alexandria at CW option (subject to stacking).
 * Axis reinforcements (20.15) arrive Tripoli, which is off-map (no hex), so
 * axis returns null.
 */
export function defaultArrivalHexes(
  side: Side,
  options: { specialAlexandriaArrival?: boolean } = {},
): readonly string[] | null {
  if (side === 'commonwealth') {
    return options.specialAlexandriaArrival ? ALEXANDRIA_HEXES : CAIRO_HEXES;
  }
  return null; // Tripoli is off-map
}

/** 20.14 / 20.76 / 20.83 / 20.84: Cairo ∪ Alexandria are the withdrawal/return destinations. */
export function isWithdrawalDestinationHex(hexId: string): boolean {
  return (CAIRO_HEXES as readonly string[]).includes(hexId) || (ALEXANDRIA_HEXES as readonly string[]).includes(hexId);
}

/* -------------------------------------------- *
 * 20.15 — Axis diversion of reinforcements to  *
 *         Benghazi instead of Tripoli          *
 * -------------------------------------------- */

/** Benghazi hex A4827 (SI-001 resolution; printed B4827 is a misprint). */
export const BENGHAZI_HEX = 'A4827';

/** Mersa Matruh hex (20.15 threshold: no CW land combat unit west of D3714 inclusive). */
export const MERSA_MATRUH_HEX = 'D3714';

/** 20.15: PLUS up to 10 Truck (or Motorization) points with the diverting unit. */
export const BENGHAZI_DIVERSION_MAX_TRUCK_POINTS = 10;

/**
 * Parse a hex id like 'D3714' into column letters + numeric row.
 * Columns run A (west) → E (east) on the CNA map, so "west of or at D3714"
 * means column < 'D', or column == 'D' with row <= 3714.
 */
export function parseHexColumnRow(hexId: string): { column: string; row: number } {
  const match = /^([A-Za-z]+)(\d+)$/.exec(hexId);
  if (!match || match[1] === undefined || match[2] === undefined) {
    throw new RangeError(`unparseable hex id: ${JSON.stringify(hexId)}`);
  }
  return { column: match[1].toUpperCase(), row: Number(match[2]) };
}

/** True if hexId is west of or at Mersa Matruh (D3714) per 20.15. */
export function isWestOfOrAtMersaMatruh(hexId: string): boolean {
  const { column, row } = parseHexColumnRow(hexId);
  const matruh = parseHexColumnRow(MERSA_MATRUH_HEX);
  return column < matruh.column || (column === matruh.column && row <= matruh.row);
}

/**
 * 20.15 precondition: there must be NO Commonwealth land combat unit west of
 * Mersa Matruh (inclusive, hex D3714) for an Axis diversion to Benghazi.
 * Loud on units whose combatUnit flag is unresolved (never guess).
 */
export function commonwealthLandCombatUnitWestOfMersaMatruh(state: Readonly<CNAState>): boolean {
  for (const unit of Object.values(state.units)) {
    if (unit.side !== 'commonwealth' || unit.status !== 'active') continue;
    if (unit.combatUnit === null) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        REINFORCEMENTS_RULE_IDS.benghaziDiversion,
        `combatUnit flag unresolved for unit ${unit.id}; cannot evaluate 20.15 diversion precondition`,
      );
    }
    if (!unit.combatUnit) continue;
    const hex = effectiveHexId(state, unit.id);
    if (hex !== null && isWestOfOrAtMersaMatruh(hex)) return true;
  }
  return false;
}

export interface BenghaziDiversionRequest {
  /** Battalion-equivalent combat units diverting (20.15: ONE allowed). */
  battalionEquivalentCombatUnits: number;
  /** Company-equivalent combat units diverting (20.15: TWO allowed). */
  companyEquivalentCombatUnits: number;
  /** Truck / Motorization points assigned with the unit or its parent (20.15: up to 10). */
  truckOrMotorizationPoints: number;
  /** Additional stacking points the diverting force would add to Benghazi. */
  additionalStackingPoints: number;
}

export interface BenghaziDiversionValidation {
  allowed: boolean;
  reasons: string[];
}

/**
 * 20.15: validate an Axis diversion of reinforcements to Benghazi.
 * - composition: ONE battalion-equivalent combat unit OR TWO company-equivalent
 *   combat units (battalionEquiv <= 1 || companyEquiv <= 2);
 * - truck/motorization points <= 10;
 * - must not exceed Benghazi stacking restrictions;
 * - Benghazi must have better than Level 3 efficiency? NO — rule text: no
 *   diversion if Benghazi has WORSE than Level 3 efficiency, i.e. required
 *   efficiency >= 3 (Level 3 or better allowed);
 * - requires no CW land combat unit west of Mersa Matruh (D3714 inclusive);
 * - affects port capacity that OpStage (55.1, out of scope here).
 * stackingLimit / benghaziEfficiencyLevel are caller-supplied canonical data;
 * null → loud MissingCanonicalDataError (never guess).
 */
export function validateBenghaziDiversion(
  state: Readonly<CNAState>,
  request: BenghaziDiversionRequest,
  benghaziEfficiencyLevel: number | null,
  stackingLimit: number | null,
): BenghaziDiversionValidation {
  const reasons: string[] = [];
  if (commonwealthLandCombatUnitWestOfMersaMatruh(state)) {
    reasons.push('commonwealth-land-combat-unit-west-of-mersa-matruh');
  }
  const compositionOk =
    request.battalionEquivalentCombatUnits <= 1 || request.companyEquivalentCombatUnits <= 2;
  if (!compositionOk) reasons.push('composition-exceeds-one-battalion-or-two-company-equivalents');
  if (request.truckOrMotorizationPoints > BENGHAZI_DIVERSION_MAX_TRUCK_POINTS) {
    reasons.push('truck-points-exceed-10');
  }
  if (stackingLimit === null) {
    throw new MissingCanonicalDataError(
      'stacking-limit',
      REINFORCEMENTS_RULE_IDS.benghaziDiversion,
      `stacking limit for Benghazi (${BENGHAZI_HEX}) not available; cannot validate 20.15 diversion`,
    );
  }
  const current = stackingPointsAt(state, BENGHAZI_HEX);
  if (current + request.additionalStackingPoints > stackingLimit) {
    reasons.push('exceeds-benghazi-stacking-limit');
  }
  if (benghaziEfficiencyLevel === null) {
    throw new MissingCanonicalDataError(
      'facility-efficiency',
      REINFORCEMENTS_RULE_IDS.benghaziDiversion,
      `Benghazi efficiency level not available; cannot validate 20.15 diversion`,
    );
  }
  if (benghaziEfficiencyLevel < 3) reasons.push('benghazi-efficiency-worse-than-level-3');
  return { allowed: reasons.length === 0, reasons };
}

/* ------------------------------------------- *
 * 20.2 — RP classes and arrival phase (20.21) *
 * ------------------------------------------- */

export const RP_CLASSES = ['infantry', 'gun', 'tank', 'recce'] as const;
export type RpClass = (typeof RP_CLASSES)[number];

/** 20.21: all RPs "arrive" in the Naval Convoy Arrival Phase of an OpStage. */
export const RP_ARRIVAL_PHASE_ID = REINFORCEMENT_ARRIVAL_PHASE_ID;

/* --------------------------------------- *
 * 20.43 / 20.45 — RP training and mass    *
 * --------------------------------------- */

/** 20.43 ("5 RPs = 1 battalion when in doubt") / 20.45 (5 RPs = battalion for ALL purposes). */
export const RP_BATTALION_EQUIVALENT = 5;

/**
 * 20.43 training time in OpStages (may include the arrival stage; 17.3 applies):
 * Gun RP = one OpStage (uncrating); Infantry = three; Tank/AC/Recce = six.
 */
export const RP_TRAINING_OPSTAGES: Readonly<Record<RpClass, number>> = {
  gun: 1,
  infantry: 3,
  tank: 6,
  recce: 6,
};

export function rpTrainingOpStages(rpClass: RpClass): number {
  const value = RP_TRAINING_OPSTAGES[rpClass];
  if (value === undefined) {
    throw new RangeError(`unknown RP class: ${JSON.stringify(rpClass)}`);
  }
  return value;
}

/* --------------------------------------- *
 * 20.41 — trained RP assignment           *
 * --------------------------------------- */

export interface RpAssignmentCheck {
  ok: boolean;
  reason: string | null;
}

/**
 * 20.41: a trained RP may be assigned to (and absorbed by) a unit ANYWHERE on
 * the map (even in an enemy ZOC); the RP and the receiving unit must be in the
 * SAME hex. Assignment happens immediately on arrival; if the designated unit
 * is eliminated or withdrawn, the RP is reassigned.
 */
export function canAssignRpToUnit(
  state: Readonly<CNAState>,
  rpUnitId: string,
  receivingUnitId: string,
): RpAssignmentCheck {
  const rp = state.units[rpUnitId];
  if (!rp) return { ok: false, reason: 'rp-not-present' };
  if (rp.status !== 'active') return { ok: false, reason: 'rp-not-active' };
  const receiver = state.units[receivingUnitId];
  if (!receiver) return { ok: false, reason: 'receiver-not-present' };
  if (receiver.status !== 'active') return { ok: false, reason: 'receiver-not-active' };
  const rpHex = effectiveHexId(state, rpUnitId);
  const receiverHex = effectiveHexId(state, receivingUnitId);
  if (rpHex === null || receiverHex === null) return { ok: false, reason: 'not-on-map' };
  if (rpHex !== receiverHex) return { ok: false, reason: 'not-same-hex' };
  return { ok: true, reason: null };
}

/* --------------------------------------- *
 * 20.42 — RP restrictions                 *
 * --------------------------------------- */

/** 20.42(c): all unabsorbed RPs have Basic Morale −3. */
export const RP_UNABSORBED_BASIC_MORALE = -3;

/** 20.42(d): if RPs ever exceed the assigned unit's CPA, Cohesion Level −26. */
export const RP_CPA_EXCEEDED_COHESION_LEVEL = DISABLED_COHESION_LEVEL;

/**
 * 20.42(a): an RP may never voluntarily enter an enemy ZOC unless the hex is
 * occupied by a friendly unit. `rpUnit` is the moving RP (excluded from the
 * ZOC check so its own projection does not block it).
 */
export function rpMayVoluntarilyEnterHex(
  state: Readonly<CNAState>,
  rpUnit: CNAUnitState,
  hexId: string,
): boolean {
  const enemy = otherSide(rpUnit.side);
  if (!isHexControlledBy(state, hexId, enemy, rpUnit.id)) return true;
  for (const unit of Object.values(state.units)) {
    if (unit.id === rpUnit.id) continue;
    if (unit.side !== rpUnit.side) continue;
    if (unit.status !== 'active') continue;
    if (effectiveHexId(state, unit.id) === hexId) return true; // hex occupied by friendly unit
  }
  return false;
}

export type RpCombatUse = 'offensive' | 'close-assault-defense' | 'barrage' | 'other';

/** 20.42(b): RPs may never be used in combat except defending against Close Assault. */
export function rpCombatUseAllowed(use: RpCombatUse): boolean {
  return use === 'close-assault-defense';
}

/** 20.42(d): true when the RP count exceeds the assigned unit's CPA. */
export function rpCpaExceeded(assignedUnitCpa: number, rpCount: number): boolean {
  return rpCount > assignedUnitCpa;
}

/* --------------------------------------------- *
 * 20.46 / 20.48 / 20.49 / 20.65 — RP movement,   *
 * absorption timing, pool limits                 *
 * --------------------------------------------- */

/** Phase id of the Truck Convoy Movement Phase (sequence.ts node id). */
export const TRUCK_CONVOY_MOVEMENT_PHASE_ID = 'truck-convoy-movement';

/** 20.46: RPs moving toward the front for assignment are Truck Convoys and move only in the Truck Convoy Movement Phase. */
export function rpsMoveOnlyInTruckConvoyPhase(phaseId: string): boolean {
  return phaseId === TRUCK_CONVOY_MOVEMENT_PHASE_ID;
}

/** Segment id of the Reorganization Segment (sequence.ts node id). */
export const REORGANIZATION_SEGMENT_ID = 'reorganization';

/** 20.49: RPs are absorbed ONLY during the Reorganization Segment. */
export function canAbsorbRps(segmentId: string): boolean {
  return segmentId === REORGANIZATION_SEGMENT_ID;
}

/**
 * 20.49: upon absorption the RPs acquire the assigned unit's cohesion,
 * breakdown, and levels. Only the cohesion level is modeled in CapabilityState.
 */
export function absorbedRpAcquires(unit: CNAUnitState): { cohesionLevel: number } {
  return { cohesionLevel: unit.capability.cohesionLevel };
}

/**
 * 20.65: RPs may not be absorbed by units that have no place for them.
 * `toeSpaceAvailable` is caller-supplied canonical TOE data; null → loud
 * MissingCanonicalDataError (never guess).
 */
export function hasPlaceForRps(rpCount: number, toeSpaceAvailable: number | null): boolean {
  if (toeSpaceAvailable === null) {
    throw new MissingCanonicalDataError(
      'toe-strength',
      REINFORCEMENTS_RULE_IDS.rpPoolLimit,
      'TOE space available on the receiving unit not available; cannot apply 20.65',
    );
  }
  return rpCount <= toeSpaceAvailable;
}

/* ------------------------------------------------------- *
 * 20.5 — Armored recce / armored-car upgrades (20.51–20.55) *
 * ------------------------------------------------------- */

/** 20.51: upgradable Italian/German/Commonwealth armored recce & AC unit ID codes. */
export const UPGRADABLE_RECCE_ID_CODES = {
  italian: ['ww'],
  german: ['gg'],
  commonwealth: ['hh', 'ii', 'jj', 'kk', 'll', 'mm', 'nn', 'oo', 'pp', 'qq', 'rr', 'ss', 'tt'],
} as const;

export type UpgradeNationality = keyof typeof UPGRADABLE_RECCE_ID_CODES;

/** 20.51: is this ID code an upgradable armored recce/armored car code for its nationality? */
export function isUpgradableArmoredRecceIdCode(nationality: UpgradeNationality, code: string): boolean {
  const codes = UPGRADABLE_RECCE_ID_CODES[nationality];
  return (codes as readonly string[]).includes(code.toLowerCase());
}

/**
 * 20.53: tank types added by the upgrade — CW use Stuarts; German add Pz II
 * TOE points; Italian add M/11 or L6/40 Tank Points (or armored recce/armored
 * car RPs). Never exceed TOE max (20.52).
 */
export const ARMORED_CAR_UPGRADE_TANK_TYPES = {
  commonwealth: ['Stuart'],
  german: ['Pz II'],
  italian: ['M/11', 'L6/40'],
} as const;

/** 20.54: the upgraded point has Anti-Armor Rating 1 (was 0)… */
export const UPGRADED_ANTI_ARMOR_RATING = 1;

/** 20.54: …and Offensive CA Rating 3 (was 2). */
export const UPGRADED_OFFENSIVE_CA_RATING = 3;

/**
 * 20.55: no upgrades until the "1/39" Game-Turn at earliest. Printed label kept
 * opaque — the repo has no turn→date mapping (see header).
 */
export const ARMORED_CAR_UPGRADE_EARLIEST_TURN_LABEL = '1/39';

/**
 * 20.51 exception, printed examples (S1 p.32): CW Recce units assigned to
 * Infantry Divisions are NOT upgradable — the 18th Bde of 7th Australian Div IS
 * considered (assigned to) a division, while the 51st Recce Regt of 51st
 * (Highland) Division could NOT be upgraded.
 */
export const CW_RECCE_INFANTRY_DIVISION_EXCEPTION_EXAMPLES_20_51 = [
  {
    unit: '18th Bde of 7th Australian Division',
    assignedToInfantryDivision: true,
    upgradable: false,
    note: '18th Bde IS considered an infantry division for 20.51',
  },
  {
    unit: '51st Recce Regt of 51st (Highland) Division',
    assignedToInfantryDivision: true,
    upgradable: false,
    note: 'could NOT be upgraded',
  },
] as const;

/**
 * 20.51: CW recce units assigned to Infantry Divisions are excepted from the
 * upgrade. `parentIsInfantryDivision` is caller-supplied canonical data (from
 * the formation chart row of the parent unit); null → loud
 * MissingCanonicalDataError (never guess).
 */
export function isCommonwealthRecceExcepted(parentIsInfantryDivision: boolean | null): boolean {
  if (parentIsInfantryDivision === null) {
    throw new MissingCanonicalDataError(
      'formation-chart-row',
      REINFORCEMENTS_RULE_IDS.armoredCarUpgrade,
      'parent formation chart row not available; cannot apply the 20.51 CW infantry-division exception',
    );
  }
  return parentIsInfantryDivision;
}

/* -------------------------------------------------- *
 * 20.6 — Axis Replacement Pool (20.61–20.67; charts    *
 * 20.66/20.67 deferred to track/data)                 *
 * -------------------------------------------------- */

/** 20.63: Axis Pool RPs must be planned at least TWO full Game-Turns in advance. */
export const AXIS_RP_PLANNING_LEAD_TURNS = 2;

/**
 * 20.63 printed example (S1 p.32): "Axis Planned Replacements for July, 1941
 * must be determined in the Naval Convoy Arrival Phase of the 1/III Game-Turn of
 * June, 1941. Replacement planned in June III may arrive in any OP Stage [of the]
 * Naval Convoy Arrival Phase of July I."
 */
export const AXIS_POOL_PLANNING_EXAMPLE_20_63 = {
  plannedIn: 'Naval Convoy Arrival Phase of the 1/III Game-Turn of June, 1941',
  mayArriveIn: 'any OpStage of the Naval Convoy Arrival Phase of July, 1941',
} as const;

/**
 * 20.62 printed example (S1 p.32): 10 Italian Infantry RPs → 350 Tons.
 * The per-RP tonnage is DERIVED (350 / 10 = 35); the Pool Table itself (20.66)
 * is deferred to track/data.
 */
export const AXIS_RP_SHIPPING_EXAMPLE_20_62 = { italianInfantryRps: 10, tons: 350 } as const;

/** Derived from the 20.62 printed example: 350 tons / 10 Italian Infantry RPs. */
export const AXIS_INFANTRY_RP_SHIPPING_TONS_DERIVED = 35;

/* ------------------------------------------------------- *
 * 20.7 — Commonwealth Production (20.71–20.78; 20.78 chart  *
 * deferred to track/data)                                   *
 * ------------------------------------------------------- */

/** Phase id of the Naval Convoy Schedule Phase (sequence.ts node id). */
export const NAVAL_CONVOY_SCHEDULE_PHASE_ID = 'naval-convoy-schedule';

/**
 * 20.72 as corrected by the official S4 "20.72 correction": Commonwealth
 * production replacements are planned ONE month in advance (not two), reusing
 * SEQUENCE_EDITORIAL_RESOLUTIONS.commonwealthProductionPlanningLeadMonths.
 */
export const CW_PRODUCTION_PLANNING_LEAD_MONTHS =
  SEQUENCE_EDITORIAL_RESOLUTIONS.commonwealthProductionPlanningLeadMonths.months;

/**
 * 20.72 printed example (S1 p.32): "Points required for August, 1942 … plan in
 * the first Naval Convoy Schedule Phase of July, 1942 … always uses the
 * Production Table for the month (one month in the future)".
 */
export const CW_PRODUCTION_PLANNING_EXAMPLE_20_72 = {
  requiredFor: 'August, 1942',
  plannedIn: 'first Naval Convoy Schedule Phase of July, 1942',
  table: 'Production Table for the month one month in the future',
} as const;

/** 20.76: all planned CW production replacements arrive in Cairo or Alexandria. */
export const CW_PRODUCTION_ARRIVAL_HEXES: readonly string[] = [...CAIRO_HEXES, ...ALEXANDRIA_HEXES];

/**
 * 20.74: RPs for a given Game-Turn are divided among the OpStages as evenly as
 * possible (total points for ALL types). Printed example: 10 Medium Trucks in
 * one OpStage and 10 Infantry Points in the next. Remainder goes one point each
 * to the earliest OpStages. Throws RangeError on invalid input.
 */
export function splitReplacementPointsEvenly(totalPoints: number, opStageCount: number): number[] {
  if (!Number.isInteger(totalPoints) || totalPoints < 0) {
    throw new RangeError(`totalPoints must be a non-negative integer, got ${totalPoints}`);
  }
  if (!Number.isInteger(opStageCount) || opStageCount < 1) {
    throw new RangeError(`opStageCount must be a positive integer, got ${opStageCount}`);
  }
  const base = Math.floor(totalPoints / opStageCount);
  const remainder = totalPoints - base * opStageCount;
  return Array.from({ length: opStageCount }, (_, i) => base + (i < remainder ? 1 : 0));
}

/**
 * 20.77: CW infantry "upgrade" — one Infantry RP per TOE Strength Point, ALL TOE
 * points at the same time, raises Close Assault 1/2 → 2/2, does NOT increase TOE
 * strength; no upgrading before the "July 1/1, 1942" Game-Turn; upgrading IRPs
 * need not be trained; after the upgrade only 1 IRP per TOE point is required.
 * The turn label is printed opaque (no turn→date mapping in the repo).
 */
export const CW_INFANTRY_UPGRADE_20_77 = {
  irpsPerToeStrengthPoint: 1,
  allToePointsAtSameTime: true,
  closeAssaultBefore: '1/2',
  closeAssaultAfter: '2/2',
  doesNotIncreaseToeStrength: true,
  earliestTurnLabel: 'July 1/1, 1942',
  irpsPerToePointAfterUpgrade: 1,
  trainingNotRequired: true,
} as const;

/* -------------------------------------------------- *
 * 20.8 / 20.9 — Withdrawals (20.81–20.85; VP rules  *
 * already in src/scenario/campaign.ts)               *
 * -------------------------------------------------- */

/** 20.82 / 20.85: the 75% TOE threshold. */
export const WITHDRAWAL_TOE_THRESHOLD = 0.75;

export interface WithdrawalCandidate {
  unitId: string;
  toeStrength: number;
  maxToeStrength: number;
}

export type WithdrawalSelection =
  | { kind: 'at-least-75-percent'; unitIds: string[] }
  | { kind: 'highest-toe-level'; unitIds: string[] };

/**
 * 20.82: when a withdrawal is listed by type, the chosen unit must be at least
 * 75% of max TOE; if none is at that level, the highest TOE-level unit of that
 * type is chosen (ties all selected). Throws RangeError on invalid input.
 */
export function selectMandatoryWithdrawalUnit(
  candidates: readonly WithdrawalCandidate[],
): WithdrawalSelection {
  if (candidates.length === 0) {
    throw new RangeError('selectMandatoryWithdrawalUnit: at least one candidate required');
  }
  const ratios = candidates.map((c) => {
    if (!Number.isFinite(c.maxToeStrength) || c.maxToeStrength <= 0) {
      throw new RangeError(`invalid maxToeStrength for ${c.unitId}: ${c.maxToeStrength}`);
    }
    return { unitId: c.unitId, ratio: c.toeStrength / c.maxToeStrength };
  });
  const eligible = ratios.filter((r) => r.ratio >= WITHDRAWAL_TOE_THRESHOLD);
  if (eligible.length > 0) {
    return { kind: 'at-least-75-percent', unitIds: eligible.map((r) => r.unitId) };
  }
  const best = Math.max(...ratios.map((r) => r.ratio));
  return { kind: 'highest-toe-level', unitIds: ratios.filter((r) => r.ratio === best).map((r) => r.unitId) };
}

/** 20.82 / 20.85: toeStrength/maxToeStrength >= threshold (default 0.75). */
export function toeRatioAtLeastThreshold(
  toeStrength: number,
  maxToeStrength: number,
  threshold: number = WITHDRAWAL_TOE_THRESHOLD,
): boolean {
  if (maxToeStrength <= 0) {
    throw new RangeError(`maxToeStrength must be positive, got ${maxToeStrength}`);
  }
  return toeStrength / maxToeStrength >= threshold;
}

/** True when position `a` is at or past position `b` (turn, then OpStage). */
export function positionAtOrPast(a: CampaignPosition, b: CampaignPosition): boolean {
  return a.turn > b.turn || (a.turn === b.turn && a.operationStage >= b.operationStage);
}

export type WithdrawalStatus = 'arrived' | 'pending' | 'eliminated';

/**
 * 20.83 / 20.84: a withdrawn unit must reach Cairo or Alexandria on or before the
 * required Game-Turn/Stage. If it is at a destination hex → 'arrived' (then
 * removed from play, 20.84). If the deadline has passed without arrival →
 * 'eliminated' and it may not return. Otherwise 'pending'.
 */
export function withdrawalStatusAt(
  state: Readonly<CNAState>,
  unitId: string,
  deadline: CampaignPosition,
  now: CampaignPosition,
): WithdrawalStatus {
  const unit = state.units[unitId];
  if (!unit) {
    throw new MissingCanonicalDataError(
      'unit',
      REINFORCEMENTS_RULE_IDS.withdrawalDeadline,
      `unit ${unitId} not present in state; cannot evaluate 20.83 withdrawal deadline`,
    );
  }
  const hex = effectiveHexId(state, unitId);
  if (hex !== null && isWithdrawalDestinationHex(hex)) return 'arrived';
  if (positionAtOrPast(now, deadline)) return 'eliminated';
  return 'pending';
}
