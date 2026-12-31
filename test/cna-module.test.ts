import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CnaModule,
  Engine,
  IllegalActionError,
  MissingCanonicalDataError,
  MissingMapDataError,
  RuleApplicationError,
  SeededRandom,
  UnimplementedMechanicError,
  createSaveFile,
  loadEngine,
  parseSave,
  serializeSave,
  verifyReplay,
  FOUL_WEATHER_LOCATION_TABLE,
  seasonForGameTurn,
  weatherForDice,
} from '../src/index.js';
import type { ActionSeed, CNAState, CNAUnitState } from '../src/index.js';
import {
  checkpointAt,
  cursorAt,
  findSeed,
  makeCnaState,
  ScriptedRulesContext,
  toAction,
} from './cna-fixtures.js';

const module_ = new CnaModule();

function syntheticUnit(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return {
    id: 'synthetic-unit',
    side: 'axis',
    label: 'Synthetic Unit (synthetic fixture)',
    hexId: 'C0101',
    assignedToUnitId: null,
    attachedToUnitId: null,
    capability: { cpa: 8, expendedCp: 0, cohesionLevel: 0 },
    stackingPoints: 1,
    motorized: false,
    engineer: false,
    conductingTraining: false,
    rawDefensiveCaPoints: 12,
    combatUnit: true,
    haltedByZocThisSegment: false,
    status: 'active',
    ...overrides,
  };
}

function determination(turn: number, winner: 'axis' | 'commonwealth') {
  return {
    turn,
    winner,
    ratings: { axis: 1, commonwealth: 3 },
    rounds: [],
    predetermined: turn === 1,
  };
}

function stateAtDeclaration(turn = 1): CNAState {
  return makeCnaState(module_, {
    turn,
    cursor: cursorAt('first-operations-stage', 0),
    initiative: {
      context: {
        rommelOnGameMaps: false,
        germanLandCombatUnitsOnGameMaps: false,
        rommelInGermanyThisTurn: false,
        sources: [{ sourceId: 'S1', pdfPage: 78, reference: '60.31 (synthetic fixture)' }],
      },
      determination: determination(turn, 'axis'),
    },
    pendingDecisions: [{
      id: `initiative-declaration-t${turn}-os1`,
      actor: 'axis',
      ruleId: 'cna.7.11',
      payload: { choices: ['first', 'last'] },
    }],
  });
}

function stateAtWeather(turn = 1, operationStage: 1 | 2 | 3 = 1): CNAState {
  return makeCnaState(module_, {
    turn,
    operationStage,
    cursor: cursorAt('first-operations-stage', 1),
    initiative: {
      context: {
        rommelOnGameMaps: false,
        germanLandCombatUnitsOnGameMaps: false,
        rommelInGermanyThisTurn: false,
        sources: [{ sourceId: 'S1', pdfPage: 78, reference: '60.31 (synthetic fixture)' }],
      },
      determination: determination(turn, 'axis'),
    },
    operationStageOrder: { playerA: 'axis', playerB: 'commonwealth' },
  });
}

test('golden path: Game-Turn 1 initiative is predetermined for the Axis (S1 60.6) and stage 2 blocks loudly', () => {
  const engine = Engine.create(module_, 'golden-turn-1');
  const actions = engine.listLegalActions();
  assert.equal(actions.length, 1);
  const action = actions[0];
  assert.ok(action);
  assert.equal(action.ruleId, 'cna.7.14');
  assert.equal(action.type, 'determine-initiative');
  assert.equal(action.actor, 'system');
  assert.deepEqual(action.payload, { turn: 1 });

  engine.applyAction(action.id);
  const state = engine.getState();
  assert.deepEqual(state.initiative.determination, {
    turn: 1,
    winner: 'axis',
    ratings: { axis: 1, commonwealth: 3 },
    rounds: [],
    predetermined: true,
  });
  assert.equal(engine.getRandomState().drawCount, 0);
  const eventTypes = engine.getRecentEvents(10).map(event => event.type);
  assert.deepEqual(eventTypes, ['action.applied', 'initiative.determined', 'state.transition']);
  assert.equal(state.turn, 1);
  assert.equal(state.operationStage, 1);
  assert.equal(state.phase, 'air-designation');
  assert.equal(state.activePlayer, 'axis');

  assert.throws(() => engine.listLegalActions(), (error: unknown) => {
    assert.ok(error instanceof UnimplementedMechanicError);
    assert.equal(error.nodeId, 'air-designation');
    assert.match(error.message, /S1 PDF 50/);
    return true;
  });
});

