import type { SourceReference } from '../../scenario/campaign.js';
import { getTerrainRow } from '../../scenario/terrain.js';
import type { Side } from '../types.js';
import { StateInvariantError, otherSide } from '../types.js';
import type { CNAMapState, CNAHexState, HexDirection } from './map.js';
import { HEX_DIRECTIONS, ProhibitedTerrainError, getHex } from './map.js';
import { evaluateHexEntryCp } from './movement-cost.js';
import type { CNAReserveStatus, CNAState, CNAUnitState } from './state.js';
import { MissingCanonicalDataError, effectiveHexId } from './state.js';
import {
  directionBetween,
  friendlyCombatUnitPresent,
  isHexControlledBy,
  stackingPointsAt,
} from './zoc.js';

/**
 * Reserve status — S1 section 18.0 (S1 PDF 28), with the phase placement of
 * the Reserve Designation Phase (33.0 IV.G, S1 PDF 51; 48.0 V.G, S1 PDF 66)
 * and of the Reserve Release Segment (33.0 IV.H.4, S1 PDF 51; 48.0 V.H.4,
 * S1 PDF 66) already encoded in src/scenario/sequence.ts.
 *
 * - 18.11: any units of the Phasing Player may be placed in Reserve; units
 *   of the non-Phasing player may not.
 * - 18.12: a unit is designated Reserve in the Reserve Designation Phase by
 *   placing the Reserve I marker on top of its counter.
 * - 18.13: units still in Reserve during the FIRST Reserve Release Segment of
 *   each Movement/Combat Phase must either be released or flipped to
 *   Reserve II.
 * - 18.14: Reserve II units remain in Reserve until released in a
 *   subsequent Reserve Release Segment OR the Operations Stage ends.
 * - 18.15: units may be placed in Reserve ONLY in the Reserve Designation
 *   Phase.
 * - 18.21: two Reserve states, Reserve I and Reserve II; the marker on top of
 *   the counter shows the current status.
 * - 18.22: in a Movement Segment a Reserve I unit may move ONE hex
 *   (regardless of CP expenditure) but may never enter an enemy-controlled
 *   hex; a Reserve II unit may never move.
 * - 18.23: a Reserve I unit may be released in the FIRST Reserve Release
 *   Segment of the Operations Stage; after release it may move/fight with
 *   restrictions: (1) it may not voluntarily exceed its CPA that Operations
 *   Stage; (2) it may conduct only ONE offensive Close Assault that
 *   Operations Stage.
 * - 18.24: a Reserve II unit may be released in any Reserve Release Segment
 *   SUBSEQUENT to the first; restrictions: (1) it may not voluntarily
 *   exceed one-half its CPA rounded down that Operations Stage (official
 *   printed example: non-motorized infantry CPA 10 → cap 5); (2) only one
 *   offensive Close Assault/Probe that Operations Stage; (3) if it
 *   voluntarily engages in any CA/Anti-Armor/Barrage that Operations Stage
 *   it automatically earns one DP.
 * - 18.25: a unit released from Reserve may move in the immediately
 *   subsequent Movement Segment even if it is NOT within two hexes of an
 *   enemy unit (exception to 8.23).
 * - 18.26: placing in and releasing from Reserve costs 0 CP (already
 *   transcribed as RESERVE_CP_RULE in src/scenario/organization-rules.ts and
 *   the cp-costs chart row 'place-in-reserve' = 0).
 *
 * Project interpretations (not official errata):
 * - 18.22 "regardless of CP expenditure" is read as: the one-hex Reserve
 *   move charges 0 CP (no CP is expended for it), consistent with 18.26.
 * - 18.22 "enemy-controlled hex" uses the same control definition as the
 *   8.14 halt check: raw enemy ZOC (10.23) negated by a friendly combat
 *   unit present in the hex (10.26).
 * - The "first Reserve Release Segment of each Movement/Combat Phase" of
 *   18.13/18.23 is the Reserve Release Segment of movement-combat cycle 0
 *   (one Movement/Combat Phase per Operations Stage; the Reserve Release
 *   Segment is the last child of each cycle in sequence.ts).
 *
 * Deferred (documented in docs/mechanics-progress.md): the combat
 * restrictions of 18.23(2) (one offensive Close Assault), 18.24(2) (one
 * offensive Close Assault/Probe) and 18.24(3) (automatic DP on voluntary
 * CA/Anti-Armor/Barrage) — combat resolution is not yet implemented.
 */

export const RESERVE_STATUS_RULE_IDS = {
  section: 'cna.18.0',
  whichUnits: 'cna.18.11',
  designation: 'cna.18.12',
  firstSegmentReleaseOrFlip: 'cna.18.13',
  reserveIIPersistence: 'cna.18.14',
  designationPhaseOnly: 'cna.18.15',
  twoStates: 'cna.18.21',
  movementEffects: 'cna.18.22',
  reserveIRelease: 'cna.18.23',
  reserveIIRelease: 'cna.18.24',
  releasedMoveException: 'cna.18.25',
  noCpCost: 'cna.18.26',
} as const;

