import type { OperationsStage, Side } from '../engine/types.js';

export const CNA_SCENARIO_ID = 'cna-1979-overall-campaign';
export const CNA_RULES_VERSION = 'spi-1979+errata-1979-09';

export type SourceId = 'S1' | 'S2' | 'S4' | `S6.${number}`;

export interface SourceReference {
  sourceId: SourceId;
  pdfPage: number;
  reference: string;
}

export interface CampaignPosition {
  turn: number;
  operationStage: OperationsStage;
}

export interface VictoryLocation {
  id: string;
  name: string;
  hexes: readonly string[];
  axisPoints: number;
  commonwealthPoints: number;
  pointSource: SourceReference;
  locationSource: SourceReference;
  conflictingHexes: readonly string[];
  conflictSource: SourceReference | null;
  resolution?: string;
}

export const CAMPAIGN_START: CampaignPosition = { turn: 1, operationStage: 1 };
export const CAMPAIGN_END: CampaignPosition = { turn: 111, operationStage: 3 };

export const CAMPAIGN_RULES = {
  initialSetupCase: '60.0',
  games: ['land', 'air', 'logistics'],
  abstractSupply: false,
  abstractAir: false,
  axisImmediateVictorySupplyMp: 90,
  axisSupplyCollapse: { turn: 35, operationStage: 1, maximumSupplyMp: 60 },
  source: { sourceId: 'S1', pdfPage: 88, reference: '64.2-64.6,64.71-64.72' },
} as const;

export const ALEXANDRIA_HEXES = ['E3613', 'E3714'] as const;
export const CAIRO_HEXES = ['E1730', 'E1829', 'E1830', 'E1930', 'E1931'] as const;

const pointSource = (reference: string): SourceReference => ({ sourceId: 'S1', pdfPage: 88, reference });
const locationSource = (reference = 'Summary of Important Locations'): SourceReference => ({
  sourceId: 'S1',
  pdfPage: 73,
  reference,
});

export const VICTORY_LOCATIONS: readonly VictoryLocation[] = [
  { id: 'mersa-matruh', name: 'Mersa Matruh', hexes: ['D3714'], axisPoints: 100, commonwealthPoints: 10, pointSource: pointSource('64.73'), locationSource: locationSource(), conflictingHexes: [], conflictSource: null },
  { id: 'sidi-barrani', name: 'Sidi Barrani', hexes: ['C4131'], axisPoints: 50, commonwealthPoints: 10, pointSource: pointSource('64.73'), locationSource: locationSource(), conflictingHexes: [], conflictSource: null },
  { id: 'siwa', name: 'Siwa', hexes: ['C0127'], axisPoints: 20, commonwealthPoints: 10, pointSource: pointSource('64.73'), locationSource: locationSource(), conflictingHexes: [], conflictSource: null },
  { id: 'jalo', name: 'Jalo', hexes: ['B0513'], axisPoints: 10, commonwealthPoints: 20, pointSource: pointSource('64.73'), locationSource: locationSource(), conflictingHexes: [], conflictSource: null },
  { id: 'giarabub', name: 'Giarabub', hexes: ['C1014'], axisPoints: 15, commonwealthPoints: 10, pointSource: pointSource('64.73'), locationSource: locationSource(), conflictingHexes: [], conflictSource: null },
  { id: 'bardia', name: 'Bardia', hexes: ['C4321'], axisPoints: 100, commonwealthPoints: 50, pointSource: pointSource('64.73'), locationSource: locationSource(), conflictingHexes: [], conflictSource: null },
  { id: 'sollum', name: 'Sollum', hexes: ['C4021'], axisPoints: 25, commonwealthPoints: 10, pointSource: pointSource('64.73'), locationSource: locationSource(), conflictingHexes: [], conflictSource: null },
  { id: 'tobruk', name: 'Tobruk', hexes: ['C4807'], axisPoints: 200, commonwealthPoints: 100, pointSource: pointSource('64.73'), locationSource: locationSource(), conflictingHexes: [], conflictSource: null },
  { id: 'derna', name: 'Derna', hexes: ['B5925'], axisPoints: 25, commonwealthPoints: 50, pointSource: pointSource('64.73'), locationSource: locationSource(), conflictingHexes: [], conflictSource: null },
  {
    id: 'benghazi',
    name: 'Benghazi',
    hexes: ['A4827'],
    axisPoints: 75,
    commonwealthPoints: 100,
    pointSource: pointSource('64.73'),
    locationSource: locationSource(),
    conflictingHexes: ['B4827'],
    conflictSource: { sourceId: 'S1', pdfPage: 78, reference: '60.31' },
    resolution: 'user-directed project ruling 2026-12-24: use A4827; B4827 is retained as a conflicting misprint, not official errata',
  },
];

