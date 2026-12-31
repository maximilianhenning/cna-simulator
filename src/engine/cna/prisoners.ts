/**
 * S1 rule area 28.0 — Prisoners, guards, escapes, and captured equipment.
 *
 * Source attribution (registered sources only; all text visually verified
 * against rendered page images):
 * - S1 PDF page 40: cases 28.0–28.18 (surrender/prisoner points 28.11–28.12,
 *   CPA and movement 28.13, hex cap and POW detention camp 28.14, store points
 *   28.15, departure points 28.16, guard requirements 28.17, truck transport
 *   28.18) and cases 28.2–28.3 (guards 28.21–28.22, escapes 28.23–28.26,
 *   captured equipment 28.3). Rule area 28.0 begins at the top of S1 PDF page 40
 *   and case 28.3 ends at the bottom-right of the same page; S1 PDF page 41
 *   begins rule area 29.0 Weather.
 *
 * Interpretation notes (recorded, not invented):
 * - 28.16: the Axis Departure Point is the Sirte box on game-map A, which is
 *   off the simulated map (same off-map precedent as Tripoli in 20.14), so
 *   `departurePointHexes('axis')` returns null. Commonwealth prisoner
 *   Departure Points are Alexandria or Cairo (ALEXANDRIA_HEXES/CAIRO_HEXES).
 * - 28.15 prints "For every five Prisoner Points in a hex, the capturing
 *   Player must expend one Store Point per Operations Stage". The printing does
 *   not state how non-multiples of five round; this module implements
 *   ceil(points/5) (any group of 1–5 prisoners costs 1 Store Point) and the
 *   ambiguity is filed as SI-021 needs-human in docs/source-issues.md.
 * - 28.24 "one month later" (escapees reaching a friendly unit become
 *   Replacement Points one month later) has no turn→month mapping in the repo
 *   (campaign turns are integers 1..111), so it is transcribed as the opaque
 *   constant ESCAPEE_RP_CONVERSION_MONTHS_LATER = 1 plus an explicit
 *   `monthsLater` parameter; no turn→date mapping is invented.
 * - 28.24 "eight Capability Points" is read as a path distance of at most 8
 *   movement CPs (terrain entry costs per the TEC, non-motorized) to a friendly
 *   unit, ignoring enemy ZOCs and enemy units as the printed text directs.
 * - 28.11/28.22 take the surrendering unit's Infantry TOE Strength Points as an
 *   explicit parameter: CNAUnitState carries no infantry-TOE-SP field, so a
 *   missing value fails loudly with MissingCanonicalDataError (never guessed).
 */

import type { Side } from '../types.js';
import { otherSide } from '../types.js';
import type { CNAState } from './state.js';
import { MissingCanonicalDataError, effectiveHexId } from './state.js';
import { enemySideOf, isHexControlledBy } from './zoc.js';
import type { CNAMapState, HexDirection } from './map.js';
import { HEX_DIRECTIONS, getHex, getNeighborHexId, requireMap } from './map.js';
import { evaluateHexEntryCp } from './movement-cost.js';
import { getTerrainRow } from '../../scenario/terrain.js';
import {
  ALEXANDRIA_HEXES,
  CAIRO_HEXES,
} from '../../scenario/campaign.js';
import type { SourceReference } from '../../scenario/campaign.js';

export const PRISONERS_RULE_IDS = {
  general: 'cna.28.0',
  prisonerPoints: 'cna.28.11',
  freeMoveOnSurrender: 'cna.28.12',
  prisonerCpaAndMovement: 'cna.28.13',
  hexCapAndDetentionCamp: 'cna.28.14',
  storePointsPerOpStage: 'cna.28.15',
  departurePoints: 'cna.28.16',
  guardRequirements: 'cna.28.17',
  truckTransport: 'cna.28.18',
  guardsNeeded: 'cna.28.21',
  guardFormation: 'cna.28.22',
  escapeOnUnguarded: 'cna.28.23',
  escapeesNearFriendlyUnit: 'cna.28.24',
  escapeesNoCombat: 'cna.28.25',
  escapeesFlavor: 'cna.28.26',
  capturedEquipment: 'cna.28.3',
} as const;

