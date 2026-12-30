import { computeActionId } from '../actions.js';
import type { ActionSeed } from '../actions.js';
import { IllegalActionError } from '../engine.js';
import { otherSide, StateInvariantError } from '../types.js';
import type { Side } from '../types.js';
import { isValidHexId, parseHexId } from '../../scenario/map-grid.js';
import { getHex, requireMap, HEX_DIRECTIONS } from './map.js';
import type { CNAMapState } from './map.js';
import { breakingOffKeys } from './breaking-off.js';
import { isHexControlledBy } from './zoc.js';
import type { CNAState, CNAUnitState, CNARailDirection, CNARailMovementState } from './state.js';
import { effectiveHexId, MissingCanonicalDataError } from './state.js';

/**
 * S1 8.7 RAIL MOVEMENT OF LAND UNITS (S1 PDF 15: 8.7 heading, 8.71-8.73;
 * S1 PDF 16: 8.74-8.78; S6.1 PDF 15-16 duplicate printing, wording identical —
 * both visually verified 2026-12-27). Transcription:
 *
 * - 8.71 (S1 PDF 15): there are two rail lines; the Alexandria-Mersa Matruh
 *   line is an active railroad, extendable by construction (24.6), usable ONLY
 *   by the Commonwealth Player regardless of the strategic situation; the
 *   Soluch-Benghazi-Barce line is historical only and has no effect.
 * - 8.72 (S1 PDF 15): the Commonwealth may use Rail Movement once per
 *   Operations Stage, in the Commonwealth Rail Movement Phase; it transports
 *   units and/or supplies, moving one "stack" ANY DISTANCE along the rail
 *   line in each direction. Printed example (canonical golden vector):
 *   "a unit may be moved west from Alexandria to any rail hex along a
 *   finished rail line as far as (eventually) Tobruk, and supplies in Tobruk
 *   may be moved east to Matruh."
 * - 8.73 (S1 PDF 15): the unit must START the Operations Stage on a rail
 *   hex, must NOT have expended any CPs for any other reason during that
 *   Operations Stage, and may not be in an Enemy ZOC; it is moved to the
 *   desired point along the line where it stops, and may not enter an Enemy
 *   ZOC or Enemy-occupied hex at any time while using Rail Movement.
 * - 8.74 (S1 PDF 16): railroad lines are usable once in EACH DIRECTION per
 *   Operations Stage — one stack as far as wished easterly, another (or
 *   perhaps supplies) as far as wished westerly.
 * - 8.75 (S1 PDF 16): maximum 2 Stacking Points may be carried by Rail
 *   Movement (large Brigades are broken down); supply maximums are in
 *   Section 49.3, which is NOT transcribed — supply transport therefore
 *   fails loudly rather than inventing a value (see below).
 * - 8.76 (S1 PDF 16): destroyed rail hexes may not be entered until
 *   repaired, and rail hexes not yet in existence (8.47) cannot be used
 *   until constructed (24.6). Representation: only `surface === 'railroad'`
 *   is a usable rail hex; any other surface value (currently `null` —
 *   src/scenario/terrain.ts has no 'unfinished-railroad' TEC row yet, so a
 *   map hex carrying that id would fail validateCNAMap; data-track handoff,
 *   see PR body) is treated as unconstructed/unusable. A separate "destroyed
 *   rail" flag does NOT exist in CNAHexState (map-track data handoff, see PR
 *   body); until one is added this module can only enforce the
 *   unfinished-rail half of 8.76.
 * - 8.77 (S1 PDF 16): units/supplies may be picked up or dropped off at ANY
 *   point along a rail line, observing Stacking and the directional
 *   restrictions; no unit using rail has expended CPs in that Operations
 *   Stage.
 * - 8.78 (S1 PDF 16): "No Rail hex west of any rail hex occupied by an Axis
 *   combat unit may be used by the Allied Player for Railroad Movement."
 *
 * Project conventions (implementation decisions, NOT errata):
 * - Rail connectivity is read from map adjacency between hexes whose
 *   `surface` is 'railroad' (map-features data); no separate rail graph is
 *   invented.
 * - "West of" uses the map coordinate system (docs/map-coordinate-system.md):
 *   compare [mapSection letter, eastWest] lexicographically; sections run
 *   west->east A..E and eastWest increases eastward.
 * - 8.73 "may not be in an Enemy ZOC" / "may not enter an Enemy ZOC" is
 *   evaluated with the RAW enemy-control test (isHexControlledBy, no 10.26
 *   friendly-combat-unit negation), mirroring the conservative project
 *   reading already used for 8.55 in module.ts.
 * - 8.73/8.77 "must not have expended any CPs" is read as
 *   capability.expendedCp === 0 for the whole Operations Stage.
 * - Attached units (19.1.2, hexId null, counter on the parent) do not move
 *   on their own; they are ineligible.
 * - Supply transport (8.72/8.75/49.3) is NOT modeled: CNAUnitState has no
 *   supply flag and 49.3 is untranscribed, so the module moves land units
 *   only and documents this rather than inventing supply values.
 * - Engine wiring (movementSeeds/applyAction cases, Rail Movement Phase
 *   sequencing, calling ensureRailMovementState at Operations Stage start) is
 *   deliberately deferred to a follow-up issue; this module exposes pure
 *   functions plus serializable ActionSeeds only.
 * - 8.7 involves no die rolls and emits no random events; applyRailMovementSeed
 *   is deterministic and performs no RNG.
 */
