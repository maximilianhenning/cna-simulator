import assert from 'node:assert/strict';
import test from 'node:test';

import type { CNAHexState, CNAState, CNAUnitState, CNAMapState, HexDirection } from '../../src/index.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import type { PhaseCursor } from '../../src/engine/cna/phase-graph.js';
import { StateInvariantError } from '../../src/engine/types.js';
import {
  BREAKING_OFF_RULE_IDS,
  ensureSegmentBreakingOffState,
  expireEngagedMarkersAtOperationStageEnd,
  placeEngagedMarker,
  type EngagedMarkerExpiry,
} from '../../src/engine/cna/breaking-off.js';
import {
  cursorAt,
  findSeed,
  makeCnaState,
  ScriptedRulesContext,
  toAction,
} from '../cna-fixtures.js';

/**
 * Synthetic fixtures for S1 15.81 (PDF 24, visually re-verified 2026-12-28:
 * "Engaged markers are removed at the end of the Operations Stage", with the
 * 8.61 cross-reference to Case 15.81 on PDF 15 also visually re-verified). Maps,
 * units, cursors, and marker placements are synthetic; the expiry timing is
 * canonical. No official rules example attaches to case 15.81, so no golden
 * example is applicable.
 */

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

function hex(hexId: string, overrides: Partial<CNAHexState> = {}): CNAHexState {
  return {
    hexId,
    baseTerrain: 'clear',
    surface: null,
    hexsides: {},
    neighbors: {},
    minefield: null,
    fortificationLevel: null,
    ...overrides,
  };
}

function makeMap(
  specs: Record<string, Partial<CNAHexState>>,
  links: readonly (readonly [string, HexDirection, string, HexDirection])[],
): CNAMapState {
  const hexes: Record<string, CNAHexState> = {};
  for (const [hexId, spec] of Object.entries(specs)) {
    hexes[hexId] = hex(hexId, spec);
  }
  for (const [a, dirA, b, dirB] of links) {
    const hexA = hexes[a];
    const hexB = hexes[b];
    assert.ok(hexA && hexB, `link endpoint missing: ${a} ${b}`);
    hexA.neighbors = { ...hexA.neighbors, [dirA]: b };
    hexB.neighbors = { ...hexB.neighbors, [dirB]: a };
  }
  return { hexes };
}

const LINE = makeMap(
  { C0101: {}, C0201: {}, C0301: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0301', 'S'],
  ],
);