export const PRISONERS_SOURCES: readonly SourceReference[] = [
  { sourceId: 'S1', pdfPage: 40, reference: '28.0–28.18 Prisoners; 28.2 Guards and Escapes (28.21–28.26); 28.3 captured equipment' },
];

/* ------------------------------------------------ *
 * 28.0 / 28.11 — Surrender and Prisoner Points     *
 * ------------------------------------------------ */

/** 28.0: prisoners may NOT be massacred; they must be fed, detained, herded to a Departure Point. */
export const PRISONERS_MAY_NOT_BE_MASSACRED = true;

/** 28.11: each Infantry TOE Strength Point that surrenders becomes one Prisoner Point (not tanks or guns). */
export const PRISONER_POINTS_PER_INFANTRY_TOE_SP = 1;

/**
 * 28.11: Prisoner Points created by a surrendering unit. The unit's Infantry
 * TOE Strength Points are caller-supplied canonical data (CNAUnitState has no
 * such field); undefined → loud MissingCanonicalDataError (never guess).
 */
export function surrenderedUnitPrisonerPoints(
  state: Readonly<CNAState>,
  unitId: string,
  infantryToeStrengthPoints?: number,
): number {
  const unit = state.units[unitId];
  if (!unit) {
    throw new MissingCanonicalDataError(
      'unit',
      PRISONERS_RULE_IDS.prisonerPoints,
      `unit ${unitId} not present in state; cannot evaluate 28.11 surrender`,
    );
  }
  if (infantryToeStrengthPoints === undefined) {
    throw new MissingCanonicalDataError(
      'infantry-toe-strength-points',
      PRISONERS_RULE_IDS.prisonerPoints,
      `Infantry TOE Strength Points of unit ${unitId} not available; 28.11 counts one Prisoner Point per Infantry TOE SP (not tanks or guns)`,
    );
  }
  if (!Number.isInteger(infantryToeStrengthPoints) || infantryToeStrengthPoints < 0) {
    throw new RangeError(
      `infantryToeStrengthPoints must be a non-negative integer, got ${infantryToeStrengthPoints}`,
    );
  }
  return infantryToeStrengthPoints * PRISONER_POINTS_PER_INFANTRY_TOE_SP;
}

/* ------------------------------------------------------- *
 * 28.12 — "Free" movement of up to three hexes on capture *
 * ------------------------------------------------------- */

/** 28.12: immediately upon surrendering, prisoners may be moved up to three hexes in any direction. */
export const PRISONER_FREE_MOVE_MAX_HEXES = 3;

/**
 * 28.12: impassable-terrain test for prisoners (non-motorized infantry on
 * foot, not on road/rail). Sea hexes have no TEC row and are impassable to
 * land movement; swamp surface is road-or-rail-only (evaluateHexEntryCp
 * throws ProhibitedTerrainError for it); base-terrain costs 'P' (prohibited)
 * and 'road-or-rail-only' are likewise impassable to prisoners on foot.
 */
export function isHexImpassableToPrisoners(map: Readonly<CNAMapState>, hexId: string): boolean {
  const hex = getHex(map, hexId);
  if (hex.baseTerrain === 'sea') return true;
  if (hex.surface === 'swamp') return true;
  const row = getTerrainRow(hex.baseTerrain);
  const cost = row.nonMotorizedCp;
  return cost === 'P' || cost === 'road-or-rail-only';
}

/** True when an active (on-map, not destroyed/surrendered) enemy unit occupies hexId. */
function enemyUnitOccupiesHex(state: Readonly<CNAState>, hexId: string, enemySide: Side): boolean {
  for (const unit of Object.values(state.units)) {
    if (unit.side !== enemySide) continue;
    if (unit.status === 'destroyed' || unit.status === 'surrendered') continue;
    if (effectiveHexId(state, unit.id) === hexId) return true;
  }
  return false;
}

/**
 * 28.12: list the rule violations for moving prisoners from `fromHexId` along
 * `pathHexIds` (the full path, destination last). Violations: entering an
 * enemy-controlled hex (10.0 ZOC, captor's enemy), entering an
 * enemy-occupied hex, entering or passing through impassable terrain, and
 * exceeding the three-hex free-move limit.
 */