export const SECTION_60_CAMPAIGN_MODIFIERS = {
  firstTurnInitiative: 'axis',
  initialMaltaAvailabilityLevel: 'I',
  initialConvoyLanes: [2, 3, 6],
  tobrukInitialEfficiency: 7,
  railwayTerminus: 'D3714',
  source: { sourceId: 'S1', pdfPage: 79, reference: '60.6-60.7' },
  convoySource: { sourceId: 'S1', pdfPage: 78, reference: '60.36-60.37' },
} as const;

export type VictoryLevel = 'draw' | 'marginal-victory' | 'decisive-victory' | 'smashing-victory';

export interface VictoryRatioResult {
  winner: Side | 'draw';
  level: VictoryLevel;
  ratio: number | null;
}

export function evaluateVictoryRatio(axisPoints: number, commonwealthPoints: number): VictoryRatioResult {
  assertNonNegativeFinite(axisPoints, 'axisPoints');
  assertNonNegativeFinite(commonwealthPoints, 'commonwealthPoints');
  if (axisPoints === commonwealthPoints) {
    return { winner: 'draw', level: 'draw', ratio: 1 };
  }
  const winner: Side = axisPoints > commonwealthPoints ? 'axis' : 'commonwealth';
  const most = Math.max(axisPoints, commonwealthPoints);
  const least = Math.min(axisPoints, commonwealthPoints);
  const ratio = least === 0 ? null : most / least;
  const level: VictoryLevel = ratio === null || ratio > 2.5
    ? 'smashing-victory'
    : ratio > 1.5
      ? 'decisive-victory'
      : 'marginal-victory';
  return { winner, level, ratio };
}

export function scoreEligibleGeographicalOccupations(
  axisOccupied: readonly string[],
  commonwealthOccupied: readonly string[],
): Record<Side, number> {
  const axis = new Set(axisOccupied);
  const commonwealth = new Set(commonwealthOccupied);
  if (axis.size !== axisOccupied.length || commonwealth.size !== commonwealthOccupied.length) {
    throw new TypeError('occupation location IDs must be unique per side');
  }
  const known = new Set(VICTORY_LOCATIONS.map(location => location.id));
  for (const id of [...axis, ...commonwealth]) {
    if (!known.has(id)) {
      throw new TypeError(`unknown victory location ${id}`);
    }
    if (axis.has(id) && commonwealth.has(id)) {
      throw new TypeError(`location ${id} cannot be occupied by both sides`);
    }
  }
  const points: Record<Side, number> = { axis: 0, commonwealth: 0 };
  for (const location of VICTORY_LOCATIONS) {
    if (axis.has(location.id)) {
      points.axis += location.axisPoints;
    }
    if (commonwealth.has(location.id)) {
      points.commonwealth += location.commonwealthPoints;
    }
  }
  return points;
}

export function calculateUnusedReplacementPoints(allotted: number, used: number): number {
  assertNonNegativeInteger(allotted, 'allotted');
  assertNonNegativeInteger(used, 'used');
  if (used > allotted) {
    throw new RangeError('used replacement points cannot exceed allotted points');
  }
  return allotted - used;
}

export function calculateWithdrawalPoints(weeksWithdrawn: number): number {
  assertNonNegativeInteger(weeksWithdrawn, 'weeksWithdrawn');
  return Math.min(3, weeksWithdrawn * 0.5);
}

export const WITHDRAWAL_RETURN_PENALTY = 2;

export function findCampaignDataIssues(): string[] {
  const issues: string[] = [];
  for (const location of VICTORY_LOCATIONS) {
    if (location.conflictingHexes.length > 0 && location.resolution === undefined) {
      issues.push(
        `${location.id}: ${location.locationSource.reference} PDF ${location.locationSource.pdfPage} prints ${location.hexes.join('/')}, ` +
        `but ${location.conflictSource?.reference ?? 'another source'} PDF ${location.conflictSource?.pdfPage ?? '?'} prints ${location.conflictingHexes.join('/')}`,
      );
    }
  }
  return issues;
}

function assertNonNegativeFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be non-negative and finite; received ${value}`);
  }
}

function assertNonNegativeInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative safe integer; received ${value}`);
  }
}
