import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COHESION_PROJECT_RULINGS,
  CnaModule,
  applyOperationStageEntryRollover,
  expendCapabilityPoints,
  expendCpForRow,
  resolveCpCost,
} from '../src/index.js';
import type { CNAUnitState } from '../src/index.js';
import { makeCnaState } from './cna-fixtures.js';

/**
 * SI-015 fractional CP tests. All fractional values are synthetic fixtures;
 * the granularity and DP-ceiling semantics are the recorded project decision
 * in docs/source-issues.md SI-015 (not official errata).
 */

const module_ = new CnaModule();

function syntheticUnit(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return {
    id: 'synthetic-unit',
    side: 'axis',
    label: 'Synthetic Unit (synthetic fixture)',
    hexId: 'C0101',
    assignedToUnitId: null,
    attachedToUnitId: null,
    capability: { cpa: 8, expendedCp: 0, cohesionLevel: 0 },
    stackingPoints: 2,
    motorized: false,
    engineer: false,
    conductingTraining: false,
    rawDefensiveCaPoints: 10,
    combatUnit: true,
    haltedByZocThisSegment: false,
    status: 'active',
    ...overrides,
  };
}

test('SI-015 is recorded as an independent project decision, not official errata', () => {
  const ruling = COHESION_PROJECT_RULINGS['SI-015'];
  assert.match(ruling.resolution, /not official errata/);
  assert.match(ruling.resolution, /half-CP granularity/);
  assert.match(ruling.resolution, /ceiling/);
});

test('fractional expenditure accumulates exactly at half-CP granularity', () => {
  let state = { cpa: 8, expendedCp: 0, cohesionLevel: 0 };
  state = expendCapabilityPoints(state, 0.5).state;
  assert.equal(state.expendedCp, 0.5);
  state = expendCapabilityPoints(state, 0.5).state;
  assert.equal(state.expendedCp, 1);
  state = expendCapabilityPoints(state, 2.5).state;
  assert.equal(state.expendedCp, 3.5);
  assert.equal(state.cohesionLevel, 0);
});

test('SI-015 DP ceiling: each commenced CP over CPA earns one DP, cumulatively', () => {
  const base = { cpa: 8, expendedCp: 7.5, cohesionLevel: 0 };
  const halfOver = expendCapabilityPoints(base, 1);
  assert.equal(halfOver.state.expendedCp, 8.5);
  assert.equal(halfOver.disorganizationPointsEarned, 1);
  assert.equal(halfOver.state.cohesionLevel, -1);
  const toWhole = expendCapabilityPoints(halfOver.state, 0.5);
  assert.equal(toWhole.state.expendedCp, 9);
  assert.equal(toWhole.disorganizationPointsEarned, 0);
  assert.equal(toWhole.state.cohesionLevel, -1);
  const furtherOver = expendCapabilityPoints(toWhole.state, 1.5);
  assert.equal(furtherOver.state.expendedCp, 10.5);
  assert.equal(furtherOver.disorganizationPointsEarned, 2);
  assert.equal(furtherOver.state.cohesionLevel, -3);
});

test('integer expenditure behavior is unchanged (6.21/6.22 semantics preserved)', () => {
  const result = expendCapabilityPoints({ cpa: 15, expendedCp: 0, cohesionLevel: 0 }, 18);
  assert.equal(result.disorganizationPointsEarned, 3);
  assert.equal(result.state.cohesionLevel, -3);
  const example = expendCapabilityPoints({ cpa: 8, expendedCp: 5, cohesionLevel: -2 }, 5);
  assert.equal(example.disorganizationPointsEarned, 2);
  assert.equal(example.state.cohesionLevel, -4);
});

test('finer-than-half fractions fail loudly instead of rounding', () => {
  assert.throws(() => expendCapabilityPoints({ cpa: 8, expendedCp: 0, cohesionLevel: 0 }, 0.25), /half-CP-granular/);
  assert.throws(() => expendCapabilityPoints({ cpa: 8, expendedCp: 0.25, cohesionLevel: 0 }, 1), /half-CP-granular/);
  assert.throws(() => expendCapabilityPoints({ cpa: 8, expendedCp: 0, cohesionLevel: 0 }, -0.5), /half-CP-granular/);
});

test('resolveCpCost accepts half-granular TEC surcharges and rejects finer fractions', () => {
  const row = { kind: 'plus-tec', baseCp: 0 } as const;
  assert.equal(resolveCpCost(row, { cpa: 8, tecAdditionalCp: 0.5 }), 0.5);
  assert.equal(resolveCpCost(row, { cpa: 8, tecAdditionalCp: 2.5 }), 2.5);
  assert.throws(() => resolveCpCost(row, { cpa: 8, tecAdditionalCp: 0.25 }), /half-CP-granular/);
});

test('expendCpForRow pays fractional TEC-surcharged rows exactly', () => {
  const unit = syntheticUnit({ capability: { cpa: 8, expendedCp: 0, cohesionLevel: 0 } });
  const { result } = expendCpForRow({ [unit.id]: unit }, unit.id, 'enter-non-minefield', { tecAdditionalCp: 2.5 });
  assert.equal(result.cpExpended, 2.5);
  assert.equal(result.unit.capability.expendedCp, 2.5);
  assert.equal(result.disorganizationPointsEarned, 0);
});

test('rollover resets fractional expenditure and evaluates idle RPs on exact zero only', () => {
  const fractional = syntheticUnit({ id: 'frac', capability: { cpa: 8, expendedCp: 2.5, cohesionLevel: -2 } });
  const zero = syntheticUnit({ id: 'zero', capability: { cpa: 8, expendedCp: 0, cohesionLevel: -2 } });
  const state = makeCnaState(module_, {
    turn: 2,
    units: { frac: fractional, zero },
  });
  const { state: next } = applyOperationStageEntryRollover(state, 'second-operations-stage');
  assert.equal(next.units.frac?.capability.expendedCp, 0);
  assert.equal(next.units.frac?.capability.cohesionLevel, -2);
  assert.equal(next.units.zero?.capability.cohesionLevel, 0);
});

test('state validation enforces half-CP granularity on expended CP', () => {
  const unit = syntheticUnit({ capability: { cpa: 8, expendedCp: 0.25, cohesionLevel: 0 } });
  const state = makeCnaState(module_, { units: { [unit.id]: unit } });
  assert.throws(() => module_.validateState(state), /half-CP granularity/);
  const valid = syntheticUnit({ capability: { cpa: 8, expendedCp: 2.5, cohesionLevel: 0 } });
  const validState = makeCnaState(module_, { units: { [valid.id]: valid } });
  assert.doesNotThrow(() => module_.validateState(validState));
});