export function prisonerFreeMoveViolations(
  state: Readonly<CNAState>,
  captorSide: Side,
  fromHexId: string,
  pathHexIds: readonly string[],
): string[] {
  const map = requireMap(state, PRISONERS_RULE_IDS.freeMoveOnSurrender);
  const violations: string[] = [];
  if (pathHexIds.length > PRISONER_FREE_MOVE_MAX_HEXES) {
    violations.push(`free-move-exceeds-${PRISONER_FREE_MOVE_MAX_HEXES}-hexes`);
  }
  const enemy = enemySideOf(captorSide);
  let previous = fromHexId;
  for (const hexId of pathHexIds) {
    if (directionFromTo(map, previous, hexId) === null) {
      violations.push(`path-not-adjacent:${previous}->${hexId}`);
      previous = hexId;
      continue;
    }
    if (isHexImpassableToPrisoners(map, hexId)) {
      violations.push(`impassable-terrain:${hexId}`);
    }
    if (isHexControlledBy(state, hexId, enemy)) {
      violations.push(`enemy-controlled-hex:${hexId}`);
    }
    if (enemyUnitOccupiesHex(state, hexId, enemy)) {
      violations.push(`enemy-occupied-hex:${hexId}`);
    }
    previous = hexId;
  }
  return violations;
}

/** 28.12: true when the free move has no violations. */
export function canPrisonerFreeMove(
  state: Readonly<CNAState>,
  captorSide: Side,
  fromHexId: string,
  pathHexIds: readonly string[],
): boolean {
  return prisonerFreeMoveViolations(state, captorSide, fromHexId, pathHexIds).length === 0;
}

function directionFromTo(map: Readonly<CNAMapState>, fromHexId: string, toHexId: string): HexDirection | null {
  const from = getHex(map, fromHexId);
  for (const direction of HEX_DIRECTIONS) {
    if (from.neighbors[direction] === toHexId) return direction;
  }
  return null;
}

export interface PrisonerFreeMoveDestination {
  hexId: string;
  hexes: number;
}

/**
 * 28.12: all hexes the capturing player may move newly captured prisoners into
 * immediately upon surrender — up to three hexes away in any direction, never
 * entering an enemy-controlled or enemy-occupied hex and never entering or
 * passing through impassable terrain. BFS over map adjacency.
 */
export function prisonerFreeMoveDestinations(
  state: Readonly<CNAState>,
  captorSide: Side,
  fromHexId: string,
): PrisonerFreeMoveDestination[] {
  const map = requireMap(state, PRISONERS_RULE_IDS.freeMoveOnSurrender);
  const enemy = enemySideOf(captorSide);
  const results: PrisonerFreeMoveDestination[] = [];
  const seen = new Set<string>([fromHexId]);
  let frontier: { hexId: string; hexes: number }[] = [{ hexId: fromHexId, hexes: 0 }];
  for (let depth = 1; depth <= PRISONER_FREE_MOVE_MAX_HEXES; depth += 1) {
    const next: { hexId: string; hexes: number }[] = [];
    for (const { hexId } of frontier) {
      const hex = getHex(map, hexId);
      for (const direction of HEX_DIRECTIONS) {
        const neighborId = getNeighborHexId(hex, direction);
        if (neighborId === null || seen.has(neighborId)) continue;
        seen.add(neighborId);
        if (isHexImpassableToPrisoners(map, neighborId)) continue;
        if (isHexControlledBy(state, neighborId, enemy)) continue;
        if (enemyUnitOccupiesHex(state, neighborId, enemy)) continue;
        next.push({ hexId: neighborId, hexes: depth });
      }
    }
    for (const entry of next) results.push(entry);
    frontier = next;
  }
  return results;
}

/* ------------------------------------------------------- *
 * 28.13 — Prisoner CPA and movement restrictions          *
 * ------------------------------------------------------- */

/** 28.13: Prisoner Points have a Capability Point Allowance of eight, for movement only. */
export const PRISONER_CPA = 8;

