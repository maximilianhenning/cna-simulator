import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addDisorganizationPoints,
  addReorganizationPoints,
  ADJACENT_SURRENDER_COHESION_LEVEL,
  applyCloseAssaultVictoryReorganization,
  applyIdleStageReorganization,
  ASSAULT_SURRENDER_COHESION_LEVEL,
  battleCohesion,
  CAPABILITY_RULE_IDS,
  capabilityPointsRemaining,
  closeAssaultLossDisorganization,
  COHESION_PROJECT_RULINGS,
  cohesionActionAllowed,
  cohesionCausesAutomaticSurrender,
  DISABLED_COHESION_LEVEL,
  effectiveCpa,
  expendCapabilityPoints,
  MAX_COHESION_LEVEL,
  parentFormationCpa,
  resetCapabilityForOperationStage,
} from '../src/index.js';
import type { CapabilityState, CohesionUnit } from '../src/index.js';

test('S1 6.11 and 6.15 gun CPA exception and parent minimum are explicit', () => {
  assert.equal(effectiveCpa(0, true, 'other'), 10);
  assert.equal(effectiveCpa(0, true, 'movement'), 0);
  assert.equal(effectiveCpa(0, false, 'other'), 0);
  assert.equal(effectiveCpa(8, false, 'other'), 8);
  assert.equal(parentFormationCpa([25, 10, 15]), 10);
  assert.equal(CAPABILITY_RULE_IDS.gunCpa, 'cna.6.11');
  assert.equal(CAPABILITY_RULE_IDS.parentCpa, 'cna.6.15');
  assert.throws(() => parentFormationCpa([]), /at least one/);
  assert.throws(() => effectiveCpa(-1, true, 'other'), /non-negative/);
});

test('S1 6.14 official 1st RNF retreat example leaves two CP before disorganization', () => {
  const state: CapabilityState = { cpa: 8, expendedCp: 6, cohesionLevel: 0 };
  assert.equal(capabilityPointsRemaining(state), 2);
  assert.equal(capabilityPointsRemaining({ ...state, expendedCp: 10 }), 0);
});

test('S1 6.21 CPA excess earns one DP per excess CP', () => {
  const result = expendCapabilityPoints({ cpa: 15, expendedCp: 0, cohesionLevel: 0 }, 18);
  assert.equal(result.disorganizationPointsEarned, 3);
  assert.deepEqual(result.state, { cpa: 15, expendedCp: 18, cohesionLevel: -3 });
  assert.deepEqual(expendCapabilityPoints({ cpa: 15, expendedCp: 0, cohesionLevel: 0 }, 15), {
    state: { cpa: 15, expendedCp: 15, cohesionLevel: 0 },
    disorganizationPointsEarned: 0,
  });
});

test('S1 6.22 official 1st RNF example applies excess DP immediately and only once', () => {
  const initial: CapabilityState = { cpa: 8, expendedCp: 5, cohesionLevel: -2 };
  const assault = expendCapabilityPoints(initial, 5);
  assert.equal(assault.disorganizationPointsEarned, 2);
  assert.deepEqual(assault.state, { cpa: 8, expendedCp: 10, cohesionLevel: -4 });
  assert.deepEqual(initial, { cpa: 8, expendedCp: 5, cohesionLevel: -2 });

  const noAdditionalCost = expendCapabilityPoints(assault.state, 0);
  assert.equal(noAdditionalCost.disorganizationPointsEarned, 0);
  assert.equal(noAdditionalCost.state.cohesionLevel, -4);
  const oneMore = expendCapabilityPoints(assault.state, 1);
  assert.equal(oneMore.disorganizationPointsEarned, 1);
  assert.equal(oneMore.state.cohesionLevel, -5);
});

