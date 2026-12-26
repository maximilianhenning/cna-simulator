import type { CpCost, CpCostRow } from '../../scenario/cp-costs.js';
import {
  applyAirdropCpConsideration,
  getCpCostRow,
  reacquireDefendingCp,
} from '../../scenario/cp-costs.js';
import {
  applyIdleStageReorganization,
  battleCohesion,
  expendCapabilityPoints,
  resetCapabilityForOperationStage,
} from '../../scenario/cohesion.js';
import { MOTORIZATION_RULE } from '../../scenario/capability-rules.js';
import type { CNAState, CNAUnitState } from './state.js';

/**
 * Capability-point economy (S1 section 6) as engine state transitions.
 *
 * CP granularity (SI-015, docs/source-issues.md): section 6 chart rows
 * resolve to integers (fixed rows, ceiling-rounded cpa-fraction rows), while
 * TEC movement surcharges may carry half-CP fractions (8.37 ½ CP costs, track
 * halving). All CP amounts are therefore tracked exactly at half-CP
 * granularity with integer arithmetic — no floats, no per-entry rounding —
 * and anything finer fails loudly. DP on excess use ceiling per commenced CP.
 *
 * Spending beyond CPA is legal and earns Disorganization Points (S1 6.21);
 * these functions therefore never reject a purchase for affordability.
 */

export interface CpResolutionContext {
  /** Effective CPA of the paying unit for CPA-based rows. */
  cpa: number;
  /** TEC surcharge for plus-tec rows; section 8.37 evaluation arrives with M3. */
  tecAdditionalCp?: number;
  /** Selected option index for choice rows (e.g. commando amphibious landing). */
  choiceIndex?: number;
}

export interface CpExpenditureResult {
  unit: CNAUnitState;
  row: CpCostRow;
  cpExpended: number;
  disorganizationPointsEarned: number;
}

export interface OperationStageRolloverResult {
  state: CNAState;
  rollovers: readonly UnitRollover[];
}

export interface UnitRollover {
  unitId: string;
  idleReorganizationPoints: number;
  expendedCpBefore: number;
}

export interface CohesionNode {
  id: string;
  stackingPoints: number;
  cohesionLevel: number;
  children?: readonly CohesionNode[];
}

const OPERATIONS_STAGE_IDS = new Set([
  'first-operations-stage',
  'second-operations-stage',
  'third-operations-stage',
]);

export function resolveCpCost(cost: CpCost, context: CpResolutionContext): number {
  assertNonNegativeInteger(context.cpa, 'CPA');
  const tecAdditionalCp = context.tecAdditionalCp ?? 0;
  assertHalfGranularNonNegative(tecAdditionalCp, 'TEC additional CP');
  switch (cost.kind) {
    case 'fixed':
      return cost.cp;
    case 'plus-tec': {
      const baseCp = cost.baseCp === 'CPA' ? context.cpa : cost.baseCp;
      const total = baseCp + tecAdditionalCp;
      assertHalfGranularNonNegative(total, 'resolved CP cost');
      return total;
    }
    case 'cpa-fraction': {
      // Exact integer ceiling of numerator * cpa / denominator (SI-008 pattern).
      const product = cost.numerator * context.cpa;
      if (!Number.isSafeInteger(product)) {
        throw new RangeError('CPA fraction product must remain a safe integer');
      }
      return Math.floor((product + cost.denominator - 1) / cost.denominator);
    }
    case 'choice': {
      if (context.choiceIndex === undefined) {
        throw new RangeError('choice CP cost requires an explicit choiceIndex selection');
      }
      const option = cost.options[context.choiceIndex];
      if (!option) {
        throw new RangeError(`choiceIndex ${context.choiceIndex} is out of range`);
      }
      return resolveCpCost(option, context);
    }
  }
}

export function expendCpForRow(
  units: Readonly<Record<string, CNAUnitState>>,
  unitId: string,
  rowId: string,
  context: Omit<CpResolutionContext, 'cpa'> & { cpa?: number },
): { units: Record<string, CNAUnitState>; result: CpExpenditureResult } {
  const unit = units[unitId];
  if (!unit) {
    throw new RangeError(`unknown unit '${unitId}'`);
  }
  const row = getCpCostRow(rowId);
  const cpa = context.cpa ?? unit.capability.cpa;
  const cpExpended = resolveCpCost(row.cost, { ...context, cpa });
  const expenditure = expendCapabilityPoints(unit.capability, cpExpended);
  const updatedUnit: CNAUnitState = { ...unit, capability: expenditure.state };
  return {
    units: { ...units, [unitId]: updatedUnit },
    result: {
      unit: updatedUnit,
      row,
      cpExpended,
      disorganizationPointsEarned: expenditure.disorganizationPointsEarned,
    },
  };
}

/**
 * Multi-payer expenditure for rows whose payer is 'parent-and-acting-unit-each'
 * (S1 19.41-19.44, 19.68): every listed payer resolves the row against its own
 * CPA and expends independently, earning its own Disorganization Points.
 */