/** 28.13: prisoners move in the captor's Convoy Movement Segment. */
export const PRISONERS_MOVE_IN_CONVOY_MOVEMENT_SEGMENT = true;

/** 28.13: prisoners cannot engage in combat and may never exceed their CPA. */
export const PRISONERS_NEVER_IN_COMBAT = true;

/** 28.13: if their guards are forced to retreat, prisoners stand still. */
export const PRISONERS_STAND_STILL_WHEN_GUARDS_RETREAT = true;

/** 28.13: remaining movement budget = CPA minus CPs already expended this segment (never negative). */
export function prisonerMovementCpBudget(expendedCp: number): number {
  if (!Number.isFinite(expendedCp) || expendedCp < 0) {
    throw new RangeError(`expendedCp must be a non-negative finite number, got ${expendedCp}`);
  }
  return Math.max(0, PRISONER_CPA - expendedCp);
}

/* ------------------------------------------------------- *
 * 28.14 — Hex cap (40) and POW Detention Camp marker      *
 * ------------------------------------------------------- */

/** 28.14: the maximum number of prisoners allowed in any one hex is 40 Points. */
export const MAX_PRISONER_POINTS_PER_HEX = 40;

/**
 * 28.14: more than five points "standing" (not moving) in a hex allows (the
 * player may put) a POW Detention Camp marker — i.e. strictly more than 5,
 * so 6 or more standing points.
 */
export const POW_DETENTION_CAMP_MIN_STANDING_POINTS = 6;

/** 28.14: true when existing + added prisoner points still fit the 40-point hex cap. */
export function prisonerHexCapacityOk(existingPoints: number, addedPoints: number): boolean {
  for (const value of [existingPoints, addedPoints]) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`prisoner point counts must be non-negative integers, got ${value}`);
    }
  }
  return existingPoints + addedPoints <= MAX_PRISONER_POINTS_PER_HEX;
}

/** 28.14: true when a POW Detention Camp marker may be placed (more than five standing points). */
export function detentionCampMarkerAllowed(standingPoints: number): boolean {
  if (!Number.isInteger(standingPoints) || standingPoints < 0) {
    throw new RangeError(`standingPoints must be a non-negative integer, got ${standingPoints}`);
  }
  return standingPoints >= POW_DETENTION_CAMP_MIN_STANDING_POINTS;
}

/* ------------------------------------------------------- *
 * 28.15 — Store Points per Operations Stage               *
 * ------------------------------------------------------- */

/**
 * 28.15: "For every five Prisoner Points in a hex, the capturing Player must
 * expend one Store Point per Operations Stage" (expended before any other
 * stores; need not be present at the hex — subtracted from the nearest supply
 * dump). Rounding of non-multiples of five is not stated in the printing;
 * implemented as ceil(points/5) — see header and SI-021 needs-human.
 */
export const STORE_POINTS_PER_PRISONER_GROUP = 5;

export function prisonerStorePointsPerOpStage(prisonerPoints: number): number {
  if (!Number.isInteger(prisonerPoints) || prisonerPoints < 0) {
    throw new RangeError(`prisonerPoints must be a non-negative integer, got ${prisonerPoints}`);
  }
  return Math.ceil(prisonerPoints / STORE_POINTS_PER_PRISONER_GROUP);
}

/* ------------------------------------------------------- *
 * 28.16 — Points of Departure                             *
 * ------------------------------------------------------- */

/**
 * 28.16: prisoners are removed from the game permanently when they enter
 * their side's Point of Departure. Axis = Sirte box on game-map A (off the
 * simulated map → null, same off-map precedent as Tripoli in 20.14);
 * Commonwealth = Alexandria or Cairo.
 */
export function departurePointHexes(side: Side): readonly string[] | null {
  if (side === 'commonwealth') {
    return [...ALEXANDRIA_HEXES, ...CAIRO_HEXES];
  }
  return null; // Sirte box on game-map A is off the simulated map
}

/** 28.16: is hexId a Point of Departure for the captor's prisoners? */
export function isDeparturePointHex(side: Side, hexId: string): boolean {
  const hexes = departurePointHexes(side);
  return hexes !== null && (hexes as readonly string[]).includes(hexId);
}

