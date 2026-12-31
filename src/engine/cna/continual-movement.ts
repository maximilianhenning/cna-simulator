import type { PhaseCursor } from './phase-graph.js';
import type { CNAState, CNAUnitState } from './state.js';
import { effectiveHexId } from './state.js';
import type { CNAMapState } from './map.js';
import { HEX_DIRECTIONS, getHex } from './map.js';

/**
 * Continual-movement eligibility — S1 cases 8.2, 8.21, 8.23 (PDF 14,
 * column 1; duplicate printing S6.1 PDF 14 cross-checked 2026-12-27,
 * wording identical in both printings).
 *
 * - 8.2 (concept): a unit has no fixed movement allowance; it may keep
 *   moving and fighting within certain limits (encoded by 6.26, 8.17 and
 *   8.23 rather than here).
 * - 8.21: units are not limited in how many times they may move and engage
 *   in combat during an Operations Stage except for 6.26, 8.17 and 8.23.
 * - 8.23: only Phasing units that finished a Movement Segment within two
 *   hexes of an enemy unit are free to move again; a unit that finishes
 *   its movement more than two hexes away may not continue to move during
 *   that Movement/Combat Phase regardless of remaining CP, unless it has
 *   been placed in Reserve Status (18.0).
 *
 * Implementation notes:
 * - Eligibility is scoped per Movement/Combat Phase via the phase cursor:
 *   the movement-combat frame's cycleIndex counts completed Movement and
 *   Combat cycles, and at the entry of cycle k the current phasing player
 *   has completed exactly k Movement Segments this phase (player-b-swap
 *   alternates players inside a cycle without incrementing cycleIndex).
 *   cycleIndex 0 therefore means "first segment of the phase" (8.2/8.21:
 *   unrestricted); cycleIndex > 0 activates the 8.23 two-hex filter.
 * - The two-hex distance is hex-grid distance (breadth-first over map
 *   adjacency, depth <= 2) from the unit's effective hex to any hex
 *   occupied by an enemy unit (destroyed/surrendered units excluded).
 * - Eligibility is re-evaluated from current positions. A unit that has
 *   already moved this segment keeps its eligibility for the rest of the
 *   segment (hasMovedThisSegment): its first move was legal only if it was
 *   eligible at that moment, when its position still equalled its
 *   previous-segment-end position. Re-validation needed when reaction
 *   movement (8.5) can move units between segments.
 * - 18.25 exception (S1 PDF 28, implemented in reserve-status.ts): a unit
 *   released from Reserve may move in the immediately subsequent Movement
 *   Segment even if it is not within two hexes of an enemy unit — checked
 *   inline below via releasedFromReserveAtCycle to keep this module free
 *   of a dependency on reserve-status.ts (which depends on movement cycle
 *   counting defined here).
 */

export const CONTINUAL_MOVEMENT_RULE_IDS = {
  concept: 'cna.8.2',
  unlimitedCycles: 'cna.8.21',
  twoHexRule: 'cna.8.23',
} as const;

export const CONTINUAL_MOVEMENT_SOURCES = [
  { sourceId: 'S1', pdfPage: 14, reference: '8.2 Continual Movement (concept)' },
  { sourceId: 'S1', pdfPage: 14, reference: '8.21 unlimited move/combat cycles' },
  { sourceId: 'S1', pdfPage: 14, reference: '8.23 two-hex continual-movement eligibility' },
  { sourceId: 'S6.1', pdfPage: 14, reference: '8.2/8.21/8.23 duplicate printing, wording identical' },
] as const;

/**
 * Interpretive note (not official errata): 8.23 sentence 1 says "within two
 * hexes of an enemy unit" while sentence 2 says "more than two hexes from an
 * enemy combat unit". Both S1 and S6.1 printings carry the same tension.
 * This module implements the sentence-1 reading (any enemy unit counts,
 * including non-combat units); the sentence-2 reading (combat units only)
 * is preserved here as the alternative. A formal SI-xxx entry in
 * docs/source-issues.md is still required — that file is outside this
 * task's allowed paths, so the decision is recorded here and in
 * docs/mechanics-progress.md instead.
 */