test('S1 6.16 unused CP resets between stages while cohesion persists', () => {
  const state = resetCapabilityForOperationStage({ cpa: 8, expendedCp: 10, cohesionLevel: -4 });
  assert.deepEqual(state, { cpa: 8, expendedCp: 0, cohesionLevel: -4 });
  assert.equal(CAPABILITY_RULE_IDS.stageReset, 'cna.6.16');
});

test('S1 6.22-6.23 DP accumulation and RP cap follow the official examples', () => {
  assert.equal(addDisorganizationPoints(-1, 3), -4);
  assert.equal(addDisorganizationPoints(-25, 3), -28);
  assert.equal(addReorganizationPoints(-3, 5), 2);
  assert.equal(addReorganizationPoints(9, 5), MAX_COHESION_LEVEL);
  assert.equal(addReorganizationPoints(10, 5), 10);
  assert.equal(MAX_COHESION_LEVEL, 10);
});

test('S1 6.24.1 idle-stage RP cannot raise cohesion above zero and training is excluded', () => {
  assert.equal(applyIdleStageReorganization(-1, 0, false), 0);
  assert.equal(applyIdleStageReorganization(-6, 0, false), -1);
  assert.equal(applyIdleStageReorganization(3, 0, false), 3);
  assert.equal(applyIdleStageReorganization(-3, 1, false), -3);
  assert.equal(applyIdleStageReorganization(-3, 0, true), -3);
});

test('S1 6.24.2 only direct close-assault vacancy earns three RP', () => {
  assert.equal(applyCloseAssaultVictoryReorganization(-3, true), 0);
  assert.equal(applyCloseAssaultVictoryReorganization(-3, false), -3);
  assert.equal(applyCloseAssaultVictoryReorganization(9, true), 10);
});

test('S1 15.87 close-assault losses at exactly 30 percent earn three DP', () => {
  assert.equal(closeAssaultLossDisorganization(3, 10), 3);
  assert.equal(closeAssaultLossDisorganization(2, 10), 0);
  assert.equal(closeAssaultLossDisorganization(30, 100), 3);
  assert.equal(closeAssaultLossDisorganization(29, 100), 0);
  assert.equal(closeAssaultLossDisorganization(4, 3), 3);
  assert.equal(closeAssaultLossDisorganization(0, 10), 0);
  assert.throws(() => closeAssaultLossDisorganization(0, 0), /greater than zero/);
  assert.throws(() => closeAssaultLossDisorganization(-1, 10), /non-negative/);
});

test('S1 6.27 official three-brigade cohesion example is a golden test', () => {
  const units: CohesionUnit[] = [
    { id: 'brigade-a', stackingPoints: 2, cohesionLevel: -4 },
    { id: 'brigade-b', stackingPoints: 2, cohesionLevel: -1 },
    { id: 'brigade-c', stackingPoints: 2, cohesionLevel: 3 },
  ];
  const snapshot = structuredClone(units);
  assert.deepEqual(battleCohesion(units), {
    cohesionLevel: -1,
    largestStackingPoints: 2,
    contributingUnitIds: ['brigade-a', 'brigade-b', 'brigade-c'],
  });
  assert.deepEqual(units, snapshot);
});

test('S1 6.27 a unique largest unit prevails and smaller units do not enter the average', () => {
  assert.deepEqual(battleCohesion([
    { id: 'brigade', stackingPoints: 2, cohesionLevel: -4 },
    { id: 'division', stackingPoints: 5, cohesionLevel: 2 },
    { id: 'battalion', stackingPoints: 1, cohesionLevel: -10 },
  ]), {
    cohesionLevel: 2,
    largestStackingPoints: 5,
    contributingUnitIds: ['division'],
  });
  assert.deepEqual(battleCohesion([
    { id: 'large-a', stackingPoints: 2, cohesionLevel: -1 },
    { id: 'small', stackingPoints: 1, cohesionLevel: -10 },
    { id: 'large-b', stackingPoints: 2, cohesionLevel: 0 },
  ]), {
    cohesionLevel: -1,
    largestStackingPoints: 2,
    contributingUnitIds: ['large-a', 'large-b'],
  });
});

