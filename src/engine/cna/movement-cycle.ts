import type { CNAState, CNAUnitState } from './state.js';
import { otherSide } from '../types.js';
import { friendlyCombatUnitPresent, isHexControlledBy } from './zoc.js';

/**
 * Movement/Combat cycle decisions and limits — S1 cases 8.22, 8.24, 8.25
 * (PDF 14, column 1; duplicate printing S6.1 PDF 14 cross-checked
 * 2026-12-27, wording identical in both printings).
 *
 * - 8.22: within a Movement/Combat Phase the Phasing Player moves, resolves
 *   combat, and may move again; the cycle repeats until the player no longer
 *   wishes to move or have combat, and no combat occurs until all movement
 *   has ceased within each cycle. Encoded as the segment-cycle repeat on the
 *   movement-combat sequence node with an explicit cycleContinue decision
 *   required by phase-graph completeFrame (rule-attributed to cna.8.22).
 * - 8.24: a Phasing unit that begins any Movement/Combat Phase in an enemy
 *   Zone of Control must expend 2 CP to break "Contact" (4 CP if the
 *   position was brought about by an "Engaged" Assault CRT result) if it
 *   wishes to move. The Contact variant is implemented below; the Engaged
 *   variant is deferred (no assault results exist yet — M4).
 * - 8.25: a unit may attack the same enemy more than once per Operations
 *   Stage without either moving; each combat occurs after all movement
 *   ceases, and combat may proceed with no movement at all as long as the
 *   player wishes and has Ammunition and CP. The sequencing half is encoded
 *   in the sequence graph (combat segment follows the movement segment;
 *   segment-cycle repeat); the Ammunition/CP checks belong to combat
 *   mechanics (M4).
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
 * S1 8.24 charge for a single move. `fromControlled` is the same
 * enemy-ZOC-at-source evaluation used for movement legality (10.26 negation
 * applied, mover excluded at its source hex). The charge applies only when
 * cycleIndex is 0 — the phasing player's first Movement Segment of the
 * Movement and Combat Phase, i.e. the unit "begins the phase" there. At
 * cycleIndex > 0 the segment-beginning break-off of 8.15/8.65 applies
 * instead; that is issue #31 scope and deliberately not charged here.
 *
 * Within one segment the charge can occur at most once per unit: entering
 * an enemy ZOC halts the unit (8.14/10.23) and direct ZOC-to-ZOC moves are
 * prohibited (10.24), so a unit can only move out of a controlled source hex
 * once per segment.
 */
export function breakOffCpForMove(fromControlled: boolean, cycleIndex: number): number {
  return cycleIndex === 0 && fromControlled ? CONTACT_BREAK_OFF_CP : 0;
}

/**
 * S1 8.24 charge evaluated from state: 2 CP when the unit begins the
 * Movement and Combat Phase (cycleIndex 0) in an enemy-controlled hex.
 * Fails loudly (MissingCanonicalDataError 'counter-characteristics') when
 * the ZOC evaluation needs untranscribed counter data, exactly like the
 * movement-legality ZOC checks.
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
  const controlled = isHexControlledBy(state, fromHexId, otherSide(unit.side)) &&
    !friendlyCombatUnitPresent(state, fromHexId, unit.side, unit.id);
  return breakOffCpForMove(controlled, cycleIndex);
}

/**
 * Implementation status per rule ID (honest markers, not rule data).
 * - cna.8.22: the cycle structure and the explicit cycleContinue decision
 *   requirement are encoded in src/engine/cna/phase-graph.ts (segment-cycle
 *   repeat, completeFrame) and graph-tested; the decision requirement is
 *   rule-attributed to cna.8.22. Still blocked: a mechanic that supplies the
 *   decision when the movement-combat frame completes (canonically after the
 *   Reserve Release Segment) — that point is unreachable until section 21
 *   breakdown, sections 11-15 combat, and section 18 reserve-release
 *   mechanics exist.
 * - cna.8.24: Contact variant implemented (this module + module.ts move
 *   cost/payment/event). Engaged variant deferred (M4). Segment-beginning
 *   break-off at cycleIndex > 0 (8.15/8.65) is issue #31 scope.
 * - cna.8.25: sequencing encoded in the sequence graph; Ammunition/CP
 *   expenditure checks blocked on combat mechanics (M4).
 */
export const MOVEMENT_CYCLE_IMPLEMENTATION_STATUS = {
  'cna.8.22': {
    status: 'partial (decision plumbing rule-attributed; supplying mechanic blocked)',
    blockedOn: 'section-21 breakdown + sections 11-15 combat + section-18 reserve-release mechanics (canonical decision point after the Reserve Release Segment)',
  },
  'cna.8.24': {
    status: 'implemented (Contact variant); Engaged variant deferred to M4',
    gap: 'segment-beginning break-off at cycleIndex > 0 (8.15/8.65) — issue #31',
  },
  'cna.8.25': {
    status: 'sequence-encoded; ammunition/CP checks blocked on M4 combat mechanics',
    blockedOn: 'sections 11-15 combat mechanics (ammunition, CP expenditure per attack)',
  },
} as const;
