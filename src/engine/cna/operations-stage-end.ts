import { StateInvariantError } from '../types.js';
import type { CNAState, CNAUnitState } from './state.js';
import { breakingOffKeys } from './breaking-off.js';

/**
 * S1 Case 15.81 (PDF 24, under Section 15.8 Determining Casualties):
 * "Engaged markers are removed at the end of the Operations Stage."
 * S1 Case 8.61 (PDF 15) cross-refers to Case 15.81 from the Breaking Off
 * sequence. Both pages were visually verified before encoding the timing:
 * the expiry fires when the Operations Stage is left, i.e. at the stage
 * boundary in `CnaModule.applyStageBoundary`, where the incoming state still
 * carries the leaving stage's cursor.
 */
export const OPERATIONS_STAGE_END_RULE_IDS = {
  section: 'cna.15.8',
  engagedMarkerExpiry: 'cna.15.81',
} as const;

export const OPERATIONS_STAGE_END_SOURCES = [
  { sourceId: 'S1', pdfPage: 24, reference: '15.81 Engaged markers are removed at the end of the Operations Stage' },
  { sourceId: 'S1', pdfPage: 15, reference: '8.61 Breaking Off cross-reference: see also Case 15.81' },
] as const;

export interface ExpiredBreakOffMarker {
  unitId: string;
  markerId: string;
  hexId: string;
  enemyUnitId: string;
}

export interface OperationsStageEndExpiry {
  state: CNAState;
  /**
   * Engaged markers removed by S1 15.81, sorted by (unitId, markerId) so the
   * result and any derived event payload are deterministic.
   */
  expired: readonly ExpiredBreakOffMarker[];
  /**
   * Contact markers removed with the stage teardown. Contact markers are
   * Movement Segment-scoped (S1 8.62; `prepareKeys` already drops them on
   * every segment/stage key change), so the Operations Stage end removes them
   * as well instead of leaving stale-keyed markers in the serialized state.
   */
  clearedContact: readonly ExpiredBreakOffMarker[];
  /** Operations Stage key of the leaving stage (`turn:stageInstanceId`). */
  operationStageKey: string;
}

function byUnitThenMarker(a: ExpiredBreakOffMarker, b: ExpiredBreakOffMarker): number {
  if (a.unitId !== b.unitId) {
    return a.unitId < b.unitId ? -1 : 1;
  }
  if (a.markerId !== b.markerId) {
    return a.markerId < b.markerId ? -1 : 1;
  }
  return 0;
}

/**
 * S1 15.81 transition: remove every Engaged marker (and the segment-scoped
 * Contact markers, see above) belonging to the Operations Stage the cursor
 * is leaving, and reset the break-off keys to null while preserving
 * `nextMarkerId`. Pure and serializable; the caller emits the
 * `engaged-markers.expired` event. A marker keyed to a different Operations
 * Stage fails loudly instead of being silently expired.
 */
export function expireEngagedMarkersAtOperationStageEnd(
  state: Readonly<CNAState>,
): OperationsStageEndExpiry {
  const operationStageKey = breakingOffKeys(state).operationStageKey;
  const expired: ExpiredBreakOffMarker[] = [];
  const clearedContact: ExpiredBreakOffMarker[] = [];
  let markerCount = 0;
  let units: Record<string, CNAUnitState> | null = null;
  for (const [unitId, unit] of Object.entries(state.units)) {
    const markers = unit.breakOffMarkers ?? [];
    if (markers.length === 0) {
      continue;
    }
    for (const marker of markers) {
      if (marker.operationStageKey !== operationStageKey) {
        throw new StateInvariantError(
          `Engaged marker ${marker.id} is keyed to Operations Stage '${marker.operationStageKey}', ` +
            `not the leaving stage '${operationStageKey}'`,
        );
      }
      const record: ExpiredBreakOffMarker = {
        unitId,
        markerId: marker.id,
        hexId: marker.hexId,
        enemyUnitId: marker.enemyUnitId,
      };
      if (marker.status === 'engaged') {
        expired.push(record);
      } else {
        clearedContact.push(record);
      }
    }
    markerCount += markers.length;
    units = units ?? { ...state.units };
    units[unitId] = { ...unit, breakOffMarkers: [] };
  }
  expired.sort(byUnitThenMarker);
  clearedContact.sort(byUnitThenMarker);
  if (markerCount === 0 && state.breakingOff === undefined) {
    return { state: state as CNAState, expired, clearedContact, operationStageKey };
  }
  const current = state.breakingOff ?? { segmentKey: null, operationStageKey: null, nextMarkerId: 0 };
  return {
    state: {
      ...state,
      units: units ?? state.units,
      breakingOff: { segmentKey: null, operationStageKey: null, nextMarkerId: current.nextMarkerId },
    },
    expired,
    clearedContact,
    operationStageKey,
  };
}