test('golden integration: the official S1 7.14 October 1940 example resolves through the module', () => {
  const state = makeCnaState(module_, { turn: 3 });
  const seeds = module_.listLegalActions(state);
  const seed = findSeed(seeds, 'cna.7.14');
  assert.deepEqual(seed.payload, { turn: 3 });
  const context = new ScriptedRulesContext([4, 1]);
  const next = module_.applyAction(state, toAction(seed), context);
  assert.deepEqual(next.initiative.determination, {
    turn: 3,
    winner: 'axis',
    ratings: { axis: 1, commonwealth: 3 },
    rounds: [{ axisDie: 4, commonwealthDie: 1, axisTotal: 5, commonwealthTotal: 4 }],
    predetermined: false,
  });
  assert.equal(context.drawCount, 2);
  const draws = context.events.filter(event => event.type === 'random.draw');
  assert.deepEqual(draws.map(event => event.data?.value), [4, 1]);
  assert.ok(draws.every(event => event.ruleId === 'cna.7.14'));
  assert.ok(context.events.some(event => event.type === 'initiative.determined'));
});

test('integration: tied initiative totals reroll both dice through the module', () => {
  const state = makeCnaState(module_, { turn: 2 });
  const seed = findSeed(module_.listLegalActions(state), 'cna.7.14');
  const context = new ScriptedRulesContext([4, 2, 6, 1]);
  const next = module_.applyAction(state, toAction(seed), context);
  const result = next.initiative.determination;
  assert.ok(result);
  assert.equal(result.winner, 'axis');
  assert.equal(result.rounds.length, 2);
  assert.deepEqual(result.rounds[0], { axisDie: 4, commonwealthDie: 2, axisTotal: 5, commonwealthTotal: 5 });
  assert.deepEqual(result.rounds[1], { axisDie: 6, commonwealthDie: 1, axisTotal: 7, commonwealthTotal: 4 });
  assert.equal(context.drawCount, 4);
});

test('initiative declaration sets Player A/B, clears the pending decision, and advances to weather', () => {
  const state = stateAtDeclaration();
  assert.equal(state.phase, 'initiative-declaration');
  assert.equal(state.activePlayer, 'axis');
  const engine = Engine.fromCheckpoint(module_, checkpointAt(state, 'declaration-seed'));
  const actions = engine.listLegalActions();
  assert.equal(actions.length, 2);
  assert.ok(actions.every(action => action.ruleId === 'cna.7.11' && action.actor === 'axis'));
  const last = actions.find(action => action.payload.choice === 'last');
  assert.ok(last);
  engine.applyAction(last.id);
  const next = engine.getState();
  assert.deepEqual(next.operationStageOrder, { playerA: 'commonwealth', playerB: 'axis' });
  assert.equal(next.phase, 'weather-determination');
  assert.equal(next.activePlayer, 'axis');
  assert.deepEqual(next.pendingDecisions, []);
  const declared = engine.getRecentEvents(10).find(event => event.type === 'initiative.declared');
  assert.ok(declared);
  assert.equal(declared.data.playerA, 'commonwealth');
  assert.equal(declared.data.playerB, 'axis');
});