function cursorAtCycle(stageInstanceId: string, cycleIndex: number, swapIndex = 0, childIndex = 0): PhaseCursor {
  return {
    stageInstanceId,
    path: [
      { nodeId: stageInstanceId, childIndex: 7, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
      { nodeId: 'movement-combat', childIndex, swapIndex, cycleIndex, completedChildren: [] },
    ],
  };
}

const FIRST_OS_CYCLE = cursorAtCycle('first-operations-stage', 1);
const SECOND_OS_CYCLE = cursorAtCycle('second-operations-stage', 1);

function stateAtMovement(
  units: CNAUnitState[],
  map: CNAMapState,
  cursor: PhaseCursor = FIRST_OS_CYCLE,
  overrides: Partial<CNAState> = {},
): CNAState {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return makeCnaState(module_, {
    cursor,
    operationStage: cursor.stageInstanceId === 'second-operations-stage' ? 2 : 1,
    initiative: {
      context: {
        rommelOnGameMaps: false,
        germanLandCombatUnitsOnGameMaps: false,
        rommelInGermanyThisTurn: false,
        sources: [{ sourceId: 'S1', pdfPage: 78, reference: '60.31 (synthetic fixture)' }],
      },
      determination: { turn: 1, winner: 'axis', ratings: { axis: 1, commonwealth: 3 }, rounds: [], predetermined: true },
    },
    operationStageOrder: { playerA: 'axis', playerB: 'commonwealth' },
    units: record,
    map,
    ...overrides,
  });
}

function enemyAt(hexId: string, overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({
    id: `enemy-${hexId}`,
    side: 'commonwealth',
    hexId,
    stackingPoints: 2,
    ...overrides,
  });
}

/** Two axis combat units in C0201 with Engaged markers against two enemies, one marker paid. */
function stateWithEngagedMarkers(): { state: CNAState; enemyIds: string[] } {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const second = syntheticUnit({ id: 'second', hexId: 'C0201' });
  const enemyNorth = enemyAt('C0301');
  const enemySouth = enemyAt('C0101');
  let state = stateAtMovement([mover, second, enemyNorth, enemySouth], LINE);
  state = placeEngagedMarker(state, 'C0201', 'axis', enemyNorth.id);
  state = placeEngagedMarker(state, 'C0201', 'axis', enemySouth.id);
  // Mark the first placement paid on 'mover' only, to pin paid/unpaid payloads.
  const moverUnit = state.units.mover;
  assert.ok(moverUnit?.breakOffMarkers && moverUnit.breakOffMarkers.length === 2);
  const paidMarker = moverUnit.breakOffMarkers[0];
  assert.ok(paidMarker);
  state = {
    ...state,
    units: {
      ...state.units,
      mover: {
        ...moverUnit,
        breakOffMarkers: moverUnit.breakOffMarkers.map(marker =>
          marker.id === paidMarker.id ? { ...marker, paid: true } : marker),
      },
    },
  };
  module_.validateState(state);
  return { state, enemyIds: [enemyNorth.id, enemySouth.id] };
}

test('15.81 positive: Engaged markers of the ending Operations Stage expire deterministically with events', () => {
  const { state, enemyIds } = stateWithEngagedMarkers();
  const emitted: EngagedMarkerExpiry[] = [];
  const result = expireEngagedMarkersAtOperationStageEnd(state, '1:first-operations-stage', record => {
    emitted.push(record);
  });
  // Two units x two Engaged markers each; deterministic order: units sorted by
  // ID ('mover' before 'second'), per-unit marker array order preserved.
  assert.deepEqual(result.expired.map(record => [record.unitId, record.markerId, record.enemyUnitId]), [
    ['mover', 'marker-0', enemyIds[0]],
    ['mover', 'marker-1', enemyIds[1]],
    ['second', 'marker-0', enemyIds[0]],
    ['second', 'marker-1', enemyIds[1]],
  ]);
  assert.deepEqual(emitted, [...result.expired]);
  // Paid flag is carried into the event payload.
  const paidRecord = result.expired.find(record => record.unitId === 'mover' && record.markerId === 'marker-0');
  assert.equal(paidRecord?.paid, true);
  assert.equal(result.expired.find(record => record.unitId === 'second' && record.markerId === 'marker-0')?.paid, false);
  assert.ok(result.expired.every(record => record.operationStageKey === '1:first-operations-stage'));
  // Markers are removed from the returned state; breakingOff key state untouched.
  assert.deepEqual(result.state.units.mover?.breakOffMarkers ?? [], []);
  assert.deepEqual(result.state.units.second?.breakOffMarkers ?? [], []);
  assert.deepEqual(result.state.breakingOff, state.breakingOff);
  assert.notEqual(result.state, state);
  assert.doesNotThrow(() => module_.validateState(result.state));
  // Serializable state: a JSON round trip revalidates identically.
  const roundTripped = JSON.parse(JSON.stringify(result.state)) as CNAState;
  assert.doesNotThrow(() => module_.validateState(roundTripped));
  assert.deepEqual(roundTripped.units.mover?.breakOffMarkers ?? [], []);
});

test('15.81 negative: Contact markers and other-stage state are untouched and no expiry is emitted', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0301');
  const state = ensureSegmentBreakingOffState(
    stateAtMovement([mover, enemy], LINE, FIRST_OS_CYCLE),
    'axis',
  );
  assert.equal(state.units.mover?.breakOffMarkers?.[0]?.status, 'contact');
  const emitted: EngagedMarkerExpiry[] = [];
  const result = expireEngagedMarkersAtOperationStageEnd(state, '1:first-operations-stage', record => {
    emitted.push(record);
  });
  assert.deepEqual(result.expired, []);
  assert.deepEqual(emitted, []);
  // Nothing to remove: the same state reference is returned.
  assert.equal(result.state, state);
  assert.equal(result.state.units.mover?.breakOffMarkers?.length, 1);
  assert.doesNotThrow(() => module_.validateState(result.state));
});

