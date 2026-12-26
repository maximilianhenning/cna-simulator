import type { SourceReference } from './campaign.js';

export interface CapabilityState {
  cpa: number;
  expendedCp: number;
  cohesionLevel: number;
}

export interface CapabilityExpenditure {
  state: CapabilityState;
  disorganizationPointsEarned: number;
}

export interface CohesionUnit {
  id: string;
  stackingPoints: number;
  cohesionLevel: number;
}

export interface BattleCohesion {
  cohesionLevel: number;
  largestStackingPoints: number;
  contributingUnitIds: readonly string[];
}

export type CohesionAction = 'move' | 'attack' | 'defend' | 'refuel' | 'consume-stores' | 'consume-water';
export type CohesionSurrenderContext = 'assaulted' | 'enemy-adjacent';

export const CAPABILITY_SOURCES = {
  cpa: { sourceId: 'S1', pdfPage: 12, reference: '6.11-6.17' },
  cohesion: { sourceId: 'S1', pdfPage: 13, reference: '6.21-6.29' },
  losses: { sourceId: 'S1', pdfPage: 25, reference: '15.87-15.88' },
  surrenderClarification: { sourceId: 'S4', pdfPage: 2, reference: '15.88' },
} as const satisfies Record<string, SourceReference>;

export const CAPABILITY_RULE_IDS = {
  gunCpa: 'cna.6.11',
  parentCpa: 'cna.6.15',
  stageReset: 'cna.6.16',
  expenditure: 'cna.6.21',
  disorganization: 'cna.6.22',
  reorganization: 'cna.6.23',
  idleReorganization: 'cna.6.24.1',
  victoryReorganization: 'cna.6.24.2',
  disabled: 'cna.6.26',
  largestUnit: 'cna.6.27',
  lossDisorganization: 'cna.15.87',
  assaultSurrender: 'cna.15.88',
} as const;

export const MAX_COHESION_LEVEL = 10;
export const IDLE_STAGE_REORGANIZATION_POINTS = 5;
export const CLOSE_ASSAULT_VICTORY_REORGANIZATION_POINTS = 3;
export const CLOSE_ASSAULT_HEAVY_LOSS_DISORGANIZATION_POINTS = 3;
export const ASSAULT_SURRENDER_COHESION_LEVEL = -17;
export const ADJACENT_SURRENDER_COHESION_LEVEL = -26;
export const DISABLED_COHESION_LEVEL = -26;

export const COHESION_PROJECT_RULINGS = {
  'SI-008': {
    rule: 'cna.6.27',
    resolution: 'User-directed project ruling: exact-half averages of tied largest units round away from zero; all other averages round to the nearest integer. This is not official errata.',
    source: CAPABILITY_SOURCES.cohesion,
  },
  'SI-015': {
    rule: 'cna.6.21',
    resolution: 'Independent project decision: fractional CP expenditure is tracked exactly at half-CP granularity with no per-entry rounding, and DP on excess use ceiling per commenced CP (cumulative DP = ceil(total excess over CPA)); integer inputs behave exactly as before. See docs/source-issues.md SI-015. This is not official errata.',
    source: CAPABILITY_SOURCES.cohesion,
  },
} as const;

export function effectiveCpa(listedCpa: number, gunUnit: boolean, purpose: 'movement' | 'other'): number {
  assertNonNegativeInteger(listedCpa, 'listed CPA');
  if (typeof gunUnit !== 'boolean') {
    throw new TypeError('gunUnit must be boolean');
  }
  if (purpose !== 'movement' && purpose !== 'other') {
    throw new RangeError(`CPA purpose must be movement or other; received ${purpose}`);
  }
  return listedCpa === 0 && gunUnit && purpose === 'other' ? 10 : listedCpa;
}

export function parentFormationCpa(unitCpas: readonly number[]): number {
  if (unitCpas.length === 0) {
    throw new RangeError('A parent formation requires at least one unit CPA');
  }
  for (const cpa of unitCpas) {
    assertNonNegativeInteger(cpa, 'unit CPA');
  }
  return Math.min(...unitCpas);
}

export function capabilityPointsRemaining(state: CapabilityState): number {
  assertCapabilityState(state);
  return Math.max(state.cpa - state.expendedCp, 0);
}

export function expendCapabilityPoints(state: CapabilityState, additionalCp: number): CapabilityExpenditure {
  assertCapabilityState(state);
  assertHalfGranularNonNegative(additionalCp, 'additional CP');
  const expendedCp = state.expendedCp + additionalCp;
  assertHalfGranularNonNegative(expendedCp, 'total expended CP');
  const previousExcess = Math.max(state.expendedCp - state.cpa, 0);
  const newExcess = Math.max(expendedCp - state.cpa, 0);
  // SI-015: one DP per commenced CP over CPA (ceiling of the cumulative
  // excess); identical to the previous integer subtraction for integer inputs.
  const disorganizationPointsEarned = Math.ceil(newExcess) - Math.ceil(previousExcess);
  return {
    state: {
      cpa: state.cpa,
      expendedCp,
      cohesionLevel: state.cohesionLevel - disorganizationPointsEarned,
    },
    disorganizationPointsEarned,
  };
}

export function resetCapabilityForOperationStage(state: CapabilityState): CapabilityState {
  assertCapabilityState(state);
  return { ...state, expendedCp: 0 };
}

export function addDisorganizationPoints(cohesionLevel: number, points: number): number {
  assertCohesionLevel(cohesionLevel);
  assertNonNegativeInteger(points, 'disorganization points');
  const result = cohesionLevel - points;
  if (!Number.isSafeInteger(result)) {
    throw new RangeError('Cohesion level must remain a safe integer');
  }
  return result;
}