test('weather determination wires engine RNG, records draws, and stores the determination', () => {
  const state = stateAtWeather();
  const engine = Engine.fromCheckpoint(module_, checkpointAt(state, 'weather-seed'));
  const actions = engine.listLegalActions();
  assert.equal(actions.length, 1);
  const action = actions[0];
  assert.ok(action);
  assert.equal(action.ruleId, 'cna.29.1');
  assert.equal(action.actor, 'axis');

  const rng = new SeededRandom({ seed: 'weather-seed', drawCount: 0 });
  const first = rng.die(6);
  const second = rng.die(6);
  const season = seasonForGameTurn(1);
  const expectedWeather = weatherForDice(season, [first, second]);
  const foul = expectedWeather === 'sandstorm' || expectedWeather === 'rainstorm';
  const locationDie = foul ? rng.die(6) : null;

  engine.applyAction(action.id);
  const next = engine.getState();
  assert.equal(next.weather.determinations.length, 1);
  const result = next.weather.determinations[0];
  assert.ok(result);
  assert.deepEqual(result.dice, [first, second]);
  assert.equal(result.weather, expectedWeather);
  assert.equal(result.locationDie, locationDie);
  assert.equal(result.season, season);
  if (locationDie !== null) {
    const location = FOUL_WEATHER_LOCATION_TABLE.find(entry => entry.die === locationDie);
    assert.ok(location);
    assert.deepEqual(result.foulWeatherMapSections, location.mapSections);
    for (const section of ['A', 'B', 'C', 'D', 'E'] as const) {
      const expected: string = location.mapSections.includes(section) ? expectedWeather : 'normal';
      assert.equal(result.mapWeather[section], expected);
    }
  }
  assert.equal(engine.getRandomState().drawCount, foul ? 3 : 2);
  const draws = engine.getRecentEvents(10).filter(event => event.type === 'random.draw');
  assert.deepEqual(draws.map(event => event.data.value), foul ? [first, second, locationDie] : [first, second]);
  assert.ok(draws.every(event => event.ruleId === 'cna.29.1'));
  assert.ok(engine.getRecentEvents(10).some(event => event.type === 'weather.determined'));
  assert.equal(next.phase, 'organization');
});

test('weather integration boundaries: sandstorm location die and the SI-007 turn-111 ruling tag', () => {
  const sandstormState = stateAtWeather();
  const sandstormSeed = findSeed(module_.listLegalActions(sandstormState), 'cna.29.1');
  const sandstormContext = new ScriptedRulesContext([5, 5, 3]);
  const sandstorm = module_.applyAction(sandstormState, toAction(sandstormSeed), sandstormContext);
  const result = sandstorm.weather.determinations[0];
  assert.ok(result);
  assert.equal(result.season, 'fall');
  assert.equal(result.weather, 'sandstorm');
  assert.equal(result.locationDie, 3);
  assert.deepEqual(result.foulWeatherMapSections, ['D', 'E']);
  assert.deepEqual(result.mapWeather, { A: 'normal', B: 'normal', C: 'normal', D: 'sandstorm', E: 'sandstorm' });
  assert.equal(sandstormContext.drawCount, 3);

  const turn111State = stateAtWeather(111);
  const turn111Seed = findSeed(module_.listLegalActions(turn111State), 'cna.29.1');
  const turn111Context = new ScriptedRulesContext([5, 5, 1]);
  const turn111 = module_.applyAction(turn111State, toAction(turn111Seed), turn111Context);
  const turn111Result = turn111.weather.determinations[0];
  assert.ok(turn111Result);
  assert.equal(turn111Result.season, 'winter');
  assert.equal(turn111Result.weather, 'rainstorm');
  assert.deepEqual(turn111Result.projectRulingIds, ['SI-007']);
});