export const RESERVE_STATUS_SOURCES: readonly SourceReference[] = [
  { sourceId: 'S1', pdfPage: 28, reference: '18.0 Reserve Status (concept)' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.11 which units may be placed in Reserve' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.12 designation by Reserve I marker' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.13 first Reserve Release Segment: release or flip to Reserve II' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.14 Reserve II persists until released or Operations Stage ends' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.15 designation only in the Reserve Designation Phase' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.21 two Reserve states (marker on top)' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.22 Reserve I one-hex move / Reserve II never moves' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.23 Reserve I release in first segment + restrictions' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.24 Reserve II release in later segments + restrictions + printed CPA example' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.25 released unit may move in the immediately subsequent Movement Segment' },
  { sourceId: 'S1', pdfPage: 28, reference: '18.26 placing in and releasing from Reserve costs 0 CP' },
  { sourceId: 'S1', pdfPage: 51, reference: '33.0 IV.G Reserve Designation Phase (Axis) / IV.H.4 Reserve Release Segment' },
  { sourceId: 'S1', pdfPage: 66, reference: '48.0 V.G Reserve Designation Phase (Commonwealth) / V.H.4 Reserve Release Segment' },
] as const;

/**
 * Official printed example attached to 18.24 (S1 PDF 28): a non-motorized
 * infantry unit with CPA 10 released from Reserve II may not voluntarily
 * exceed 5 CP that Operations Stage — one-half CPA rounded down.
 */
export const RESERVE_II_RELEASE_OFFICIAL_EXAMPLE = {
  description: 'S1 18.24 printed example (PDF 28): non-motorized infantry, CPA 10, released from Reserve II → voluntary CP cap 5',
  cpa: 10,
  expectedCap: 5,
} as const;

/**
 * 18.13/18.23: the "FIRST Reserve Release Segment of each Movement/Combat
 * Phase" is the Reserve Release Segment of movement-combat cycle 0 — there
 * is one Movement/Combat Phase per Operations Stage and the Reserve Release
 * Segment is the last child of each cycle (sequence.ts).
 */
export function isFirstReserveReleaseSegment(cycleIndex: number): boolean {
  return cycleIndex === 0;
}

/**
 * 18.23(1)/18.24(1): voluntary CP cap for a unit released from Reserve this
 * Operations Stage — CPA when released from Reserve I, one-half CPA rounded
 * down when released from Reserve II (see RESERVE_II_RELEASE_OFFICIAL_EXAMPLE).
 * Returns null for units not released from Reserve (the normal 8.17 cap
 * applies to those instead). This cap is stricter than 8.17 and replaces it
 * for the released unit.
 */
export function reserveVoluntaryCpCap(unit: Readonly<CNAUnitState>): number | null {
  if (unit.releasedFromReserveStatus === 'reserve-I') {
    return unit.capability.cpa;
  }
  if (unit.releasedFromReserveStatus === 'reserve-II') {
    return Math.floor(unit.capability.cpa / 2);
  }
  return null;
}

/**
 * 18.25: true when cycleIndex is the Movement Segment immediately
 * subsequent to the Reserve Release Segment the unit was released in —
 * the unit may move then even beyond two hexes of an enemy unit.
 */
export function isReleasedMoveExceptionCycle(unit: Readonly<CNAUnitState>, cycleIndex: number): boolean {
  return unit.releasedFromReserveAtCycle !== undefined && unit.releasedFromReserveAtCycle !== null &&
    cycleIndex === unit.releasedFromReserveAtCycle + 1;
}

/** 9.14: destination stacking limit from the base terrain TEC row. */
function stackingLimitAt(hex: Readonly<CNAHexState>): number {
  const limit = getTerrainRow(hex.baseTerrain).stackingLimit;
  if (typeof limit !== 'number') {
    throw new StateInvariantError(`hex ${hex.hexId} base terrain '${hex.baseTerrain}' has no numeric stacking limit`);
  }
  return limit;
}

/**
 * 18.22 destination legality for the one-hex Reserve I move: not into an
 * enemy-occupied hex (8.13), not into an enemy-controlled hex (18.22; raw
 * 10.23 control negated by a friendly combat unit present per 10.26 — the
 * same control definition as the 8.14 halt check), subject to the
 * unit-class terrain prohibitions (8.32/8.44/8.45) and the 9.14 stacking /
 * zero-SP limits. Charges 0 CP (project reading of "regardless of CP
 * expenditure", consistent with 18.26).
 */
