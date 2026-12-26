import { StateInvariantError } from '../types.js';
import { isValidHexId } from '../../scenario/map-grid.js';
import { getTerrainRow } from '../../scenario/terrain.js';
import type { CNAState } from './state.js';

/**
 * Serializable map state and the narrow terrain/adjacency provider surface
 * for movement mechanics (M3). The map session owns canonical map
 * transcription; this module only defines the shape mechanics consume.
 * Canonical play has `CNAState.map === null` (missing data) and any mechanic
 * needing it fails loudly with MissingCanonicalDataError; tests inject small
 * explicitly synthetic maps.
 *
 * Project conventions (implementation decisions, not rule data; the map
 * session should conform when canonical adjacency is transcribed):
 * - Six directions N/NE/SE/S/SW/NW.
 * - `hexsides[direction]` is the TEC hexside row crossed when moving FROM
 *   this hex TOWARD that direction, so up/down slopes are encoded per
 *   directed edge (S1 8.35: slopes and escarpments have up and down sides;
 *   ridges are two-sided and appear identically on both edges).
 * - `neighbors[direction]` is explicit adjacency data.
 */

export type HexDirection = 'N' | 'NE' | 'SE' | 'S' | 'SW' | 'NW';

export const HEX_DIRECTIONS: readonly HexDirection[] = ['N', 'NE', 'SE', 'S', 'SW', 'NW'];

export const OPPOSITE_DIRECTION: Readonly<Record<HexDirection, HexDirection>> = {
  N: 'S',
  NE: 'SW',
  SE: 'NW',
  S: 'N',
  SW: 'NE',
  NW: 'SE',
};

export interface CNAHexState {
  hexId: string;
  /** TEC hex-row id (clear, rough, mountain, desert, major-city, ...). */
  baseTerrain: string;
  /** TEC surface-row id (road, track, railroad, swamp, village-bir-oasis) or null. */
  surface: string | null;
  /** Directed hexside TEC row ids by direction of travel out of this hex. */
  hexsides: Partial<Record<HexDirection, string>>;
  /** Explicit adjacency by direction. */
  neighbors: Partial<Record<HexDirection, string>>;
  minefield: 'friendly' | 'enemy' | null;
  /** 1-3 per the TEC fortification rows; null = none. Combat effects only. */
  fortificationLevel: number | null;
}

export interface CNAMapState {
  hexes: Readonly<Record<string, CNAHexState>>;
}

export class ProhibitedTerrainError extends Error {
  readonly hexId: string;
  readonly reason: string;

  constructor(hexId: string, reason: string) {
    super(`prohibited terrain at ${hexId}: ${reason}`);
    this.name = 'ProhibitedTerrainError';
    this.hexId = hexId;
    this.reason = reason;
  }
}

export function getHex(map: Readonly<CNAMapState>, hexId: string): CNAHexState {
  const hex = map.hexes[hexId];
  if (!hex) {
    throw new StateInvariantError(`unknown hex ${hexId}`);
  }
  return hex;
}

export function getNeighborHexId(hex: Readonly<CNAHexState>, direction: HexDirection): string | null {
  return hex.neighbors[direction] ?? null;
}

export function validateCNAMap(map: Readonly<CNAMapState>): void {
  for (const hex of Object.values(map.hexes)) {
    if (hex.hexId.length === 0 || map.hexes[hex.hexId] !== hex) {
      throw new StateInvariantError(`hex key mismatch for '${hex.hexId}'`);
    }
    if (!isValidHexId(hex.hexId)) {
      throw new StateInvariantError(`invalid hex ID ${hex.hexId}`);
    }
    const base = getTerrainRow(hex.baseTerrain);
    if (base.category !== 'hex') {
      throw new StateInvariantError(`hex ${hex.hexId} baseTerrain '${hex.baseTerrain}' is not a hex-category TEC row`);
    }
    if (hex.surface !== null) {
      const surface = getTerrainRow(hex.surface);
      if (surface.category !== 'surface') {
        throw new StateInvariantError(`hex ${hex.hexId} surface '${hex.surface}' is not a surface-category TEC row`);
      }
    }
    for (const [direction, rowId] of Object.entries(hex.hexsides)) {
      assertDirection(direction, hex.hexId);
      const row = getTerrainRow(rowId);
      if (row.category !== 'hexside') {
        throw new StateInvariantError(`hex ${hex.hexId} hexside '${rowId}' is not a hexside-category TEC row`);
      }
    }
    for (const [direction, neighborId] of Object.entries(hex.neighbors)) {
      assertDirection(direction, hex.hexId);
      const neighbor = map.hexes[neighborId];
      if (!neighbor) {
        throw new StateInvariantError(`hex ${hex.hexId} neighbor '${neighborId}' does not exist`);
      }
      const opposite = OPPOSITE_DIRECTION[direction as HexDirection];
      if (neighbor.neighbors[opposite] !== hex.hexId) {
        throw new StateInvariantError(
          `adjacency not reciprocal: ${hex.hexId} ${direction} -> ${neighborId} but not ${opposite} back`,
        );
      }
    }
    if (hex.minefield !== null && hex.minefield !== 'friendly' && hex.minefield !== 'enemy') {
      throw new StateInvariantError(`hex ${hex.hexId} has invalid minefield ${hex.minefield}`);
    }
    if (hex.fortificationLevel !== null &&
        (!Number.isSafeInteger(hex.fortificationLevel) || hex.fortificationLevel < 1 || hex.fortificationLevel > 3)) {
      throw new StateInvariantError(`hex ${hex.hexId} has invalid fortification level ${hex.fortificationLevel}`);
    }
  }
}

function assertDirection(direction: string, hexId: string): void {
  if (!(HEX_DIRECTIONS as readonly string[]).includes(direction)) {
    throw new StateInvariantError(`hex ${hexId} has invalid direction '${direction}'`);
  }
}

/** Returns the map or fails loudly when canonical map data is missing. */
export function requireMap(state: Readonly<CNAState>, requiredBy: string): Readonly<CNAMapState> {
  if (state.map === null) {
    throw new MissingMapDataError(requiredBy);
  }
  return state.map;
}

export class MissingMapDataError extends Error {
  readonly requiredBy: string;

  constructor(requiredBy: string) {
    super(
      `missing canonical data 'map-terrain'/'map-adjacency' required by ${requiredBy}: ` +
      'canonical map hex terrain and adjacency are not yet transcribed (see CNA_SETUP_BLOCKERS)',
    );
    this.name = 'MissingMapDataError';
    this.requiredBy = requiredBy;
  }
}
