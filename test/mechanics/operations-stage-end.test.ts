import assert from 'node:assert/strict';
import test from 'node:test';

import type { CNAHexState, CNAState, CNAUnitState, CNAMapState, HexDirection } from '../../src/index.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import type { PhaseCursor } from '../../src/engine/cna/phase-graph.js';
import { StateInvariantError } from '../../src/engine/types.js';
import {
  ensureSegmentBreakingOffState,
  placeEngagedMarker,
} from '../../src/engine/cna/breaking-off.js';
import {
  OPERATIONS_STAGE_END_RULE_IDS,
  OPERATIONS_STAGE_END_SOURCES,
  expireEngagedMarkersAtOperationStageEnd,
} from '../../src/engine/cna/operations-stage-end.js';
import type { OperationsStageEndExpiry } from '../../src/engine/cna/operations-stage-end.js';
import { makeCnaState } from '../cna-fixtures.js';

/**
 * Synthetic fixtures for S1 15.81 (PDF 24): "Engaged markers are removed at
 * the end of the Operations Stage", cross-referenced from S1 8.61 (PDF 15).
 * Both pages were visually verified before encoding. No official rules
 * example attaches to case 15.81, so no golden example is applicable; the
 * positive stage-boundary path through CnaModule.applyAction is not yet
 * drivable in tests (Operations Stage children are unimplemented), so the
 * transition is exercised directly and the module wiring is covered
 * negatively in test/cna-module.test.ts.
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

const LINE_FOUR = makeMap(
  { C0101: {}, C0201: {}, C0301: {}, C0401: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0301', 'S'],
    ['C0301', 'N', 'C0401', 'S'],
  ],
);

function cursorAtStageCycle(
  stageInstanceId: string,
  cycleIndex: number,
  swapIndex = 0,
  childIndex = 0,
): PhaseCursor {
  return {
    stageInstanceId,
    path: [
      { nodeId: stageInstanceId, childIndex: 7, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
      { nodeId: 'movement-combat', childIndex, swapIndex, cycleIndex, completedChildren: [] },
    ],
  };
}

function stateAtMovement(
  units: CNAUnitState[],
  map: CNAMapState,
  cursor: PhaseCursor = cursorAtStageCycle('first-operations-stage', 1),
): CNAState {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return makeCnaState(module_, {
    cursor,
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

test('15.81 rule IDs and sources are registered (S1 PDF 24 case 15.81; PDF 15 case 8.61 cross-reference)', () => {
  assert.equal(OPERATIONS_STAGE_END_RULE_IDS.section, 'cna.15.8');
  assert.equal(OPERATIONS_STAGE_END_RULE_IDS.engagedMarkerExpiry, 'cna.15.81');
  assert.deepEqual(
    OPERATIONS_STAGE_END_SOURCES.map(source => ({ sourceId: source.sourceId, pdfPage: source.pdfPage })),
    [
      { sourceId: 'S1', pdfPage: 24 },
      { sourceId: 'S1', pdfPage: 15 },
    ],
  );
});

test('15.81 positive: an Engaged marker expires when its Operations Stage ends', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const initial = stateAtMovement([mover, enemy], LINE_FOUR);
  const placed = placeEngagedMarker(initial, 'C0201', 'axis', enemy.id);
  const marker = placed.units.mover?.breakOffMarkers?.[0];
  assert.ok(marker);
  assert.equal(marker.status, 'engaged');
  assert.equal(marker.operationStageKey, '1:first-operations-stage');

  const result = expireEngagedMarkersAtOperationStageEnd(placed);
  assert.equal(result.operationStageKey, '1:first-operations-stage');
  assert.deepEqual(result.expired, [{
    unitId: 'mover',
    markerId: marker.id,
    hexId: 'C0201',
    enemyUnitId: enemy.id,
  }]);
  assert.deepEqual(result.clearedContact, []);
  assert.deepEqual(result.state.units.mover?.breakOffMarkers ?? [], []);
  assert.deepEqual(result.state.breakingOff, {
    segmentKey: null,
    operationStageKey: null,
    nextMarkerId: placed.breakingOff?.nextMarkerId ?? 0,
  });
  assert.doesNotThrow(() => module_.validateState(result.state));
});

test('15.81 positive: Engaged markers on every unit of both sides expire, sorted deterministically', () => {
  const a1 = syntheticUnit({ id: 'a1', hexId: 'C0201' });
  const a2 = syntheticUnit({ id: 'a2', hexId: 'C0201' });
  const c1 = syntheticUnit({ id: 'c1', side: 'commonwealth', hexId: 'C0201' });
  const eCw = enemyAt('C0401', { id: 'e-cw' });
  const eAx = syntheticUnit({ id: 'e-ax', hexId: 'C0301' });
  const initial = stateAtMovement([a1, a2, c1, eCw, eAx], LINE_FOUR);
  const placedAxis = placeEngagedMarker(initial, 'C0201', 'axis', eCw.id);
  const placed = placeEngagedMarker(placedAxis, 'C0201', 'commonwealth', eAx.id);
  assert.equal(placed.units.a1?.breakOffMarkers?.length, 1);
  assert.equal(placed.units.a2?.breakOffMarkers?.length, 1);
  assert.equal(placed.units.c1?.breakOffMarkers?.length, 1);

  const result = expireEngagedMarkersAtOperationStageEnd(placed);
  assert.deepEqual(result.expired.map(entry => entry.unitId), ['a1', 'a2', 'c1']);
  assert.deepEqual(
    result.expired.map(entry => entry.enemyUnitId),
    ['e-cw', 'e-cw', 'e-ax'],
  );
  for (const unitId of ['a1', 'a2', 'c1']) {
    assert.deepEqual(result.state.units[unitId]?.breakOffMarkers ?? [], []);
  }
  assert.deepEqual(result.clearedContact, []);
  assert.doesNotThrow(() => module_.validateState(result.state));
});

test('15.81 boundary: paid and unpaid Engaged markers both expire at Operations Stage end', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const placed = placeEngagedMarker(stateAtMovement([mover, enemy], LINE_FOUR), 'C0201', 'axis', enemy.id);
  const marker = placed.units.mover?.breakOffMarkers?.[0];
  assert.ok(marker);
  assert.equal(marker.paid, false);
  const paidState: CNAState = {
    ...placed,
    units: {
      ...placed.units,
      mover: {
        ...placed.units.mover as CNAUnitState,
        breakOffMarkers: (placed.units.mover?.breakOffMarkers ?? []).map(entry => ({ ...entry, paid: true })),
      },
    },
  };
  const unpaidResult = expireEngagedMarkersAtOperationStageEnd(placed);
  const paidResult = expireEngagedMarkersAtOperationStageEnd(paidState);
  assert.equal(unpaidResult.expired.length, 1);
  assert.equal(paidResult.expired.length, 1);
  assert.deepEqual(paidResult.expired, unpaidResult.expired);
  assert.deepEqual(paidResult.state.units.mover?.breakOffMarkers ?? [], []);
});

test('15.81 negative: no markers and no break-off state returns the identical state object', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0101' });
  const withBreakingOff = stateAtMovement([mover, enemyAt('C0401')], LINE_FOUR);
  const mutable: Record<string, unknown> = { ...withBreakingOff };
  delete mutable.breakingOff;
  const initial = mutable as unknown as CNAState;
  assert.equal(initial.breakingOff, undefined);

  const result = expireEngagedMarkersAtOperationStageEnd(initial);
  assert.equal(result.state, initial);
  assert.deepEqual(result.expired, []);
  assert.deepEqual(result.clearedContact, []);
  assert.equal(result.operationStageKey, '1:first-operations-stage');
});

test('15.81 negative: segment-scoped Contact markers clear with the stage without an Engaged expiry', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0301');
  const ensured = ensureSegmentBreakingOffState(stateAtMovement([mover, enemy], LINE_FOUR), 'axis');
  const marker = ensured.units.mover?.breakOffMarkers?.[0];
  assert.ok(marker);
  assert.equal(marker.status, 'contact');
  const nextMarkerId = ensured.breakingOff?.nextMarkerId ?? 0;

  const result = expireEngagedMarkersAtOperationStageEnd(ensured);
  assert.deepEqual(result.expired, []);
  assert.deepEqual(result.clearedContact, [{
    unitId: 'mover',
    markerId: marker.id,
    hexId: 'C0201',
    enemyUnitId: enemy.id,
  }]);
  assert.deepEqual(result.state.units.mover?.breakOffMarkers ?? [], []);
  assert.deepEqual(result.state.breakingOff, { segmentKey: null, operationStageKey: null, nextMarkerId });
  assert.doesNotThrow(() => module_.validateState(result.state));
});

test('15.81 negative: a marker keyed to a different Operations Stage fails loudly', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const placed = placeEngagedMarker(stateAtMovement([mover, enemy], LINE_FOUR), 'C0201', 'axis', enemy.id);
  const marker = placed.units.mover?.breakOffMarkers?.[0];
  assert.ok(marker);
  const foreign: CNAState = {
    ...placed,
    units: {
      ...placed.units,
      mover: {
        ...placed.units.mover as CNAUnitState,
        breakOffMarkers: [{ ...marker, operationStageKey: '1:second-operations-stage' }],
      },
    },
  };
  assert.throws(
    () => expireEngagedMarkersAtOperationStageEnd(foreign),
    (error: unknown) => {
      assert.ok(error instanceof StateInvariantError);
      assert.match(error.message, /not the leaving stage '1:first-operations-stage'/);
      return true;
    },
  );
});

test('15.81 boundary: stage keys with zero markers still reset and preserve nextMarkerId', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0101' });
  const ensured = ensureSegmentBreakingOffState(
    stateAtMovement([mover, enemyAt('C0401')], LINE_FOUR),
    'axis',
  );
  assert.ok(ensured.breakingOff);
  assert.notEqual(ensured.breakingOff.segmentKey, null);
  assert.notEqual(ensured.breakingOff.operationStageKey, null);
  assert.deepEqual(ensured.units.mover?.breakOffMarkers ?? [], []);

  const result = expireEngagedMarkersAtOperationStageEnd(ensured);
  assert.notEqual(result.state, ensured);
  assert.equal(result.state.units, ensured.units);
  assert.deepEqual(result.expired, []);
  assert.deepEqual(result.clearedContact, []);
  assert.deepEqual(result.state.breakingOff, {
    segmentKey: null,
    operationStageKey: null,
    nextMarkerId: ensured.breakingOff?.nextMarkerId ?? 0,
  });
  assert.doesNotThrow(() => module_.validateState(result.state));
});

test('15.81 integration: units can engage anew in the next Operations Stage after expiry', () => {
  const mover = syntheticUnit({ id: 'mover', hexId: 'C0201' });
  const enemy = enemyAt('C0401');
  const placed = placeEngagedMarker(stateAtMovement([mover, enemy], LINE_FOUR), 'C0201', 'axis', enemy.id);
  const firstExpiry = expireEngagedMarkersAtOperationStageEnd(placed);
  assert.equal(firstExpiry.expired.length, 1);

  const nextStageState = makeCnaState(module_, {
    ...firstExpiry.state,
    operationStage: 2,
    cursor: cursorAtStageCycle('second-operations-stage', 0),
  });
  assert.doesNotThrow(() => module_.validateState(nextStageState));
  const reengaged = placeEngagedMarker(nextStageState, 'C0201', 'axis', enemy.id);
  const marker = reengaged.units.mover?.breakOffMarkers?.[0];
  assert.ok(marker);
  assert.equal(marker.status, 'engaged');
  assert.equal(marker.operationStageKey, '1:second-operations-stage');
  assert.doesNotThrow(() => module_.validateState(reengaged));

  const secondExpiry = expireEngagedMarkersAtOperationStageEnd(reengaged);
  assert.equal(secondExpiry.operationStageKey, '1:second-operations-stage');
  assert.deepEqual(secondExpiry.expired, [{
    unitId: 'mover',
    markerId: marker.id,
    hexId: 'C0201',
    enemyUnitId: enemy.id,
  }]);
  assert.doesNotThrow(() => module_.validateState(secondExpiry.state));
});

test('15.81 serialization: the expiry result and payload survive a JSON round-trip', () => {
  const a1 = syntheticUnit({ id: 'a1', hexId: 'C0201' });
  const enemy = enemyAt('C0401', { id: 'e-cw' });
  const placed = placeEngagedMarker(stateAtMovement([a1, enemy], LINE_FOUR), 'C0201', 'axis', enemy.id);
  const result = expireEngagedMarkersAtOperationStageEnd(placed);

  const revived = JSON.parse(JSON.stringify({
    state: result.state,
    expired: result.expired,
    clearedContact: result.clearedContact,
    operationStageKey: result.operationStageKey,
  })) as OperationsStageEndExpiry;
  assert.deepEqual(revived.expired, result.expired);
  assert.deepEqual(revived.clearedContact, result.clearedContact);
  assert.equal(revived.operationStageKey, result.operationStageKey);
  assert.deepEqual(revived.state.units, result.state.units);
  assert.deepEqual(revived.state.breakingOff, result.state.breakingOff);
  assert.doesNotThrow(() => module_.validateState(revived.state));
});