export const RAIL_RULE_IDS = {
  railMovement: 'cna.8.7',
  railLines: 'cna.8.71',
  oncePerOperationsStage: 'cna.8.72',
  eligibility: 'cna.8.73',
  onceEachDirection: 'cna.8.74',
  stackingCap: 'cna.8.75',
  damagedOrUnfinished: 'cna.8.76',
  anyPointAlongLine: 'cna.8.77',
  noUseWestOfAxisUnit: 'cna.8.78',
} as const;

export const RAIL_SOURCES = [
  { sourceId: 'S1', pdfPage: 15, reference: '8.7 heading; 8.71-8.73 Rail Movement of Land Units' },
  { sourceId: 'S1', pdfPage: 16, reference: '8.74-8.78 Rail Movement of Land Units' },
  { sourceId: 'S6.1', pdfPage: 15, reference: '8.7/8.71-8.73 (duplicate printing, wording identical)' },
  { sourceId: 'S6.1', pdfPage: 16, reference: '8.74-8.78 (duplicate printing, wording identical)' },
] as const;

/** Action type for rail-movement seeds (engine wiring deferred; see header). */
export const RAIL_MOVEMENT_SEED_TYPE = 'move-unit-rail';

/** 8.75 (S1 PDF 16): at most 2 Stacking Points may be carried by Rail Movement. */
export const RAIL_MOVEMENT_MAX_STACKING_POINTS = 2;

/** 8.72 (S1 PDF 15): any distance along the rail line; 8.73: no CPs are expended for rail movement itself. */
export const RAIL_MOVEMENT_CP_COST = 0;

/** Safety cap: more than this many eligible units co-located on one rail hex is a data anomaly, fail loudly. */
const MAX_RAIL_STACK_UNITS = 8;

export interface RailMovementPayload {
  unitIds: readonly string[];
  fromHexId: string;
  toHexId: string;
  direction: CNARailDirection;
  /** Full rail path from fromHexId to toHexId inclusive (8.72/8.77 any point along the line). */
  path: readonly string[];
}

export interface RailMovementEndpoint {
  toHexId: string;
  direction: CNARailDirection;
  path: readonly string[];
}

export type RailMovementEligibility =
  | { eligible: true; fromHexId: string }
  | { eligible: false; ruleId: string; reason: string };

/** All finished (constructed) rail hexes: 8.76 — only surface 'railroad' is usable; every other surface (incl. null = unconstructed) is not. */
export function railHexIds(map: Readonly<CNAMapState>): Set<string> {
  const result = new Set<string>();
  for (const [hexId, hex] of Object.entries(map.hexes)) {
    if (hex.surface === 'railroad') {
      result.add(hexId);
    }
  }
  return result;
}

/**
 * "West of" per docs/map-coordinate-system.md: compare [mapSection letter,
 * eastWest] lexicographically (sections A..E run west->east, eastWest grows
 * eastward).
 */
export function isHexWestOf(hexA: string, hexB: string): boolean {
  const a = parseHexId(hexA);
  const b = parseHexId(hexB);
  const aSection = a.mapSection.charCodeAt(0);
  const bSection = b.mapSection.charCodeAt(0);
  if (aSection !== bSection) {
    return aSection < bSection;
  }
  return a.eastWest < b.eastWest;
}

