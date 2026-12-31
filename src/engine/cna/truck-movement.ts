import { computeActionId } from '../actions.js';
import type { ActionSeed } from '../actions.js';
import { IllegalActionError } from '../engine.js';
import { StateInvariantError } from '../types.js';
import type { Side } from '../types.js';
import { isValidHexId } from '../../scenario/map-grid.js';
import { getTerrainRow } from '../../scenario/terrain.js';
import { expendCapabilityPoints } from '../../scenario/cohesion.js';
import { getHex, requireMap, HEX_DIRECTIONS, ProhibitedTerrainError } from './map.js';
import type { CNAMapState, CNAHexState, HexDirection } from './map.js';
import { evaluateHexEntryCp } from './movement-cost.js';
import { directionBetween, stackingPointsAt } from './zoc.js';
import { evaluateRoadSpaceForEntry } from './road-space.js';
import { breakingOffKeys } from './breaking-off.js';
import { motorizedCpa } from './cp-economy.js';
import { CAPABILITY_OFFICIAL_EXAMPLES } from '../../scenario/capability-rules.js';
import type { CNAState, CNAUnitState, CNATruckMovementState } from './state.js';
import { effectiveHexId, MissingCanonicalDataError } from './state.js';

/**
 * S1 8.9 TRUCK MOVEMENT / MOTORIZED MOVEMENT (S1 PDF 14 col 1: 8.18;
 * S1 PDF 16 cols 2-3: 8.91-8.99; S1 PDF 12: printed 6.17 example fixing the
 * Medium Truck CPA — all visually verified 2026-12-27). Transcription:
 *
 * - 8.18 (S1 PDF 14): Second and Third Line Trucks (Truck Convoys, 8.9) have
 *   their own Truck Convoy Movement Phase; they may NOT move voluntarily in
 *   the normal Movement Segments. Only trucks directly attached to a combat
 *   unit or HQ move in the normal Movement Segments; trucks attach/detach in
 *   the Organization Segment.
 * - 8.91 (S1 PDF 16): a motorized unit has enough vehicles to transport the
 *   entire unit (inherently motorized units vs. units transported by assigned
 *   Truck Points, 8.92).
 * - 8.92 (S1 PDF 16): non-motorized units may become motorized by adding
 *   sufficient Truck Points; when transported by trucks the unit's CPA
 *   becomes that of the appropriate truck rating.
 * - 8.93 (S1 PDF 16): historically-motorized infantry are marked "+" after
 *   their CPA on the Unit Characteristics Chart (chart not transcribed —
 *   fails loudly, see truck-line/counter-characteristics errors below).
 * - 8.94 (S1 PDF 16): a motorized unit maintains its (truck) CPA even when
 *   doing things impossible in a vehicle.
 * - 8.95 (S1 PDF 16): Truck Points may transport TOE Strength Points or
 *   supplies; trucks are never required to transport anything and may move
 *   empty. Printed example (canonical golden vector, see
 *   TRUCK_895_OFFICIAL_EXAMPLE): "An infantry Battalion of six TOE Strength
 *   Points with 10 light, 10 Medium and 10 Heavy Truck Points attached might
 *   assign 4 light, two medium and one heavy Truck Points to the infantry in
 *   order to completely motorize the unit".
 * - 8.96 (S1 PDF 16): trucks attached to a historically designated unit are
 *   automatically under the control of the highest-ranking attached Parent
 *   Formation.
 * - 8.97 (S1 PDF 16): trucks attach/detach only during the Organization Phase
 *   of an Operations Stage; no unit with Cohesion Level -5 or worse may
 *   detach trucks completely from a historically designated unit (timing is
 *   handled by the reorganization issue, not here).
 * - 8.98 (S1 PDF 16): attached trucks move with their units in the Movement/
 *   Combat Phase; unattached trucks move in the Truck Convoy Phase; trucks may
 *   move during the opposing player's turn too. "Trucks moved in the Truck
 *   Convoy Phase may NOT exceed their CPA; if forced through involuntary
 *   movement they are captured instead." Truck Points may move in any order,
 *   in any group subdivision, with stops and starts; the only restriction is
 *   that TPs beginning AND ending in the same hex following the same path must
 *   move as a group. Printed example (canonical golden vector): "Fifty Truck
 *   Points begin in C2510. They are moved as a group (not required) to C2515
 *   at which point 20 are moved to C2520 where they end their movement for
 *   that Truck Convoy Phase. The 30 Truck Points left in C2515 may now be
 *   moved (and sub-divided further if you wish)."
 * - 8.99 (S1 PDF 16): a Truck marker may represent any of the unattached TPs
 *   in that hex (unless all are transporting Infantry RPs); there may be as
 *   many markers as there are unattached TPs in that hex.
 *
 * Project conventions (implementation decisions, NOT errata):
 * - A "truck convoy unit" is a unit with truckLine 'second' or 'third'
 *   (8.18). truckLine null/'first' means first-line transport that moves with
 *   its parent in the normal Movement Segment; such units are excluded from
 *   convoy movement here AND from movementSeeds (wired in module.ts, 8.18).
 * - Truck convoys always evaluate terrain entry as motorized vehicles
 *   (8.91: trucks ARE vehicles) via evaluateHexEntryCp with
 *   { motorized: true, engineer: unit.engineer }; vehicle-class TEC data for
 *   salt-marsh/desert entry is not transcribed, so that combination fails
 *   loudly with MissingCanonicalDataError('counter-characteristics'),
 *   mirroring module.ts tryMoveSeed.
 * - The normal Movement Segment restrictions are NOT applied to convoys:
 *   no 8.17 1.5x motorized surcharge, no ZOC halt, no zero-SP combat-unit
 *   cap — 8.98 gives convoys their own single restriction ("may NOT exceed
 *   their CPA"), which IS enforced per leg (expendedCp + cost <= cpa).
 *   Whether ZOC/involuntary-capture interacts with convoys is untranscribed;
 *   the 8.98 involuntary-movement capture rule needs combat (M4) and is out
 *   of scope — recorded in the PR body.
 * - 8.98 "TPs beginning AND ending in the same hex following the same path
 *   must move as a group": the path travelled per truck unit per Operations
 *   Stage is recorded in CNATruckMovementState.pathsByUnitId (group
 *   bookkeeping data); enforcing the same-path group constraint on
 *   subdivision is NOT modeled beyond recording paths (data-track handoff).
 * - 8.88 (S1 PDF 16, case 8.8: a truck may not move in the OS in which it
 *   loads/unloads supplies) is OUT OF SCOPE for this issue (case 8.8 is a
 *   separate named case) — recorded in the PR body.
 * - Capacity math: only the Medium truck rating CPA is transcribed
 *   (20, from the printed 6.17 example, S1 PDF 12); Light/Heavy ratings fail
 *   loudly via truckRatingCpa. The printed 8.95 example is kept verbatim as
 *   a golden constant and is NOT generalized into a TP-per-SP formula.
 */