export function addReorganizationPoints(cohesionLevel: number, points: number): number {
  assertCohesionLevel(cohesionLevel);
  assertNonNegativeInteger(points, 'reorganization points');
  return Math.min(MAX_COHESION_LEVEL, cohesionLevel + points);
}

export function applyIdleStageReorganization(
  cohesionLevel: number,
  expendedCp: number,
  trainingOrConductingTraining: boolean,
): number {
  assertCohesionLevel(cohesionLevel);
  assertHalfGranularNonNegative(expendedCp, 'expended CP');
  if (typeof trainingOrConductingTraining !== 'boolean') {
    throw new TypeError('trainingOrConductingTraining must be boolean');
  }
  if (expendedCp !== 0 || trainingOrConductingTraining || cohesionLevel >= 0) {
    return cohesionLevel;
  }
  return Math.min(0, cohesionLevel + IDLE_STAGE_REORGANIZATION_POINTS);
}

export function applyCloseAssaultVictoryReorganization(
  cohesionLevel: number,
  defenderVacatedDirectlyFromCloseAssault: boolean,
): number {
  assertCohesionLevel(cohesionLevel);
  if (typeof defenderVacatedDirectlyFromCloseAssault !== 'boolean') {
    throw new TypeError('defenderVacatedDirectlyFromCloseAssault must be boolean');
  }
  if (!defenderVacatedDirectlyFromCloseAssault) {
    return cohesionLevel;
  }
  return addReorganizationPoints(cohesionLevel, CLOSE_ASSAULT_VICTORY_REORGANIZATION_POINTS);
}

export function closeAssaultLossDisorganization(losses: number, committedToePoints: number): number {
  assertNonNegativeInteger(losses, 'losses');
  assertNonNegativeInteger(committedToePoints, 'committed TOE points');
  if (committedToePoints === 0) {
    throw new RangeError('Committed TOE points must be greater than zero');
  }
  return BigInt(losses) * 10n >= BigInt(committedToePoints) * 3n
    ? CLOSE_ASSAULT_HEAVY_LOSS_DISORGANIZATION_POINTS
    : 0;
}

export function battleCohesion(units: readonly CohesionUnit[]): BattleCohesion {
  if (units.length === 0) {
    throw new RangeError('Close assault requires at least one unit for cohesion');
  }
  const ids = new Set<string>();
  for (const unit of units) {
    if (typeof unit.id !== 'string' || unit.id.length === 0 || ids.has(unit.id)) {
      throw new RangeError(`Unit IDs must be non-empty and unique; received ${unit.id}`);
    }
    ids.add(unit.id);
    if (!Number.isFinite(unit.stackingPoints) || unit.stackingPoints < 0) {
      throw new RangeError(`Unit ${unit.id} stacking points must be non-negative and finite`);
    }
    assertCohesionLevel(unit.cohesionLevel);
  }
  const largestStackingPoints = Math.max(...units.map(unit => unit.stackingPoints));
  const largest = units.filter(unit => unit.stackingPoints === largestStackingPoints);
  if (largest.length === 1) {
    return {
      cohesionLevel: (largest[0] as CohesionUnit).cohesionLevel,
      largestStackingPoints,
      contributingUnitIds: [(largest[0] as CohesionUnit).id],
    };
  }
  const sum = largest.reduce((total, unit) => total + unit.cohesionLevel, 0);
  if (!Number.isSafeInteger(sum)) {
    throw new RangeError('Cohesion sum must remain a safe integer');
  }
  const count = largest.length;
  const magnitude = Math.abs(sum);
  const quotient = Math.floor(magnitude / count);
  const remainder = magnitude % count;
  const roundedMagnitude = remainder * 2 >= count ? quotient + 1 : quotient;
  const cohesionLevel = roundedMagnitude === 0 ? 0 : sum < 0 ? -roundedMagnitude : roundedMagnitude;
  return {
    cohesionLevel,
    largestStackingPoints,
    contributingUnitIds: largest.map(unit => unit.id),
  };
}

export function cohesionActionAllowed(cohesionLevel: number, action: CohesionAction): boolean {
  assertCohesionLevel(cohesionLevel);
  if (!['move', 'attack', 'defend', 'refuel', 'consume-stores', 'consume-water'].includes(action)) {
    throw new RangeError(`Invalid cohesion action ${action}`);
  }
  if (action === 'refuel' || action === 'consume-stores' || action === 'consume-water') {
    return true;
  }
  return cohesionLevel > DISABLED_COHESION_LEVEL;
}

export function cohesionCausesAutomaticSurrender(
  cohesionLevel: number,
  context: CohesionSurrenderContext,
): boolean {
  assertCohesionLevel(cohesionLevel);
  if (context === 'assaulted') {
    return cohesionLevel <= ASSAULT_SURRENDER_COHESION_LEVEL;
  }
  if (context === 'enemy-adjacent') {
    return cohesionLevel <= ADJACENT_SURRENDER_COHESION_LEVEL;
  }
  throw new RangeError(`Invalid surrender context ${context}`);
}

function assertCapabilityState(state: CapabilityState): void {
  assertNonNegativeInteger(state.cpa, 'CPA');
  assertHalfGranularNonNegative(state.expendedCp, 'expended CP');
  assertCohesionLevel(state.cohesionLevel);
}

/**
 * SI-015: CP amounts may carry half-CP fractions (TEC ½ CP costs, track
 * halving). Anything finer fails loudly rather than rounding.
 */
function assertHalfGranularNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || !Number.isSafeInteger(value * 2)) {
    throw new RangeError(`${label} must be a non-negative half-CP-granular number; received ${value}`);
  }
}

function assertCohesionLevel(value: number): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Cohesion level must be a safe integer; received ${value}`);
  }
}

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer; received ${value}`);
  }
}
