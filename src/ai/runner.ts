import { IllegalActionError, Engine } from '../engine/engine.js';
import type { RulesModule } from '../engine/engine.js';
import { cloneJson, deepFreeze } from '../engine/json.js';
import type { Actor, EngineState, GameResult, OperationsStage, Side } from '../engine/types.js';
import type { Policy } from './policies.js';

export type UnfinishedReason =
  | 'action-limit'
  | 'no-legal-actions'
  | 'illegal-action-limit'
  | 'pass-limit'
  | 'policy-error';

export interface AutonomousRunOptions<S extends EngineState> {
  readonly module: RulesModule<S>;
  readonly policy: Policy<S>;
  readonly seed: string;
  readonly maxActions: number;
  readonly maxIllegalActionAttempts?: number;
  readonly maxConsecutivePassActions?: number;
  readonly passActionTypes?: readonly string[];
}

export interface AutonomousRunReport<S extends EngineState> {
  readonly scenarioId: string;
  readonly rulesVersion: string;
  readonly seed: string;
  readonly policyId: string;
  readonly status: 'concluded' | 'unfinished';
  readonly winner: Side | 'draw' | null;
  readonly result: GameResult | null;
  readonly unfinishedReason: UnfinishedReason | null;
  readonly policyError: string | null;
  readonly turn: number;
  readonly operationStage: OperationsStage;
  readonly phase: string;
  readonly activePlayer: Actor;
  readonly actionsApplied: number;
  readonly illegalActionAttempts: number;
  readonly policyStallCount: number;
  readonly consecutivePassActions: number;
  readonly maxConsecutivePassActionsObserved: number;
  readonly randomDrawCount: number;
  readonly ruleEventCounts: Readonly<Record<string, number>>;
  readonly finalStateHash: string;
  readonly finalState: S;
}

export interface AutonomousRunResult<S extends EngineState> {
  readonly engine: Engine<S>;
  readonly report: AutonomousRunReport<S>;
}

export function runAutonomousGame<S extends EngineState>(
  options: AutonomousRunOptions<S>,
): AutonomousRunResult<S> {
  const maxIllegalActionAttempts = options.maxIllegalActionAttempts ?? 3;
  const maxConsecutivePassActions = options.maxConsecutivePassActions ?? 100;
  const passActionTypes = new Set(options.passActionTypes ?? ['pass']);
  assertPositiveInteger(options.maxActions, 'maxActions');
  assertPositiveInteger(maxIllegalActionAttempts, 'maxIllegalActionAttempts');
  assertPositiveInteger(maxConsecutivePassActions, 'maxConsecutivePassActions');
  if (options.policy.id.length === 0) {
    throw new TypeError('policy ID must be non-empty');
  }

  const engine = Engine.create(options.module, options.seed);
  let illegalActionAttempts = 0;
  let policyStallCount = 0;
  let consecutivePassActions = 0;
  let maxConsecutivePassActionsObserved = 0;
  let unfinishedReason: UnfinishedReason | null = null;
  let policyError: string | null = null;

  while (engine.getState().status === 'active') {
    const actionsApplied = engine.getActionHistory().length;
    if (actionsApplied >= options.maxActions) {
      unfinishedReason = 'action-limit';
      break;
    }
    const legalActions = deepFreeze(engine.listLegalActions());
    if (legalActions.length === 0) {
      unfinishedReason = 'no-legal-actions';
      policyStallCount += 1;
      break;
    }

    let selectedActionId: string;
    try {
      selectedActionId = options.policy.selectAction({
        seed: options.seed,
        state: deepFreeze(engine.getState()),
        stateHash: engine.getStateHash(),
        legalActions,
      });
    } catch (error) {
      unfinishedReason = 'policy-error';
      policyError = error instanceof Error ? error.message : String(error);
      policyStallCount += 1;
      break;
    }

    try {
      const applied = engine.applyAction(selectedActionId);
      if (passActionTypes.has(applied.type)) {
        consecutivePassActions += 1;
        maxConsecutivePassActionsObserved = Math.max(maxConsecutivePassActionsObserved, consecutivePassActions);
      } else {
        consecutivePassActions = 0;
      }
    } catch (error) {
      if (!(error instanceof IllegalActionError)) {
        throw error;
      }
      illegalActionAttempts += 1;
      if (illegalActionAttempts >= maxIllegalActionAttempts) {
        unfinishedReason = 'illegal-action-limit';
        policyStallCount += 1;
        break;
      }
      continue;
    }

    if (engine.getState().status === 'active' && consecutivePassActions >= maxConsecutivePassActions) {
      unfinishedReason = 'pass-limit';
      policyStallCount += 1;
      break;
    }
  }

  const state = engine.getState();
  const result = cloneJson(state.result);
  const report: AutonomousRunReport<S> = {
    scenarioId: engine.scenarioId,
    rulesVersion: engine.rulesVersion,
    seed: options.seed,
    policyId: options.policy.id,
    status: state.status === 'concluded' ? 'concluded' : 'unfinished',
    winner: result?.winner ?? null,
    result,
    unfinishedReason: state.status === 'concluded' ? null : unfinishedReason,
    policyError,
    turn: state.turn,
    operationStage: state.operationStage,
    phase: state.phase,
    activePlayer: state.activePlayer,
    actionsApplied: engine.getActionHistory().length,
    illegalActionAttempts,
    policyStallCount,
    consecutivePassActions,
    maxConsecutivePassActionsObserved,
    randomDrawCount: engine.getRandomState().drawCount,
    ruleEventCounts: countRuleEvents(engine),
    finalStateHash: engine.getStateHash(),
    finalState: state,
  };
  if (report.status === 'unfinished' && report.unfinishedReason === null) {
    throw new TypeError('unfinished autonomous run has no termination reason');
  }
  return { engine, report };
}

function countRuleEvents<S extends EngineState>(engine: Engine<S>): Record<string, number> {
  const counts: Record<string, number> = {};
  const infrastructureTypes = new Set(['action.applied', 'random.draw', 'state.transition']);
  for (const event of engine.exportCheckpoint().events) {
    if (infrastructureTypes.has(event.type)) {
      continue;
    }
    const key = `${event.type}:${event.ruleId}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${name} must be a positive safe integer; received ${value}`);
  }
}