export type PrisonerStackStatus = 'held' | 'escaped' | 'departed';

export interface PrisonerStack {
  id: string;
  captorSide: Side;
  prisonerPoints: number;
  hexId: string;
  guardPoints: number;
  detentionCampMarker: boolean;
  status: PrisonerStackStatus;
}

/**
 * 28.16: as soon as Prisoner Points enter their Point of Departure they are
 * removed from the game permanently (not usable in factories). Returns a new
 * stack with status 'departed' when its hex is a departure point for the
 * captor; otherwise returns the stack unchanged.
 */
export function removePrisonersAtDeparturePoint(stack: Readonly<PrisonerStack>): PrisonerStack {
  if (stack.status !== 'held') return { ...stack };
  if (isDeparturePointHex(stack.captorSide, stack.hexId)) {
    return { ...stack, status: 'departed' };
  }
  return { ...stack };
}

/* ------------------------------------------------------- *
 * 28.17 / 28.21 — Guard requirements                       *
 * ------------------------------------------------------- */

/** 28.17: each detention camp requires the presence of one Guard Point. */
export const DETENTION_CAMP_GUARD_POINTS = 1;

/** 28.17: when moving, one Guard Point is required for each 1 Prisoner Point. */
export const GUARD_POINTS_PER_PRISONER_POINT_WHEN_MOVING = 1;

/**
 * 28.17: Guard Points required to watch/escort a stack. Moving → one Guard
 * Point per Prisoner Point; standing in a hex with a detention camp marker →
 * one Guard Point; standing without a camp marker → none.
 */
export function guardPointsRequiredForStack(stack: Readonly<PrisonerStack>, moving: boolean): number {
  if (moving) {
    return stack.prisonerPoints * GUARD_POINTS_PER_PRISONER_POINT_WHEN_MOVING;
  }
  return stack.detentionCampMarker ? DETENTION_CAMP_GUARD_POINTS : 0;
}

/* ------------------------------------------------------- *
 * 28.18 — Truck transport                                  *
 * ------------------------------------------------------- */

/** 28.18: prisoners may be transported by trucks. */
export const PRISONERS_TRANSPORTABLE_BY_TRUCK = true;

/* ------------------------------------------------------- *
 * 28.22 — Guard formation                                  *
 * ------------------------------------------------------- */

/** 28.22: each Guard Point is an infantry unit worth one TOE Strength Point, assault ratings 0/1. */
export const GUARD_ASSAULT_RATINGS = '0/1';

/** 28.22: Guards have a Capability Point Allowance of 10. */
export const GUARD_POINT_CPA = 10;

/** 28.22: guards usually move at a rate of 8, the same as their prisoners. */
export const GUARD_POINT_USUAL_MOVE_RATE = 8;

export interface GuardPoint {
  id: string;
  side: Side;
  sourceUnitId: string;
  cpa: number;
}

export interface GuardFormationResult {
  guard: GuardPoint;
  remainingToeStrengthPoints: number;
}

/**
 * 28.22: form a Guard Point from any infantry-type unit — subtract one TOE
 * Strength Point from the combat unit and replace it with a guard counter.
 * The source unit's TOE Strength Points are caller-supplied canonical data;
 * undefined → loud MissingCanonicalDataError; fewer than 1 → RangeError.
 */
export function formGuardPoint(
  state: Readonly<CNAState>,
  sourceUnitId: string,
  guardId: string,
  toeStrengthPoints?: number,
): GuardFormationResult {
  const source = state.units[sourceUnitId];
  if (!source) {
    throw new MissingCanonicalDataError(
      'unit',
      PRISONERS_RULE_IDS.guardFormation,
      `source unit ${sourceUnitId} not present in state; cannot form a guard point per 28.22`,
    );
  }
  if (toeStrengthPoints === undefined) {
    throw new MissingCanonicalDataError(
      'infantry-toe-strength-points',
      PRISONERS_RULE_IDS.guardFormation,
      `TOE Strength Points of unit ${sourceUnitId} not available; 28.22 subtracts one TOE SP per Guard Point`,
    );
  }
  if (!Number.isInteger(toeStrengthPoints) || toeStrengthPoints < 1) {
    throw new RangeError(
      `cannot form a Guard Point: source unit ${sourceUnitId} has ${toeStrengthPoints} TOE Strength Points, at least 1 required`,
    );
  }
  return {
    guard: { id: guardId, side: source.side, sourceUnitId, cpa: GUARD_POINT_CPA },
    remainingToeStrengthPoints: toeStrengthPoints - 1,
  };
}