/**
 * 8.74 direction classification: movement to a hex with a greater
 * [section, eastWest] key is 'east', to a smaller key is 'west'. Two distinct
 * rail hexes with the SAME east-west key (pure north-south adjacency) fit
 * neither direction; that is a loud failure, not a silent skip.
 */
export function railDirectionBetween(fromHexId: string, toHexId: string): CNARailDirection {
  if (isHexWestOf(toHexId, fromHexId)) {
    return 'west';
  }
  if (isHexWestOf(fromHexId, toHexId)) {
    return 'east';
  }
  throw new StateInvariantError(
    `cannot classify rail movement ${fromHexId} -> ${toHexId} as easterly/westerly (8.74): same east-west coordinate`,
  );
}

/**
 * 8.78 (S1 PDF 16): rail hexes occupied by an Axis combat unit. Loud when an
 * Axis unit on a rail hex has no transcribed combat-unit classification.
 */
export function axisCombatOccupiedRailHexes(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
): string[] {
  const railHexes = railHexIds(map);
  const result: string[] = [];
  for (const unit of Object.values(state.units)) {
    if (unit.side !== 'axis' || unit.status === 'destroyed' || unit.status === 'surrendered') {
      continue;
    }
    const hexId = effectiveHexId(state, unit.id);
    if (hexId === null || !railHexes.has(hexId)) {
      continue;
    }
    if (unit.combatUnit === null) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        RAIL_RULE_IDS.noUseWestOfAxisUnit,
        `Axis unit ${unit.id} on rail hex ${hexId} needs its combat-unit classification for 8.78 (no rail hex west of an Axis combat unit's rail hex may be used)`,
      );
    }
    if (unit.combatUnit) {
      result.push(hexId);
    }
  }
  return result;
}

/**
 * Pruned rail graph for `side`: adjacency between finished rail hexes that
 * side may use at all. A rail hex is pruned when (8.73) an enemy unit
 * occupies it or it is in a raw enemy ZOC, and — for the Commonwealth
 * (Allied) Player — when (8.78) it lies west of a rail hex occupied by an
 * Axis combat unit. Unfinished/destroyed rail hexes never appear
 * (8.76, surface !== 'railroad').
 */
function usableRailAdjacency(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  side: Side,
): Map<string, readonly string[]> {
  const railHexes = railHexIds(map);
  const enemy = otherSide(side);
  const blocked = new Set<string>();
  for (const hexId of railHexes) {
    let enemyOccupied = false;
    for (const unit of Object.values(state.units)) {
      if (unit.side === enemy && unit.status !== 'destroyed' && unit.status !== 'surrendered' && effectiveHexId(state, unit.id) === hexId) {
        enemyOccupied = true;
        break;
      }
    }
    if (enemyOccupied) {
      blocked.add(hexId);
      continue;
    }
    // 8.73 raw enemy-ZOC check (conservative project reading, no 10.26 negation — see header).
    if (isHexControlledBy(state, hexId, enemy)) {
      blocked.add(hexId);
    }
  }
  if (side === 'commonwealth') {
    for (const occupied of axisCombatOccupiedRailHexes(state, map)) {
      for (const hexId of railHexes) {
        if (isHexWestOf(hexId, occupied)) {
          blocked.add(hexId);
        }
      }
    }
  }
  const adjacency = new Map<string, string[]>();
  for (const hexId of railHexes) {
    if (blocked.has(hexId)) {
      continue;
    }
    const hex = getHex(map, hexId);
    const neighbors: string[] = [];
    for (const direction of HEX_DIRECTIONS) {
      const neighbor = hex.neighbors[direction];
      if (neighbor !== undefined && railHexes.has(neighbor) && !blocked.has(neighbor)) {
        neighbors.push(neighbor);
      }
    }
    adjacency.set(hexId, neighbors);
  }
  return adjacency;
}

/**
 * 8.72/8.77: every rail hex reachable from `fromHexId` along usable finished
 * rail line, with the direction (8.74) and full path. Deterministic BFS
 * (HEX_DIRECTIONS adjacency order, FIFO), endpoints sorted by toHexId.
 * Returns [] when fromHexId is not a usable rail hex for `side`.
 */