export const TRUCK_RULE_IDS = {
  truckConvoyPhase: 'cna.8.18',
  motorizedDefinition: 'cna.8.91',
  motorizationByTruckPoints: 'cna.8.92',
  historicallyMotorized: 'cna.8.93',
  motorizedCpaRetention: 'cna.8.94',
  truckPointTransport: 'cna.8.95',
  truckControl: 'cna.8.96',
  attachDetachTiming: 'cna.8.97',
  convoyMovement: 'cna.8.98',
  truckMarker: 'cna.8.99',
  passTruckConvoy: 'cna.8.98.pass',
} as const;

export const TRUCK_SOURCES = [
  { sourceId: 'S1', pdfPage: 14, reference: '8.18 Second and Third Line Trucks have their own Truck Convoy Movement Phase' },
  { sourceId: 'S1', pdfPage: 16, reference: '8.91-8.99 trucks, motorization and Truck Convoy Movement' },
  { sourceId: 'S1', pdfPage: 12, reference: 'printed 6.17 example: Medium Trucks CPA = 20 (only transcribed truck rating CPA)' },
] as const;

/** Action type for Truck Convoy Movement seeds (8.18/8.98). */
export const TRUCK_MOVEMENT_SEED_TYPE = 'move-truck-convoy';
/** Action type for the pass action that ends the Truck Convoy Movement Phase (flow convention). */
export const TRUCK_PASS_SEED_TYPE = 'pass-truck-convoy';

