import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createSaveFile,
  Engine,
  LexicalLegalPolicy,
  RandomLegalPolicy,
  runAutonomousGame,
  verifyReplay,
} from '../src/index.js';
import type {
  Action,
  EngineState,
  Policy,
  PolicyContext,
  RulesContext,
  RulesModule,
  Side,
} from '../src/index.js';

interface RunnerState extends EngineState {
  counter: number;
}

const runnerModule: RulesModule<RunnerState> = {
  scenarioId: 'synthetic-autonomous-runner-test',
  rulesVersion: '1',
  createInitialState(seed: string): RunnerState {
    return {
      turn: 1,
      operationStage: 1,
      phase: seed === 'empty' ? 'empty' : 'run',
      activePlayer: 'axis',
      revision: 0,
      pendingDecisions: [],
      status: 'active',
      result: null,
      counter: 0,
    };
  },
  listLegalActions(state: Readonly<RunnerState>) {
    if (state.status === 'concluded' || state.phase === 'empty') {
      return [];
    }
    return [
      { ruleId: 'synthetic.increment', type: 'increment', actor: state.activePlayer, payload: {} },
      { ruleId: 'synthetic.pass', type: 'pass', actor: state.activePlayer, payload: {} },
      { ruleId: 'synthetic.conclude', type: 'conclude', actor: 'system', payload: {} },
    ];
  },
  applyAction(state: Readonly<RunnerState>, action: Readonly<Action>, context: RulesContext): RunnerState {
    if (action.type === 'increment') {
      const counter = state.counter + 1;
      context.emit(action.ruleId, 'synthetic.incremented', { counter });
      return { ...state, counter };
    }
    if (action.type === 'pass') {
      return { ...state };
    }
    if (action.type === 'conclude') {
      return {
        ...state,
        status: 'concluded',
        result: {
          winner: 'draw',
          reasonRuleId: action.ruleId,
          turn: state.turn,
          operationStage: state.operationStage,
          victoryPoints: { axis: state.counter, commonwealth: 0 },
        },
      };
    }
    throw new TypeError(`unknown action ${action.type}`);
  },
  validateState(state: Readonly<RunnerState>): void {
    if (!Number.isSafeInteger(state.counter) || state.counter < 0) {
      throw new TypeError('invalid synthetic counter');
    }
  },
  getPlayerView(state: Readonly<RunnerState>, _viewer: Side | 'referee'): unknown {
    return state;
  },
};

function policy(id: string, select: (context: PolicyContext<RunnerState>) => string): Policy<RunnerState> {
  return { id, selectAction: select };
}

function actionOfType(type: string): (context: PolicyContext<RunnerState>) => string {
  return context => {
    const action = context.legalActions.find(candidate => candidate.type === type);
    if (!action) {
      throw new TypeError(`missing action type ${type}`);
    }
    return action.id;
  };
}

test('random and lexical policies are deterministic and select only legal actions', () => {
  const engine = Engine.create(runnerModule, 'policy-seed');
  const context: PolicyContext<RunnerState> = {
    seed: 'policy-seed',
    state: engine.getState(),
    stateHash: engine.getStateHash(),
    legalActions: engine.listLegalActions(),
  };
  const random = new RandomLegalPolicy<RunnerState>();
  const first = random.selectAction(context);
  assert.equal(random.selectAction(context), first);
  assert.ok(context.legalActions.some(action => action.id === first));
  const lexical = new LexicalLegalPolicy<RunnerState>();
  const expected = context.legalActions.slice().sort((left, right) => left.id.localeCompare(right.id))[0];
  assert.ok(expected);
  assert.equal(lexical.selectAction(context), expected.id);
  assert.throws(() => random.selectAction({ ...context, legalActions: [] }), /at least one/);
  assert.throws(() => lexical.selectAction({ ...context, legalActions: [] }), /at least one/);
});

test('an autonomous game can conclude and its complete history replays', () => {
  const heuristic = policy('synthetic-heuristic', context =>
    context.state.counter >= 2 ? actionOfType('conclude')(context) : actionOfType('increment')(context));
  const { engine, report } = runAutonomousGame({
    module: runnerModule,
    policy: heuristic,
    seed: 'complete',
    maxActions: 5,
  });
  assert.equal(report.status, 'concluded');
  assert.equal(report.winner, 'draw');
  assert.equal(report.unfinishedReason, null);
  assert.equal(report.actionsApplied, 3);
  assert.equal(report.finalState.counter, 2);
  assert.equal(report.policyStallCount, 0);
  assert.deepEqual(report.ruleEventCounts, { 'synthetic.incremented:synthetic.increment': 2 });
  assert.equal(verifyReplay(createSaveFile(engine), runnerModule).actionCount, 3);
});