test('SI-008 exact-half cohesion averages round away from zero by project ruling', () => {
  assert.equal(battleCohesion([
    { id: 'a', stackingPoints: 2, cohesionLevel: -1 },
    { id: 'b', stackingPoints: 2, cohesionLevel: 0 },
  ]).cohesionLevel, -1);
  assert.equal(battleCohesion([
    { id: 'a', stackingPoints: 2, cohesionLevel: 0 },
    { id: 'b', stackingPoints: 2, cohesionLevel: 1 },
  ]).cohesionLevel, 1);
  assert.equal(battleCohesion([
    { id: 'a', stackingPoints: 2, cohesionLevel: -1 },
    { id: 'b', stackingPoints: 2, cohesionLevel: 0 },
    { id: 'c', stackingPoints: 2, cohesionLevel: 0 },
  ]).cohesionLevel, 0);
  assert.equal(COHESION_PROJECT_RULINGS['SI-008'].rule, 'cna.6.27');
  assert.match(COHESION_PROJECT_RULINGS['SI-008'].resolution, /not official errata/);
});

test('S1 6.26 disorganization disables combat actions but not refueling or consumption', () => {
  assert.equal(DISABLED_COHESION_LEVEL, -26);
  assert.equal(cohesionActionAllowed(-25, 'move'), true);
  assert.equal(cohesionActionAllowed(-26, 'move'), false);
  assert.equal(cohesionActionAllowed(-27, 'attack'), false);
  assert.equal(cohesionActionAllowed(-26, 'defend'), false);
  assert.equal(cohesionActionAllowed(-30, 'refuel'), true);
  assert.equal(cohesionActionAllowed(-30, 'consume-stores'), true);
  assert.equal(cohesionActionAllowed(-30, 'consume-water'), true);
});

test('S1 6.26 and 15.88 with S4 clarification separate assault and adjacency surrender', () => {
  assert.equal(ASSAULT_SURRENDER_COHESION_LEVEL, -17);
  assert.equal(ADJACENT_SURRENDER_COHESION_LEVEL, -26);
  assert.equal(cohesionCausesAutomaticSurrender(-16, 'assaulted'), false);
  assert.equal(cohesionCausesAutomaticSurrender(-17, 'assaulted'), true);
  assert.equal(cohesionCausesAutomaticSurrender(-17, 'enemy-adjacent'), false);
  assert.equal(cohesionCausesAutomaticSurrender(-25, 'enemy-adjacent'), false);
  assert.equal(cohesionCausesAutomaticSurrender(-26, 'enemy-adjacent'), true);
  assert.equal(cohesionCausesAutomaticSurrender(-26, 'assaulted'), true);
});

test('cohesion helpers reject invalid state, units, and actions', () => {
  assert.throws(() => expendCapabilityPoints({ cpa: 8, expendedCp: 0, cohesionLevel: 0 }, -1), /non-negative/);
  assert.throws(() => expendCapabilityPoints({ cpa: 8, expendedCp: -1, cohesionLevel: 0 }, 1), /non-negative/);
  assert.throws(() => addReorganizationPoints(0.5, 1), /safe integer/);
  assert.throws(() => battleCohesion([]), /at least one/);
  assert.throws(() => battleCohesion([
    { id: 'duplicate', stackingPoints: 1, cohesionLevel: 0 },
    { id: 'duplicate', stackingPoints: 1, cohesionLevel: 0 },
  ]), /unique/);
  assert.throws(() => battleCohesion([{ id: 'a', stackingPoints: -1, cohesionLevel: 0 }]), /non-negative/);
  assert.throws(() => cohesionActionAllowed(0, 'fly' as 'move'), /Invalid cohesion action/);
  assert.throws(() => cohesionCausesAutomaticSurrender(0, 'barraged' as 'assaulted'), /Invalid surrender context/);
});
