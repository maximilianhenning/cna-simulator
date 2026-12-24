import assert from 'node:assert/strict';
import test from 'node:test';

import { runAutonomousBatch } from '../src/index.js';
import type {
  Action,
  AutonomousBatchOptions,
  EngineState,
  Policy,
  PolicyContext,
  RulesContext,
  RulesModule,
  Side,
} from '../src/index.js';

interface BatchState extends EngineState {
  steps: number;
}

const batchModule: RulesModule<BatchState> = {
  scenarioId: 'synthetic-batch-test',
  rulesVersion: '1',
  createInitialState(): BatchState {
    return {
      turn: 1,
      operationStage: 1,
      phase: 'run',
      activePlayer: 'axis',
      revision: 0,
      pendingDecisions: [],
      status: 'active',
      result: null,
      steps: 0,
    };
  },
  listLegalActions(state: Readonly<BatchState>) {
    if (state.status === 'concluded') {
      return [];
    }
    return [
      { ruleId: 'synthetic.step', type: 'step', actor: state.activePlayer, payload: {} },
      { ruleId: 'synthetic.finish', type: 'finish-axis', actor: 'system', payload: {} },
      { ruleId: 'synthetic.finish', type: 'finish-commonwealth', actor: 'system', payload: {} },
      { ruleId: 'synthetic.finish', type: 'finish-draw', actor: 'system', payload: {} },
    ];
  },
  applyAction(state: Readonly<BatchState>, action: Readonly<Action>, _context: RulesContext): BatchState {
    if (action.type === 'step') {
      return { ...state, steps: state.steps + 1 };
    }
    const winner = action.type === 'finish-axis'
      ? 'axis'
      : action.type === 'finish-commonwealth'
        ? 'commonwealth'
        : action.type === 'finish-draw'
          ? 'draw'
          : null;
    if (winner === null) {
      throw new TypeError(`unknown action ${action.type}`);
    }
    return {
      ...state,
      status: 'concluded',
      result: {
        winner,
        reasonRuleId: action.ruleId,
        turn: state.turn,
        operationStage: state.operationStage,
        victoryPoints: winner === 'axis' ? { axis: 1, commonwealth: 0 } : winner === 'commonwealth' ? { axis: 0, commonwealth: 1 } : { axis: 0, commonwealth: 0 },
      },
    };
  },
  validateState(state: Readonly<BatchState>): void {
    if (!Number.isSafeInteger(state.steps) || state.steps < 0) {
      throw new TypeError('invalid synthetic steps');
    }
  },
  getPlayerView(state: Readonly<BatchState>, _viewer: Side | 'referee'): unknown {
    return state;
  },
};

function selectType(type: string): (context: PolicyContext<BatchState>) => string {
  return context => {
    const action = context.legalActions.find(candidate => candidate.type === type);
    if (!action) {
      throw new TypeError(`missing ${type}`);
    }
    return action.id;
  };
}

function policyFactory(seed: string): Policy<BatchState> {
  return {
    id: `batch-${seed}`,
    selectAction: seed === 'unfinished' ? selectType('step') : selectType(`finish-${seed}`),
  };
}

function options(seeds: readonly string[]): AutonomousBatchOptions<BatchState> {
  return {
    module: batchModule,
    seeds,
    policyFactory,
    maxActions: 2,
    codeRevision: 'synthetic-revision',
    command: 'node --test dist/test/batch.test.js',
    rulesCoverageStatus: 'synthetic-only-not-cna',
    limitations: ['Synthetic module; this is not campaign balance evidence.'],
  };
}

test('batch reports preserve per-seed outcomes, unfinished games, metadata, and uncertainty denominators', () => {
  const report = runAutonomousBatch(options(['axis', 'commonwealth', 'draw', 'unfinished']));
  assert.equal(report.sampleSize, 4);
  assert.equal(report.concludedSampleSize, 3);
  assert.deepEqual(report.wins, { axis: 1, commonwealth: 1 });
  assert.deepEqual(report.losses, { axis: 1, commonwealth: 1 });
  assert.equal(report.draws, 1);
  assert.equal(report.unfinished, 1);
  assert.deepEqual(report.unfinishedReasons, {
    'action-limit': 1,
    'no-legal-actions': 0,
    'illegal-action-limit': 0,
    'pass-limit': 0,
    'policy-error': 0,
  });
  assert.equal(report.axisWinRate?.successes, 1);
  assert.equal(report.axisWinRate?.sampleSize, 3);
  assert.equal(report.commonwealthWinRate?.sampleSize, 3);
  assert.equal(report.drawRate?.sampleSize, 3);
  assert.equal(report.unfinishedRate?.successes, 1);
  assert.equal(report.unfinishedRate?.sampleSize, 4);
  assert.equal(report.totals.actionsApplied, 5);
  assert.equal(report.totals.maximumActionsInOneRun, 2);
  assert.equal(report.totals.policyStalls, 0);
  assert.equal(report.runs[3]?.status, 'unfinished');
  assert.equal(report.runs[3]?.result, null);
  assert.equal(report.codeRevision, 'synthetic-revision');
  assert.equal(report.command, 'node --test dist/test/batch.test.js');
  assert.equal(report.rulesCoverageStatus, 'synthetic-only-not-cna');
  assert.deepEqual(report.policyIds, ['batch-axis', 'batch-commonwealth', 'batch-draw', 'batch-unfinished']);
  assert.deepEqual(report.limits, {
    maxActions: 2,
    maxIllegalActionAttempts: 3,
    maxConsecutivePassActions: 100,
    passActionTypes: ['pass'],
  });
});

test('batch execution is deterministic across repeated invocations', () => {
  const first = runAutonomousBatch(options(['axis', 'commonwealth', 'draw', 'unfinished']));
  const second = runAutonomousBatch(options(['axis', 'commonwealth', 'draw', 'unfinished']));
  assert.deepEqual(second, first);
});

test('a batch with no concluded games has null win-rate intervals and an all-seed unfinished rate', () => {
  const report = runAutonomousBatch(options(['unfinished']));
  assert.equal(report.concludedSampleSize, 0);
  assert.equal(report.axisWinRate, null);
  assert.equal(report.commonwealthWinRate, null);
  assert.equal(report.drawRate, null);
  assert.equal(report.unfinishedRate?.proportion, 1);
  assert.equal(report.unfinishedRate?.upperBound, 1);
  assert.equal(report.wins.axis, 0);
  assert.equal(report.draws, 0);
});

test('batch validation rejects ambiguous samples and missing provenance', () => {
  assert.throws(() => runAutonomousBatch(options([])), /non-empty/);
  assert.throws(() => runAutonomousBatch(options(['axis', 'axis'])), /unique/);
  assert.throws(() => runAutonomousBatch({ ...options(['axis']), codeRevision: '' }), /codeRevision/);
  assert.throws(() => runAutonomousBatch({ ...options(['axis']), command: '' }), /command/);
  assert.throws(() => runAutonomousBatch({ ...options(['axis']), limitations: [''] }), /limitations/);
});

test('policy factory failures fail the batch loudly', () => {
  assert.throws(() => runAutonomousBatch({
    ...options(['axis']),
    policyFactory: () => {
      throw new Error('synthetic factory failure');
    },
  }), /synthetic factory failure/);
});