export function isLegalReserveMoveDestination(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  unit: Readonly<CNAUnitState>,
  fromHexId: string,
  toHexId: string,
  direction: HexDirection,
): boolean {
  const toHex = getHex(map, toHexId);
  for (const other of Object.values(state.units)) {
    if (other.side === unit.side || other.status === 'destroyed' || other.status === 'surrendered') {
      continue;
    }
    if (effectiveHexId(state, other.id) === toHexId) {
      return false;
    }
  }
  if (unit.motorized && (toHex.baseTerrain === 'salt-marsh' || toHex.baseTerrain === 'desert')) {
    throw new MissingCanonicalDataError(
      'counter-characteristics',
      'cna.8.44/8.45',
      `vehicle-class data is required to evaluate ${toHex.baseTerrain} entry prohibitions (8.32/8.44/8.45) for motorized unit ${unit.id}`,
    );
  }
  try {
    evaluateHexEntryCp(map, fromHexId, direction, unit, unit.capability.cpa);
  } catch (error) {
    if (error instanceof ProhibitedTerrainError) {
      return false;
    }
    throw error;
  }
  const enemySide: Side = otherSide(unit.side);
  if (isHexControlledBy(state, toHexId, enemySide) && !friendlyCombatUnitPresent(state, toHexId, unit.side)) {
    return false;
  }
  if (stackingPointsAt(state, toHexId) + unit.stackingPoints > stackingLimitAt(toHex)) {
    return false;
  }
  if (unit.stackingPoints === 0 && toHex.baseTerrain !== 'major-city') {
    const zeroSpCount = Object.values(state.units).filter(
      other => other.stackingPoints === 0 && other.attachedToUnitId === null &&
        other.status !== 'destroyed' && other.status !== 'surrendered' &&
        effectiveHexId(state, other.id) === toHexId,
    ).length;
    if (zeroSpCount + 1 > 5) {
      return false;
    }
  }
  return true;
}

export interface ReserveMoveDestination {
  direction: HexDirection;
  toHexId: string;
}

/**
 * 18.22: the one-hex Reserve I move destinations — every adjacent hex that
 * isLegalReserveMoveDestination accepts. The unit's effective hex is used, so
 * attached units cannot move on their own.
 */
export function reserveIMoveDestinations(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  unit: Readonly<CNAUnitState>,
): readonly ReserveMoveDestination[] {
  const fromHexId = effectiveHexId(state, unit.id);
  if (fromHexId === null) {
    return [];
  }
  const fromHex = getHex(map, fromHexId);
  const destinations: ReserveMoveDestination[] = [];
  for (const direction of HEX_DIRECTIONS) {
    const toHexId = fromHex.neighbors[direction];
    if (toHexId === undefined) {
      continue;
    }
    if (isLegalReserveMoveDestination(state, map, unit, fromHexId, toHexId, direction)) {
      destinations.push({ direction, toHexId });
    }
  }
  return destinations;
}

/**
 * Re-validate a reserve move seed end-to-end (used by the move mechanic):
 * adjacency plus every 18.22 destination check.
 */
export function validateReserveMove(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  unit: Readonly<CNAUnitState>,
  fromHexId: string,
  toHexId: string,
): HexDirection {
  if (typeof toHexId !== 'string') {
    throw new StateInvariantError('reserve move requires string toHexId');
  }
  const direction = directionBetween(map, fromHexId, toHexId);
  if (direction === null) {
    throw new StateInvariantError(`reserve move ${fromHexId} -> ${toHexId} is not adjacent`);
  }
  if (!isLegalReserveMoveDestination(state, map, unit, fromHexId, toHexId, direction)) {
    throw new StateInvariantError(
      `18.22: ${toHexId} is not a legal Reserve move destination for unit ${unit.id} (enemy-controlled hex or stacking limit)`,
    );
  }
  return direction;
}

export interface ReserveStageClearanceEntry {
  unitId: string;
  reserveStatus: CNAReserveStatus | null;
  releasedFromReserveStatus: CNAReserveStatus | null;
}

export interface ReserveStageClearance {
  state: CNAState;
  cleared: ReserveStageClearanceEntry[];
}

/**
 * 18.14: when the Operations Stage ends, every unit still in Reserve (I or
 * II) leaves Reserve, and the release bookkeeping (releasedFromReserveStatus
 * / releasedFromReserveAtCycle, whose restrictions are scoped to "that
 * Operations Stage" by 18.23/18.24/18.25) is cleared. Identity when no unit
 * carries any reserve field (mirrors expireEngagedMarkersAtOperationStageEnd).
 */
export function clearReserveStatusAtOperationStageEnd(state: Readonly<CNAState>): ReserveStageClearance {
  const cleared: ReserveStageClearanceEntry[] = [];
  let units: Record<string, CNAUnitState> | null = null;
  for (const [unitId, unit] of Object.entries(state.units)) {
    if (unit.reserveStatus == null && unit.releasedFromReserveStatus == null && unit.releasedFromReserveAtCycle == null) {
      continue;
    }
    cleared.push({
      unitId,
      reserveStatus: unit.reserveStatus ?? null,
      releasedFromReserveStatus: unit.releasedFromReserveStatus ?? null,
    });
    units = units ?? { ...state.units };
    units[unitId] = {
      ...unit,
      reserveStatus: null,
      releasedFromReserveStatus: null,
      releasedFromReserveAtCycle: null,
    };
  }
  if (cleared.length === 0) {
    return { state: state as CNAState, cleared };
  }
  return { state: { ...state, units: units as Record<string, CNAUnitState> }, cleared };
}