export interface TruckConvoyPayload {
  unitId: string;
  fromHexId: string;
  toHexId: string;
  direction: HexDirection;
}

export type TruckRating = 'Light' | 'Medium' | 'Heavy';

export type TruckConvoyEligibility =
  | { eligible: true; fromHexId: string }
  | { eligible: false; ruleId: string; reason: string };

export type TruckConvoyLeg =
  | { legal: true; cost: number; toHexId: string; direction: HexDirection }
  | { legal: false; reason: string };

/**
 * 8.92 + printed 6.17 example (S1 PDF 12): when a unit is transported by
 * trucks its CPA becomes that of the appropriate truck rating. Only the
 * Medium rating is transcribed (CPA 20, S1 PDF 12 printed 6.17 example:
 * 1st RNF, basic CPA 8, motorized by Medium Trucks, motorized CPA 20);
 * Light/Heavy ratings fail loudly rather than inventing values.
 */
export function truckRatingCpa(rating: TruckRating): number {
  if (rating === 'Medium') {
    return CAPABILITY_OFFICIAL_EXAMPLES['6.17'].motorizedCpa;
  }
  throw new MissingCanonicalDataError(
    'truck-rating-cpa',
    TRUCK_RULE_IDS.motorizationByTruckPoints,
    `${rating} Truck Points CPA rating is not transcribed; only Medium (= ${CAPABILITY_OFFICIAL_EXAMPLES['6.17'].motorizedCpa}, S1 PDF 12 printed 6.17 example) is known`,
  );
}

/**
 * 8.92: CPA of a unit transported by Truck Points of the given rating.
 * Delegates to motorizedCpa (cna.6.17 semantics: basic CPA must be <= 10,
 * the motorized CPA is the truck rating's CPA).
 */
export function motorizedUnitCpa(basicCpa: number, rating: TruckRating): number {
  return motorizedCpa(basicCpa, truckRatingCpa(rating));
}

/**
 * 8.95 printed example (S1 PDF 16), verbatim golden vector. Kept as a
 * constant — NOT generalized into a TP-per-Strength-Point formula (the
 * full motorization chart is not transcribed; data-track handoff).
 */
export const TRUCK_895_OFFICIAL_EXAMPLE = {
  caseId: 'cna.8.95',
  quote:
    'An infantry Battalion of six TOE Strength Points with 10 light, 10 Medium and 10 Heavy Truck Points attached might assign 4 light, two medium and one heavy Truck Points to the infantry in order to completely motorize the unit',
  toeStrengthPoints: 6,
  availableTruckPoints: { light: 10, medium: 10, heavy: 10 },
  assignedTruckPoints: { light: 4, medium: 2, heavy: 1 },
  result: 'completely motorized',
  source: { sourceId: 'S1', pdfPage: 16, reference: '8.95 printed example' },
} as const;

/** 9.14: destination stacking limit from the base terrain TEC row (same local rule as module.ts). */
function stackingLimitAt(hex: Readonly<CNAHexState>): number {
  const limit = getTerrainRow(hex.baseTerrain).stackingLimit;
  if (typeof limit !== 'number') {
    throw new StateInvariantError(`hex ${hex.hexId} base terrain '${hex.baseTerrain}' has no numeric stacking limit`);
  }
  return limit;
}

