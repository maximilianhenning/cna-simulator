import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CnaModule,
  MissingCanonicalDataError,
  MissingMapDataError,
  UnimplementedMechanicError,
} from '../src/index.js';
import type { CNAHexState, CNAState, CNAUnitState, CNAMapState, HexDirection } from '../src/index.js';
import {
  cursorAt,
  findSeed,
  makeCnaState,
  ScriptedRulesContext,
  toAction,
} from './cna-fixtures.js';

/**
 * M3 movement-mechanic tests. Maps and units are explicitly synthetic
 * fixtures; all rules exercised are canonical S1 section 8/9/10 values read
 * from PDF 14-18 on 2026-12-26. Deferred mechanics are listed in
 * docs/mechanics-progress.md.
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

/** Builds a map from hex specs plus reciprocal links [a, dirA, b, dirB]. */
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

function stateAtMovement(units: CNAUnitState[], map: CNAMapState): CNAState {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return makeCnaState(module_, {
    cursor: cursorAt('first-operations-stage', 7),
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

const LINE = makeMap(
  { C0101: {}, C0201: {}, C0301: { baseTerrain: 'rough' } },
  [['C0101', 'N', 'C0201', 'S'], ['C0201', 'N', 'C0301', 'S']],
);

function moveSeeds(state: CNAState) {
  return module_.listLegalActions(state).filter(seed => seed.ruleId === 'cna.8.11');
}

test('basic move: legal action generated, CP paid per TEC, unit advances, segment stays open', () => {
  const unit = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  const state = stateAtMovement([unit], LINE);
  assert.equal(state.phase, 'movement');
  assert.equal(state.activePlayer, 'axis');
  const seeds = moveSeeds(state);
  const toC0201 = seeds.find(seed => seed.payload.toHexId === 'C0201');
  assert.ok(toC0201, 'expected a move action to C0201');
  assert.deepEqual(toC0201.payload, { unitId: 'bn', fromHexId: 'C0101', toHexId: 'C0201', direction: 'N' });

  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(toC0201), context);
  assert.equal(next.units.bn?.hexId, 'C0201');
  assert.equal(next.units.bn?.capability.expendedCp, 2);
  assert.equal(next.units.bn?.capability.cohesionLevel, 0);
  const event = context.events.find(entry => entry.type === 'movement.moved');
  assert.ok(event);
  assert.equal(event.ruleId, 'cna.8.31');
  assert.equal(event.data?.cp, 2);
  assert.equal(next.phase, 'movement');
  // Rough terrain costs more (3 non-motorized).
  const further = moveSeeds(next).find(seed => seed.payload.toHexId === 'C0301');
  assert.ok(further);
  const context2 = new ScriptedRulesContext([]);
  const next2 = module_.applyAction(next, toAction(further), context2);
  assert.equal(next2.units.bn?.capability.expendedCp, 5);
});

test('fractional road cost pays exactly (SI-015) and DP ceiling applies beyond CPA', () => {
  const roadMap = makeMap(
    { C0101: {}, C0201: { surface: 'road' } },
    [['C0101', 'N', 'C0201', 'S']],
  );
  const motorized = syntheticUnit({
    id: 'mot',
    motorized: true,
    capability: { cpa: 20, expendedCp: 0, cohesionLevel: 0 },
    hexId: 'C0101',
  });
  const state = stateAtMovement([motorized], roadMap);
  const seed = moveSeeds(state).find(candidate => candidate.payload.toHexId === 'C0201');
  assert.ok(seed);
  const next = module_.applyAction(state, toAction(seed), new ScriptedRulesContext([]));
  assert.equal(next.units.mot?.capability.expendedCp, 0.5);

  const legUnit = syntheticUnit({
    id: 'leg',
    capability: { cpa: 8, expendedCp: 7.5, cohesionLevel: 0 },
    hexId: 'C0101',
  });
  const legState = stateAtMovement([legUnit], LINE);
  const legSeed = moveSeeds(legState).find(candidate => candidate.payload.toHexId === 'C0201');
  assert.ok(legSeed);
  const legNext = module_.applyAction(legState, toAction(legSeed), new ScriptedRulesContext([]));
  assert.equal(legNext.units.leg?.capability.expendedCp, 9.5);
  assert.equal(legNext.units.leg?.capability.cohesionLevel, -2);
});

test('8.13: no move into an enemy-occupied hex', () => {
  const mover = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  const enemy = syntheticUnit({ id: 'enemy', side: 'commonwealth', hexId: 'C0201' });
  const state = stateAtMovement([mover, enemy], LINE);
  const seeds = moveSeeds(state);
  assert.ok(!seeds.some(seed => seed.payload.toHexId === 'C0201'));
});

test('8.17: non-motorized CPA<=10 units cannot voluntarily exceed 150% of base CPA', () => {
  const capped = syntheticUnit({ id: 'capped', capability: { cpa: 8, expendedCp: 11, cohesionLevel: 0 }, hexId: 'C0101' });
  const state = stateAtMovement([capped], LINE);
  assert.equal(moveSeeds(state).length, 0);
  const atCap = syntheticUnit({ id: 'atcap', capability: { cpa: 8, expendedCp: 10, cohesionLevel: 0 }, hexId: 'C0101' });
  const state2 = stateAtMovement([atCap], LINE);
  assert.ok(moveSeeds(state2).some(seed => seed.payload.toHexId === 'C0201'));
  // Motorized units above CPA 10 are not subject to the cap.
  const motorized = syntheticUnit({
    id: 'mot',
    motorized: true,
    capability: { cpa: 20, expendedCp: 29, cohesionLevel: 0 },
    hexId: 'C0101',
  });
  const state3 = stateAtMovement([motorized], LINE);
  assert.ok(moveSeeds(state3).length > 0);
});

test('6.26/8.17: units at cohesion -26 or worse cannot move; attached and off-map units cannot move independently', () => {
  const disabled = syntheticUnit({ id: 'dis', capability: { cpa: 8, expendedCp: 0, cohesionLevel: -26 }, hexId: 'C0101' });
  const attached = syntheticUnit({ id: 'att', attachedToUnitId: 'hq', hexId: null });
  const hq = syntheticUnit({ id: 'hq', hexId: 'C0101', stackingPoints: 5 });
  const offMap = syntheticUnit({ id: 'off', hexId: null });
  const state = stateAtMovement([disabled, attached, hq, offMap], LINE);
  const moving = moveSeeds(state).map(seed => seed.payload.unitId);
  assert.ok(!moving.includes('dis'));
  assert.ok(!moving.includes('att'));
  assert.ok(!moving.includes('off'));
  assert.ok(moving.includes('hq'));
});

test('8.14/10.23: entering an enemy-controlled hex halts the unit for the segment', () => {
  const map = makeMap(
    { C0101: {}, C0201: {}, C0301: {} },
    [['C0101', 'N', 'C0201', 'S'], ['C0201', 'N', 'C0301', 'S']],
  );
  const mover = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  const enemy = syntheticUnit({
    id: 'enemy',
    side: 'commonwealth',
    hexId: 'C0301',
    stackingPoints: 2,
    rawDefensiveCaPoints: 12,
  });
  const state = stateAtMovement([mover, enemy], map);
  const seed = moveSeeds(state).find(candidate => candidate.payload.toHexId === 'C0201');
  assert.ok(seed, 'entering the ZOC hex itself is legal (10.22)');
  const next = module_.applyAction(state, toAction(seed), new ScriptedRulesContext([]));
  assert.equal(next.units.bn?.haltedByZocThisSegment, true);
  assert.equal(moveSeeds(next).length, 0);
  assert.ok(module_.listLegalActions(next).some(candidate => candidate.ruleId === 'cna.8.0'));
});

test('10.24: no direct move from one enemy-controlled hex into another', () => {
  const map = makeMap(
    { C0201: {}, C0301: {}, C0401: {}, C0102: {} },
    [
      ['C0201', 'N', 'C0301', 'S'],
      ['C0301', 'N', 'C0401', 'S'],
      ['C0102', 'NE', 'C0201', 'SW'],
    ],
  );
  const mover = syntheticUnit({ id: 'bn', hexId: 'C0201' });
  const enemyA = syntheticUnit({ id: 'ea', side: 'commonwealth', hexId: 'C0401', stackingPoints: 2 });
  const enemyB = syntheticUnit({ id: 'eb', side: 'commonwealth', hexId: 'C0102', stackingPoints: 2 });
  const state = stateAtMovement([mover, enemyA, enemyB], map);
  assert.ok(!moveSeeds(state).some(seed => seed.payload.toHexId === 'C0301'));
});

test('10.26: a friendly combat unit in the destination negates enemy ZOC', () => {
  const map = makeMap(
    { C0101: {}, C0201: {}, C0301: {} },
    [['C0101', 'N', 'C0201', 'S'], ['C0201', 'N', 'C0301', 'S']],
  );
  const mover = syntheticUnit({ id: 'bn', hexId: 'C0201' });
  const friend = syntheticUnit({ id: 'friend', hexId: 'C0301', stackingPoints: 1 });
  const enemy = syntheticUnit({ id: 'enemy', side: 'commonwealth', hexId: 'C0401', stackingPoints: 2 });
  const fullMap = makeMap(
    { C0101: {}, C0201: {}, C0301: {}, C0401: {} },
    [['C0101', 'N', 'C0201', 'S'], ['C0201', 'N', 'C0301', 'S'], ['C0301', 'N', 'C0401', 'S']],
  );
  void map;
  const state = stateAtMovement([mover, friend, enemy], fullMap);
  const seed = moveSeeds(state).find(candidate => candidate.payload.toHexId === 'C0301');
  assert.ok(seed, 'friendly combat unit negates the enemy ZOC (10.26)');
  const next = module_.applyAction(state, toAction(seed), new ScriptedRulesContext([]));
  assert.equal(next.units.bn?.haltedByZocThisSegment, false);
});

test('10.15/10.11: missing counter characteristics fail loudly when ZOC evaluation needs them', () => {
  const map = makeMap(
    { C0101: {}, C0201: {}, C0301: {} },
    [['C0101', 'N', 'C0201', 'S'], ['C0201', 'N', 'C0301', 'S']],
  );
  const mover = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  const noCaData = syntheticUnit({
    id: 'enemy',
    side: 'commonwealth',
    hexId: 'C0301',
    stackingPoints: 2,
    rawDefensiveCaPoints: null,
  });
  const state = stateAtMovement([mover, noCaData], map);
  assert.throws(() => module_.listLegalActions(state), (error: unknown) => {
    assert.ok(error instanceof MissingCanonicalDataError);
    assert.equal(error.dataId, 'counter-characteristics');
    assert.match(error.message, /cna\.10\.15/);
    return true;
  });
  const noClassData = syntheticUnit({
    id: 'enemy2',
    side: 'commonwealth',
    hexId: 'C0301',
    stackingPoints: 2,
    combatUnit: null,
  });
  const state2 = stateAtMovement([mover, noClassData], map);
  assert.throws(() => module_.listLegalActions(state2), (error: unknown) => {
    assert.ok(error instanceof MissingCanonicalDataError);
    assert.match(error.message, /cna\.10\.11/);
    return true;
  });
  // Under the 10.15 threshold the enemy exerts no ZOC: movement is free.
  const weak = syntheticUnit({
    id: 'weak',
    side: 'commonwealth',
    hexId: 'C0301',
    stackingPoints: 2,
    rawDefensiveCaPoints: 6,
  });
  const state3 = stateAtMovement([mover, weak], map);
  const seed = moveSeeds(state3).find(candidate => candidate.payload.toHexId === 'C0201');
  assert.ok(seed);
  const next = module_.applyAction(state3, toAction(seed), new ScriptedRulesContext([]));
  assert.equal(next.units.bn?.haltedByZocThisSegment, false);
});

test('9.14/9.31: destination stacking limits block moves; 9.25 zero-SP company limit', () => {
  const map = makeMap(
    { C0101: {}, C0201: { baseTerrain: 'mountain' } },
    [['C0101', 'N', 'C0201', 'S']],
  );
  const mover = syntheticUnit({ id: 'bn', hexId: 'C0101', stackingPoints: 1 });
  const stack3 = [0, 1, 2].map(index => syntheticUnit({ id: `s${index}`, hexId: 'C0201', stackingPoints: 1 }));
  const state = stateAtMovement([mover, ...stack3], map);
  assert.ok(!moveSeeds(state).some(seed => seed.payload.toHexId === 'C0201'), 'mountain limit 3 reached');
  const stack2 = stack3.slice(0, 2);
  const state2 = stateAtMovement([mover, ...stack2], map);
  assert.ok(moveSeeds(state2).some(seed => seed.payload.toHexId === 'C0201'));

  const clearMap = makeMap({ C0101: {}, C0201: {} }, [['C0101', 'N', 'C0201', 'S']]);
  const zeroMover = syntheticUnit({ id: 'z', hexId: 'C0101', stackingPoints: 0 });
  const fiveZeros = [0, 1, 2, 3, 4].map(index => syntheticUnit({ id: `z${index}`, hexId: 'C0201', stackingPoints: 0 }));
  const state3 = stateAtMovement([zeroMover, ...fiveZeros], clearMap);
  assert.ok(!moveSeeds(state3).some(seed => seed.payload.toHexId === 'C0201'), '9.25 five zero-SP limit');
  const cityMap = makeMap(
    { C0101: {}, C0201: { baseTerrain: 'major-city' } },
    [['C0101', 'N', 'C0201', 'S']],
  );
  const state4 = stateAtMovement([zeroMover, ...fiveZeros], cityMap);
  assert.ok(moveSeeds(state4).some(seed => seed.payload.toHexId === 'C0201'), 'major city exempt (9.25)');
});

test('prohibited terrain produces no action; salt-marsh vehicle class data fails loudly', () => {
  const escarpmentMap = makeMap(
    { C0101: { hexsides: { N: 'up-escarpment' } }, C0201: {} },
    [['C0101', 'N', 'C0201', 'S']],
  );
  const motorized = syntheticUnit({ id: 'mot', motorized: true, capability: { cpa: 20, expendedCp: 0, cohesionLevel: 0 }, hexId: 'C0101' });
  const foot = syntheticUnit({ id: 'foot', hexId: 'C0101' });
  const state = stateAtMovement([motorized, foot], escarpmentMap);
  const destinations = moveSeeds(state).map(seed => `${seed.payload.unitId}->${seed.payload.toHexId}`);
  assert.ok(!destinations.includes('mot->C0201'), 'vehicles never up an escarpment (8.42)');
  assert.ok(destinations.includes('foot->C0201'));

  const marshMap = makeMap(
    { C0101: {}, C0201: { baseTerrain: 'salt-marsh' } },
    [['C0101', 'N', 'C0201', 'S']],
  );
  const state2 = stateAtMovement([motorized], marshMap);
  assert.throws(() => module_.listLegalActions(state2), (error: unknown) => {
    assert.ok(error instanceof MissingCanonicalDataError);
    assert.equal(error.dataId, 'counter-characteristics');
    assert.match(error.message, /8\.44\/8\.45/);
    return true;
  });
  const footState = stateAtMovement([foot], marshMap);
  assert.ok(moveSeeds(footState).some(seed => seed.payload.toHexId === 'C0201'));
});

test('pass-movement completes the segment and the next blocked segment fails loudly', () => {
  const unit = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  const state = stateAtMovement([unit], LINE);
  const pass = findSeed(module_.listLegalActions(state), 'cna.8.0');
  assert.equal(pass.type, 'pass-movement');
  const next = module_.applyAction(state, toAction(pass), new ScriptedRulesContext([]));
  assert.equal(next.phase, 'breakdown-determination');
  assert.throws(() => module_.listLegalActions(next), UnimplementedMechanicError);
});

test('movement with a null map fails loudly naming the missing datasets', () => {
  const unit = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  const state = makeCnaState(module_, {
    cursor: cursorAt('first-operations-stage', 7),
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
    units: { bn: unit },
    map: null,
  });
  assert.throws(() => module_.listLegalActions(state), MissingMapDataError);
});
