import type { Side } from '../types.js';
import { otherSide } from '../types.js';
import { DISABLED_COHESION_LEVEL } from '../../scenario/cohesion.js';
import type { CNAState, CNAUnitState } from './state.js';
import { MissingCanonicalDataError } from './state.js';
import { effectiveHexId } from './state.js';
import type { CNAMapState, HexDirection } from './map.js';
import { HEX_DIRECTIONS, getHex } from './map.js';

/**
 * Zone of Control evaluation (S1 section 10, PDF 17-18), implementing the
 * parts evaluable from current state:
 * - 10.11: combat units above battalion-equivalent (>1 SP) exert ZOC, as does
 *   any hex with >1 total SP; bare HQs and non-combat units do not;
 * - 10.14: cohesion -26 or worse exerts no ZOC;
 * - 10.15: units under 10 raw defensive Close Assault points exert no ZOC
 *   (needs counter characteristics — loud when missing);
 * - 10.21a/b: ZOC does not extend through Major River or Escarpment
 *   hexsides (All-Sea/Lake hexsides have no TEC rows yet — unknown rows fail
 *   loudly via getTerrainRow);
 * - 10.26: a friendly combat unit in the target hex negates enemy ZOC for
 *   movement purposes.
 *
 * Documented gaps (docs/mechanics-progress.md): 10.21c (ZOC does not extend
 * into hexes the exerting unit could not enter — needs unit-class prohibition
 * data; omitting it over-generates ZOC, the conservative direction for
 * movement legality), 10.12/10.13 (aircraft/markers — no such units in state
 * yet), attached units do not exert separately (represented by the parent
 * counter, 9.21/19.1.2).
 */

const ZOC_BLOCKING_HEXSIDES = new Set(['major-river', 'up-escarpment', 'down-escarpment']);

export function unitExertsZocInto(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  targetHexId: string,
): boolean {
  if (unit.status === 'destroyed' || unit.status === 'surrendered') {
    return false;
  }
  if (unit.attachedToUnitId !== null) {
    return false;
  }
  const unitHexId = effectiveHexId(state, unit.id);
  if (unitHexId === null || unitHexId === targetHexId) {
    return false;
  }
  const map = state.map;
  if (map === null) {
    throw new MissingCanonicalDataError('map-adjacency', 'cna.10.0', 'ZOC evaluation requires map adjacency');
  }
  const direction = directionBetween(map, unitHexId, targetHexId);
  if (direction === null) {
    return false;
  }
  if (unit.combatUnit === null) {
    throw new MissingCanonicalDataError(
      'counter-characteristics',
      'cna.10.11',
      `unit ${unit.id} combat-unit classification is not transcribed; ZOC evaluation cannot determine whether it exerts a ZOC`,
    );
  }
  if (!unit.combatUnit) {
    return false;
  }
  const hexTotalSp = stackingPointsAt(state, unitHexId);
  if (unit.stackingPoints <= 1 && hexTotalSp <= 1) {
    return false;
  }
  if (unit.capability.cohesionLevel <= DISABLED_COHESION_LEVEL) {
    return false;
  }
  if (unit.rawDefensiveCaPoints === null) {
    throw new MissingCanonicalDataError(
      'counter-characteristics',
      'cna.10.15',
      `unit ${unit.id} raw defensive Close Assault points are not transcribed; ZOC evaluation cannot apply the 10-point threshold`,
    );
  }
  if (unit.rawDefensiveCaPoints < 10) {
    return false;
  }
  const hexsideRowId = getHex(map, unitHexId).hexsides[direction] ?? null;
  if (hexsideRowId !== null && ZOC_BLOCKING_HEXSIDES.has(hexsideRowId)) {
    return false;
  }
  return true;
}

/**
 * True when any unit of `side` exerts a ZOC into `hexId` (10.0/10.27/10.28).
 * `excludeUnitId` skips one unit (e.g. the unit that just moved adjacent, so
 * 8.53c "already in an enemy ZOC" is evaluated without the new arrival).
 */
export function isHexControlledBy(
  state: Readonly<CNAState>,
  hexId: string,
  side: Side,
  excludeUnitId: string | null = null,
): boolean {
  for (const unit of Object.values(state.units)) {
    if (unit.side !== side || unit.id === excludeUnitId) {
      continue;
    }
    if (unitExertsZocInto(state, unit, hexId)) {
      return true;
    }
  }
  return false;
}

/**
 * 10.26: enemy ZOC is negated for movement into a hex containing a friendly
 * combat unit. Loud when the classification data needed is missing. The moving
 * unit itself is excluded at its source hex — otherwise its own presence would
 * negate the ZOC that 10.23 halts it in.
 */
export function friendlyCombatUnitPresent(
  state: Readonly<CNAState>,
  hexId: string,
  side: Side,
  excludeUnitId: string | null = null,
): boolean {
  for (const unit of Object.values(state.units)) {
    if (unit.id === excludeUnitId) {
      continue;
    }
    if (unit.side !== side || unit.status === 'destroyed' || unit.status === 'surrendered') {
      continue;
    }
    if (effectiveHexId(state, unit.id) !== hexId) {
      continue;
    }
    if (unit.combatUnit === null) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        'cna.10.26',
        `unit ${unit.id} combat-unit classification is not transcribed; cannot apply ZOC negation`,
      );
    }
    if (unit.combatUnit) {
      return true;
    }
  }
  return false;
}

export function stackingPointsAt(state: Readonly<CNAState>, hexId: string): number {
  let total = 0;
  for (const unit of Object.values(state.units)) {
    if (unit.status === 'destroyed' || unit.status === 'surrendered') {
      continue;
    }
    if (unit.attachedToUnitId !== null) {
      continue;
    }
    if (effectiveHexId(state, unit.id) === hexId) {
      total += unit.stackingPoints;
    }
  }
  return total;
}

export function directionBetween(
  map: Readonly<CNAMapState>,
  fromHexId: string,
  toHexId: string,
): HexDirection | null {
  const from = getHex(map, fromHexId);
  for (const direction of HEX_DIRECTIONS) {
    if (from.neighbors[direction] === toHexId) {
      return direction;
    }
  }
  return null;
}

export function enemySideOf(side: Side): Side {
  return otherSide(side);
}
