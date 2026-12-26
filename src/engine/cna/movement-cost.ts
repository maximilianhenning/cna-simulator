import { StateInvariantError } from '../types.js';
import type { TerrainCost, TerrainRow } from '../../scenario/terrain.js';
import {
  applyTrackCost,
  getTerrainRow,
  minefieldEntryAdditionalCp,
} from '../../scenario/terrain.js';
import type { CNAHexState, CNAMapState, HexDirection } from './map.js';
import { ProhibitedTerrainError, getHex } from './map.js';

/**
 * Terrain Effects Chart (S1 8.37, PDF 70; S4 addenda) movement-cost
 * evaluation for entering one hex from an adjacent hex. Implements the
 * sourced cost structure only:
 * - base hex terrain cost by motorization (8.31);
 * - road surface: road cost, hexsides negated (TEC note 6) except escarpment
 *   crossings by vehicles (8.33, 8.42);
 * - track surface: 1 CP per hex (8.46) with hexside costs halved except
 *   down-escarpment (S4 addenda; TEC note 8; applyTrackCost);
 * - railroad/village surfaces: same-as-terrain (base cost applies);
 * - directed hexside additional costs (8.35 up/down sides);
 * - minefield additional CP via minefieldEntryAdditionalCp (SI-012);
 * - 'P' costs are prohibitions (8.42 vehicles never up an escarpment).
 *
 * Deferred (documented in docs/mechanics-progress.md): weather effects on
 * movement (29.x), unit-class terrain prohibitions (8.32/8.44/8.45 — need
 * counter characteristics), breakdown BP (section 21), swamp surface
 * encoding (road-or-rail-only; needs map-session coordination), and 8.33
 * road/track connectivity legality (both hexes on the surface via a
 * connecting hexside) — enforced by the movement mechanic, not here; this
 * evaluation assumes a valid along-surface move into the target hex.
 *
 * All results are exact half-CP-granular numbers (SI-015); anything finer
 * fails loudly.
 */

export interface MovingUnitContext {
  motorized: boolean;
  engineer: boolean;
}

export function evaluateHexEntryCp(
  map: Readonly<CNAMapState>,
  fromHexId: string,
  direction: HexDirection,
  unit: Readonly<MovingUnitContext>,
  cpa: number,
): number {
  const fromHex = getHex(map, fromHexId);
  const toHexId = fromHex.neighbors[direction];
  if (toHexId === undefined) {
    throw new StateInvariantError(`hex ${fromHexId} has no neighbor in direction ${direction}`);
  }
  const toHex = getHex(map, toHexId);
  const hexsideRowId = fromHex.hexsides[direction] ?? null;

  let total = 0;
  if (toHex.surface === 'road') {
    total += resolveCost(getTerrainRow('road'), unit, cpa, toHex.hexId);
    total += roadHexsideCp(fromHex, hexsideRowId, unit, cpa);
  } else if (toHex.surface === 'track') {
    total += resolveCost(getTerrainRow('track'), unit, cpa, toHex.hexId);
    total += trackHexsideCp(fromHex, hexsideRowId, unit, cpa);
  } else if (toHex.surface === 'swamp') {
    throw new ProhibitedTerrainError(
      toHex.hexId,
      'swamp entry is road-or-rail-only (TEC); swamp/road surface encoding pending map-session coordination',
    );
  } else {
    // No surface, or same-as-terrain surfaces (railroad, village-bir-oasis):
    // the base terrain cost applies and hexsides are crossed normally.
    total += resolveCost(getTerrainRow(toHex.baseTerrain), unit, cpa, toHex.hexId);
    if (hexsideRowId !== null) {
      total += resolveCost(getTerrainRow(hexsideRowId), unit, cpa, toHex.hexId);
    }
  }

  if (toHex.minefield !== null) {
    total += minefieldEntryAdditionalCp(toHex.minefield, unit.motorized, unit.engineer, cpa);
  }
  assertHalfGranular(total, toHex.hexId);
  return total;
}

/** Road movement: hexsides negated (TEC note 6) except vehicle escarpments (8.33/8.42). */
function roadHexsideCp(
  fromHex: Readonly<CNAHexState>,
  hexsideRowId: string | null,
  unit: Readonly<MovingUnitContext>,
  cpa: number,
): number {
  if (hexsideRowId === null) {
    return 0;
  }
  const isEscarpment = hexsideRowId === 'up-escarpment' || hexsideRowId === 'down-escarpment';
  if (!isEscarpment) {
    return 0;
  }
  if (!unit.motorized) {
    return 0;
  }
  return resolveCost(getTerrainRow(hexsideRowId), unit, cpa, fromHex.hexId);
}

/** Track movement: hexsides halved except down-escarpment (S4 addenda; 8.46). */
function trackHexsideCp(
  fromHex: Readonly<CNAHexState>,
  hexsideRowId: string | null,
  unit: Readonly<MovingUnitContext>,
  cpa: number,
): number {
  if (hexsideRowId === null) {
    return 0;
  }
  const row = getTerrainRow(hexsideRowId);
  const raw = resolveCost(row, unit, cpa, fromHex.hexId);
  const movingDownEscarpment = hexsideRowId === 'down-escarpment';
  const adjusted = applyTrackCost(raw, movingDownEscarpment);
  assertHalfGranular(adjusted, fromHex.hexId);
  return adjusted;
}

function resolveCost(row: Readonly<TerrainRow>, unit: Readonly<MovingUnitContext>, cpa: number, hexId: string): number {
  const cost: TerrainCost = unit.motorized ? row.motorizedCp : row.nonMotorizedCp;
  if (typeof cost === 'number') {
    return cost;
  }
  if (cost === 'CPA') {
    return cpa;
  }
  if (cost === 'P') {
    throw new ProhibitedTerrainError(hexId, `'${row.id}' is prohibited for ${unit.motorized ? 'motorized' : 'non-motorized'} units`);
  }
  throw new StateInvariantError(
    `TEC row '${row.id}' cost '${String(cost)}' is not evaluable as a movement cost at ${hexId}`,
  );
}

function assertHalfGranular(value: number, hexId: string): void {
  if (!Number.isFinite(value) || value < 0 || !Number.isSafeInteger(value * 2)) {
    throw new StateInvariantError(
      `movement cost ${value} at ${hexId} is not half-CP-granular (SI-015); refusing to round`,
    );
  }
}
