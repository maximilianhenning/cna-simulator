import { canonicalJson, deepFreeze, hashJson, isJsonObject } from './json.js';
import type { JsonObject } from './json.js';
import type { Actor } from './types.js';

export interface ActionSeed {
  ruleId: string;
  type: string;
  actor: Actor;
  payload: JsonObject;
}

export interface Action extends ActionSeed {
  id: string;
}

export function actionSemantics(action: ActionSeed): ActionSeed {
  return {
    ruleId: action.ruleId,
    type: action.type,
    actor: action.actor,
    payload: action.payload,
  };
}

export function computeActionId(action: ActionSeed): string {
  return hashJson(actionSemantics(action));
}

export function createAction(seed: ActionSeed): Action {
  validateActionSeed(seed);
  return deepFreeze({ ...seed, id: computeActionId(seed) });
}

export function validateAction(action: Action): void {
  validateActionSeed(action);
  if (typeof action.id !== 'string' || action.id !== computeActionId(action)) {
    throw new TypeError('action ID does not match its canonical semantics');
  }
}

export function validateActionSeed(seed: ActionSeed): void {
  if (typeof seed.ruleId !== 'string' || seed.ruleId.length === 0) {
    throw new TypeError('action ruleId must be a non-empty string');
  }
  if (typeof seed.type !== 'string' || seed.type.length === 0) {
    throw new TypeError('action type must be a non-empty string');
  }
  if (!['axis', 'commonwealth', 'system'].includes(seed.actor)) {
    throw new TypeError(`invalid action actor ${seed.actor}`);
  }
  if (!isJsonObject(seed.payload)) {
    throw new TypeError('action payload must be a JSON object');
  }
  canonicalJson(seed.payload);
}