test('blocked nodes fail loudly; any-order parents expose implemented children and mark blocked siblings', () => {
  const organization = makeCnaState(module_, {
    cursor: cursorAt('first-operations-stage', 2),
    initiative: {
      context: stateAtWeather().initiative.context,
      determination: determination(1, 'axis'),
    },
    operationStageOrder: { playerA: 'axis', playerB: 'commonwealth' },
  });
  assert.equal(organization.phase, 'organization');
  // The reorganization segment is implemented, so the any-order parent
  // generates its actions instead of throwing; blocked siblings keep the
  // phase from completing and surface as 'cna.unimplemented' pending decisions.
  const seeds = module_.listLegalActions(organization);
  assert.equal(seeds.length, 1);
  assert.equal(seeds[0]?.ruleId, 'cna.19.0');
  assert.equal(seeds[0]?.type, 'pass-reorganization');
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(organization, toAction(seeds[0] as ActionSeed), context);
  const markers = next.pendingDecisions.filter(decision => decision.ruleId === 'cna.unimplemented');
  assert.ok(markers.length > 0);
  assert.ok(markers.some(decision => decision.payload.nodeId === 'water-distribution'));
  assert.ok(markers.some(decision => decision.payload.nodeId === 'construction-completion'));
  // With reorganization completed, no implemented child remains: loud failure.
  assert.throws(() => module_.listLegalActions(next), (error: unknown) => {
    assert.ok(error instanceof UnimplementedMechanicError);
    assert.match(error.message, /S1 PDF 66/);
    return true;
  });

  // The movement segment now has a mechanic; with the canonical map missing
  // it fails loudly naming exactly the missing map datasets.
  const movement = makeCnaState(module_, {
    cursor: cursorAt('first-operations-stage', 7),
    initiative: {
      context: stateAtWeather().initiative.context,
      determination: determination(1, 'axis'),
    },
    operationStageOrder: { playerA: 'axis', playerB: 'commonwealth' },
  });
  assert.throws(() => module_.listLegalActions(movement), (error: unknown) => {
    assert.ok(error instanceof MissingMapDataError);
    assert.match(error.message, /map-terrain/);
    assert.match(error.message, /map-adjacency/);
    return true;
  });
});

test('illegal actions are rejected without changing state', () => {
  const state = makeCnaState(module_);
  const context = new ScriptedRulesContext([]);
  assert.throws(
    () => module_.applyAction(state, {
      ruleId: 'cna.7.14',
      type: 'determine-initiative',
      actor: 'system',
      payload: { turn: 99 },
      id: 'bogus-action-id',
    }, context),
    IllegalActionError,
  );
  const engine = Engine.create(module_, 'illegal-action-seed');
  const before = engine.getStateHash();
  assert.throws(() => engine.applyAction('bogus-action-id'), IllegalActionError);
  assert.equal(engine.getStateHash(), before);
});

test('end-of-game-turn advances the turn and resets per-turn state', () => {
  const state = makeCnaState(module_, {
    turn: 5,
    operationStage: 3,
    cursor: cursorAt('end-of-game-turn'),
    initiative: {
      context: stateAtWeather().initiative.context,
      determination: determination(5, 'commonwealth'),
    },
    operationStageOrder: { playerA: 'commonwealth', playerB: 'axis' },
    flags: { landSupportMissionsAssigned: true, combatOccurredThisOperationStage: true },
  });
  assert.equal(state.phase, 'end-of-game-turn');
  assert.equal(state.activePlayer, 'system');
  const seed = findSeed(module_.listLegalActions(state), 'cna.64.2');
  assert.deepEqual(seed.payload, { turn: 5 });
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(seed), context);
  assert.equal(next.turn, 6);
  assert.equal(next.operationStage, 1);
  assert.equal(next.phase, 'initiative-determination');
  assert.equal(next.activePlayer, 'system');
  assert.equal(next.initiative.determination, null);
  assert.equal(next.operationStageOrder, null);
  assert.deepEqual(next.weather.determinations, []);
  assert.deepEqual(next.flags, { landSupportMissionsAssigned: false, combatOccurredThisOperationStage: false });
  assert.equal(next.cursor.stageInstanceId, 'initiative-determination');
  assert.ok(context.events.some(event => event.type === 'game-turn.advanced'));
  assert.equal(context.drawCount, 0);
});

