import { otherSide } from '../types.js';
import type { Side } from '../types.js';
import type { CNAMapState } from './map.js';
import { HEX_DIRECTIONS, getHex } from './map.js';
import { breakingOffKeys } from './breaking-off.js';
import { DISABLED_COHESION_LEVEL } from '../../scenario/cohesion.js';
import type {
  CNARetreatBeforeAssaultState,
  CNAState,
  CNAUnitState,
} from './state.js';
import { MissingCanonicalDataError, effectiveHexId } from './state.js';

/**
 * S1 13.0-13.28 Retreat Before Assault (S1 PDF 21, visually verified).
 * Retreat Before Assault takes place after all Barrages in the Combat
 * Segment; any non-Phasing units not Pinned may retreat in the designated
 * step (13.0). It is movement and consumes CPs (13.21); it is not Reaction
 * (8.5). "Pinned" is the Barrage CRT result marker (Glossary 3.4; chart 12.6
 * notes, S1 PDF 97): a unit that may not Retreat Before Assault and may not
 * participate in Assault. The 12.0 barrage engine is not yet implemented and
 * CNAUnitStatus has no pinned value, so the 13.0/13.1 "not Pinned" guard is
 * realized as `status === 'active'` here and the barrage-result pinning is a
 * documented deferral. Presence in an enemy ZOC does NOT block retreat: the
 * 8.53b example (S1 PDF 15) explicitly notes a unit that may not react
 * "could still Retreat Before Assault", and 13.22/8.64 provide the break-off
 * CP payment for retreating out of a ZOC.
 */
export const RETREAT_RULE_IDS = {
  general: 'cna.13.0',
  whichUnits: 'cna.13.1',
  howTo: 'cna.13.2',
  voluntaryMovement: 'cna.13.21',
  breakOff: 'cna.13.22',
  adjacentUnlimitedCp: 'cna.13.23',
  fourCpCap: 'cna.13.24',
  moveOnly: 'cna.13.25',
  zocCease: 'cna.13.26',
  voluntary: 'cna.13.27',
  combatEffects: 'cna.13.28',
} as const;

export const RETREAT_SOURCES = [
  { sourceId: 'S1', pdfPage: 21, reference: '13.0-13.28 Retreat Before Assault' },
] as const;

/**
 * 13.24 (S1 PDF 21): units NOT beginning the step adjacent to an enemy
 * combat unit may not expend more than 4 CPs (or move one hex, whichever is
 * greater). Project reading of "whichever is greater": a move is within the
 * cap when it satisfies EITHER limit (new CP total <= 4, or the unit would
 * still have moved at most one hex).
 */
export const RETREAT_CP_CAP_NON_ADJACENT = 4;

/**
 * 13.23 (S1 PDF 21): whether the unit BEGINNING the step is adjacent to an
 * enemy combat unit. Adjacency is evaluated from the unit's step-start hex
 * against every enemy unit on a neighbouring hex; an enemy unit with no
 * combat-unit classification fails loudly because 13.23 turns on the
 * combat-unit classification (10.11).
 */
export function beginsAdjacentToEnemyCombatUnit(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  unit: Readonly<CNAUnitState>,
  startHexId: string,
): boolean {
  const enemySide = otherSide(unit.side);
  const startHex = getHex(map, startHexId);
  for (const direction of HEX_DIRECTIONS) {
    const neighborId = startHex.neighbors[direction];
    if (neighborId === undefined) {
      continue;
    }
    for (const other of Object.values(state.units)) {
      if (other.side !== enemySide || other.status !== 'active') {
        continue;
      }
      if (effectiveHexId(state, other.id) !== neighborId) {
        continue;
      }
      if (other.combatUnit === null) {
        throw new MissingCanonicalDataError(
          'counter-characteristics',
          RETREAT_RULE_IDS.adjacentUnlimitedCp,
          `enemy unit ${other.id} on ${neighborId} adjacent to ${unit.id} at ${startHexId} has no combat-unit classification; ` +
            '13.23 adjacency to an enemy combat unit cannot be evaluated (10.11)',
        );
      }
      if (other.combatUnit) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Step-entry snapshot (13.0/13.23, S1 PDF 21), keyed to one Operations Stage
 * like the breaking-off keys. Snapshots EVERY active, unattached, on-map unit
 * of the retreating (non-Phasing) side — start hex and step-start adjacency —
 * regardless of cohesion, because 13.1 cohesion eligibility is checked
 * dynamically at seed generation and application time. Idempotent for the
 * current Operations Stage.
 */
export function ensureRetreatBeforeAssaultState(
  state: Readonly<CNAState>,
  actor: Side,
  map: Readonly<CNAMapState>,
): CNAState {
  const operationStageKey = breakingOffKeys(state).operationStageKey;
  if (
    state.retreatBeforeAssault !== undefined &&
    state.retreatBeforeAssault.operationStageKey === operationStageKey
  ) {
    return state as CNAState;
  }
  const startHexIdByUnitId: Record<string, string> = {};
  const adjacentAtStartByUnitId: Record<string, boolean> = {};
  for (const unit of Object.values(state.units)) {
    if (unit.side !== actor || unit.status !== 'active' || unit.attachedToUnitId !== null) {
      continue;
    }
    const hexId = effectiveHexId(state, unit.id);
    if (hexId === null) {
      continue;
    }
    startHexIdByUnitId[unit.id] = hexId;
    adjacentAtStartByUnitId[unit.id] = beginsAdjacentToEnemyCombatUnit(state, map, unit, hexId);
  }
  return {
    ...state,
    retreatBeforeAssault: {
      operationStageKey,
      startHexIdByUnitId,
      adjacentAtStartByUnitId,
      cpExpendedByUnitId: {},
      hexesMovedByUnitId: {},
      haltedByZocThisStep: [],
    },
  };
}

/**
 * 13.0/13.1 (S1 PDF 21) eligibility: a non-Phasing (actor-side) unit that is
 * active, not attached, not cohesion-disabled (cohesion level -26 or worse
 * may NOT retreat, 13.1/6.14), not already ceased by entering an enemy ZOC
 * this step (13.26), and on the map. "Not Pinned" is realized as
 * status === 'active' — see the module header for the barrage-marker
 * deferral.
 */
export function isEligibleForRetreat(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  actor: Side,
  retreat: Readonly<CNARetreatBeforeAssaultState>,
): boolean {
  if (unit.side !== actor || unit.status !== 'active') {
    return false;
  }
  if (unit.attachedToUnitId !== null) {
    return false;
  }
  if (unit.capability.cohesionLevel <= DISABLED_COHESION_LEVEL) {
    return false;
  }
  if (retreat.haltedByZocThisStep.includes(unit.id)) {
    return false;
  }
  return effectiveHexId(state, unit.id) !== null;
}

/**
 * 13.23/13.24 (S1 PDF 21) per-move cap check. Units beginning the step
 * adjacent to an enemy combat unit (13.23) may expend as many CPs as
 * desired; all others may not expend more than 4 CPs or move one hex,
 * whichever is greater (13.24). `newCpExpended`/`newHexesMoved` are the
 * totals AFTER this move; break-off CPs (13.22) are charged on top of the
 * movement cost and do not count toward the 4-CP cap.
 */
export function retreatMoveWithinCap(
  retreat: Readonly<CNARetreatBeforeAssaultState>,
  unitId: string,
  newCpExpended: number,
  newHexesMoved: number,
): boolean {
  if (retreat.adjacentAtStartByUnitId[unitId] === true) {
    return true;
  }
  return newCpExpended <= RETREAT_CP_CAP_NON_ADJACENT || newHexesMoved <= 1;
}
