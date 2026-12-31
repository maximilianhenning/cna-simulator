import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CNA_RULES_VERSION,
  CNA_SCENARIO_ID,
  CNA_SETUP_BLOCKERS,
  CnaModule,
  MissingCanonicalDataError,
  UnimplementedMechanicError,
  computeHexOccupancy,
  validateCNAState,
} from '../src/index.js';
import type { CNAState, CNAUnitState } from '../src/index.js';
import { StateInvariantError } from '../src/index.js';
import { cursorAt, makeCnaState, makeWeatherDetermination } from './cna-fixtures.js';

const module_ = new CnaModule();

function baseState(): CNAState {
  return makeCnaState(module_);
}

function syntheticUnit(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return {
    id: 'synthetic-unit-1',
    side: 'axis',
    label: 'Synthetic Unit (synthetic fixture)',
    hexId: 'C0101',
    assignedToUnitId: null,
    attachedToUnitId: null,
    capability: { cpa: 4, expendedCp: 0, cohesionLevel: 2 },
    stackingPoints: 2,
    motorized: false,
    engineer: false,
    conductingTraining: false,
    rawDefensiveCaPoints: 10,
    combatUnit: true,
    haltedByZocThisSegment: false,
    status: 'active',
    ...overrides,
  };
}

test('createInitialState assembles the canonical position and names every setup blocker', () => {
  const state = module_.createInitialState('initial-seed');
  assert.equal(module_.scenarioId, CNA_SCENARIO_ID);
  assert.equal(module_.rulesVersion, CNA_RULES_VERSION);
  assert.equal(state.turn, 1);
  assert.equal(state.operationStage, 1);
  assert.equal(state.phase, 'initiative-determination');
  assert.equal(state.activePlayer, 'system');
  assert.equal(state.status, 'active');
  assert.equal(state.result, null);
  assert.deepEqual(state.units, {});
  assert.deepEqual(state.formations, {});
  assert.equal(state.initiative.determination, null);
  assert.equal(state.operationStageOrder, null);
  assert.deepEqual(state.weather.determinations, []);
  assert.equal(state.initiative.context.rommelOnGameMaps, false);
  assert.equal(state.initiative.context.germanLandCombatUnitsOnGameMaps, false);
  assert.equal(state.initiative.context.rommelInGermanyThisTurn, false);
  assert.ok(state.initiative.context.sources.length > 0);
  assert.deepEqual(state.setupBlockers, CNA_SETUP_BLOCKERS);
  const dataIds = state.setupBlockers.map(blocker => blocker.dataId);
  for (const expected of [
    'commonwealth-oa',
    'counter-characteristics',
    'oa-expansion-linking',
    'map-terrain',
    'map-adjacency',
    'combat-crt-charts',
    'air-naval-logistics-charts',
    'section-64-victory-evaluation',
  ]) {
    assert.ok(dataIds.includes(expected), `missing setup blocker ${expected}`);
  }
  assert.doesNotThrow(() => module_.validateState(state));
});

test('missing-data and unimplemented-mechanic errors name exactly what is missing', () => {
  const missing = new MissingCanonicalDataError('commonwealth-oa', 'cna.test', 'Commonwealth OA is not transcribed');
  assert.equal(missing.name, 'MissingCanonicalDataError');
  assert.equal(missing.dataId, 'commonwealth-oa');
  assert.match(missing.message, /commonwealth-oa/);
  assert.match(missing.message, /cna\.test/);
  const unimplemented = new UnimplementedMechanicError('air-designation', 'Designation Phase', [
    { sourceId: 'S1', pdfPage: 50, reference: '33.0 II.A' },
  ]);
  assert.equal(unimplemented.name, 'UnimplementedMechanicError');
  assert.equal(unimplemented.nodeId, 'air-designation');
  assert.match(unimplemented.message, /S1 PDF 50/);
});

test('validateCNAState rejects position, phase, and actor inconsistency', () => {
  const state = baseState();
  assert.throws(() => validateCNAState({ ...state, operationStage: 2 }), /operationStage 2.*initiative-determination/);
  assert.throws(() => validateCNAState({ ...state, phase: 'bogus-phase' }), /phase 'bogus-phase'/);
  assert.throws(() => validateCNAState({ ...state, activePlayer: 'axis' as const }), /activePlayer 'axis'/);
  assert.throws(
    () => validateCNAState({ ...state, cursor: cursorAt('second-operations-stage', 0) }),
    /operationStage|initiative-player/,
  );
});

test('validateCNAState rejects inconsistent initiative state', () => {
  const state = baseState();
  const determination = {
    turn: 2,
    winner: 'axis' as const,
    ratings: { axis: 1, commonwealth: 3 },
    rounds: [],
    predetermined: false,
  };
  assert.throws(
    () => validateCNAState({ ...state, initiative: { ...state.initiative, determination } }),
    /determination turn 2.*state turn 1/,
  );
  assert.throws(
    () => validateCNAState({
      ...state,
      initiative: {
        ...state.initiative,
        context: { ...state.initiative.context, rommelOnGameMaps: true, rommelInGermanyThisTurn: true },
      },
    }),
    /Rommel cannot be on the Game-Maps and in Germany/,
  );
  const validDetermination = { ...determination, turn: 1 };
  assert.throws(
    () => validateCNAState({
      ...state,
      initiative: { ...state.initiative, determination: validDetermination },
      operationStageOrder: { playerA: 'axis', playerB: 'axis' },
    }),
    /Player A and Player B must be different sides/,
  );
  assert.throws(
    () => validateCNAState({ ...state, operationStageOrder: { playerA: 'axis', playerB: 'commonwealth' } }),
    /requires an initiative determination/,
  );
});

