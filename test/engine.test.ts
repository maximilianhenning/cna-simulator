import assert from 'node:assert/strict';
import test from 'node:test';

import {
  canonicalJson,
  cloneJson,
  createSaveFile,
  Engine,
  hashJson,
  IllegalActionError,
  loadEngine,
  parseSave,
  ReplayDivergenceError,
  RuleApplicationError,
  SaveValidationError,
  serializeSave,
  validateEngineState,
  verifyEventChain,
  verifyReplay,
} from '../src/index.js';
import type {
  Action,
  ActionSeed,
  EngineState,
  RulesContext,
  RulesModule,
  Side,
} from '../src/index.js';

interface SyntheticState extends EngineState {
  counter: number;
  lastDie: number | null;
  secret: string;
  seed: string;
}

const syntheticModule: RulesModule<SyntheticState> = {
  scenarioId: 'synthetic-engine-test',
  rulesVersion: '1',
  createInitialState(seed: string): SyntheticState {
    return {
      turn: 1,
      operationStage: 1,
      phase: 'synthetic-movement',
      activePlayer: 'axis',
      revision: 0,
      pendingDecisions: [],
      status: 'active',
      result: null,
      counter: 0,
      lastDie: null,
      secret: 'classified',
      seed,
    };
  },
  listLegalActions(state: Readonly<SyntheticState>): readonly ActionSeed[] {
    if (state.status === 'concluded') {
      return [];
    }
    return [
      ...[1, 2].map(amount => ({
        ruleId: 'synthetic.increment',
        type: 'increment',
        actor: state.activePlayer,
        payload: { amount },
      })),
      {
        ruleId: 'synthetic.roll',
        type: 'roll',
        actor: state.activePlayer,
        payload: {},
      },
      {
        ruleId: 'synthetic.conclude',
        type: 'conclude',
        actor: 'system',
        payload: {},
      },
    ];
  },
  applyAction(
    state: Readonly<SyntheticState>,
    action: Readonly<Action>,
    context: RulesContext,
  ): SyntheticState {
    if (action.type === 'increment') {
      const amount = action.payload.amount;
      if (amount !== 1 && amount !== 2) {
        throw new TypeError('invalid synthetic increment');
      }
      return { ...state, counter: state.counter + amount };
    }
    if (action.type === 'roll') {
      const value = context.rollDie(6, action.ruleId, { purpose: 'synthetic-test' });
      context.emit(action.ruleId, 'synthetic.rolled', { value });
      return { ...state, counter: state.counter + value, lastDie: value };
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
    throw new TypeError(`unknown synthetic action ${action.type}`);
  },
  validateState(state: Readonly<SyntheticState>): void {
    if (!Number.isSafeInteger(state.counter) || state.counter < 0) {
      throw new TypeError(`synthetic counter must be non-negative; received ${state.counter}`);
    }
    if (state.lastDie !== null && (!Number.isInteger(state.lastDie) || state.lastDie < 1 || state.lastDie > 6)) {
      throw new TypeError('synthetic die value is out of range');
    }
    if (state.secret.length === 0 || state.seed.length === 0) {
      throw new TypeError('synthetic state strings must not be empty');
    }
  },
  getPlayerView(state: Readonly<SyntheticState>, viewer: Side | 'referee'): unknown {
    return viewer === 'commonwealth' ? { ...state, secret: 'redacted' } : state;
  },
};

function findAction(engine: Engine<SyntheticState>, type: string, amount?: number): Action {
  const action = engine.listLegalActions().find(candidate =>
    candidate.type === type && (amount === undefined || candidate.payload.amount === amount));
  assert.ok(action, `missing synthetic action ${type}`);
  return action;
}

test('legal actions have stable unique IDs and share one application path', () => {
  const engine = Engine.create(syntheticModule, 'legal-actions');
  const first = engine.listLegalActions();
  const second = engine.listLegalActions();
  assert.deepEqual(first, second);
  assert.equal(new Set(first.map(action => action.id)).size, first.length);
  assert.deepEqual(first.map(action => action.id), first.map(action => action.id).sort());
  const increment = findAction(engine, 'increment', 2);
  assert.equal(engine.applyAction(increment.id).id, increment.id);
  assert.equal(engine.getState().counter, 2);
  assert.equal(engine.getState().revision, 1);
  assert.equal(engine.getActionHistory().length, 1);
});

test('illegal actions and actions after conclusion leave state unchanged', () => {
  const engine = Engine.create(syntheticModule, 'illegal-actions');
  const before = canonicalJson(engine.exportCheckpoint());
  assert.throws(() => engine.applyAction('not-an-action'), IllegalActionError);
  assert.equal(canonicalJson(engine.exportCheckpoint()), before);
  engine.applyAction(findAction(engine, 'conclude').id);
  assert.equal(engine.getState().status, 'concluded');
  assert.deepEqual(engine.listLegalActions(), []);
  assert.throws(() => engine.applyAction(findAction(Engine.create(syntheticModule, 'other'), 'increment').id), IllegalActionError);
});

test('random draws and rule events are recorded in a valid hash chain', () => {
  const engine = Engine.create(syntheticModule, 'events');
  engine.applyAction(findAction(engine, 'roll').id);
  const checkpoint = engine.exportCheckpoint();
  assert.equal(checkpoint.events.length, 4);
  assert.deepEqual(checkpoint.events.map(event => event.type), [
    'action.applied',
    'random.draw',
    'synthetic.rolled',
    'state.transition',
  ]);
  assert.equal(verifyEventChain(checkpoint.events), checkpoint.events[3]?.hash);
  assert.equal(checkpoint.events[1]?.data.sides, 6);
  assert.equal(checkpoint.events[1]?.data.value, engine.getState().lastDie);
  const tampered = cloneJson(checkpoint.events);
  const first = tampered[0];
  assert.ok(first);
  first.data = { tampered: true };
  assert.throws(() => verifyEventChain(tampered), /hash mismatch/);
});

test('save/load round trips work at initial and mid-history checkpoints', () => {
  const engine = Engine.create(syntheticModule, 'checkpoint-seed');
  const initialSave = parseSave(serializeSave(createSaveFile(engine)), syntheticModule);
  assert.deepEqual(verifyReplay(initialSave, syntheticModule), {
    verified: true,
    actionCount: 0,
    eventCount: 0,
    finalStateHash: hashJson(engine.getState()),
  });

  engine.applyAction(findAction(engine, 'increment', 1).id);
  engine.applyAction(findAction(engine, 'roll').id);
  const save = createSaveFile(engine);
  const loaded = loadEngine(parseSave(serializeSave(save), syntheticModule), syntheticModule);
  assert.equal(loaded.verification.verified, true);
  assert.equal(loaded.verification.actionCount, 2);
  assert.deepEqual(loaded.engine.getState(), engine.getState());
  assert.deepEqual(loaded.engine.getRandomState(), engine.getRandomState());

  loaded.engine.applyAction(findAction(loaded.engine, 'conclude').id);
  const continued = createSaveFile(loaded.engine);
  assert.equal(verifyReplay(continued, syntheticModule).actionCount, 3);
  assert.equal(continued.state.status, 'concluded');
});

test('save validation detects state, action, event, and RNG tampering', () => {
  const engine = Engine.create(syntheticModule, 'tamper-seed');
  engine.applyAction(findAction(engine, 'roll').id);
  const save = createSaveFile(engine);

  const badState = cloneJson(save);
  badState.state.counter += 1;
  assert.throws(() => verifyReplay(badState, syntheticModule), SaveValidationError);

  const badAction = cloneJson(save);
  const action = badAction.actions[0];
  assert.ok(action);
  action.payload = { tampered: true };
  assert.throws(() => verifyReplay(badAction, syntheticModule), SaveValidationError);

  const badEvent = cloneJson(save);
  const event = badEvent.events[0];
  assert.ok(event);
  event.data = { tampered: true };
  assert.throws(() => verifyReplay(badEvent, syntheticModule), SaveValidationError);

  const badRandom = cloneJson(save);
  badRandom.randomState.drawCount += 1;
  assert.throws(() => verifyReplay(badRandom, syntheticModule), ReplayDivergenceError);
});

test('replay detects rules behavior divergence even with unchanged metadata', () => {
  const engine = Engine.create(syntheticModule, 'divergence-seed');
  engine.applyAction(findAction(engine, 'increment', 1).id);
  const save = createSaveFile(engine);
  const divergentModule: RulesModule<SyntheticState> = {
    ...syntheticModule,
    applyAction(state, action, context) {
      const next = syntheticModule.applyAction(state, action, context);
      return action.type === 'increment' ? { ...next, counter: next.counter + 10 } : next;
    },
  };
  assert.throws(() => verifyReplay(save, divergentModule), /final state diverges/);
});

test('a rules failure after a random draw is atomic', () => {
  const failingModule: RulesModule<SyntheticState> = {
    ...syntheticModule,
    applyAction(_state, _action, context) {
      context.rollDie(6, 'synthetic.failure');
      throw new Error('intentional synthetic failure');
    },
  };
  const engine = Engine.create(failingModule, 'atomicity');
  const before = canonicalJson(engine.exportCheckpoint());
  assert.throws(() => engine.applyAction(findAction(engine, 'roll').id), /intentional synthetic failure/);
  assert.equal(canonicalJson(engine.exportCheckpoint()), before);
});

test('state invariant and engine-owned revision failures are loud and atomic', () => {
  const invalidModule: RulesModule<SyntheticState> = {
    ...syntheticModule,
    applyAction(state, action, context) {
      const next = syntheticModule.applyAction(state, action, context);
      return { ...next, counter: -1 };
    },
  };
  const invalidEngine = Engine.create(invalidModule, 'invariant');
  const before = canonicalJson(invalidEngine.exportCheckpoint());
  assert.throws(() => invalidEngine.applyAction(findAction(invalidEngine, 'increment').id), RuleApplicationError);
  assert.equal(canonicalJson(invalidEngine.exportCheckpoint()), before);

  const revisionModule: RulesModule<SyntheticState> = {
    ...syntheticModule,
    applyAction(state, action, context) {
      return { ...syntheticModule.applyAction(state, action, context), revision: state.revision + 1 };
    },
  };
  const revisionEngine = Engine.create(revisionModule, 'revision');
  assert.throws(() => revisionEngine.applyAction(findAction(revisionEngine, 'increment').id), /engine owns/);
});

test('player views redact hidden state and cannot mutate the engine', () => {
  const engine = Engine.create(syntheticModule, 'views');
  const referee = engine.getView('referee') as SyntheticState;
  const commonwealth = engine.getView('commonwealth') as SyntheticState;
  assert.equal(referee.secret, 'classified');
  assert.equal(commonwealth.secret, 'redacted');
  assert.throws(() => {
    commonwealth.counter = 99;
  }, TypeError);
  const stateCopy = engine.getState();
  stateCopy.counter = 99;
  assert.equal(engine.getState().counter, 0);
});

test('base state invariants reject invalid positions and results', () => {
  const state = syntheticModule.createInitialState('invariants');
  assert.doesNotThrow(() => validateEngineState(state));
  assert.throws(() => validateEngineState({ ...state, turn: 112 }), /1 to 111/);
  assert.throws(() => validateEngineState({ ...state, operationStage: 4 as 1 }), /Operations Stage/);
  assert.throws(() => validateEngineState({ ...state, status: 'concluded' }), /must have a result/);
});