test('reaching an action limit is unfinished and remains replayable', () => {
  const { engine, report } = runAutonomousGame({
    module: runnerModule,
    policy: policy('increment-only', actionOfType('increment')),
    seed: 'limited',
    maxActions: 2,
  });
  assert.equal(report.status, 'unfinished');
  assert.equal(report.unfinishedReason, 'action-limit');
  assert.equal(report.winner, null);
  assert.equal(report.result, null);
  assert.equal(report.actionsApplied, 2);
  assert.equal(report.policyStallCount, 0);
  assert.equal(report.finalState.status, 'active');
  assert.equal(verifyReplay(createSaveFile(engine), runnerModule).actionCount, 2);
});

test('no legal actions in an active state is reported as a stall', () => {
  const { report } = runAutonomousGame({
    module: runnerModule,
    policy: new LexicalLegalPolicy(),
    seed: 'empty',
    maxActions: 2,
  });
  assert.equal(report.status, 'unfinished');
  assert.equal(report.unfinishedReason, 'no-legal-actions');
  assert.equal(report.policyStallCount, 1);
  assert.equal(report.actionsApplied, 0);
});

test('illegal policy selections are counted and bounded without changing state', () => {
  const { engine, report } = runAutonomousGame({
    module: runnerModule,
    policy: policy('illegal', () => 'not-a-legal-action'),
    seed: 'illegal',
    maxActions: 5,
    maxIllegalActionAttempts: 2,
  });
  assert.equal(report.status, 'unfinished');
  assert.equal(report.unfinishedReason, 'illegal-action-limit');
  assert.equal(report.illegalActionAttempts, 2);
  assert.equal(report.policyStallCount, 1);
  assert.equal(report.actionsApplied, 0);
  assert.equal(engine.getState().revision, 0);
});

test('a policy can recover from an illegal selection and the attempt remains reported', () => {
  let selections = 0;
  const recovering = policy('recovering', context => {
    selections += 1;
    return selections === 1 ? 'not-a-legal-action' : actionOfType('conclude')(context);
  });
  const { report } = runAutonomousGame({
    module: runnerModule,
    policy: recovering,
    seed: 'recovering',
    maxActions: 2,
  });
  assert.equal(report.status, 'concluded');
  assert.equal(report.illegalActionAttempts, 1);
  assert.equal(report.actionsApplied, 1);
  assert.equal(report.policyStallCount, 0);
});

test('repeated passing reaches an explicit unfinished pass limit', () => {
  const { report } = runAutonomousGame({
    module: runnerModule,
    policy: policy('pass-only', actionOfType('pass')),
    seed: 'passes',
    maxActions: 10,
    maxConsecutivePassActions: 2,
  });
  assert.equal(report.status, 'unfinished');
  assert.equal(report.unfinishedReason, 'pass-limit');
  assert.equal(report.actionsApplied, 2);
  assert.equal(report.consecutivePassActions, 2);
  assert.equal(report.maxConsecutivePassActionsObserved, 2);
  assert.equal(report.policyStallCount, 1);
  assert.equal(report.result, null);
});

test('policy exceptions are reported as unfinished and cannot mutate engine state', () => {
  const failing = policy('failing', context => {
    assert.throws(() => {
      (context.state as RunnerState).counter = 99;
    }, TypeError);
    throw new Error('synthetic policy failure');
  });
  const { engine, report } = runAutonomousGame({
    module: runnerModule,
    policy: failing,
    seed: 'policy-error',
    maxActions: 2,
  });
  assert.equal(report.status, 'unfinished');
  assert.equal(report.unfinishedReason, 'policy-error');
  assert.equal(report.policyError, 'synthetic policy failure');
  assert.equal(report.policyStallCount, 1);
  assert.equal(engine.getState().counter, 0);
});

test('runner limits and policy identity are validated', () => {
  const lexical = new LexicalLegalPolicy<RunnerState>();
  assert.throws(() => runAutonomousGame({ module: runnerModule, policy: lexical, seed: 'x', maxActions: 0 }), /maxActions/);
  assert.throws(() => runAutonomousGame({ module: runnerModule, policy: lexical, seed: 'x', maxActions: 1, maxIllegalActionAttempts: 0 }), /maxIllegalActionAttempts/);
  assert.throws(() => runAutonomousGame({ module: runnerModule, policy: lexical, seed: 'x', maxActions: 1, maxConsecutivePassActions: 0 }), /maxConsecutivePassActions/);
  assert.throws(() => runAutonomousGame({ module: runnerModule, policy: policy('', actionOfType('pass')), seed: 'x', maxActions: 1 }), /policy ID/);
});