export function legalRailEndpoints(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  side: Side,
  fromHexId: string,
): RailMovementEndpoint[] {
  const railHexes = railHexIds(map);
  if (!railHexes.has(fromHexId)) {
    return [];
  }
  const adjacency = usableRailAdjacency(state, map, side);
  if (!adjacency.has(fromHexId)) {
    return [];
  }
  const parents = new Map<string, string | null>([[fromHexId, null]]);
  const queue: string[] = [fromHexId];
  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const next of adjacency.get(current) ?? []) {
      if (!parents.has(next)) {
        parents.set(next, current);
        queue.push(next);
      }
    }
  }
  const endpoints: RailMovementEndpoint[] = [];
  for (const toHexId of parents.keys()) {
    if (toHexId === fromHexId) {
      continue;
    }
    const path: string[] = [];
    let cursor: string | null = toHexId;
    while (cursor !== null) {
      path.unshift(cursor);
      cursor = parents.get(cursor) ?? null;
    }
    endpoints.push({ toHexId, direction: railDirectionBetween(fromHexId, toHexId), path });
  }
  endpoints.sort((left, right) => (left.toHexId < right.toHexId ? -1 : left.toHexId > right.toHexId ? 1 : 0));
  return endpoints;
}

/**
 * 8.71/8.73/8.76 eligibility of one unit for Rail Movement in the current
 * Operations Stage. Requires the rail stage state (requireRailMovementState)
 * — i.e. ensureRailMovementState must have run at Operations Stage start.
 */
export function checkRailMovementEligibility(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  unit: Readonly<CNAUnitState>,
): RailMovementEligibility {
  const rail = requireRailMovementState(state);
  if (unit.side !== 'commonwealth') {
    return { eligible: false, ruleId: RAIL_RULE_IDS.railLines, reason: '8.71: only the Commonwealth Player may use Rail Movement' };
  }
  if (unit.status !== 'active') {
    return { eligible: false, ruleId: RAIL_RULE_IDS.railMovement, reason: `unit ${unit.id} is ${unit.status}, not active` };
  }
  if (unit.attachedToUnitId !== null) {
    return { eligible: false, ruleId: RAIL_RULE_IDS.railMovement, reason: `attached unit ${unit.id} has no counter of its own to move (19.1.2)` };
  }
  const recorded = rail.startHexIdByUnitId[unit.id];
  if (recorded === undefined) {
    return { eligible: false, ruleId: RAIL_RULE_IDS.eligibility, reason: `8.73: unit ${unit.id} did not start the Operations Stage on a rail hex (no start snapshot)` };
  }
  const current = effectiveHexId(state, unit.id);
  if (current === null || current !== recorded) {
    return { eligible: false, ruleId: RAIL_RULE_IDS.eligibility, reason: '8.73: unit must still be where it started the Operations Stage' };
  }
  if (getHex(map, recorded).surface !== 'railroad') {
    return { eligible: false, ruleId: RAIL_RULE_IDS.damagedOrUnfinished, reason: `8.73/8.76: start hex ${recorded} is not a finished rail hex` };
  }
  if (unit.capability.expendedCp !== 0) {
    return { eligible: false, ruleId: RAIL_RULE_IDS.eligibility, reason: `8.73/8.77: unit ${unit.id} has already expended ${unit.capability.expendedCp} CP this Operations Stage` };
  }
  if (isHexControlledBy(state, recorded, otherSide(unit.side))) {
    return { eligible: false, ruleId: RAIL_RULE_IDS.eligibility, reason: `8.73: unit ${unit.id} may not be in an Enemy ZOC (raw check, no 10.26 negation)` };
  }
  return { eligible: true, fromHexId: recorded };
}

/**
 * 8.72/8.74/8.75: all legal rail-movement seeds for the current Operations
 * Stage. Groups eligible Commonwealth units by start rail hex, enumerates
 * non-empty co-located stacks up to 2 Stacking Points (8.75), and pairs each
 * stack with every legal endpoint whose direction (8.74) is not yet used.
 * Seeds are serializable ActionSeeds; actor is always 'commonwealth' (8.71).
 */
