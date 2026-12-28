import type { Side } from '../types.js';
import { StateInvariantError } from '../types.js';
import type {
  CNABreakOffMarker,
  CNABreakOffStatus,
  CNABreakingOffState,
  CNAState,
  CNAUnitState,
} from './state.js';
import { effectiveHexId, MissingCanonicalDataError } from './state.js';
import { getHex, requireMap } from './map.js';
import { friendlyCombatUnitPresent, unitExertsZocInto } from './zoc.js';
import { ensurePhaseStartContactSnapshot, phaseBeginningBreakOffCp } from './movement-cycle.js';
import { resolveCpCost } from './cp-economy.js';
import { getCpCostRow } from '../../scenario/cp-costs.js';

export const BREAKING_OFF_RULE_IDS = {
  section: 'cna.8.6',
  contact: 'cna.8.65',
  engaged: 'cna.8.66',
  cleared: 'cna.8.67',
  markerPlacement: 'cna.8.68',
  engagedExpiry: 'cna.15.81',
} as const;

export const BREAKING_OFF_SOURCES = [
  { sourceId: 'S1', pdfPage: 14, reference: '8.15 segment-start Contact and Engaged break-off costs' },
  { sourceId: 'S1', pdfPage: 15, reference: '8.61-8.68 Breaking Off and marker state; 8.61 cross-references Case 15.81' },
  { sourceId: 'S1', pdfPage: 24, reference: '15.81 Engaged markers are removed at the end of the Operations Stage' },
  { sourceId: 'S1', pdfPage: 96, reference: '6.3 Break Contact 2 CP and Disengage 4 CP' },
  { sourceId: 'S6.1', pdfPage: 14, reference: '8.15 duplicate printing' },
  { sourceId: 'S6.1', pdfPage: 15, reference: '8.61-8.68 duplicate printing' },
] as const;

export interface BreakOffCharge {
  cp: number;
  status: CNABreakOffStatus | null;
  markerIds: readonly string[];
}

export interface BreakOffEvaluation extends BreakOffCharge {
  phaseStartCp: number;
  segmentCp: number;
  state: CNAState;
}

export interface BreakOffClearance {
  side: Side;
  enemyUnitId: string;
}

export interface BreakOffTransition {
  state: CNAState;
  cleared: readonly BreakOffClearance[];
}

interface BreakingOffKeys {
  segmentKey: string;
  operationStageKey: string;
}

const NO_CHARGE: BreakOffCharge = { cp: 0, status: null, markerIds: [] };

export function breakingOffKeys(state: Readonly<CNAState>): BreakingOffKeys {
  const frame = state.cursor.path.find(entry => entry.nodeId === 'movement-combat');
  const operationStageKey = `${state.turn}:${state.cursor.stageInstanceId}`;
  return {
    operationStageKey,
    segmentKey: `${operationStageKey}:${frame?.swapIndex ?? 0}:${frame?.cycleIndex ?? 0}`,
  };
}

function currentBreakingOff(state: Readonly<CNAState>): CNABreakingOffState {
  return state.breakingOff ?? { segmentKey: null, operationStageKey: null, nextMarkerId: 0 };
}

function setUnitMarkers(
  state: Readonly<CNAState>,
  unitId: string,
  markers: readonly CNABreakOffMarker[],
): CNAState {
  const unit = state.units[unitId];
  if (!unit) {
    throw new StateInvariantError(`break-off marker references unknown unit ${unitId}`);
  }
  return {
    ...state,
    units: { ...state.units, [unitId]: { ...unit, breakOffMarkers: markers } },
  };
}

