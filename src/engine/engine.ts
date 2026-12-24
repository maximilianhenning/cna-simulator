import { createAction, validateAction } from './actions.js';
import type { Action, ActionSeed } from './actions.js';
import { createEventDraft, sealEvent, verifyEventChain } from './events.js';
import type { EventDraft, EventPosition, GameEvent } from './events.js';
import { cloneJson, deepFreeze, hashJson } from './json.js';
import type { JsonObject } from './json.js';
import { SeededRandom, validateRandomState } from './random.js';
import type { RandomState } from './random.js';
import { validateEngineState } from './types.js';
import type { EngineState, Side } from './types.js';

export interface RulesContext {
  rollDie(sides: number, ruleId: string, data?: JsonObject): number;
  emit(ruleId: string, type: string, data?: JsonObject): void;
}

export interface RulesModule<S extends EngineState> {
  readonly scenarioId: string;
  readonly rulesVersion: string;
  createInitialState(seed: string): S;
  listLegalActions(state: Readonly<S>): readonly ActionSeed[];
  applyAction(state: Readonly<S>, action: Readonly<Action>, context: RulesContext): S;
  validateState(state: Readonly<S>): void;
  getPlayerView(state: Readonly<S>, viewer: Side | 'referee'): unknown;
}

export interface EngineCheckpoint<S extends EngineState> {
  initialState: S;
  initialRandomState: RandomState;
  state: S;
  randomState: RandomState;
  actions: Action[];
  events: GameEvent[];
}

export class IllegalActionError extends Error {
  readonly actionId: string;

  constructor(actionId: string) {
    super(`illegal or unknown action ID ${actionId}`);
    this.name = 'IllegalActionError';
    this.actionId = actionId;
  }
}

export class RuleApplicationError extends Error {
  readonly actionId: string;

  constructor(actionId: string, cause: unknown) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    super(`rule application failed for ${actionId}: ${detail}`, { cause });
    this.name = 'RuleApplicationError';
    this.actionId = actionId;
  }
}

export class Engine<S extends EngineState> {
  readonly scenarioId: string;
  readonly rulesVersion: string;
  private readonly module: RulesModule<S>;
  private readonly initialState: S;
  private readonly initialRandomState: RandomState;
  private state: S;
  private random: SeededRandom;
  private actions: Action[];
  private events: GameEvent[];

  private constructor(module: RulesModule<S>, checkpoint: EngineCheckpoint<S>) {
    this.module = module;
    this.scenarioId = module.scenarioId;
    this.rulesVersion = module.rulesVersion;
    this.initialState = deepFreeze(cloneJson(checkpoint.initialState));
    this.initialRandomState = { ...checkpoint.initialRandomState };
    this.state = deepFreeze(cloneJson(checkpoint.state));
    this.random = new SeededRandom(checkpoint.randomState);
    this.actions = cloneJson(checkpoint.actions);
    this.events = cloneJson(checkpoint.events);
  }

  static create<S extends EngineState>(module: RulesModule<S>, seed: string): Engine<S> {
    const random = new SeededRandom(seed);
    const initialState = module.createInitialState(seed);
    const initialRandomState = random.getState();
    const checkpoint: EngineCheckpoint<S> = {
      initialState,
      initialRandomState,
      state: initialState,
      randomState: initialRandomState,
      actions: [],
      events: [],
    };
    const engine = new Engine(module, checkpoint);
    engine.assertValidState(engine.initialState);
    engine.assertValidState(engine.state);
    return engine;
  }

  static fromCheckpoint<S extends EngineState>(
    module: RulesModule<S>,
    checkpoint: EngineCheckpoint<S>,
  ): Engine<S> {
    for (const action of checkpoint.actions) {
      validateAction(action);
    }
    verifyEventChain(checkpoint.events);
    validateRandomState(checkpoint.initialRandomState);
    validateRandomState(checkpoint.randomState);
    const engine = new Engine(module, checkpoint);
    engine.assertValidState(engine.initialState);
    engine.assertValidState(engine.state);
    return engine;
  }

  getState(): S {
    return cloneJson(this.state);
  }

  getRandomState(): RandomState {
    return this.random.getState();
  }

  getStateHash(): string {
    return hashJson(this.state);
  }