export function railMovementSeeds(state: Readonly<CNAState>): ActionSeed[] {
  const map = requireMap(state, RAIL_RULE_IDS.railMovement);
  const rail = requireRailMovementState(state);
  const groups = new Map<string, CNAUnitState[]>();
  for (const unit of Object.values(state.units)) {
    const eligibility = checkRailMovementEligibility(state, map, unit);
    if (!eligibility.eligible) {
      continue;
    }
    const group = groups.get(eligibility.fromHexId);
    if (group === undefined) {
      groups.set(eligibility.fromHexId, [unit]);
    } else {
      group.push(unit);
    }
  }
  const seeds: ActionSeed[] = [];
  const sortedFromHexIds = [...groups.keys()].sort();
  for (const fromHexId of sortedFromHexIds) {
    const units = (groups.get(fromHexId) ?? []).slice().sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
    if (units.length > MAX_RAIL_STACK_UNITS) {
      throw new StateInvariantError(
        `${units.length} eligible rail units co-located on ${fromHexId} exceeds the enumeration cap of ${MAX_RAIL_STACK_UNITS}`,
      );
    }
    const endpoints = legalRailEndpoints(state, map, 'commonwealth', fromHexId);
    for (let mask = 1; mask < 2 ** units.length; mask += 1) {
      const stack = units.filter((_, index) => (mask & (1 << index)) !== 0);
      const unitIds = stack.map(unit => unit.id);
      const totalStackingPoints = stack.reduce((total, unit) => total + unit.stackingPoints, 0);
      if (totalStackingPoints > RAIL_MOVEMENT_MAX_STACKING_POINTS) {
        continue; // 8.75
      }
      for (const endpoint of endpoints) {
        if (rail.usedDirections.includes(endpoint.direction)) {
          continue; // 8.74: each direction once per Operations Stage
        }
        seeds.push({
          ruleId: RAIL_RULE_IDS.railMovement,
          type: RAIL_MOVEMENT_SEED_TYPE,
          actor: 'commonwealth',
          payload: {
            unitIds,
            fromHexId,
            toHexId: endpoint.toHexId,
            direction: endpoint.direction,
            path: [...endpoint.path],
          },
        });
      }
    }
  }
  return seeds;
}

function railMovementPayloadOf(seed: ActionSeed): RailMovementPayload | null {
  const payload = seed.payload;
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }
  const { unitIds, fromHexId, toHexId, direction, path } = payload as Record<string, unknown>;
  if (!Array.isArray(unitIds) || unitIds.length === 0 || !unitIds.every(id => typeof id === 'string' && id.length > 0)) {
    return null;
  }
  if (typeof fromHexId !== 'string' || !isValidHexId(fromHexId)) {
    return null;
  }
  if (typeof toHexId !== 'string' || !isValidHexId(toHexId)) {
    return null;
  }
  if (direction !== 'east' && direction !== 'west') {
    return null;
  }
  if (!Array.isArray(path) || !path.every(hexId => typeof hexId === 'string' && isValidHexId(hexId))) {
    return null;
  }
  return { unitIds: unitIds as string[], fromHexId, toHexId, direction, path: path as string[] };
}

/**
 * Validates one rail-movement seed against 8.71-8.78. Illegal actions throw
 * IllegalActionError; missing canonical data (map, counter characteristics)
 * and missing/stale rail stage state propagate loudly instead.
 */
export function validateRailMovementSeed(state: Readonly<CNAState>, seed: ActionSeed): void {
  function reject(): never {
    throw new IllegalActionError(computeActionId(seed));
  }
  if (seed.ruleId !== RAIL_RULE_IDS.railMovement || seed.type !== RAIL_MOVEMENT_SEED_TYPE) {
    reject();
  }
  if (seed.actor !== 'commonwealth') {
    reject(); // 8.71: only the Commonwealth Player may use Rail Movement
  }
  const payload = railMovementPayloadOf(seed);
  if (payload === null) {
    reject();
  }
  const { unitIds, fromHexId, toHexId, direction, path } = payload;
  if (new Set(unitIds).size !== unitIds.length) {
    reject();
  }
  const map = requireMap(state, RAIL_RULE_IDS.railMovement);
  const rail = requireRailMovementState(state);
  if (toHexId === fromHexId) {
    reject();
  }
  if (railHexIds(map).size === 0 || !railHexIds(map).has(fromHexId)) {
    reject(); // must start on a finished rail hex (8.73/8.76)
  }
  let totalStackingPoints = 0;
  for (const unitId of unitIds) {
    const unit = state.units[unitId];
    if (unit === undefined) {
      reject();
    }
    const eligibility = checkRailMovementEligibility(state, map, unit);
    if (!eligibility.eligible || eligibility.fromHexId !== fromHexId) {
      reject();
    }
    totalStackingPoints += unit.stackingPoints;
  }
  if (totalStackingPoints > RAIL_MOVEMENT_MAX_STACKING_POINTS) {
    reject(); // 8.75
  }
  let expectedDirection: CNARailDirection;
  try {
    expectedDirection = railDirectionBetween(fromHexId, toHexId);
  } catch {
    reject();
  }
  if (direction !== expectedDirection) {
    reject(); // 8.74 direction label
  }
  if (rail.usedDirections.includes(direction)) {
    reject(); // 8.74: each direction once per Operations Stage
  }
  // 8.73 (no enemy ZOC/occupied hex anywhere on the movement), 8.76
  // (unfinished rail), 8.78 (west of an Axis combat unit) are all enforced by
  // the reachable-endpoint set:
  const endpoints = legalRailEndpoints(state, map, 'commonwealth', fromHexId);
  const endpoint = endpoints.find(candidate => candidate.toHexId === toHexId);
  if (endpoint === undefined || endpoint.direction !== direction) {
    reject();
  }
  if (path.length !== endpoint.path.length || !path.every((hexId, index) => hexId === endpoint.path[index])) {
    reject();
  }
}

