import { canonicalJson, cloneJson, deepFreeze, hashJson } from './json.js';
import type { JsonObject } from './json.js';
import type { OperationsStage, Actor } from './types.js';

export interface EventPosition {
  turn: number;
  operationStage: OperationsStage;
  phase: string;
  activePlayer: Actor;
}

export interface GameEvent {
  sequence: number;
  previousHash: string;
  hash: string;
  revision: number;
  position: EventPosition;
  type: string;
  ruleId: string;
  actionId: string | null;
  data: JsonObject;
}

export type EventDraft = Omit<GameEvent, 'sequence' | 'previousHash' | 'hash'>;

export const EVENT_GENESIS_HASH = '0'.repeat(64);

export function createEventDraft(
  position: EventPosition,
  revision: number,
  type: string,
  ruleId: string,
  data: JsonObject,
  actionId: string | null = null,
): EventDraft {
  if (type.length === 0 || ruleId.length === 0) {
    throw new TypeError('event type and ruleId must be non-empty strings');
  }
  return {
    revision,
    position: { ...position },
    type,
    ruleId,
    actionId,
    data: cloneJson(data),
  };
}

export function sealEvent(draft: EventDraft, sequence: number, previousHash: string): GameEvent {
  const unsigned = { ...draft, sequence, previousHash };
  return deepFreeze({ ...unsigned, hash: hashJson(unsigned) });
}

export function verifyEventChain(events: readonly GameEvent[]): string {
  let previousHash = EVENT_GENESIS_HASH;
  for (let index = 0; index < events.length; index += 1) {
    const event = events[index];
    if (!event) {
      throw new TypeError(`missing event at index ${index}`);
    }
    if (event.sequence !== index) {
      throw new TypeError(`event sequence mismatch at index ${index}`);
    }
    if (event.previousHash !== previousHash) {
      throw new TypeError(`event previous-hash mismatch at sequence ${index}`);
    }
    const { hash, ...unsigned } = event;
    const expectedHash = hashJson(unsigned);
    if (hash !== expectedHash) {
      throw new TypeError(`event hash mismatch at sequence ${index}`);
    }
    canonicalJson(event.data);
    previousHash = hash;
  }
  return previousHash;
}