  getActionHistory(): Action[] {
    return cloneJson(this.actions);
  }

  getRecentEvents(limit = 10): GameEvent[] {
    if (!Number.isSafeInteger(limit) || limit < 0) {
      throw new RangeError('event limit must be a non-negative safe integer');
    }
    return cloneJson(this.events.slice(Math.max(0, this.events.length - limit)));
  }

  getView(viewer: Side | 'referee'): unknown {
    if (viewer !== 'referee' && viewer !== 'axis' && viewer !== 'commonwealth') {
      throw new TypeError(`invalid view ${viewer}`);
    }
    return deepFreeze(cloneJson(this.module.getPlayerView(this.state, viewer)));
  }

  listLegalActions(): Action[] {
    if (this.state.status === 'concluded') {
      return [];
    }
    const actions = this.module.listLegalActions(this.state).map(seed => createAction(seed));
    const ids = new Set<string>();
    for (const action of actions) {
      if (ids.has(action.id)) {
        throw new TypeError(`duplicate legal action ID ${action.id}`);
      }
      ids.add(action.id);
    }
    return actions.sort((left, right) => left.id < right.id ? -1 : left.id > right.id ? 1 : 0);
  }

  applyAction(actionId: string): Action {
    const action = this.listLegalActions().find(candidate => candidate.id === actionId);
    if (!action) {
      throw new IllegalActionError(actionId);
    }
    const previousState = this.state;
    const workingRandom = new SeededRandom(this.random.getState());
    const drafts: EventDraft[] = [
      createEventDraft(
        positionOf(previousState),
        previousState.revision,
        'action.applied',
        action.ruleId,
        { action: cloneJson(action) as unknown as JsonObject },
        action.id,
      ),
    ];
    const context: RulesContext = {
      rollDie: (sides, ruleId, data = {}) => {
        const value = workingRandom.die(sides);
        drafts.push(createEventDraft(
          positionOf(previousState),
          previousState.revision,
          'random.draw',
          ruleId,
          { ...data, sides, value, drawCount: workingRandom.getState().drawCount },
          action.id,
        ));
        return value;
      },
      emit: (ruleId, type, data = {}) => {
        drafts.push(createEventDraft(
          positionOf(previousState),
          previousState.revision,
          type,
          ruleId,
          data,
          action.id,
        ));
      },
    };

    try {
      const candidate = this.module.applyAction(previousState, action, context);
      if (candidate.revision !== previousState.revision) {
        throw new TypeError('rules modules must not change revision; the engine owns it');
      }
      const nextState = { ...candidate, revision: previousState.revision + 1 };
      this.assertValidState(nextState);
      const committedState = deepFreeze(cloneJson(nextState));
      drafts.push(createEventDraft(
        positionOf(committedState),
        committedState.revision,
        'state.transition',
        action.ruleId,
        { stateHash: hashJson(committedState) },
        action.id,
      ));

      let previousHash: string;
      if (this.events.length === 0) {
        previousHash = '0'.repeat(64);
      } else {
        const head = this.events[this.events.length - 1];
        if (!head) {
          throw new TypeError('event chain head is missing');
        }
        previousHash = head.hash;
      }
      let sequence = this.events.length;
      const sealed = drafts.map(draft => {
        const event = sealEvent(draft, sequence, previousHash);
        sequence += 1;
        previousHash = event.hash;
        return event;
      });
      this.state = committedState;
      this.random = workingRandom;
      this.actions.push(cloneJson(action));
      this.events.push(...sealed);
      return action;
    } catch (error) {
      if (error instanceof RuleApplicationError) {
        throw error;
      }
      throw new RuleApplicationError(action.id, error);
    }
  }

  exportCheckpoint(): EngineCheckpoint<S> {
    return cloneJson({
      initialState: this.initialState,
      initialRandomState: this.initialRandomState,
      state: this.state,
      randomState: this.random.getState(),
      actions: this.actions,
      events: this.events,
    });
  }

  private assertValidState(state: Readonly<S>): void {
    validateEngineState(state);
    this.module.validateState(state);
  }
}

function positionOf(state: EngineState): EventPosition {
  return {
    turn: state.turn,
    operationStage: state.operationStage,
    phase: state.phase,
    activePlayer: state.activePlayer,
  };
}