/**
 * 8.18/8.98 eligibility of one unit for the Truck Convoy Movement Phase:
 * the unit must belong to the acting side, be active, and NOT be attached to
 * another unit (8.98: attached trucks move with their unit in the
 * Movement/Combat Phase instead). truckLine must classify the unit: 'second'
 * or 'third' line trucks are convoy-eligible; null/'first' are not. A
 * motorized non-combat unit with NO truck-line classification is ambiguous
 * (which phase does it move in?) and fails loudly with
 * MissingCanonicalDataError('truck-line-classification') — the
 * classification is counter data that has not been transcribed yet.
 */
export function truckConvoyUnitEligibility(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  actor: Side,
): TruckConvoyEligibility {
  if (unit.side !== actor) {
    return { eligible: false, ruleId: TRUCK_RULE_IDS.convoyMovement, reason: 'unit belongs to the other side' };
  }
  if (unit.status !== 'active') {
    return { eligible: false, ruleId: TRUCK_RULE_IDS.convoyMovement, reason: `unit status is '${unit.status}'` };
  }
  if (unit.attachedToUnitId !== null) {
    // 8.98: attached trucks move with their unit in the Movement/Combat Phase.
    return { eligible: false, ruleId: TRUCK_RULE_IDS.convoyMovement, reason: 'truck is attached to another unit (8.98)' };
  }
  if (unit.truckLine === undefined) {
    if (unit.motorized && unit.combatUnit === false) {
      throw new MissingCanonicalDataError(
        'truck-line-classification',
        `${TRUCK_RULE_IDS.truckConvoyPhase}/${TRUCK_RULE_IDS.convoyMovement}`,
        `motorized non-combat unit ${unit.id} has no truck-line classification (8.18); cannot tell whether it moves in the Movement Segment or the Truck Convoy Phase`,
      );
    }
    return { eligible: false, ruleId: TRUCK_RULE_IDS.truckConvoyPhase, reason: 'unit is not a Second/Third Line Truck (8.18)' };
  }
  if (unit.truckLine === null || unit.truckLine === 'first') {
    // 8.18: first-line trucks move in the normal Movement Segments.
    return { eligible: false, ruleId: TRUCK_RULE_IDS.truckConvoyPhase, reason: `truckLine '${unit.truckLine}' moves in the Movement Segment (8.18)` };
  }
  const fromHexId = effectiveHexId(state, unit.id);
  if (fromHexId === null) {
    return { eligible: false, ruleId: TRUCK_RULE_IDS.convoyMovement, reason: 'unit has no effective hex' };
  }
  return { eligible: true, fromHexId };
}

/**
 * Legality + CP cost of moving one truck-convoy unit one hex (8.98). The
 * convoy-specific restrictions are: destination not enemy-occupied, terrain
 * entry legal for a motorized vehicle (ProhibitedTerrainError -> illegal),
 * 9.14 destination stacking, the 9.33 Road/Track Stacking Limit (Trucks in
 * Convoy count against it per 9.29; road-space.ts), and the 8.98 CPA cap
 * (expendedCp + cost may NOT exceed cpa). NOT applied here (project
 * convention, see header): 8.17 surcharge, ZOC halt, zero-SP cap.
 */
