import type { SourceReference } from '../../scenario/campaign.js';
import { getTerrainRow } from '../../scenario/terrain.js';
import { StateInvariantError } from '../types.js';
import type { Side } from '../types.js';
import { getHex } from './map.js';
import type { CNAMapState, CNAHexState } from './map.js';
import { effectiveHexId } from './state.js';
import type { CNAState, CNAUnitState } from './state.js';

/**
 * S1 case 9.33 ROAD/TRACK STACKING LIMIT (S1 PDF 17, visually verified
 * 2026-12-27). Transcription: "A motorized unit (tank, truck, artillery,
 * motorcycle, etc.) using a Road or Track to facilitate movement may not
 * exceed the five point Road or Track Stacking Limit by moving through a
 * Friendly unit or units on that Track or Road. If a unit using a Road or
 * Track would create such a situation it must 'move around' the non-moving
 * units, entering that hex without the Road or Track benefit. ... A unit
 * ending its movement in a hex that it entered along a Road or Track counts
 * against the Road/Track Stacking limit for any other motorized unit(s)
 * using that Road/Track. For this rule, Trucks in Convoy are treated
 * separately. See Case 9.29."
 *
 * The five-point limit value is transcribed from the 8.37 Terrain Effects
 * Chart Road/Track rows, stacking-limit column, printed footnote 7
 * (S1 PDF 70; see src/scenario/terrain.ts rows 'road'/'track',
 * stackingLimit: 5, printedFootnoteIds [6,7]/[7,8]).
 *
 * Case 9.29 (S1 PDF 17, same page, visually verified 2026-12-27): trucks
 * attached in the first line to a combat unit do NOT count against the
 * Road/Track Stacking Limit; Trucks in Convoy DO count against it (but no
 * other stacking limit). The engine represents attached trucks with
 * attachedToUnitId !== null, so excluding attached units here implements
 * the first half of 9.29 and counting every other same-side unit (convoys
 * included) implements the second half.
 *
 * Project reading (recorded in docs/mechanics-progress.md): the engine has
 * no "move around / enter without the Road or Track benefit" entry mode for
 * road hexes (every entry into a road/track-surface hex uses the road/track
 * benefit, see movement-cost.ts), and no off-road-marker state. Therefore
 * every friendly parent unit present in a Road/Track hex counts against
 * the limit — a conservative over-restriction that never under-counts. A
 * move-around action with off-road markers is a documented follow-up gap.
 */

export const ROAD_SPACE_RULE_ID = 'cna.9.33';

export const ROAD_SPACE_SOURCES: readonly SourceReference[] = [
  { sourceId: 'S1', pdfPage: 17, reference: '9.33 Road/Track Stacking Limit: five-point limit for motorized units using a Road or Track' },
  { sourceId: 'S1', pdfPage: 17, reference: '9.29 Trucks in Convoy count against the Road/Track Stacking Limit; first-line attached trucks do not' },
  { sourceId: 'S1', pdfPage: 70, reference: '8.37 Terrain Effects Chart, Road/Track rows stacking-limit column, printed footnote 7 (value 5)' },
];

/** Road/Track surfaces are the 'road' and 'track' terrain rows (8.37 chart). */
export function isRoadSpaceSurface(surface: string | null): boolean {
  return surface === 'road' || surface === 'track';
}

/**
 * 9.33: Road/Track Stacking Limit from the surface terrain row (8.37 chart
 * footnote 7 = 5). Surfaces whose stacking limit is not numeric (e.g.
 * 'railroad'/'village-bir-oasis' rows carry 'same-as-terrain') fail loudly.
 */
export function roadSpaceLimitAt(hex: Readonly<CNAHexState>): number {
  if (hex.surface === null) {
    throw new StateInvariantError(`hex ${hex.hexId} has no surface terrain row for a Road/Track Stacking Limit (9.33)`);
  }
  const limit = getTerrainRow(hex.surface).stackingLimit;
  if (typeof limit !== 'number') {
    throw new StateInvariantError(
      `hex ${hex.hexId} surface '${hex.surface}' has no numeric Road/Track Stacking Limit (9.33/8.37 footnote 7)`,
    );
  }
  return limit;
}

/**
 * Friendly (same-side) stacking points already on the given hex, counting
 * only parent units (attachedToUnitId === null — 9.29 first-line attached
 * trucks are represented as attached and do not count) that are neither
 * destroyed nor surrendered, and whose effective hex (attachment chain,
 * state.ts effectiveHexId) is this hex. Truck Convoys are ordinary units
 * here and therefore DO count (9.29). This mirrors zoc.ts stackingPointsAt
 * but restricted to one side, because 9.33 limits only movement "through a
 * Friendly unit or units on that Track or Road".
 */
export function roadSpaceStackingAt(state: Readonly<CNAState>, hexId: string, side: Side): number {
  let total = 0;
  for (const unit of Object.values(state.units)) {
    if (unit.side !== side) {
      continue;
    }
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

export interface RoadSpaceEntryEvaluation {
  /** True only when 9.33 applies: a motorized unit entering a Road/Track-surface hex. */
  applies: boolean;
  toHexId: string;
  surface: string | null;
  /** Friendly stacking points already on the destination Road/Track hex. */
  usedStackingPoints: number;
  /** The Road/Track Stacking Limit (8.37 footnote 7) when it applies, else null. */
  limit: number | null;
  legal: boolean;
  reason?: string;
}

/**
 * 9.33 check for one unit entering one hex. Non-motorized units and
 * non-Road/Track destinations are not restricted (applies: false). For a
 * motorized unit entering a Road/Track hex the entry is legal exactly when
 * friendly SP already there + the moving unit's SP do not exceed the
 * five-point limit ("may not exceed"). A unit already ending its movement
 * in the hex is counted by roadSpaceStackingAt, per the 9.33 second
 * paragraph.
 */
export function evaluateRoadSpaceForEntry(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  unit: Readonly<CNAUnitState>,
  toHexId: string,
): RoadSpaceEntryEvaluation {
  const toHex = getHex(map, toHexId);
  if (!unit.motorized || !isRoadSpaceSurface(toHex.surface)) {
    return { applies: false, toHexId, surface: toHex.surface, usedStackingPoints: 0, limit: null, legal: true };
  }
  const limit = roadSpaceLimitAt(toHex);
  const used = roadSpaceStackingAt(state, toHexId, unit.side);
  const legal = used + unit.stackingPoints <= limit;
  const evaluation: RoadSpaceEntryEvaluation = {
    applies: true,
    toHexId,
    surface: toHex.surface,
    usedStackingPoints: used,
    limit,
    legal,
  };
  if (!legal) {
    evaluation.reason =
      `9.33 Road/Track Stacking Limit exceeded at destination ${toHexId}: ` +
      `${used} friendly SP on the ${toHex.surface} + ${unit.stackingPoints} SP of ${unit.id} > ${limit}`;
  }
  return evaluation;
}