export function expendCpForRowEach(
  units: Readonly<Record<string, CNAUnitState>>,
  payerIds: readonly string[],
  rowId: string,
): { units: Record<string, CNAUnitState>; results: readonly CpExpenditureResult[] } {
  if (payerIds.length === 0) {
    throw new RangeError('at least one payer is required');
  }
  if (new Set(payerIds).size !== payerIds.length) {
    throw new RangeError('payer unit IDs must be unique');
  }
  let updated = { ...units };
  const results: CpExpenditureResult[] = [];
  for (const payerId of payerIds) {
    const expenditure = expendCpForRow(updated, payerId, rowId, {});
    updated = expenditure.units;
    results.push(expenditure.result);
  }
  return { units: updated, results };
}

/**
 * S1 6.16 + 6.24.1 Operations Stage entry rollover: units that expended no CP
 * during the just-completed Operations Stage earn idle reorganization points
 * (capped at cohesion 0, training excepted), then all expended CP reset.
 * Runs on entry to each Operations Stage. The very first entry (Game-Turn 1,
 * first Operations Stage) evaluates no idle reorganization because no
 * Operations Stage has elapsed yet; the CP reset is a harmless no-op there.
 */
export function applyOperationStageEntryRollover(
  state: Readonly<CNAState>,
  enteringStageId: string,
): OperationStageRolloverResult {
  if (!OPERATIONS_STAGE_IDS.has(enteringStageId)) {
    return { state, rollovers: [] };
  }
  const evaluateIdleReorganization = !(state.turn === 1 && enteringStageId === 'first-operations-stage');
  const rollovers: UnitRollover[] = [];
  const units: Record<string, CNAUnitState> = {};
  for (const [unitId, unit] of Object.entries(state.units)) {
    const expendedCpBefore = unit.capability.expendedCp;
    let capability = unit.capability;
    let idleReorganizationPoints = 0;
    if (evaluateIdleReorganization) {
      const reorganized = applyIdleStageReorganization(
        capability.cohesionLevel,
        capability.expendedCp,
        unit.conductingTraining,
      );
      idleReorganizationPoints = reorganized - capability.cohesionLevel;
      capability = { ...capability, cohesionLevel: reorganized };
    }
    capability = resetCapabilityForOperationStage(capability);
    units[unitId] = { ...unit, capability };
    rollovers.push({ unitId, idleReorganizationPoints, expendedCpBefore });
  }
  return { state: { ...state, units }, rollovers };
}

/**
 * S1 6.3 defender rebate state transition. Engine wiring is blocked on combat
 * mechanics (M4); the transition itself is fully sourced and tested here.
 */
export function applyDefenderRebateToUnit(
  unit: Readonly<CNAUnitState>,
  finalAdjustedDifferential: number,
  wasBarraged: boolean,
  engagedInBarrage: boolean,
): { unit: CNAUnitState; reacquiredCp: number } {
  const reacquiredCp = reacquireDefendingCp(
    unit.capability.expendedCp,
    finalAdjustedDifferential,
    wasBarraged,
    engagedInBarrage,
  );
  return {
    unit: {
      ...unit,
      capability: { ...unit.capability, expendedCp: unit.capability.expendedCp - reacquiredCp },
    },
    reacquiredCp,
  };
}

/**
 * SI-010 airdrop minimum-total overlay as a state transition. The S1/S4 texts
 * do not specify whether the overlaid minimum earns Disorganization Points,
 * so this adjusts expended CP directly without DP computation; revisit when
 * airdrop mechanics (42.47) are implemented. Engine wiring blocked on M6.
 */
export function applyAirdropMinimumToUnit(unit: Readonly<CNAUnitState>): CNAUnitState {
  return {
    ...unit,
    capability: {
      ...unit.capability,
      expendedCp: applyAirdropCpConsideration(unit.capability.expendedCp),
    },
  };
}

/** S1 6.17: eligible infantry (basic CPA of 10 or less) assumes the truck CPA. */
export function motorizedCpa(basicCpa: number, truckCpa: number): number {
  assertNonNegativeInteger(basicCpa, 'basic CPA');
  assertNonNegativeInteger(truckCpa, 'truck CPA');
  if (basicCpa > MOTORIZATION_RULE.infantryMaxBasicCpa) {
    throw new RangeError(
      `unit with basic CPA ${basicCpa} is not eligible for motorization (maximum ${MOTORIZATION_RULE.infantryMaxBasicCpa})`,
    );
  }
  return truckCpa;
}

/**
 * S1 6.27 + 6.28 nested cohesion: a formation's effective cohesion is
 * determined by applying Case 6.27 to its children's effective cohesions,
 * recursively; a unit's effective cohesion is its own level (6.29 individual
 * tracking). Tied largest units average per the SI-008 ruling inside
 * battleCohesion.
 */
export function effectiveCohesion(node: Readonly<CohesionNode>): number {
  if (node.children === undefined || node.children.length === 0) {
    return node.cohesionLevel;
  }
  return battleCohesion(
    node.children.map(child => ({
      id: child.id,
      stackingPoints: child.stackingPoints,
      cohesionLevel: effectiveCohesion(child),
    })),
  ).cohesionLevel;
}

export function assaultCohesion(nodes: readonly CohesionNode[]): number {
  return battleCohesion(
    nodes.map(node => ({
      id: node.id,
      stackingPoints: node.stackingPoints,
      cohesionLevel: effectiveCohesion(node),
    })),
  ).cohesionLevel;
}

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer; received ${value}`);
  }
}

function assertHalfGranularNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || !Number.isSafeInteger(value * 2)) {
    throw new RangeError(`${label} must be a non-negative half-CP-granular number; received ${value}`);
  }
}
