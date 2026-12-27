import type {
  CNAMovementCycleState,
  CNAPhaseStartContactSnapshot,
  CNAState,
  CNAUnitState,
} from './state.js';
import { effectiveHexId } from './state.js';
import type { Side } from '../types.js';
import { otherSide, StateInvariantError } from '../types.js';
import { friendlyCombatUnitPresent, isHexControlledBy } from './zoc.js';

/**
 * Movement/Combat cycle decisions and limits — S1 cases 8.22, 8.24, 8.25
 * (PDF 14, column 1; duplicate printing S6.1 PDF 14 cross-checked
 * 2026-12-27, wording identical in both printings).
 *
 * - 8.22: within a Movement/Combat Phase the Phasing Player moves, resolves
 *   combat, and may move again; the cycle repeats until the player no longer
 *   wishes to move or have combat, and no combat occurs until all movement
 *   has ceased within each cycle. The segment-cycle repeat and explicit
 *   cycleContinue requirement are encoded in phase-graph.ts. The supplying
 *   player action is follow-up #72 because its canonical decision point is
 *   blocked on breakdown, combat, and reserve-release mechanics.
 * - 8.24: a Phasing unit that begins any Movement/Combat Phase in an enemy
 *   Zone of Control must expend 2 CP to break "Contact" (4 CP if the
 *   position was brought about by an "Engaged" Assault CRT result) if it
 *   wishes to move. The Contact variant preserves a phase-start snapshot and
 *   charges once; the Engaged variant is follow-up #73.
 * - 8.25: a unit may attack the same enemy more than once per Operations
 *   Stage without either moving; each combat occurs after all movement
 *   ceases, and combat may proceed with no movement at all as long as the
 *   player wishes and has Ammunition and CP. The sequencing half is encoded
 *   in the sequence graph; Ammunition/CP checks are follow-up #74.
 */

export const MOVEMENT_CYCLE_RULE_IDS = {
  cycleDecisions: 'cna.8.22',
  breakContactAtPhaseStart: 'cna.8.24',
  repeatedCombatWithoutMovement: 'cna.8.25',
} as const;

export const MOVEMENT_CYCLE_SOURCES = [
  { sourceId: 'S1', pdfPage: 14, reference: '8.22 Movement/Combat cycle repetition and decision' },
  { sourceId: 'S1', pdfPage: 14, reference: '8.24 break Contact at phase start (2 CP) or Engaged (4 CP)' },
  { sourceId: 'S1', pdfPage: 14, reference: '8.25 repeated combat without movement' },
  { sourceId: 'S6.1', pdfPage: 14, reference: '8.22/8.24/8.25 duplicate printing, wording identical' },
] as const;

/** S1 8.24: CP expended to break Contact when beginning the phase in an enemy ZOC. */
export const CONTACT_BREAK_OFF_CP = 2;

/**
 * S1 8.24: CP expended when the position was brought about by an Engaged
 * Assault CRT result. Not yet chargeable: no assault results exist in state
 * (M4 close-assault mechanics); 8.24 also notes that for an Engaged result
 * the presence of an enemy ZOC does not matter.
 */
export const ENGAGED_BREAK_OFF_CP = 4;

/**
 * S1 8.24 charge for a single move. The charge applies only when cycleIndex
 * is 0 and the preserved phase-start Contact obligation has not already been
 * paid. At cycleIndex > 0 the segment-beginning break-off of 8.15/8.65
 * applies instead; that is issue #31 scope and deliberately not charged here.
 */
export function breakOffCpForMove(contactBreakOffPending: boolean, cycleIndex: number): number {
  return cycleIndex === 0 && contactBreakOffPending ? CONTACT_BREAK_OFF_CP : 0;
}

function movementCombatPhaseKey(state: Readonly<CNAState>): string {
  const frame = state.cursor.path.find(entry => entry.nodeId === 'movement-combat');
  return `${state.turn}:${state.cursor.stageInstanceId}:${frame?.swapIndex ?? 0}`;
}

function currentContactAtHex(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  hexId: string,
): boolean {
  return isHexControlledBy(state, hexId, otherSide(unit.side)) &&
    !friendlyCombatUnitPresent(state, hexId, unit.side, unit.id);
}