/**
 * 8.72/8.73: rail movement covers any distance and expends no CPs. The seed is
 * still fully validated first.
 */
export function railMovementCpCost(state: Readonly<CNAState>, seed: ActionSeed): number {
  validateRailMovementSeed(state, seed);
  return RAIL_MOVEMENT_CP_COST;
}

/**
 * Applies a validated rail-movement seed: moves the stack to the destination
 * rail hex (8.72/8.77) and records the used direction (8.74). Pure and
 * deterministic — 8.7 has no die rolls and emits no events. Does NOT touch
 * expendedCp (rail movement expends no CPs, 8.72/8.73); the engine wiring
 * (deferred) is responsible for phase sequencing.
 */
export function applyRailMovementSeed(state: Readonly<CNAState>, seed: ActionSeed): CNAState {
  validateRailMovementSeed(state, seed);
  const payload = railMovementPayloadOf(seed) as RailMovementPayload;
  const rail = requireRailMovementState(state);
  const units = { ...state.units };
  for (const unitId of payload.unitIds) {
    const unit = units[unitId];
    if (unit === undefined) {
      // Unreachable after validateRailMovementSeed, but kept loud (cna.8.7).
      throw new StateInvariantError(`rail movement references unknown unit ${unitId}`);
    }
    units[unitId] = { ...unit, hexId: payload.toHexId };
  }
  return {
    ...state,
    units,
    railMovement: { ...rail, usedDirections: [...rail.usedDirections, payload.direction] },
  };
}

/**
 * Snapshot of where each active, non-attached unit started the current
 * Operations Stage (8.73 "must start the Operations Stage on a rail hex"),
 * plus the directions already used (8.74). Idempotent within one Operations
 * Stage; the engine calls this when an Operations Stage begins (wiring
 * deferred to a follow-up issue).
 */
export function ensureRailMovementState(state: Readonly<CNAState>): CNAState {
  const operationStageKey = breakingOffKeys(state).operationStageKey;
  if (state.railMovement !== undefined && state.railMovement.operationStageKey === operationStageKey) {
    return state as CNAState;
  }
  const startHexIdByUnitId: Record<string, string> = {};
  for (const unit of Object.values(state.units)) {
    if (unit.status !== 'active' || unit.attachedToUnitId !== null) {
      continue;
    }
    const hexId = effectiveHexId(state, unit.id);
    if (hexId !== null) {
      startHexIdByUnitId[unit.id] = hexId;
    }
  }
  return {
    ...state,
    railMovement: { operationStageKey, startHexIdByUnitId, usedDirections: [] },
  };
}

/** Loud accessor: the rail stage state must exist and belong to the current Operations Stage. */
export function requireRailMovementState(state: Readonly<CNAState>): Readonly<CNARailMovementState> {
  const rail = state.railMovement;
  const operationStageKey = breakingOffKeys(state).operationStageKey;
  if (rail === undefined || rail.operationStageKey !== operationStageKey) {
    throw new StateInvariantError(
      `rail movement stage state missing or stale for Operations Stage ${operationStageKey} (cna.8.7); call ensureRailMovementState when the Operations Stage begins`,
    );
  }
  return rail;
}
