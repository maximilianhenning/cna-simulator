import { validateAction } from './actions.js';
import { Engine } from './engine.js';
import type { EngineCheckpoint, RulesModule } from './engine.js';
import { verifyEventChain } from './events.js';
import { canonicalJson, cloneJson, hashJson, isJsonObject } from './json.js';
import { validateRandomState } from './random.js';
import { validateEngineState } from './types.js';
import type { EngineState } from './types.js';

export const SAVE_FORMAT = 'cna-simulator-save';
export const SAVE_VERSION = 1;

export interface SaveFile<S extends EngineState> extends EngineCheckpoint<S> {
  format: typeof SAVE_FORMAT;
  version: typeof SAVE_VERSION;
  scenarioId: string;
  rulesVersion: string;
  seed: string;
  initialStateHash: string;
  stateHash: string;
}

export interface ReplayVerification {
  verified: true;
  actionCount: number;
  eventCount: number;
  finalStateHash: string;
}

export class SaveValidationError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'SaveValidationError';
  }
}

export class ReplayDivergenceError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ReplayDivergenceError';
  }
}

export function createSaveFile<S extends EngineState>(engine: Engine<S>): SaveFile<S> {
  const checkpoint = engine.exportCheckpoint();
  const save: SaveFile<S> = {
    ...checkpoint,
    format: SAVE_FORMAT,
    version: SAVE_VERSION,
    scenarioId: engine.scenarioId,
    rulesVersion: engine.rulesVersion,
    seed: checkpoint.initialRandomState.seed,
    initialStateHash: hashJson(checkpoint.initialState),
    stateHash: hashJson(checkpoint.state),
  };
  return cloneJson(validateSaveFile(save));
}

export function validateSaveFile<S extends EngineState>(
  value: unknown,
  module?: RulesModule<S>,
): SaveFile<S> {
  try {
    if (!isJsonObject(value)) {
      throw new TypeError('save file must be a JSON object');
    }
    if (value.format !== SAVE_FORMAT || value.version !== SAVE_VERSION) {
      throw new TypeError(`unsupported save format/version ${String(value.format)}/${String(value.version)}`);
    }
    for (const key of ['scenarioId', 'rulesVersion', 'seed', 'initialStateHash', 'stateHash'] as const) {
      if (typeof value[key] !== 'string' || value[key].length === 0) {
        throw new TypeError(`save field ${key} must be a non-empty string`);
      }
    }
    const save = value as unknown as SaveFile<S>;
    if (!Array.isArray(save.actions) || !Array.isArray(save.events)) {
      throw new TypeError('save actions and events must be arrays');
    }
    for (const action of save.actions) {
      validateAction(action);
    }
    verifyEventChain(save.events);
    validateRandomState(save.initialRandomState);
    validateRandomState(save.randomState);
    if (save.seed !== save.initialRandomState.seed || save.seed !== save.randomState.seed) {
      throw new TypeError('save seed does not match both RNG checkpoints');
    }
    if (save.initialStateHash !== hashJson(save.initialState) || save.stateHash !== hashJson(save.state)) {
      throw new TypeError('save state hash mismatch');
    }
    validateEngineState(save.initialState);
    validateEngineState(save.state);
    if (module) {
      if (save.scenarioId !== module.scenarioId || save.rulesVersion !== module.rulesVersion) {
        throw new TypeError('save scenario/rules version does not match the rules module');
      }
      module.validateState(save.initialState);
      module.validateState(save.state);
    }
    return save;
  } catch (error) {
    if (error instanceof SaveValidationError) {
      throw error;
    }
    const detail = error instanceof Error ? error.message : String(error);
    throw new SaveValidationError(`invalid save file: ${detail}`, { cause: error });
  }
}

export function serializeSave<S extends EngineState>(save: SaveFile<S>): string {
  validateSaveFile(save);
  return `${canonicalJson(save)}\n`;
}

export function parseSave<S extends EngineState>(
  text: string,
  module?: RulesModule<S>,
): SaveFile<S> {
  try {
    return validateSaveFile(JSON.parse(text) as unknown, module);
  } catch (error) {
    if (error instanceof SaveValidationError) {
      throw error;
    }
    const detail = error instanceof Error ? error.message : String(error);
    throw new SaveValidationError(`invalid save JSON: ${detail}`, { cause: error });
  }
}

export function verifyReplay<S extends EngineState>(
  value: unknown,
  module: RulesModule<S>,
): ReplayVerification {
  const save = validateSaveFile(value, module);
  const replay = Engine.create(module, save.seed);
  const initialCheckpoint = replay.exportCheckpoint();
  if (canonicalJson(initialCheckpoint.initialState) !== canonicalJson(save.initialState)) {
    throw new ReplayDivergenceError('official initial state diverges from the save checkpoint');
  }
  if (canonicalJson(initialCheckpoint.initialRandomState) !== canonicalJson(save.initialRandomState)) {
    throw new ReplayDivergenceError('initial RNG state diverges from the save checkpoint');
  }

  for (let index = 0; index < save.actions.length; index += 1) {
    const recorded = save.actions[index];
    if (!recorded) {
      throw new ReplayDivergenceError(`missing recorded action at index ${index}`);
    }
    try {
      const applied = replay.applyAction(recorded.id);
      if (canonicalJson(applied) !== canonicalJson(recorded)) {
        throw new ReplayDivergenceError(`action semantics diverged at index ${index}`);
      }
    } catch (error) {
      if (error instanceof ReplayDivergenceError) {
        throw error;
      }
      const detail = error instanceof Error ? error.message : String(error);
      throw new ReplayDivergenceError(`replay diverged at action ${index} (${recorded.id}): ${detail}`, { cause: error });
    }
  }

  const checkpoint = replay.exportCheckpoint();
  if (canonicalJson(checkpoint.state) !== canonicalJson(save.state)) {
    throw new ReplayDivergenceError('final state diverges from the save checkpoint');
  }
  if (canonicalJson(checkpoint.randomState) !== canonicalJson(save.randomState)) {
    throw new ReplayDivergenceError('final RNG state diverges from the save checkpoint');
  }
  if (canonicalJson(checkpoint.actions) !== canonicalJson(save.actions)) {
    throw new ReplayDivergenceError('action history diverges from the save checkpoint');
  }
  if (canonicalJson(checkpoint.events) !== canonicalJson(save.events)) {
    throw new ReplayDivergenceError('event history diverges from the save checkpoint');
  }
  return {
    verified: true,
    actionCount: save.actions.length,
    eventCount: save.events.length,
    finalStateHash: hashJson(checkpoint.state),
  };
}

export function loadEngine<S extends EngineState>(
  value: unknown,
  module: RulesModule<S>,
): { engine: Engine<S>; verification: ReplayVerification } {
  const save = validateSaveFile(value, module);
  const verification = verifyReplay(save, module);
  return { engine: Engine.fromCheckpoint(module, save), verification };
}