function prepareKeys(state: Readonly<CNAState>, keys: BreakingOffKeys): CNAState {
  const current = currentBreakingOff(state);
  if (current.segmentKey === keys.segmentKey && current.operationStageKey === keys.operationStageKey) {
    return state as CNAState;
  }
  const units: Record<string, CNAUnitState> = {};
  for (const [unitId, unit] of Object.entries(state.units)) {
    const markers = (unit.breakOffMarkers ?? []).filter(marker => {
      if (marker.status === 'contact') {
        return false;
      }
      if (marker.operationStageKey !== keys.operationStageKey) {
        throw new StateInvariantError(`Engaged marker ${marker.id} survived its Operations Stage`);
      }
      return true;
    });
    units[unitId] = { ...unit, breakOffMarkers: markers };
  }
  return {
    ...state,
    units,
    breakingOff: { ...current, ...keys },
  };
}

function combatUnitsByHex(state: Readonly<CNAState>, side: Side): Map<string, CNAUnitState[]> {
  const groups = new Map<string, CNAUnitState[]>();
  for (const unit of Object.values(state.units).sort((left, right) => left.id.localeCompare(right.id))) {
    if (unit.side !== side || unit.attachedToUnitId !== null ||
        unit.status === 'destroyed' || unit.status === 'surrendered') {
      continue;
    }
    if (unit.combatUnit === null) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        BREAKING_OFF_RULE_IDS.markerPlacement,
        `unit ${unit.id} combat-unit classification is required to place Contact or Engaged markers under 8.68`,
      );
    }
    if (!unit.combatUnit) {
      continue;
    }
    const hexId = effectiveHexId(state, unit.id);
    if (hexId === null) {
      continue;
    }
    const group = groups.get(hexId) ?? [];
    group.push(unit);
    groups.set(hexId, group);
  }
  return groups;
}

function addMarker(
  units: Record<string, CNAUnitState>,
  unitIds: readonly string[],
  marker: Omit<CNABreakOffMarker, 'id' | 'paid'>,
  nextMarkerId: number,
): number {
  const id = `marker-${nextMarkerId}`;
  for (const unitId of [...unitIds].sort()) {
    const unit = units[unitId];
    if (!unit) {
      throw new StateInvariantError(`marker placement references unknown unit ${unitId}`);
    }
    units[unitId] = {
      ...unit,
      breakOffMarkers: [...(unit.breakOffMarkers ?? []), { ...marker, id, paid: false }],
    };
  }
  return nextMarkerId + 1;
}

export function ensureSegmentBreakingOffState(
  state: Readonly<CNAState>,
  side: Side,
): CNAState {
  const keys = breakingOffKeys(state);
  const current = currentBreakingOff(state);
  if (current.segmentKey === keys.segmentKey && current.operationStageKey === keys.operationStageKey) {
    return state as CNAState;
  }
  const prepared = prepareKeys(state, keys);
  const units: Record<string, CNAUnitState> = { ...prepared.units };
  let nextMarkerId = currentBreakingOff(prepared).nextMarkerId;
  const groups = combatUnitsByHex(prepared, side);
  const enemies = Object.values(prepared.units)
    .filter(unit => unit.side !== side)
    .sort((left, right) => left.id.localeCompare(right.id));
  for (const [hexId, friendlyUnits] of [...groups.entries()].sort(([left], [right]) => left.localeCompare(right))) {
    for (const enemy of enemies) {
      if (!unitExertsZocInto(prepared, enemy, hexId)) {
        continue;
      }
      const affected = friendlyUnits
        .filter(unit => !friendlyCombatUnitPresent(prepared, hexId, side, unit.id))
        .map(unit => unit.id);
      if (affected.length === 0) {
        continue;
      }
      nextMarkerId = addMarker(units, affected, {
        status: 'contact',
        hexId,
        enemyUnitId: enemy.id,
        ...keys,
      }, nextMarkerId);
    }
  }
  return {
    ...prepared,
    units,
    breakingOff: { ...currentBreakingOff(prepared), nextMarkerId },
  };
}