test('15.81 wiring negative: leaving a non-Operations stage emits no Engaged-marker expiry', () => {
  // S1 15.81 (PDF 24) expiry is wired into applyStageBoundary only when the
  // leaving stage is an Operations Stage. The positive path (leaving an
  // Operations Stage through applyAction) is not drivable in tests yet
  // because Operations Stage children are unimplemented, so this test pins
  // the negative wiring: a stage-scoped marker survives a non-Operations
  // stage exit untouched and no 'engaged-markers.expired' event is emitted.
  const u1 = syntheticUnit({ id: 'u1', side: 'axis', hexId: 'C0101' });
  const u2 = syntheticUnit({ id: 'u2', side: 'commonwealth', hexId: 'C0201' });
  const marker = {
    id: 'break-off-1',
    status: 'contact' as const,
    hexId: 'C0101',
    enemyUnitId: 'u2',
    segmentKey: '5:end-of-game-turn:0:0',
    operationStageKey: '5:end-of-game-turn',
    paid: false,
  };
  const breakingOff = {
    segmentKey: '5:end-of-game-turn:0:0',
    operationStageKey: '5:end-of-game-turn',
    nextMarkerId: 1,
  };
  const state = makeCnaState(module_, {
    turn: 5,
    operationStage: 3,
    cursor: cursorAt('end-of-game-turn'),
    initiative: {
      context: stateAtWeather().initiative.context,
      determination: determination(5, 'commonwealth'),
    },
    operationStageOrder: { playerA: 'commonwealth', playerB: 'axis' },
    units: { u1: { ...u1, breakOffMarkers: [marker] }, u2 },
    breakingOff,
  });
  assert.doesNotThrow(() => module_.validateState(state));
  const seed = findSeed(module_.listLegalActions(state), 'cna.64.2');
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(seed), context);
  assert.ok(context.events.some(event => event.type === 'game-turn.advanced'));
  assert.equal(context.events.some(event => event.type === 'engaged-markers.expired'), false);
  assert.deepEqual(next.breakingOff, breakingOff);
  assert.deepEqual(next.units.u1?.breakOffMarkers ?? [], [marker]);
  assert.doesNotThrow(() => module_.validateState(next));
});

test('campaign end at Game-Turn 111 fails loudly on missing Section 64 victory data', () => {
  const state = makeCnaState(module_, {
    turn: 111,
    operationStage: 3,
    cursor: cursorAt('end-of-game-turn'),
    initiative: {
      context: stateAtWeather().initiative.context,
      determination: determination(111, 'axis'),
    },
    operationStageOrder: { playerA: 'axis', playerB: 'commonwealth' },
  });
  const seed = findSeed(module_.listLegalActions(state), 'cna.64.2');
  const context = new ScriptedRulesContext([]);
  assert.throws(() => module_.applyAction(state, toAction(seed), context), (error: unknown) => {
    assert.ok(error instanceof MissingCanonicalDataError);
    assert.equal(error.dataId, 'section-64-victory-evaluation');
    assert.match(error.message, /Game-Turn 111/);
    return true;
  });

  const engine = Engine.fromCheckpoint(module_, checkpointAt(state, 'campaign-end-seed'));
  const action = engine.listLegalActions()[0];
  assert.ok(action);
  assert.throws(() => engine.applyAction(action.id), (error: unknown) => {
    assert.ok(error instanceof RuleApplicationError);
    assert.match(error.message, /section-64-victory-evaluation/);
    return true;
  });
});

test('save/load replay verifies the canonical golden path deterministically', () => {
  const engine = Engine.create(module_, 'replay-seed');
  const action = engine.listLegalActions()[0];
  assert.ok(action);
  engine.applyAction(action.id);
  const save = createSaveFile(engine);
  const parsed = parseSave(serializeSave(save), module_);
  const verification = verifyReplay(parsed, module_);
  assert.equal(verification.verified, true);
  assert.equal(verification.actionCount, 1);
  const loaded = loadEngine(parsed, module_);
  assert.equal(loaded.verification.verified, true);
  assert.deepEqual(loaded.engine.getState(), engine.getState());
  assert.deepEqual(loaded.engine.getRandomState(), engine.getRandomState());
  assert.equal(loaded.engine.getStateHash(), engine.getStateHash());
});

test('player views expose referee state and side views without cursor internals', () => {
  const engine = Engine.create(module_, 'view-seed');
  const referee = engine.getView('referee') as CNAState;
  assert.equal(referee.cursor.stageInstanceId, 'initiative-determination');
  const axis = engine.getView('axis') as Record<string, unknown>;
  assert.equal(axis.cursor, undefined);
  assert.equal(axis.turn, 1);
  assert.ok(Array.isArray(axis.setupBlockers));
  const commonwealth = engine.getView('commonwealth') as Record<string, unknown>;
  assert.equal(commonwealth.cursor, undefined);
  assert.throws(() => engine.getView('bogus' as 'axis'), TypeError);
});