/**
 * 28.22: unused Guard Points may be returned to their unit of origin,
 * restoring the one TOE Strength Point the guard counter replaced.
 */
export function returnGuardPointToUnit(guard: Readonly<GuardPoint>): { sourceUnitId: string; restoredToeStrengthPoints: number } {
  return { sourceUnitId: guard.sourceUnitId, restoredToeStrengthPoints: 1 };
}

/* ------------------------------------------------------- *
 * 28.23 — Escapes                                          *
 * ------------------------------------------------------- */

export interface EscapeDetermination {
  escapedPoints: number;
  remainingPoints: number;
  allEscaped: boolean;
}

/**
 * 28.23: if Guards abandon prisoners at any time, or there are prisoners in
 * excess of the guard requirements (28.17), those prisoners escape. Moving
 * stacks lose the unguarded excess (points − guards); standing stacks without
 * the required camp guard lose all their points.
 */
export function determineEscapes(
  stack: Readonly<PrisonerStack>,
  moving: boolean,
  guardsAbandoned: boolean,
): EscapeDetermination {
  if (stack.prisonerPoints <= 0) {
    return { escapedPoints: 0, remainingPoints: 0, allEscaped: false };
  }
  if (guardsAbandoned) {
    return { escapedPoints: stack.prisonerPoints, remainingPoints: 0, allEscaped: true };
  }
  const required = guardPointsRequiredForStack(stack, moving);
  if (stack.guardPoints >= required) {
    return { escapedPoints: 0, remainingPoints: stack.prisonerPoints, allEscaped: false };
  }
  if (moving) {
    const escaped = stack.prisonerPoints - stack.guardPoints * GUARD_POINTS_PER_PRISONER_POINT_WHEN_MOVING;
    return {
      escapedPoints: escaped,
      remainingPoints: stack.prisonerPoints - escaped,
      allEscaped: escaped === stack.prisonerPoints,
    };
  }
  return { escapedPoints: stack.prisonerPoints, remainingPoints: 0, allEscaped: true };
}

/* ------------------------------------------------------- *
 * 28.24 — Escapees near friendly units; water attrition    *
 * ------------------------------------------------------- */

/** 28.24: escaped prisoners within eight Capability Points of a Friendly unit are placed with that unit. */
export const ESCAPE_FRIENDLY_UNIT_CP_RANGE = 8;

/** 28.24: for every Operations Stage without water, escapees lose 10% of their strength, rounded up. */
export const ESCAPEE_WATERLESS_STRENGTH_LOSS_PERCENT = 10;

/** 28.24: escapees placed with a friendly unit are removed from play and one month later become Replacement Points. */
export const ESCAPEE_RP_CONVERSION_MONTHS_LATER = 1;

/**
 * 28.24: minimum terrain-entry-cost path distance (in Capability Points,
 * non-motorized, CPA 8) from `fromHexId` to any active friendly unit of
 * `friendlySide`, ignoring enemy Zones of Control and enemy units as the
 * printed text directs. Returns null when no friendly unit is within `maxCp`
 * Capability Points. Prohibited terrain edges are skipped.
 */