export function placeEngagedMarker(
  state: Readonly<CNAState>,
  hexId: string,
  side: Side,
  enemyUnitId: string,
): CNAState {
  const prepared = prepareKeys(state, breakingOffKeys(state));
  const map = requireMap(prepared, BREAKING_OFF_RULE_IDS.markerPlacement);
  getHex(map, hexId);
  const enemy = prepared.units[enemyUnitId];
  if (!enemy || enemy.side === side) {
    throw new StateInvariantError(`Engaged marker requires an opposing enemy unit: ${enemyUnitId}`);
  }
  if (enemy.status === 'destroyed' || enemy.status === 'surrendered') {
    throw new StateInvariantError(`Engaged marker enemy ${enemyUnitId} is not active on the map`);
  }
  if (enemy.combatUnit === null) {
    throw new MissingCanonicalDataError(
      'counter-characteristics',
      BREAKING_OFF_RULE_IDS.markerPlacement,
      `enemy ${enemyUnitId} combat-unit classification is required for an Engaged marker`,
    );
  }
  if (!enemy.combatUnit) {
    throw new StateInvariantError(`Engaged marker enemy ${enemyUnitId} is not a combat unit`);
  }
  const affected = (combatUnitsByHex(prepared, side).get(hexId) ?? []).map(unit => unit.id);
  if (affected.length === 0) {
    return prepared;
  }
  const units: Record<string, CNAUnitState> = { ...prepared.units };
  const nextMarkerId = addMarker(units, affected, {
    status: 'engaged',
    hexId,
    enemyUnitId,
    ...breakingOffKeys(prepared),
  }, currentBreakingOff(prepared).nextMarkerId);
  return {
    ...prepared,
    units,
    breakingOff: { ...currentBreakingOff(prepared), nextMarkerId },
  };
}

export interface EngagedMarkerExpiry {
  unitId: string;
  markerId: string;
  hexId: string;
  enemyUnitId: string;
  segmentKey: string;
  operationStageKey: string;
  paid: boolean;
}

export interface EngagedMarkerExpiryResult {
  state: CNAState;
  expired: readonly EngagedMarkerExpiry[];
}

/**
 * S1 15.81 (PDF 24; cross-referenced from 8.61 on PDF 15): "Engaged markers
 * are removed at the end of the Operations Stage." Removes every Engaged
 * marker keyed to `endingOperationStageKey` (the Operations Stage that is
 * ending, `<turn>:<stageInstanceId>`). Contact markers are untouched (they
 * are segment-scoped and dropped on segment change), and the `breakingOff`
 * key state is left alone so the existing invariants stay pure corruption
 * guards. Iteration is deterministic: units sorted by ID, per-unit marker
 * array order preserved. An Engaged marker keyed to any other Operations
 * Stage is corruption and fails loudly, matching the prepareKeys guard.
 */
export function expireEngagedMarkersAtOperationStageEnd(
  state: Readonly<CNAState>,
  endingOperationStageKey: string,
  emit?: (expiry: EngagedMarkerExpiry) => void,
): EngagedMarkerExpiryResult {
  if (endingOperationStageKey.length === 0) {
    throw new StateInvariantError('Operations Stage Engaged-marker expiry requires a non-empty Operations Stage key');
  }
  const expired: EngagedMarkerExpiry[] = [];
  let units: Record<string, CNAUnitState> | null = null;
  for (const unitId of Object.keys(state.units).sort((left, right) => left.localeCompare(right))) {
    const unit = state.units[unitId];
    if (!unit) {
      throw new StateInvariantError(`unit table references missing unit ${unitId}`);
    }
    const markers = unit.breakOffMarkers ?? [];
    if (!markers.some(marker => marker.status === 'engaged')) {
      continue;
    }
    const kept: CNABreakOffMarker[] = [];
    for (const marker of markers) {
      if (marker.status !== 'engaged') {
        kept.push(marker);
        continue;
      }
      if (marker.operationStageKey !== endingOperationStageKey) {
        throw new StateInvariantError(
          `Engaged marker ${marker.id} survived its Operations Stage (expected ${endingOperationStageKey}, found ${marker.operationStageKey})`,
        );
      }
      expired.push({
        unitId,
        markerId: marker.id,
        hexId: marker.hexId,
        enemyUnitId: marker.enemyUnitId,
        segmentKey: marker.segmentKey,
        operationStageKey: marker.operationStageKey,
        paid: marker.paid,
      });
    }
    units = units ?? { ...state.units };
    units[unitId] = { ...unit, breakOffMarkers: kept };
  }
  for (const expiry of expired) {
    emit?.(expiry);
  }
  if (units === null) {
    return { state: state as CNAState, expired };
  }
  return { state: { ...state, units }, expired };
}

