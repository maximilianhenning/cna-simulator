import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CAPABILITY_OFFICIAL_EXAMPLES,
  CAPABILITY_RULE_SOURCES,
  CP_COST_ROWS,
  CnaModule,
  IDLE_REORGANIZATION_RULE,
  MOTORIZATION_RULE,
  applyAirdropMinimumToUnit,
  applyDefenderRebateToUnit,
  applyOperationStageEntryRollover,
  assaultCohesion,
  effectiveCohesion,
  expendCpForRow,
  motorizedCpa,
  resolveCpCost,
  supplyDumpBaseCp,
} from '../src/index.js';
import type { CNAState, CNAUnitState, CohesionNode } from '../src/index.js';
import { cursorAt, makeCnaState } from './cna-fixtures.js';

/**
 * M2 tests. Unit fixtures are explicitly synthetic (canonical counter data is
 * blocked, see CNA_SETUP_BLOCKERS); all mechanics and golden examples are
 * canonical S1 section 6 values verified against S1 PDF 12-13 and the S6.1
 * duplicate printing on 2026-12-26.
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

function stateWithUnits(units: CNAUnitState[], overrides: Partial<CNAState> = {}): CNAState {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return makeCnaState(module_, { ...overrides, units: record });
}

test('source data: section 6 verification record and golden examples are present', () => {
  assert.equal(CAPABILITY_RULE_SOURCES.cpaSystem.pdfPage, 12);
  assert.equal(CAPABILITY_RULE_SOURCES.cohesion.pdfPage, 13);
  assert.equal(CAPABILITY_RULE_SOURCES.duplicatePrinting.sourceId, 'S6.1');
  assert.equal(CAPABILITY_OFFICIAL_EXAMPLES['6.22'].cpa, 8);
  assert.equal(CAPABILITY_OFFICIAL_EXAMPLES['6.22'].resultingCohesionLevel, -4);
  assert.equal(CAPABILITY_OFFICIAL_EXAMPLES['6.24.1'].resultingCohesionLevel, 0);
  assert.equal(CAPABILITY_OFFICIAL_EXAMPLES['6.27'].resultingCohesionLevel, -1);
  assert.equal(IDLE_REORGANIZATION_RULE.reorganizationPoints, 5);
  assert.equal(IDLE_REORGANIZATION_RULE.maximumCohesionLevel, 0);
  assert.equal(MOTORIZATION_RULE.infantryMaxBasicCpa, 10);
});

test('resolveCpCost resolves every fixed row to its printed integer value', () => {
  for (const row of CP_COST_ROWS) {
    if (row.cost.kind !== 'fixed') {
      continue;
    }
    assert.equal(resolveCpCost(row.cost, { cpa: 8 }), row.cost.cp, `row ${row.id}`);
  }
});

test('resolveCpCost resolves plus-tec rows with base, CPA base, and TEC surcharge', () => {
  const enterNonMinefield = CP_COST_ROWS.find(row => row.id === 'enter-non-minefield');
  assert.ok(enterNonMinefield && enterNonMinefield.cost.kind === 'plus-tec');
  assert.equal(resolveCpCost(enterNonMinefield.cost, { cpa: 8 }), 0);
  assert.equal(resolveCpCost(enterNonMinefield.cost, { cpa: 8, tecAdditionalCp: 2 }), 2);

  const enemyMotorizedNoEngineer = CP_COST_ROWS.find(row => row.id === 'enter-enemy-minefield-motorized-no-engineer');
  assert.ok(enemyMotorizedNoEngineer && enemyMotorizedNoEngineer.cost.kind === 'plus-tec');
  assert.equal(enemyMotorizedNoEngineer.cost.baseCp, 'CPA');
  assert.equal(resolveCpCost(enemyMotorizedNoEngineer.cost, { cpa: 8 }), 8);
  assert.equal(resolveCpCost(enemyMotorizedNoEngineer.cost, { cpa: 8, tecAdditionalCp: 4 }), 12);
});

test('resolveCpCost resolves cpa-fraction rows with exact integer ceiling (supply-dump rounding)', () => {
  const blowDump = CP_COST_ROWS.find(row => row.id === 'blow-supply-dump');
  assert.ok(blowDump && blowDump.cost.kind === 'cpa-fraction');
  assert.equal(resolveCpCost(blowDump.cost, { cpa: 8 }), 3);
  assert.equal(resolveCpCost(blowDump.cost, { cpa: 9 }), 3);
  assert.equal(resolveCpCost(blowDump.cost, { cpa: 10 }), 4);
  assert.equal(resolveCpCost(blowDump.cost, { cpa: 0 }), 0);
  for (const cpa of [1, 2, 3, 6, 7, 8, 9, 10, 25]) {
    assert.equal(resolveCpCost(blowDump.cost, { cpa }), supplyDumpBaseCp(cpa), `cpa ${cpa}`);
  }
});

test('resolveCpCost choice rows fail loudly without a selection and resolve with one', () => {
  const commando = CP_COST_ROWS.find(row => row.id === 'commando-amphibious-landing');
  assert.ok(commando && commando.cost.kind === 'choice');
  assert.throws(() => resolveCpCost(commando.cost, { cpa: 8 }), /choiceIndex/);
  assert.equal(resolveCpCost(commando.cost, { cpa: 8, choiceIndex: 0 }), 5);
  assert.equal(resolveCpCost(commando.cost, { cpa: 8, choiceIndex: 1 }), 10);
  assert.equal(resolveCpCost(commando.cost, { cpa: 8, choiceIndex: 1, tecAdditionalCp: 2 }), 12);
  assert.throws(() => resolveCpCost(commando.cost, { cpa: 8, choiceIndex: 2 }), /out of range/);
});

test('resolveCpCost rejects invalid context values', () => {
  const fixed = CP_COST_ROWS.find(row => row.id === 'disengage');
  assert.ok(fixed);
  assert.throws(() => resolveCpCost(fixed.cost, { cpa: -1 }), /CPA/);
  assert.throws(() => resolveCpCost(fixed.cost, { cpa: 8, tecAdditionalCp: -2 }), /TEC additional CP/);
  assert.throws(() => resolveCpCost(fixed.cost, { cpa: 1.5 }), /CPA/);
});

test('golden 6.22: exceeding CPA earns DP immediately through expendCpForRow', () => {
  const example = CAPABILITY_OFFICIAL_EXAMPLES['6.22'];
  const unit = syntheticUnit({
    id: 'first-rnf',
    capability: { cpa: example.cpa, expendedCp: example.movementSegmentCp, cohesionLevel: example.initialCohesionLevel },
  });
  const { units, result } = expendCpForRow({ [unit.id]: unit }, unit.id, 'phasing-barrage-or-assault', {});
  assert.equal(result.cpExpended, example.closeAssaultCp);
  assert.equal(result.disorganizationPointsEarned, example.disorganizationPointsEarned);
  assert.equal(result.unit.capability.expendedCp, 10);
  assert.equal(result.unit.capability.cohesionLevel, example.resultingCohesionLevel);
  assert.equal(units[unit.id]?.capability.cohesionLevel, -4);
});

test('expendCpForRow: spending within CPA earns no DP; unknown units and rows fail loudly', () => {
  const unit = syntheticUnit({ capability: { cpa: 8, expendedCp: 0, cohesionLevel: 0 } });
  const { result } = expendCpForRow({ [unit.id]: unit }, unit.id, 'disengage', {});
  assert.equal(result.cpExpended, 4);
  assert.equal(result.disorganizationPointsEarned, 0);
  assert.equal(result.unit.capability.expendedCp, 4);
  assert.equal(result.unit.capability.cohesionLevel, 0);
  assert.throws(() => expendCpForRow({}, 'missing', 'disengage', {}), /unknown unit/);
  assert.throws(() => expendCpForRow({ [unit.id]: unit }, unit.id, 'bogus-row', {}), /unknown CP cost row/);
});

test('golden 6.24.1 + 6.16: Operations Stage entry rollover evaluates idle RPs then resets CP', () => {
  const example = CAPABILITY_OFFICIAL_EXAMPLES['6.24.1'];
  const idle = syntheticUnit({
    id: 'idle',
    capability: { cpa: 8, expendedCp: example.expendedCpDuringStage, cohesionLevel: example.initialCohesionLevel },
  });
  const spent = syntheticUnit({
    id: 'spent',
    capability: { cpa: 8, expendedCp: 3, cohesionLevel: -2 },
  });
  const training = syntheticUnit({
    id: 'training',
    capability: { cpa: 8, expendedCp: 0, cohesionLevel: -1 },
    conductingTraining: true,
  });
  const positive = syntheticUnit({
    id: 'positive',
    capability: { cpa: 8, expendedCp: 0, cohesionLevel: 3 },
  });
  const state = stateWithUnits([idle, spent, training, positive], { turn: 2 });
  const { state: next, rollovers } = applyOperationStageEntryRollover(state, 'second-operations-stage');
  assert.equal(next.units.idle?.capability.cohesionLevel, example.resultingCohesionLevel);
  assert.notEqual(next.units.idle?.capability.cohesionLevel, example.notResultingCohesionLevel);
  assert.equal(next.units.idle?.capability.expendedCp, 0);
  assert.equal(next.units.spent?.capability.cohesionLevel, -2);
  assert.equal(next.units.spent?.capability.expendedCp, 0);
  assert.equal(next.units.training?.capability.cohesionLevel, -1);
  assert.equal(next.units.training?.capability.expendedCp, 0);
  assert.equal(next.units.positive?.capability.cohesionLevel, 3);
  const idleRollover = rollovers.find(entry => entry.unitId === 'idle');
  assert.equal(idleRollover?.idleReorganizationPoints, 1);
  const spentRollover = rollovers.find(entry => entry.unitId === 'spent');
  assert.equal(spentRollover?.idleReorganizationPoints, 0);
  assert.equal(spentRollover?.expendedCpBefore, 3);
});

test('rollover: non-Operations-Stage entries are no-ops and Game-Turn 1 OS 1 evaluates no idle RPs', () => {
  const unit = syntheticUnit({ capability: { cpa: 8, expendedCp: 0, cohesionLevel: -1 } });
  const state = stateWithUnits([unit], { turn: 1 });
  const nonOs = applyOperationStageEntryRollover(state, 'strategic-air-planning');
  assert.equal(nonOs.rollovers.length, 0);
  assert.equal(nonOs.state, state);
  const firstOs = applyOperationStageEntryRollover(state, 'first-operations-stage');
  assert.equal(firstOs.state.units['synthetic-unit']?.capability.cohesionLevel, -1);
  assert.equal(firstOs.rollovers[0]?.idleReorganizationPoints, 0);
  const laterTurn = applyOperationStageEntryRollover({ ...state, turn: 2 }, 'first-operations-stage');
  assert.equal(laterTurn.state.units['synthetic-unit']?.capability.cohesionLevel, 0);
});

test('defender rebate state transition respects the -4 differential boundary and barrage exclusions', () => {
  const unit = syntheticUnit({ capability: { cpa: 8, expendedCp: 5, cohesionLevel: 0 } });
  const rebated = applyDefenderRebateToUnit(unit, -4, false, false);
  assert.equal(rebated.reacquiredCp, 2);
  assert.equal(rebated.unit.capability.expendedCp, 3);
  assert.equal(applyDefenderRebateToUnit(unit, -3, false, false).reacquiredCp, 0);
  assert.equal(applyDefenderRebateToUnit(unit, -4, true, false).reacquiredCp, 0);
  assert.equal(applyDefenderRebateToUnit(unit, -4, false, true).reacquiredCp, 0);
  const lowExpenditure = syntheticUnit({ capability: { cpa: 8, expendedCp: 1, cohesionLevel: 0 } });
  assert.equal(applyDefenderRebateToUnit(lowExpenditure, -6, false, false).reacquiredCp, 1);
});

test('airdrop minimum-total overlay (SI-010) adjusts expended CP without DP computation', () => {
  const zero = syntheticUnit({ capability: { cpa: 8, expendedCp: 0, cohesionLevel: -2 } });
  const dropped = applyAirdropMinimumToUnit(zero);
  assert.equal(dropped.capability.expendedCp, 5);
  assert.equal(dropped.capability.cohesionLevel, -2);
  const five = syntheticUnit({ capability: { cpa: 8, expendedCp: 5, cohesionLevel: 0 } });
  assert.equal(applyAirdropMinimumToUnit(five).capability.expendedCp, 5);
  const seven = syntheticUnit({ capability: { cpa: 8, expendedCp: 7, cohesionLevel: 0 } });
  assert.equal(applyAirdropMinimumToUnit(seven).capability.expendedCp, 7);
});

test('golden 6.17: motorization eligibility boundary and truck CPA assumption', () => {
  const example = CAPABILITY_OFFICIAL_EXAMPLES['6.17'];
  assert.equal(motorizedCpa(example.basicCpa, example.motorizedCpa), example.motorizedCpa);
  assert.equal(motorizedCpa(10, 20), 20);
  assert.throws(() => motorizedCpa(11, 20), /not eligible/);
  assert.throws(() => motorizedCpa(-1, 20), /basic CPA/);
  assert.throws(() => motorizedCpa(8, -1), /truck CPA/);
});

test('golden 6.27: tied largest units average with SI-008 rounding via assaultCohesion', () => {
  const example = CAPABILITY_OFFICIAL_EXAMPLES['6.27'];
  const brigades: CohesionNode[] = example.brigadeCohesionLevels.map((level, index) => ({
    id: `brigade-${index}`,
    stackingPoints: 5,
    cohesionLevel: level,
  }));
  assert.equal(assaultCohesion(brigades), example.resultingCohesionLevel);
  const uniqueLargest: CohesionNode[] = [
    { id: 'small', stackingPoints: 2, cohesionLevel: -4 },
    { id: 'large', stackingPoints: 5, cohesionLevel: 3 },
  ];
  assert.equal(assaultCohesion(uniqueLargest), 3);
});

test('6.28 nested aggregation: formation levels are determined recursively before averaging (synthetic)', () => {
  const battalions: CohesionNode[] = [
    { id: 'bn-1', stackingPoints: 2, cohesionLevel: -2 },
    { id: 'bn-2', stackingPoints: 2, cohesionLevel: -1 },
    { id: 'bn-3', stackingPoints: 2, cohesionLevel: 3 },
  ];
  const brigadeWithBattalions: CohesionNode = {
    id: 'brigade-x',
    stackingPoints: 5,
    cohesionLevel: 99,
    children: battalions,
  };
  assert.equal(effectiveCohesion(brigadeWithBattalions), 0);
  const parent: CohesionNode = {
    id: 'parent',
    stackingPoints: 15,
    cohesionLevel: 99,
    children: [
      { id: 'brigade-a', stackingPoints: 5, cohesionLevel: -5 },
      brigadeWithBattalions,
      { id: 'brigade-c', stackingPoints: 5, cohesionLevel: 3 },
    ],
  };
  assert.equal(effectiveCohesion(parent), -1);
  assert.equal(assaultCohesion([parent]), -1);
  const roundsToZero: CohesionNode = {
    id: 'parent-zero',
    stackingPoints: 15,
    cohesionLevel: 99,
    children: [
      { id: 'brigade-a', stackingPoints: 5, cohesionLevel: -4 },
      brigadeWithBattalions,
      { id: 'brigade-c', stackingPoints: 5, cohesionLevel: 3 },
    ],
  };
  assert.equal(effectiveCohesion(roundsToZero), 0);
});

test('6.29 individual tracking: a unit node keeps its own cohesion level', () => {
  const unit: CohesionNode = { id: 'u', stackingPoints: 2, cohesionLevel: -7 };
  assert.equal(effectiveCohesion(unit), -7);
});

test('module wiring: stage-boundary rollover is reachable through the module state transitions', () => {
  const unit = syntheticUnit({ capability: { cpa: 8, expendedCp: 0, cohesionLevel: -1 } });
  const state = stateWithUnits([unit], { turn: 2 });
  const rolled = applyOperationStageEntryRollover(state, 'third-operations-stage');
  assert.equal(rolled.state.units['synthetic-unit']?.capability.cohesionLevel, 0);
  assert.equal(rolled.state.units['synthetic-unit']?.capability.expendedCp, 0);
  assert.doesNotThrow(() => module_.validateState(rolled.state));
  const untouched = applyOperationStageEntryRollover(state, 'end-of-game-turn');
  assert.equal(untouched.state.units['synthetic-unit']?.capability.cohesionLevel, -1);
  assert.ok(cursorAt('first-operations-stage'));
});