export function nearestFriendlyUnitCpDistance(
  state: Readonly<CNAState>,
  fromHexId: string,
  friendlySide: Side,
  maxCp: number = ESCAPE_FRIENDLY_UNIT_CP_RANGE,
): number | null {
  const map = requireMap(state, PRISONERS_RULE_IDS.escapeesNearFriendlyUnit);
  if (!Number.isFinite(maxCp) || maxCp < 0) {
    throw new RangeError(`maxCp must be a non-negative finite number, got ${maxCp}`);
  }
  const context = { motorized: false, engineer: false };
  const targets = new Set<string>();
  for (const unit of Object.values(state.units)) {
    if (unit.side !== friendlySide) continue;
    if (unit.status !== 'active') continue;
    const hex = effectiveHexId(state, unit.id);
    if (hex !== null) targets.add(hex);
  }
  if (targets.size === 0) return null;
  if (targets.has(fromHexId)) return 0;
  const dist = new Map<string, number>([[fromHexId, 0]]);
  const queue: { hexId: string; cost: number }[] = [{ hexId: fromHexId, cost: 0 }];
  let best: number | null = null;
  while (queue.length > 0) {
    const { hexId, cost } = queue.shift() as { hexId: string; cost: number };
    if (best !== null && cost >= best) continue;
    const hex = getHex(map, hexId);
    for (const direction of HEX_DIRECTIONS) {
      const neighborId = getNeighborHexId(hex, direction);
      if (neighborId === null) continue;
      let step: number;
      try {
        step = evaluateHexEntryCp(map, hexId, direction, context, PRISONER_CPA);
      } catch {
        continue; // prohibited terrain edge (e.g. swamp) — escapees cannot pass
      }
      const next = cost + step;
      if (next > maxCp) continue;
      if (best !== null && next >= best) continue;
      const known = dist.get(neighborId);
      if (known !== undefined && known <= next) continue;
      dist.set(neighborId, next);
      if (targets.has(neighborId)) {
        best = best === null ? next : Math.min(best, next);
        continue;
      }
      queue.push({ hexId: neighborId, cost: next });
    }
  }
  return best;
}

/** 28.24: strength lost for one Operations Stage without water — 10% of strength, rounded up. */
export function escapeeStrengthLossWithoutWater(strength: number): number {
  if (!Number.isInteger(strength) || strength < 0) {
    throw new RangeError(`strength must be a non-negative integer, got ${strength}`);
  }
  return Math.ceil((strength * ESCAPEE_WATERLESS_STRENGTH_LOSS_PERCENT) / 100);
}

/* ------------------------------------------------------- *
 * 28.25 — Escapees have no combat; automatic recapture    *
 * ------------------------------------------------------- */

/** 28.25: escapees have no combat values and may never be attacked in any way. */
export const ESCAPEES_NEVER_ATTACKABLE = true;

/**
 * 28.25: escaped prisoners are automatically recaptured if an Enemy unit is
 * moved into a hex containing just them. Returns new stacks: a stack at
 * `hexId` with status 'escaped' is recaptured (status back to 'held') when an
 * active enemy unit of the captor's enemy occupies the hex and no active
 * captor-side unit shares the hex ("just them").
 */
export function recaptureEscapeesAtHex(
  state: Readonly<CNAState>,
  hexId: string,
  stacks: readonly PrisonerStack[],
): PrisonerStack[] {
  const enemyPresent = (captorSide: Side): boolean => {
    const enemy = otherSide(captorSide);
    for (const unit of Object.values(state.units)) {
      if (unit.side !== enemy) continue;
      if (unit.status !== 'active') continue;
      if (effectiveHexId(state, unit.id) === hexId) return true;
    }
    return false;
  };
  const captorPresent = (captorSide: Side): boolean => {
    for (const unit of Object.values(state.units)) {
      if (unit.side !== captorSide) continue;
      if (unit.status !== 'active') continue;
      if (effectiveHexId(state, unit.id) === hexId) return true;
    }
    return false;
  };
  return stacks.map((stack) => {
    if (stack.status !== 'escaped' || stack.hexId !== hexId) return { ...stack };
    if (enemyPresent(stack.captorSide) && !captorPresent(stack.captorSide)) {
      return { ...stack, status: 'held' };
    }
    return { ...stack };
  });
}

/* ------------------------------------------------------- *
 * 28.3 — Captured equipment                                *
 * ------------------------------------------------------- */

/**
 * 28.3: captured equipment, unlike prisoners, may be used against its former
 * Player's units, as long as it has been repaired.
 */
export const CAPTURED_EQUIPMENT_USABLE_AGAINST_FORMER_OWNER_AFTER_REPAIR = true;