export function evaluateTruckConvoyLeg(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  unit: Readonly<CNAUnitState>,
  fromHexId: string,
  toHexId: string,
  direction: HexDirection,
): TruckConvoyLeg {
  const toHex = getHex(map, toHexId);
  for (const other of Object.values(state.units)) {
    if (other.side === unit.side || other.status === 'destroyed' || other.status === 'surrendered') {
      continue;
    }
    if (effectiveHexId(state, other.id) === toHexId) {
      return { legal: false, reason: `destination ${toHexId} is enemy-occupied (8.98 involuntary capture is combat, out of scope)` };
    }
  }
  if (toHex.baseTerrain === 'salt-marsh' || toHex.baseTerrain === 'desert') {
    // Vehicle-class TEC data (cna.8.44/8.45) not transcribed — fail loudly like module.ts tryMoveSeed.
    throw new MissingCanonicalDataError(
      'counter-characteristics',
      'cna.8.44/8.45',
      `vehicle-class terrain-entry data required for truck convoy ${unit.id} entering ${toHexId} (${toHex.baseTerrain}); counter characteristics not transcribed`,
    );
  }
  let cost: number;
  try {
    // 8.91: trucks are vehicles — always evaluate as motorized.
    cost = evaluateHexEntryCp(map, fromHexId, direction, { motorized: true, engineer: unit.engineer }, unit.capability.cpa);
  } catch (error) {
    if (error instanceof ProhibitedTerrainError) {
      return { legal: false, reason: `prohibited terrain entering ${toHexId}: ${error.message}` };
    }
    throw error;
  }
  // 8.98 (S1 PDF 16): "Trucks moved in the Truck Convoy Phase may NOT exceed their CPA."
  if (unit.capability.expendedCp + cost > unit.capability.cpa) {
    return {
      legal: false,
      reason: `8.98 CPA cap: expended ${unit.capability.expendedCp} + cost ${cost} exceeds CPA ${unit.capability.cpa}`,
    };
  }
  // 9.14: destination stacking limit.
  if (stackingPointsAt(state, toHexId) + unit.stackingPoints > stackingLimitAt(toHex)) {
    return { legal: false, reason: `9.14 stacking limit exceeded at destination ${toHexId}` };
  }
  // 9.33: five-point Road/Track Stacking Limit; 9.29: Trucks in Convoy DO
  // count against it (convoys are always motorized, 8.91).
  const roadSpace = evaluateRoadSpaceForEntry(state, map, unit, toHexId);
  if (!roadSpace.legal) {
    return { legal: false, reason: roadSpace.reason ?? `9.33 Road/Track Stacking Limit exceeded at destination ${toHexId}` };
  }
  return { legal: true, cost, toHexId, direction };
}

function truckConvoyPayloadOf(seed: ActionSeed): TruckConvoyPayload | null {
  const payload = seed.payload;
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }
  const { unitId, fromHexId, toHexId, direction } = payload as Record<string, unknown>;
  if (typeof unitId !== 'string' || unitId.length === 0) {
    return null;
  }
  if (typeof fromHexId !== 'string' || !isValidHexId(fromHexId)) {
    return null;
  }
  if (typeof toHexId !== 'string' || !isValidHexId(toHexId)) {
    return null;
  }
  if (direction !== 'N' && direction !== 'NE' && direction !== 'SE' && direction !== 'S' && direction !== 'SW' && direction !== 'NW') {
    return null;
  }
  return { unitId, fromHexId, toHexId, direction };
}

/**
 * All legal Truck Convoy Movement seeds for the acting side (8.18/8.98):
 * one seed per eligible unattached Second/Third Line Truck unit per adjacent
 * hex, plus one pass seed (flow convention: passing ends the phase). Any
 * order, stops and starts are legal (8.98), so each individual one-hex leg is
 * offered separately; group subdivision happens by applying several seeds.
 * Requires the truck stage state (call ensureTruckMovementState first — the
 * engine wiring does this when the phase is entered).
 */
export function truckConvoyMoveSeeds(state: Readonly<CNAState>, actor: Side): ActionSeed[] {
  const map = requireMap(state, TRUCK_RULE_IDS.convoyMovement);
  const truck = requireTruckMovementState(state);
  const seeds: ActionSeed[] = [];
  const sortedUnits = Object.values(state.units).sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
  for (const unit of sortedUnits) {
    const eligibility = truckConvoyUnitEligibility(state, unit, actor);
    if (!eligibility.eligible) {
      continue;
    }
    const fromHexId = eligibility.fromHexId;
    const fromHex = getHex(map, fromHexId);
    for (const direction of HEX_DIRECTIONS) {
      const toHexId = fromHex.neighbors[direction];
      if (toHexId === undefined) {
        continue;
      }
      const leg = evaluateTruckConvoyLeg(state, map, unit, fromHexId, toHexId, direction);
      if (!leg.legal) {
        continue;
      }
      seeds.push({
        ruleId: TRUCK_RULE_IDS.convoyMovement,
        type: TRUCK_MOVEMENT_SEED_TYPE,
        actor,
        payload: { unitId: unit.id, fromHexId, toHexId, direction },
      });
    }
  }
  seeds.push({ ruleId: TRUCK_RULE_IDS.passTruckConvoy, type: TRUCK_PASS_SEED_TYPE, actor, payload: {} });
  return seeds;
}