export const CONTINUAL_MOVEMENT_PROJECT_RULINGS = {
  'cna.8.23': {
    ambiguity: 'sentence 1 "enemy unit" vs sentence 2 "enemy combat unit" (identical in S1 and S6.1)',
    chosen: 'any enemy unit counts for the two-hex check (sentence 1, the operative rule statement)',
    alternative: 'only enemy combat units count (sentence 2)',
    status: 'project interpretation; formal SI entry pending (docs/source-issues.md outside task allowed paths)',
  },
} as const;

/**
 * Completed Movement/Combat cycles of the current Movement and Combat Phase,
 * read from the materialized movement-combat cursor frame. Returns 0 when
 * the frame is not yet materialized: the stored cursor then holds no
 * completed action inside the phase, so the current segment is the phasing
 * player's first of the phase. Frames materialize on the first completed
 * action within the phase and persist until the phase ends, so a missing
 * frame can never hide a cycleIndex > 0.
 */
export function movementCombatCycleIndex(cursor: Readonly<PhaseCursor>): number {
  for (const frame of cursor.path) {
    if (frame.nodeId === 'movement-combat') {
      return frame.cycleIndex;
    }
  }
  return 0;
}

/**
 * 8.23 distance check: true when any enemy unit (other side, not destroyed
 * or surrendered) occupies a hex within two hexes of the unit's effective
 * hex. Hex distance is breadth-first over map adjacency; the unit's own hex
 * (depth 0) is excluded — an enemy cannot share it (8.13).
 */
export function withinTwoHexesOfEnemy(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  unit: Readonly<CNAUnitState>,
): boolean {
  const startHexId = effectiveHexId(state, unit.id);
  if (startHexId === null) {
    return false;
  }
  const visited = new Set<string>([startHexId]);
  let frontier: readonly string[] = [startHexId];
  for (let depth = 0; depth < 2; depth += 1) {
    const next: string[] = [];
    for (const hexId of frontier) {
      const hex = getHex(map, hexId);
      for (const direction of HEX_DIRECTIONS) {
        const neighbor = hex.neighbors[direction];
        if (neighbor !== undefined && !visited.has(neighbor)) {
          visited.add(neighbor);
          next.push(neighbor);
        }
      }
    }
    frontier = next;
  }
  visited.delete(startHexId);
  for (const other of Object.values(state.units)) {
    if (other.side === unit.side || other.status === 'destroyed' || other.status === 'surrendered') {
      continue;
    }
    const otherHexId = effectiveHexId(state, other.id);
    if (otherHexId !== null && visited.has(otherHexId)) {
      return true;
    }
  }
  return false;
}

/**
 * 8.2/8.21/8.23 eligibility for the current Movement Segment.
 * - cycleIndex 0: first segment of the phase for the current phasing
 *   player — unrestricted (8.2/8.21).
 * - cycleIndex > 0: the 8.23 two-hex filter applies. A unit that already
 *   moved this segment was eligible at its first move (its position then
 *   equalled its previous-segment-end position) and stays eligible for the
 *   rest of the segment.
 */
export function isEligibleForContinualMovement(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  unit: Readonly<CNAUnitState>,
  cycleIndex: number,
): boolean {
  if (cycleIndex <= 0) {
    return true;
  }
  if (unit.hasMovedThisSegment === true) {
    return true;
  }
  // 18.25 (S1 PDF 28): a unit released from Reserve in the preceding Reserve
  // Release Segment (releasedFromReserveAtCycle === cycleIndex - 1) may move
  // in this Movement Segment even beyond two hexes of an enemy unit.
  if (unit.releasedFromReserveAtCycle !== undefined && unit.releasedFromReserveAtCycle !== null &&
      cycleIndex === unit.releasedFromReserveAtCycle + 1) {
    return true;
  }
  return withinTwoHexesOfEnemy(state, map, unit);
}