test('validateCNAState rejects inconsistent weather state', () => {
  const state = baseState();
  const weather = makeWeatherDetermination(1, 1);
  assert.throws(
    () => validateCNAState({ ...state, weather: { determinations: [weather, weather] } }),
    /duplicate weather determination/,
  );
  assert.throws(
    () => validateCNAState({ ...state, weather: { determinations: [makeWeatherDetermination(2, 1)] } }),
    /weather determination turn 2.*state turn 1/,
  );
  assert.doesNotThrow(() => validateCNAState({ ...state, weather: { determinations: [weather] } }));
});

test('validateCNAState rejects invalid synthetic units and formations', () => {
  const state = baseState();
  const withUnit = (unit: CNAUnitState): CNAState => ({ ...state, units: { [unit.id]: unit } });
  assert.throws(() => validateCNAState(withUnit(syntheticUnit({ hexId: 'not-a-hex' }))), /invalid hex ID/);
  assert.throws(() => validateCNAState(withUnit(syntheticUnit({ assignedToUnitId: 'missing' }))), /missing parent unit/);
  assert.throws(() => validateCNAState(withUnit(syntheticUnit({ attachedToUnitId: 'synthetic-unit-1' }))), /own parent formation/);
  const parent = syntheticUnit({ id: 'parent-unit', hexId: 'C0102' });
  const attachedWithHex = syntheticUnit({ id: 'attached-with-hex', attachedToUnitId: 'parent-unit', hexId: 'C0102' });
  assert.throws(
    () => validateCNAState({ ...state, units: { [parent.id]: parent, [attachedWithHex.id]: attachedWithHex } }),
    /attached.*counter removed/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ capability: { cpa: -1, expendedCp: 0, cohesionLevel: 0 } }))),
    /invalid CPA/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ capability: { cpa: 1, expendedCp: 0.5, cohesionLevel: 0.5 } }))),
    /non-integer cohesion/,
  );
  assert.throws(() => validateCNAState(withUnit(syntheticUnit({ stackingPoints: -1 }))), /invalid stacking points/);
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ status: 'routed' as 'active' }))),
    /invalid status/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ conductingTraining: 1 as unknown as boolean }))),
    /conductingTraining must be boolean/,
  );
  assert.throws(
    () => validateCNAState({
      ...state,
      formations: { f1: { id: 'f1', side: 'axis', label: 'F', parentFormationId: 'f2', reserveStatus: false } },
    }),
    /missing parent/,
  );
  assert.doesNotThrow(() => validateCNAState(withUnit(syntheticUnit())));
});

test('validateCNAState accepts and rejects Reserve status fields (18.0, S1 PDF 28)', () => {
  const state = baseState();
  const withUnit = (unit: CNAUnitState): CNAState => ({ ...state, units: { [unit.id]: unit } });
  assert.doesNotThrow(() => validateCNAState(withUnit(syntheticUnit({ reserveStatus: 'reserve-I' }))));
  assert.doesNotThrow(() => validateCNAState(withUnit(syntheticUnit({ reserveStatus: 'reserve-II' }))));
  assert.doesNotThrow(() => validateCNAState(withUnit(syntheticUnit({ reserveStatus: null }))));
  assert.doesNotThrow(() => validateCNAState(withUnit(syntheticUnit({
    reserveStatus: null,
    releasedFromReserveStatus: 'reserve-II',
    releasedFromReserveAtCycle: 3,
  }))));
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ reserveStatus: 'reserve-III' as never }))),
    /reserveStatus/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ releasedFromReserveStatus: 'reserve-III' as never }))),
    /releasedFromReserveStatus/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ releasedFromReserveAtCycle: -1 }))),
    /releasedFromReserveAtCycle/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ releasedFromReserveAtCycle: 1.5 }))),
    /releasedFromReserveAtCycle/,
  );
  assert.throws(
    () => validateCNAState(withUnit(syntheticUnit({ reserveStatus: 'reserve-I', releasedFromReserveStatus: 'reserve-I' }))),
    /cannot be in Reserve and released from Reserve/,
  );
});

test('validateCNAState rejects duplicate setup blockers', () => {
  const state = baseState();
  const blocker = state.setupBlockers[0];
  assert.ok(blocker);
  assert.throws(
    () => validateCNAState({ ...state, setupBlockers: [blocker, blocker] }),
    /duplicate setup blocker/,
  );
});

test('computeHexOccupancy groups synthetic units by hex and excludes removed units', () => {
  const state = baseState();
  const units = {
    a: syntheticUnit({ id: 'a', hexId: 'C0101', stackingPoints: 2 }),
    b: syntheticUnit({ id: 'b', hexId: 'C0101', stackingPoints: 3, side: 'commonwealth' }),
    c: syntheticUnit({ id: 'c', hexId: 'C0102', stackingPoints: 1 }),
    d: syntheticUnit({ id: 'd', hexId: 'C0101', status: 'destroyed' }),
    e: syntheticUnit({ id: 'e', hexId: null }),
    f: syntheticUnit({ id: 'f', hexId: 'C0101', status: 'surrendered' }),
  };
  const occupancy = computeHexOccupancy({ ...state, units });
  assert.deepEqual(occupancy, [
    { hexId: 'C0101', unitIds: ['a', 'b'], totalStackingPoints: 5 },
    { hexId: 'C0102', unitIds: ['c'], totalStackingPoints: 1 },
  ]);
});