/**
 * Validates one truck-convoy seed against 8.18/8.98. Illegal actions throw
 * IllegalActionError(computeActionId(seed)); missing canonical data (map,
 * truck-line classification, vehicle terrain data) and missing/stale truck
 * stage state propagate loudly instead.
 */
export function validateTruckMovementSeed(state: Readonly<CNAState>, seed: ActionSeed): void {
  function reject(): never {
    throw new IllegalActionError(computeActionId(seed));
  }
  if (seed.ruleId !== TRUCK_RULE_IDS.convoyMovement || seed.type !== TRUCK_MOVEMENT_SEED_TYPE) {
    reject();
  }
  if (seed.actor !== 'axis' && seed.actor !== 'commonwealth') {
    reject();
  }
  const actor = seed.actor as Side;
  const payload = truckConvoyPayloadOf(seed);
  if (payload === null) {
    reject();
  }
  const { unitId, fromHexId, toHexId, direction } = payload;
  const map = requireMap(state, TRUCK_RULE_IDS.convoyMovement);
  const truck = requireTruckMovementState(state);
  const unit = state.units[unitId];
  if (unit === undefined) {
    reject();
  }
  const eligibility = truckConvoyUnitEligibility(state, unit, actor);
  if (!eligibility.eligible || eligibility.fromHexId !== fromHexId) {
    reject();
  }
  if (toHexId === fromHexId) {
    reject();
  }
  if (directionBetween(map, fromHexId, toHexId) !== direction) {
    reject();
  }
  const leg = evaluateTruckConvoyLeg(state, map, unit, fromHexId, toHexId, direction);
  if (!leg.legal) {
    reject();
  }
  // 8.98 path bookkeeping: fromHexId must be the truck's current position on
  // its recorded path (last element), or its Operations-Stage start hex.
  const path = truck.pathsByUnitId[unitId] ?? [truck.startHexIdByUnitId[unitId] ?? fromHexId];
  if (path[path.length - 1] !== fromHexId) {
    reject();
  }
}

/** CP cost of a validated truck-convoy seed (the 8.98 CPA-capped leg cost). */
export function truckConvoyMoveCpCost(state: Readonly<CNAState>, seed: ActionSeed): number {
  validateTruckMovementSeed(state, seed);
  const payload = truckConvoyPayloadOf(seed) as TruckConvoyPayload;
  const map = requireMap(state, TRUCK_RULE_IDS.convoyMovement);
  const unit = state.units[payload.unitId] as CNAUnitState;
  const leg = evaluateTruckConvoyLeg(state, map, unit, payload.fromHexId, payload.toHexId, payload.direction);
  if (!leg.legal) {
    // Unreachable after validateTruckMovementSeed; kept loud.
    throw new StateInvariantError(`truck convoy leg became illegal between validate and cost (cna.8.98): ${leg.reason}`);
  }
  return leg.cost;
}

/**
 * Applies a validated truck-convoy seed (8.98): moves the truck unit one hex,
 * expends the leg's CP against the unit's capability (8.98 CPA cap already
 * enforced by the leg evaluation; over-cap movement would earn disorganization
 * via the standard cohesion arithmetic), and appends the destination to the
 * unit's recorded path for this Operations Stage. Pure and deterministic —
 * 8.9 movement has no die rolls and emits no events by itself.
 */