function pendingMarkers(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  fromHexId: string,
): CNABreakOffMarker[] {
  const keys = breakingOffKeys(state);
  return (unit.breakOffMarkers ?? []).filter(marker => {
    if (marker.operationStageKey !== keys.operationStageKey) {
      throw new StateInvariantError(`break-off marker ${marker.id} belongs to a different Operations Stage`);
    }
    if (marker.paid || (marker.status === 'contact' && marker.segmentKey !== keys.segmentKey)) {
      return false;
    }
    if (marker.hexId !== fromHexId) {
      throw new StateInvariantError(`unit ${unit.id} moved with unpaid break-off marker ${marker.id}`);
    }
    return true;
  });
}

function chargeForMarkers(markers: readonly CNABreakOffMarker[], cpa: number): BreakOffCharge {
  if (markers.length === 0) {
    return NO_CHARGE;
  }
  const status: CNABreakOffStatus = markers.some(marker => marker.status === 'engaged') ? 'engaged' : 'contact';
  const cp = Math.max(...markers.map(marker => resolveCpCost(
    getCpCostRow(marker.status === 'contact' ? 'break-contact' : 'disengage').cost,
    { cpa },
  )));
  return { cp, status, markerIds: [...new Set(markers.map(marker => marker.id))] };
}

export function segmentBreakOffCharge(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  fromHexId: string,
): BreakOffCharge {
  return chargeForMarkers(pendingMarkers(state, unit, fromHexId), unit.capability.cpa);
}

export function evaluateBreakOffForMove(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  fromHexId: string,
  cycleIndex: number,
): BreakOffEvaluation {
  const movementCycle = ensurePhaseStartContactSnapshot(state, unit.side, cycleIndex);
  const withPhaseStart = { ...state, movementCycle };
  const withSegment = ensureSegmentBreakingOffState(withPhaseStart, unit.side);
  const currentUnit = withSegment.units[unit.id];
  if (!currentUnit) {
    throw new StateInvariantError(`break-off evaluation references unknown unit ${unit.id}`);
  }
  const phaseStartCp = phaseBeginningBreakOffCp(withSegment, currentUnit, fromHexId, cycleIndex);
  const segment = segmentBreakOffCharge(withSegment, currentUnit, fromHexId);
  return {
    cp: Math.max(phaseStartCp, segment.cp),
    phaseStartCp,
    segmentCp: segment.cp,
    status: segment.status ?? (phaseStartCp > 0 ? 'contact' : null),
    markerIds: segment.markerIds,
    state: withSegment,
  };
}

function groupKey(side: Side, enemyUnitId: string): string {
  return JSON.stringify([side, enemyUnitId]);
}

function clearBrokenOffGroups(state: Readonly<CNAState>): BreakOffTransition {
  const operationStageKey = currentBreakingOff(state).operationStageKey ?? breakingOffKeys(state).operationStageKey;
  const groups = new Set<string>();
  for (const unit of Object.values(state.units)) {
    for (const marker of unit.breakOffMarkers ?? []) {
      if (marker.operationStageKey === operationStageKey) {
        groups.add(groupKey(unit.side, marker.enemyUnitId));
      }
    }
  }
  let updated = state as CNAState;
  const cleared: BreakOffClearance[] = [];
  for (const key of [...groups].sort()) {
    const [side, enemyUnitId] = JSON.parse(key) as [Side, string];
    const matching = Object.values(updated.units).flatMap(unit =>
      (unit.breakOffMarkers ?? []).filter(marker =>
        unit.side === side && marker.enemyUnitId === enemyUnitId && marker.operationStageKey === operationStageKey));
    if (matching.length === 0 || !matching.every(marker => marker.paid)) {
      continue;
    }
    const units: Record<string, CNAUnitState> = {};
    for (const [unitId, unit] of Object.entries(updated.units)) {
      units[unitId] = {
        ...unit,
        breakOffMarkers: (unit.breakOffMarkers ?? []).filter(marker =>
          !(unit.side === side && marker.enemyUnitId === enemyUnitId && marker.operationStageKey === operationStageKey)),
      };
    }
    updated = { ...updated, units };
    cleared.push({ side, enemyUnitId });
  }
  return { state: updated, cleared };
}

