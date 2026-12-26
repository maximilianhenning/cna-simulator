import assert from 'node:assert/strict';

import type { ActionSeed } from '../src/engine/actions.js';
import { createAction } from '../src/engine/actions.js';
import type { Action } from '../src/engine/actions.js';
import type { EngineCheckpoint, RulesContext } from '../src/engine/engine.js';
import type { JsonObject } from '../src/engine/json.js';
import type { GraphContext, PhaseCursor } from '../src/engine/cna/phase-graph.js';
import { currentActivePlayer, currentPhaseId } from '../src/engine/cna/phase-graph.js';
import type { CnaModule } from '../src/engine/cna/module.js';
import type { CNAState } from '../src/engine/cna/state.js';
import { deriveGraphContext } from '../src/engine/cna/state.js';
import type { WeatherDetermination } from '../src/scenario/weather.js';
import { seasonForGameTurn } from '../src/scenario/weather.js';

/**
 * Synthetic fixtures for CNA module tests. These are explicitly synthetic:
 * they position the phase cursor and initiative/weather sub-state directly
 * instead of assembling the official Section 60 setup (which is blocked on
 * missing canonical data, see CNA_SETUP_BLOCKERS). Mechanics exercised
 * through these fixtures are canonical; the fixtures themselves are not
 * canonical game states.
 */

export function makeGraphContext(overrides: Partial<GraphContext> = {}): GraphContext {
  return {
    playerA: 'axis',
    playerB: 'commonwealth',
    initiativeWinner: 'axis',
    conditions: {
      'land-support-missions-assigned': false,
      'no-combat-in-current-operations-stage': true,
      'player-a-commonwealth': false,
    },
    ...overrides,
  };
}

export function cursorAt(stageInstanceId: string, childIndex = 0): PhaseCursor {
  return {
    stageInstanceId,
    path: [{ nodeId: stageInstanceId, childIndex, swapIndex: 0, cycleIndex: 0, completedChildren: [] }],
  };
}

export function makeCnaState(module: CnaModule, overrides: Partial<CNAState> = {}): CNAState {
  const base = module.createInitialState('synthetic-fixture-seed');
  const merged: CNAState = { ...base, ...overrides };
  const context = deriveGraphContext(merged);
  return {
    ...merged,
    phase: currentPhaseId(merged.cursor, context),
    activePlayer: currentActivePlayer(merged.cursor, context),
  };
}

export function checkpointAt(state: CNAState, seed = 'synthetic-checkpoint-seed'): EngineCheckpoint<CNAState> {
  return {
    initialState: state,
    initialRandomState: { seed, drawCount: 0 },
    state,
    randomState: { seed, drawCount: 0 },
    actions: [],
    events: [],
  };
}

export interface RecordedEvent {
  ruleId: string;
  type: string;
  data: JsonObject | undefined;
}

export class ScriptedRulesContext implements RulesContext {
  readonly events: RecordedEvent[] = [];
  private index = 0;

  constructor(private readonly dice: readonly number[]) {}

  rollDie(sides: number, ruleId: string, data: JsonObject = {}): number {
    assert.equal(sides, 6);
    if (this.index >= this.dice.length) {
      throw new Error('no scripted die remains');
    }
    const value = this.dice[this.index] as number;
    this.index += 1;
    this.events.push({ ruleId, type: 'random.draw', data: { ...data, sides, value } });
    return value;
  }

  emit(ruleId: string, type: string, data?: JsonObject): void {
    this.events.push({ ruleId, type, data });
  }

  get drawCount(): number {
    return this.index;
  }
}

export function findSeed(seeds: readonly ActionSeed[], ruleId: string): ActionSeed {
  const seed = seeds.find(candidate => candidate.ruleId === ruleId);
  assert.ok(seed, `expected a legal action with rule ID ${ruleId}`);
  return seed;
}

export function toAction(seed: ActionSeed): Action {
  return createAction(seed);
}

export function makeWeatherDetermination(turn: number, operationStage: 1 | 2 | 3): WeatherDetermination {
  return {
    turn,
    operationStage,
    season: seasonForGameTurn(turn),
    dice: [1, 1],
    weatherDie: 11,
    weather: 'normal',
    locationDie: null,
    foulWeatherMapSections: [],
    mapWeather: { A: 'normal', B: 'normal', C: 'normal', D: 'normal', E: 'normal' },
    projectRulingIds: [],
  };
}
