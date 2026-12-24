import type { JsonObject } from './json.js';

export type Side = 'axis' | 'commonwealth';
export type Actor = Side | 'system';
export type OperationsStage = 1 | 2 | 3;

export interface Position {
  turn: number;
  operationStage: OperationsStage;
  phase: string;
  activePlayer: Actor;
}

export interface PendingDecision {
  id: string;
  actor: Actor;
  ruleId: string;
  payload: JsonObject;
}

export interface GameResult {
  winner: Side | 'draw';
  reasonRuleId: string;
  turn: number;
  operationStage: OperationsStage;
  victoryPoints: Record<Side, number>;
}

export interface EngineState extends Position {
  revision: number;
  pendingDecisions: PendingDecision[];
  status: 'active' | 'concluded';
  result: GameResult | null;
}

export class StateInvariantError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StateInvariantError';
  }
}

export function otherSide(side: Side): Side {
  return side === 'axis' ? 'commonwealth' : 'axis';
}

export function validateEngineState(state: EngineState): void {
  if (!Number.isSafeInteger(state.turn) || state.turn < 1 || state.turn > 111) {
    throw new StateInvariantError(`turn must be an integer from 1 to 111; received ${state.turn}`);
  }
  if (state.operationStage !== 1 && state.operationStage !== 2 && state.operationStage !== 3) {
    throw new StateInvariantError(`invalid Operations Stage ${state.operationStage}`);
  }
  if (typeof state.phase !== 'string' || state.phase.length === 0) {
    throw new StateInvariantError('phase must be a non-empty string');
  }
  if (!['axis', 'commonwealth', 'system'].includes(state.activePlayer)) {
    throw new StateInvariantError(`invalid active player ${state.activePlayer}`);
  }
  if (!Number.isSafeInteger(state.revision) || state.revision < 0) {
    throw new StateInvariantError(`revision must be a non-negative safe integer; received ${state.revision}`);
  }
  if (!Array.isArray(state.pendingDecisions)) {
    throw new StateInvariantError('pendingDecisions must be an array');
  }
  const decisionIds = new Set<string>();
  for (const decision of state.pendingDecisions) {
    if (typeof decision.id !== 'string' || decision.id.length === 0 || decisionIds.has(decision.id)) {
      throw new StateInvariantError(`missing or duplicate pending decision ID ${decision.id}`);
    }
    decisionIds.add(decision.id);
    if (typeof decision.ruleId !== 'string' || decision.ruleId.length === 0) {
      throw new StateInvariantError(`pending decision ${decision.id} has no rule ID`);
    }
    if (!['axis', 'commonwealth', 'system'].includes(decision.actor)) {
      throw new StateInvariantError(`pending decision ${decision.id} has an invalid actor`);
    }
    if (typeof decision.payload !== 'object' || decision.payload === null || Array.isArray(decision.payload)) {
      throw new StateInvariantError(`pending decision ${decision.id} payload must be an object`);
    }
  }
  if (state.status === 'active' && state.result !== null) {
    throw new StateInvariantError('an active state cannot have a result');
  }
  if (state.status === 'concluded') {
    if (state.result === null) {
      throw new StateInvariantError('a concluded state must have a result');
    }
    if (state.result.turn !== state.turn || state.result.operationStage !== state.operationStage) {
      throw new StateInvariantError('result position does not match the concluded state');
    }
    if (typeof state.result.reasonRuleId !== 'string' || state.result.reasonRuleId.length === 0) {
      throw new StateInvariantError('a result must cite its reason rule ID');
    }
    if (!['axis', 'commonwealth', 'draw'].includes(state.result.winner)) {
      throw new StateInvariantError(`invalid result winner ${state.result.winner}`);
    }
    if (state.pendingDecisions.length !== 0) {
      throw new StateInvariantError('a concluded state cannot have pending decisions');
    }
    for (const side of ['axis', 'commonwealth'] as const) {
      const points = state.result.victoryPoints[side];
      if (!Number.isFinite(points) || points < 0) {
        throw new StateInvariantError(`invalid ${side} victory points ${points}`);
      }
    }
  } else if (state.status !== 'active') {
    throw new StateInvariantError(`invalid game status ${state.status}`);
  }
}
