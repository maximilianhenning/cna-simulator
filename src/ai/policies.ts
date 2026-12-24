import { deepFreeze, hashJson } from '../engine/json.js';
import { SeededRandom } from '../engine/random.js';
import type { Action } from '../engine/actions.js';
import type { EngineState } from '../engine/types.js';

export interface PolicyContext<S extends EngineState> {
  readonly seed: string;
  readonly state: Readonly<S>;
  readonly stateHash: string;
  readonly legalActions: readonly Action[];
}

export interface Policy<S extends EngineState> {
  readonly id: string;
  selectAction(context: PolicyContext<S>): string;
}

export class RandomLegalPolicy<S extends EngineState> implements Policy<S> {
  readonly id = 'random-legal-v1';

  selectAction(context: PolicyContext<S>): string {
    const actions = orderedActions(context.legalActions);
    if (actions.length === 0) {
      throw new RangeError('random-legal policy requires at least one legal action');
    }
    const random = new SeededRandom(hashJson({
      domain: 'cna-simulator-random-legal-policy-v1',
      seed: context.seed,
      stateHash: context.stateHash,
    }));
    const action = actions[random.int(actions.length)];
    if (!action) {
      throw new TypeError('random-legal policy failed to select an action');
    }
    return action.id;
  }
}

export class LexicalLegalPolicy<S extends EngineState> implements Policy<S> {
  readonly id = 'lexical-legal-v1';

  selectAction(context: PolicyContext<S>): string {
    const action = orderedActions(context.legalActions)[0];
    if (!action) {
      throw new RangeError('lexical-legal policy requires at least one legal action');
    }
    return action.id;
  }
}

function orderedActions(actions: readonly Action[]): Action[] {
  return deepFreeze(actions.slice().sort((left, right) => left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
}