export function applyTruckMovementSeed(state: Readonly<CNAState>, seed: ActionSeed): CNAState {
  validateTruckMovementSeed(state, seed);
  const payload = truckConvoyPayloadOf(seed) as TruckConvoyPayload;
  const map = requireMap(state, TRUCK_RULE_IDS.convoyMovement);
  const truck = requireTruckMovementState(state);
  const unit = state.units[payload.unitId] as CNAUnitState;
  const leg = evaluateTruckConvoyLeg(state, map, unit, payload.fromHexId, payload.toHexId, payload.direction);
  if (!leg.legal) {
    throw new StateInvariantError(`truck convoy leg illegal in apply (cna.8.98): ${leg.reason}`);
  }
  const expenditure = expendCapabilityPoints(unit.capability, leg.cost);
  const path = truck.pathsByUnitId[payload.unitId] ?? [truck.startHexIdByUnitId[payload.unitId] ?? payload.fromHexId];
  if (path[path.length - 1] !== payload.fromHexId) {
    throw new StateInvariantError(`truck convoy path inconsistent with fromHexId for ${payload.unitId} (cna.8.98)`);
  }
  return {
    ...state,
    units: {
      ...state.units,
      [payload.unitId]: { ...unit, hexId: payload.toHexId, capability: expenditure.state },
    },
    truckMovement: {
      ...truck,
      pathsByUnitId: { ...truck.pathsByUnitId, [payload.unitId]: [...path, payload.toHexId] },
    },
  };
}

/**
 * Snapshot of where each active, unattached Second/Third Line Truck unit
 * (8.18) started the current Operations Stage (for the 8.98 path bookkeeping),
 * keyed to the Operations Stage like breaking-off keys. Idempotent within one
 * Operations Stage; the engine calls this when the Truck Convoy Movement
 * Phase is entered. Snapshots ALL sides' trucks (8.98: trucks may move during
 * the opposing player's turn too). Ambiguous motorized non-combat units
 * without a truck-line classification fail loudly (see
 * truckConvoyUnitEligibility).
 */
export function ensureTruckMovementState(state: Readonly<CNAState>): CNAState {
  const operationStageKey = breakingOffKeys(state).operationStageKey;
  if (state.truckMovement !== undefined && state.truckMovement.operationStageKey === operationStageKey) {
    return state as CNAState;
  }
  const startHexIdByUnitId: Record<string, string> = {};
  for (const unit of Object.values(state.units)) {
    if (unit.status !== 'active' || unit.attachedToUnitId !== null) {
      continue;
    }
    if (unit.truckLine === 'second' || unit.truckLine === 'third') {
      const hexId = effectiveHexId(state, unit.id);
      if (hexId !== null) {
        startHexIdByUnitId[unit.id] = hexId;
      }
    } else if (unit.truckLine === undefined && unit.motorized && unit.combatUnit === false) {
      throw new MissingCanonicalDataError(
        'truck-line-classification',
        `${TRUCK_RULE_IDS.truckConvoyPhase}/${TRUCK_RULE_IDS.convoyMovement}`,
        `motorized non-combat unit ${unit.id} has no truck-line classification (8.18); cannot snapshot the Truck Convoy Phase`,
      );
    }
  }
  return {
    ...state,
    truckMovement: { operationStageKey, startHexIdByUnitId, pathsByUnitId: {} },
  };
}

/** Loud accessor: the truck stage state must exist and belong to the current Operations Stage. */
export function requireTruckMovementState(state: Readonly<CNAState>): Readonly<CNATruckMovementState> {
  const truck = state.truckMovement;
  const operationStageKey = breakingOffKeys(state).operationStageKey;
  if (truck === undefined || truck.operationStageKey !== operationStageKey) {
    throw new StateInvariantError(
      `truck movement stage state missing or stale for Operations Stage ${operationStageKey} (cna.8.9); call ensureTruckMovementState when the Truck Convoy Movement Phase is entered`,
    );
  }
  return truck;
}