export function markSegmentBreakOffPaid(
  state: Readonly<CNAState>,
  unitId: string,
  fromHexId: string,
): BreakOffTransition {
  const unit = state.units[unitId];
  if (!unit) {
    throw new StateInvariantError(`break-off payment references unknown unit ${unitId}`);
  }
  const paidIds = new Set(pendingMarkers(state, unit, fromHexId).map(marker => marker.id));
  if (paidIds.size === 0) {
    return { state: state as CNAState, cleared: [] };
  }
  const updated = setUnitMarkers(state, unitId, (unit.breakOffMarkers ?? []).map(marker =>
    paidIds.has(marker.id) ? { ...marker, paid: true } : marker));
  return clearBrokenOffGroups(updated);
}

function pendingParentMarkers(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  parent: Readonly<CNAUnitState>,
): CNABreakOffMarker[] {
  const parentHexId = effectiveHexId(state, parent.id);
  if (parentHexId === null) {
    return [];
  }
  const paidIds = new Set((unit.breakOffMarkers ?? []).filter(marker => marker.paid).map(marker => marker.id));
  return pendingMarkers(state, parent, parentHexId).filter(marker => !paidIds.has(marker.id));
}

export function truckDetachmentBreakOff(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  parent: Readonly<CNAUnitState>,
): BreakOffCharge {
  const markers = pendingParentMarkers(state, unit, parent);
  if (markers.length === 0) {
    return NO_CHARGE;
  }
  if (unit.truckLine === undefined) {
    throw new MissingCanonicalDataError(
      'truck-line-classification',
      'cna.8.64',
      `unit ${unit.id} needs First/Second/Third Line classification before detaching from a Contacted or Engaged parent`,
    );
  }
  if (unit.truckLine !== 'first') {
    return NO_CHARGE;
  }
  return chargeForMarkers(markers, unit.capability.cpa);
}

export function truckAttachmentBreakOffCp(
  state: Readonly<CNAState>,
  unit: Readonly<CNAUnitState>,
  parent: Readonly<CNAUnitState>,
): number {
  const markers = pendingParentMarkers(state, unit, parent);
  if (markers.length === 0) {
    return 0;
  }
  if (unit.truckLine === undefined) {
    throw new MissingCanonicalDataError(
      'truck-line-classification',
      'cna.8.64',
      `unit ${unit.id} needs First/Second/Third Line classification before attaching to a Contacted or Engaged parent`,
    );
  }
  return 0;
}

export function markTruckDetachmentPaid(
  state: Readonly<CNAState>,
  unitId: string,
  parentUnitId: string,
): BreakOffTransition {
  const unit = state.units[unitId];
  const parent = state.units[parentUnitId];
  if (!unit || !parent) {
    throw new StateInvariantError('truck break-off payment references an unknown unit or parent');
  }
  const markers = pendingParentMarkers(state, unit, parent);
  let updated = state as CNAState;
  for (const marker of markers) {
    const current = updated.units[unitId] as CNAUnitState;
    const existing = current.breakOffMarkers ?? [];
    const markersForUnit = existing.some(candidate => candidate.id === marker.id)
      ? existing.map(candidate => candidate.id === marker.id ? { ...candidate, paid: true } : candidate)
      : [...existing, { ...marker, paid: true }];
    updated = setUnitMarkers(updated, unitId, markersForUnit);
  }
  return clearBrokenOffGroups(updated);
}