export function ensurePhaseStartContactSnapshot(
  state: Readonly<CNAState>,
  side: Side,
  cycleIndex: number,
): CNAMovementCycleState {
  const current = state.movementCycle ?? { phaseStartContact: null };
  if (cycleIndex !== 0) {
    return current;
  }
  const phaseKey = movementCombatPhaseKey(state);
  if (current.phaseStartContact?.phaseKey === phaseKey) {
    return current;
  }
  const contactByUnitId: Record<string, boolean> = {};
  for (const unit of Object.values(state.units)) {
    if (unit.side !== side) {
      continue;
    }
    const hexId = effectiveHexId(state, unit.id);
    if (hexId !== null) {
      contactByUnitId[unit.id] = currentContactAtHex(state, unit, hexId);
    }
  }
  return {
    phaseStartContact: { phaseKey, contactByUnitId, paidUnitIds: [] },
  };
}

/**
 * S1 8.24 charge evaluated from the preserved phase-start snapshot. Before
 * the first move of a phase occurrence, current state is the phase-start
 * state and is used directly; applyAction stores that snapshot before any
 * position changes. A matching snapshot missing an on-map unit fails loudly
 * rather than silently dropping its obligation.
 */
export function phaseBeginningBreakOffCp(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  fromHexId: string,
  cycleIndex: number,
): number {
  if (cycleIndex !== 0) {
    return 0;
  }
  const snapshot = state.movementCycle?.phaseStartContact;
  if (snapshot?.phaseKey === movementCombatPhaseKey(state)) {
    const contact = snapshot.contactByUnitId[unit.id];
    if (contact === undefined) {
      if (effectiveHexId(state, unit.id) === null) {
        return 0;
      }
      throw new StateInvariantError(`phase-start Contact snapshot has no entry for on-map unit ${unit.id}`);
    }
    const pending = contact && !snapshot.paidUnitIds.includes(unit.id);
    return breakOffCpForMove(pending, cycleIndex);
  }
  return breakOffCpForMove(currentContactAtHex(state, unit, fromHexId), cycleIndex);
}

export function markPhaseStartContactPaid(
  movementCycle: Readonly<CNAMovementCycleState>,
  unitId: string,
): CNAMovementCycleState {
  const snapshot: CNAPhaseStartContactSnapshot | null = movementCycle.phaseStartContact;
  if (snapshot === null) {
    throw new StateInvariantError(`cannot record phase-start Contact payment for ${unitId} without a snapshot`);
  }
  if (snapshot.paidUnitIds.includes(unitId)) {
    return movementCycle;
  }
  if (snapshot.contactByUnitId[unitId] !== true) {
    throw new StateInvariantError(`cannot record phase-start Contact payment for ${unitId} without Contact`);
  }
  return {
    phaseStartContact: {
      ...snapshot,
      paidUnitIds: [...snapshot.paidUnitIds, unitId],
    },
  };
}

/**
 * Implementation status per rule ID (honest markers, not rule data).
 * - cna.8.22: cycle structure and decision requirement encoded; supplying
 *   player action deferred to #72.
 * - cna.8.24: phase-start Contact variant implemented with preserved state;
 *   Engaged variant deferred to #73. Later-segment break-off is issue #31.
 * - cna.8.25: sequencing encoded; Ammunition/CP checks deferred to #74.
 */
export const MOVEMENT_CYCLE_IMPLEMENTATION_STATUS = {
  'cna.8.22': {
    status: 'partial (decision plumbing rule-attributed; supplying player action follow-up #72)',
    blockedOn: 'section-21 breakdown + sections 11-15 combat + section-18 reserve-release mechanics (canonical decision point after the Reserve Release Segment)',
  },
  'cna.8.24': {
    status: 'implemented (phase-start Contact variant with preserved snapshot); Engaged variant follow-up #73',
    gap: 'segment-beginning break-off at cycleIndex > 0 (8.15/8.65) — issue #31',
  },
  'cna.8.25': {
    status: 'sequence-encoded; ammunition/CP checks follow-up #74',
    blockedOn: 'sections 11-15 combat mechanics (ammunition, CP expenditure per attack)',
  },
} as const;