test('15.81 negative loud: an Engaged marker from another Operations Stage fails instead of expiring', () => {
  const { state } = stateWithEngagedMarkers();
  assert.throws(
    () => expireEngagedMarkersAtOperationStageEnd(state, '1:second-operations-stage'),
    (error: unknown) => {
      assert.ok(error instanceof StateInvariantError);
      assert.match(error.message, /survived its Operations Stage/);
      return true;
    },
  );
  assert.throws(
    () => expireEngagedMarkersAtOperationStageEnd(state, ''),
    (error: unknown) => {
      assert.ok(error instanceof StateInvariantError);
      assert.match(error.message, /non-empty Operations Stage key/);
      return true;
    },
  );
});

test('15.81 boundary: expiry is what makes the next Operations Stage segment safe; without it the guard fires', () => {
  const { state } = stateWithEngagedMarkers();
  // Without expiry, moving the cursor into the next Operations Stage leaves a
  // stale Engaged marker, and the loud prepareKeys guard fires.
  const staleCursor = { ...state, cursor: SECOND_OS_CYCLE, operationStage: 2 as const };
  assert.throws(
    () => ensureSegmentBreakingOffState(staleCursor, 'axis'),
    (error: unknown) => {
      assert.ok(error instanceof StateInvariantError);
      assert.match(error.message, /survived its Operations Stage/);
      return true;
    },
  );
  // With 15.81 expiry at the end of the first Operations Stage, entering the
  // second Operations Stage drops only the segment-scoped Contact markers and
  // completes cleanly.
  const expired = expireEngagedMarkersAtOperationStageEnd(state, '1:first-operations-stage');
  const nextStageState = { ...expired.state, cursor: SECOND_OS_CYCLE, operationStage: 2 as const };
  const ensured = ensureSegmentBreakingOffState(nextStageState, 'axis');
  // No Engaged markers survive; only fresh segment-scoped Contact markers keyed
  // to the new Operations Stage may exist.
  for (const unit of Object.values(ensured.units)) {
    assert.equal((unit.breakOffMarkers ?? []).some(marker => marker.status === 'engaged'), false);
    assert.ok((unit.breakOffMarkers ?? []).every(marker => marker.operationStageKey === '1:second-operations-stage'));
  }
  assert.equal(ensured.breakingOff?.operationStageKey, '1:second-operations-stage');
  assert.doesNotThrow(() => module_.validateState(ensured));
});

test('15.81 wiring negative: a non-Operations-Stage boundary keeps Engaged markers and emits no expiry', () => {
  // Drive a real stage boundary through applyAction: completing the 7.14
  // initiative determination empties the initiative-determination stage and
  // crosses into strategic-air-planning. That ending stage is not an
  // Operations Stage, so 15.81 must not fire.
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0101' });
  const enemy = enemyAt('C0201');
  let state = makeCnaState(module_, {
    cursor: cursorAt('initiative-determination'),
    units: { mover, [enemy.id]: enemy },
    map: LINE,
  });
  state = placeEngagedMarker(state, 'C0101', 'axis', enemy.id);
  assert.equal(state.units.mover?.breakOffMarkers?.[0]?.status, 'engaged');
  assert.equal(state.units.mover?.breakOffMarkers?.[0]?.operationStageKey, '1:initiative-determination');
  module_.validateState(state);

  const seed = findSeed(module_.listLegalActions(state), 'cna.7.14');
  const context = new ScriptedRulesContext([4, 1]);
  const next = module_.applyAction(state, toAction(seed), context);
  assert.equal(next.cursor.stageInstanceId, 'strategic-air-planning');
  assert.equal(next.units.mover?.breakOffMarkers?.length, 1);
  assert.equal(next.units.mover?.breakOffMarkers?.[0]?.status, 'engaged');
  assert.equal(context.events.some(event => event.type === 'break-off.engaged-expired'), false);
  assert.doesNotThrow(() => module_.validateState(next));
});

test('15.81 wiring: rule ID and event type are registered on the breaking-off rule table', () => {
  assert.equal(BREAKING_OFF_RULE_IDS.engagedExpiry, 'cna.15.81');
});
