import assert from 'node:assert/strict';
import test from 'node:test';

import type { CNAHexState, CNAState, CNAUnitState, CNAMapState, HexDirection, PhaseCursor } from '../../src/index.js';
import { CnaModule } from '../../src/engine/cna/module.js';
import { MissingCanonicalDataError, type CNARetreatBeforeAssaultState } from '../../src/engine/cna/state.js';
import { IllegalActionError } from '../../src/engine/engine.js';
import { createAction } from '../../src/engine/actions.js';
import {
  beginsAdjacentToEnemyCombatUnit,
  ensureRetreatBeforeAssaultState,
  isEligibleForRetreat,
  RETREAT_CP_CAP_NON_ADJACENT,
  RETREAT_RULE_IDS,
  RETREAT_SOURCES,
  retreatMoveWithinCap,
} from '../../src/engine/cna/retreat-before-assault.js';
import { DISABLED_COHESION_LEVEL } from '../../src/scenario/cohesion.js';
import {
  findSeed,
  makeCnaState,
  ScriptedRulesContext,
  toAction,
} from '../cna-fixtures.js';

/**
 * Synthetic fixtures for S1 case 13.0-13.28 (Retreat Before Assault), S1 PDF
 * 21 (visually verified). Maps, units, cursors, and marker placements are
 * synthetic; the clear-terrain CP cost (2 CP) and the printed 13.24 4-CP cap
 * are canonical. The sequence cursor places the game at the
 * 'retreat-before-assault' child of 'combat' in the first Operations Stage
 * with Commonwealth as the non-Phasing (retreating) side.
 */

const module_ = new CnaModule();

function syntheticUnit(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return {
    id: 'ret',
    side: 'commonwealth',
    label: 'Retreater (synthetic fixture)',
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

// C0101 -N- C0201 -N- C0401, plus C0101 -SE- C0301 (no C0201-C0301 link).
const STAR = makeMap(
  { C0101: {}, C0201: {}, C0301: {}, C0401: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0401', 'S'],
    ['C0101', 'SE', 'C0301', 'NW'],
  ],
);

// C0101 -N- C0201 -N- C0301 -N- C0401.
const LINE_FOUR = makeMap(
  { C0101: {}, C0201: {}, C0301: {}, C0401: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0301', 'S'],
    ['C0301', 'N', 'C0401', 'S'],
  ],
);

// LINE_FOUR plus C0101 -SW- C0501 (adjacency source hex for 13.23 tests).
const ADJ_LINE = makeMap(
  { C0101: {}, C0201: {}, C0301: {}, C0401: {}, C0501: {} },
  [
    ['C0101', 'N', 'C0201', 'S'],
    ['C0201', 'N', 'C0301', 'S'],
    ['C0301', 'N', 'C0401', 'S'],
    ['C0101', 'SW', 'C0501', 'NE'],
  ],
);

// C0101 -N- C0201 where the C0101 north hexside is a down-escarpment:
// clear -> clear across a down-escarpment hexside costs 4 + 2 = 6 CP.
const ESCARPMENT = makeMap(
  { C0101: { hexsides: { N: 'down-escarpment' } }, C0201: {} },
  [['C0101', 'N', 'C0201', 'S']],
);

function cursorAtRetreat(): PhaseCursor {
  return {
    stageInstanceId: 'first-operations-stage',
    path: [
      { nodeId: 'first-operations-stage', childIndex: 7, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
      { nodeId: 'movement-combat', childIndex: 2, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
      { nodeId: 'combat', childIndex: 2, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
    ],
  };
}

function stateAtRetreat(units: CNAUnitState[], map: CNAMapState): CNAState {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return makeCnaState(module_, {
    cursor: cursorAtRetreat(),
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

function retreatSeeds(state: CNAState) {
  return module_.listLegalActions(state).filter(seed => seed.ruleId === 'cna.13.21');
}

function passSeed(state: CNAState) {
  return findSeed(module_.listLegalActions(state), 'cna.13.27');
}

function doRetreat(state: CNAState, toHexId: string, unitId = 'ret'): { next: CNAState; context: ScriptedRulesContext } {
  const seed = retreatSeeds(state).find(
    candidate => candidate.payload.unitId === unitId && candidate.payload.toHexId === toHexId,
  );
  assert.ok(seed, `expected a cna.13.21 seed ${unitId} -> ${toHexId}`);
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(seed), context);
  return { next, context };
}

// An Axis enemy that exerts ZOC (2 SP, CA 12) per 10.11/10.15.
function zocEnemyAt(hexId: string, overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({ id: `enemy-${hexId}`, side: 'axis', hexId, stackingPoints: 2, ...overrides });
}

test('13.0 rule IDs, source attribution, and helper units cite S1 PDF 21', () => {
  assert.deepEqual(RETREAT_RULE_IDS, {
    general: 'cna.13.0',
    whichUnits: 'cna.13.1',
    howTo: 'cna.13.2',
    voluntaryMovement: 'cna.13.21',
    breakOff: 'cna.13.22',
    adjacentUnlimitedCp: 'cna.13.23',
    fourCpCap: 'cna.13.24',
    moveOnly: 'cna.13.25',
    zocCease: 'cna.13.26',
    voluntary: 'cna.13.27',
    combatEffects: 'cna.13.28',
  });
  assert.deepEqual(RETREAT_SOURCES, [
    { sourceId: 'S1', pdfPage: 21, reference: '13.0-13.28 Retreat Before Assault' },
  ]);
  assert.equal(RETREAT_CP_CAP_NON_ADJACENT, 4);

  // 13.24 cap helper: non-adjacent units may not exceed 4 CP or 1 hex
  // (whichever is greater); adjacent-at-start units are uncapped (13.23).
  const retreat: CNARetreatBeforeAssaultState = {
    operationStageKey: '1:first-operations-stage',
    startHexIdByUnitId: { ret: 'C0101', adj: 'C0101' },
    adjacentAtStartByUnitId: { ret: false, adj: true },
    cpExpendedByUnitId: {},
    hexesMovedByUnitId: {},
    haltedByZocThisStep: [],
  };
  assert.equal(retreatMoveWithinCap(retreat, 'ret', 2, 1), true);
  assert.equal(retreatMoveWithinCap(retreat, 'ret', 4, 2), true);
  assert.equal(retreatMoveWithinCap(retreat, 'ret', 6, 1), true); // one-hex alternative
  assert.equal(retreatMoveWithinCap(retreat, 'ret', 6, 3), false);
  assert.equal(retreatMoveWithinCap(retreat, 'ret', 5, 2), false);
  assert.equal(retreatMoveWithinCap(retreat, 'adj', 99, 9), true);

  // 13.23 adjacency helper and 13.1 eligibility helper on a live state.
  const plain = stateAtRetreat([syntheticUnit()], STAR);
  const ret = plain.units.ret;
  assert.ok(ret);
  assert.equal(beginsAdjacentToEnemyCombatUnit(plain, STAR, ret, 'C0101'), false);

  const withEnemy = stateAtRetreat([syntheticUnit(), zocEnemyAt('C0201')], STAR);
  const ret2 = withEnemy.units.ret;
  assert.ok(ret2);
  assert.equal(beginsAdjacentToEnemyCombatUnit(withEnemy, STAR, ret2, 'C0101'), true);

  const nonCombatEnemy = stateAtRetreat(
    [syntheticUnit(), zocEnemyAt('C0201', { combatUnit: false })],
    STAR,
  );
  assert.equal(
    beginsAdjacentToEnemyCombatUnit(nonCombatEnemy, STAR, nonCombatEnemy.units.ret as CNAUnitState, 'C0101'),
    false,
  );

  assert.throws(
    () =>
      beginsAdjacentToEnemyCombatUnit(
        stateAtRetreat([syntheticUnit(), zocEnemyAt('C0201', { combatUnit: null })], STAR),
        STAR,
        syntheticUnit(),
        'C0101',
      ),
    (error: unknown) =>
      error instanceof MissingCanonicalDataError &&
      error.dataId === 'counter-characteristics' &&
      /cna\.13\.23/.test(error.message),
  );

  // ensureRetreatBeforeAssaultState snapshots start hexes/adjacency and is idempotent.
  const ensured = ensureRetreatBeforeAssaultState(withEnemy, 'commonwealth', STAR);
  assert.deepEqual(ensured.retreatBeforeAssault?.startHexIdByUnitId, { ret: 'C0101' });
  assert.deepEqual(ensured.retreatBeforeAssault?.adjacentAtStartByUnitId, { ret: true });
  assert.equal(ensureRetreatBeforeAssaultState(ensured, 'commonwealth', STAR), ensured);

  const retreatState = ensured.retreatBeforeAssault;
  assert.ok(retreatState);
  assert.equal(isEligibleForRetreat(ensured, ret2, 'commonwealth', retreatState), true);
  assert.equal(isEligibleForRetreat(ensured, ret2, 'axis', retreatState), false);
  assert.equal(
    isEligibleForRetreat(
      ensured,
      syntheticUnit({ capability: { cpa: 8, expendedCp: 0, cohesionLevel: DISABLED_COHESION_LEVEL } }),
      'commonwealth',
      retreatState,
    ),
    false,
  );
  assert.equal(
    isEligibleForRetreat(
      ensured,
      syntheticUnit({ attachedToUnitId: 'hq' }),
      'commonwealth',
      retreatState,
    ),
    false,
  );
});

test('13.0/13.21 positive: the non-Phasing side retreats after barrages, expending movement CPs; 13.27 pass seed always present', () => {
  const state = stateAtRetreat([syntheticUnit()], STAR);
  assert.equal(state.phase, 'retreat-before-assault');
  assert.equal(state.activePlayer, 'commonwealth');

  const seeds = retreatSeeds(state);
  assert.deepEqual(
    seeds.map(seed => seed.payload).sort((a, b) => String(a.toHexId).localeCompare(String(b.toHexId))),
    [
      { unitId: 'ret', fromHexId: 'C0101', toHexId: 'C0201', direction: 'N' },
      { unitId: 'ret', fromHexId: 'C0101', toHexId: 'C0301', direction: 'SE' },
    ],
  );
  assert.equal(seeds[0]?.type, 'retreat-unit');
  assert.equal(seeds[0]?.actor, 'commonwealth');
  assert.ok(passSeed(state));

  const { next, context } = doRetreat(state, 'C0201');
  const unit = next.units.ret;
  assert.equal(unit?.hexId, 'C0201');
  assert.equal(unit?.capability.expendedCp, 2); // clear terrain = 2 CP
  assert.equal(unit?.capability.cohesionLevel, 0);
  assert.doesNotThrow(() => module_.validateState(next));

  const event = context.events.find(entry => entry.type === 'combat.retreated');
  assert.equal(event?.ruleId, 'cna.13.21');
  assert.deepEqual(event?.data, {
    unitId: 'ret',
    fromHexId: 'C0101',
    toHexId: 'C0201',
    cp: 2,
    breakOffCp: 0,
    phaseStartCp: 0,
    segmentCp: 0,
    breakOffStatus: null,
    disorganizationPointsEarned: 0,
    ceasedInEnemyZoc: false,
  });

  const retreat = next.retreatBeforeAssault;
  assert.ok(retreat);
  assert.deepEqual(retreat.startHexIdByUnitId, { ret: 'C0101' });
  assert.deepEqual(retreat.adjacentAtStartByUnitId, { ret: false });
  assert.deepEqual(retreat.cpExpendedByUnitId, { ret: 2 });
  assert.deepEqual(retreat.hexesMovedByUnitId, { ret: 1 });
  assert.deepEqual(retreat.haltedByZocThisStep, []);

  const view = module_.getPlayerView(next, 'commonwealth') as {
    retreatBeforeAssault?: CNARetreatBeforeAssaultState;
  };
  assert.deepEqual(view.retreatBeforeAssault?.cpExpendedByUnitId, { ret: 2 });
});

test('13.22: a unit beginning the step in an enemy ZOC pays the 8.6 break-off cost in addition to movement CPs', () => {
  const state = stateAtRetreat([syntheticUnit(), zocEnemyAt('C0201')], STAR);
  // C0201 is enemy-occupied, so the only retreat destination is C0301 (SE).
  const seeds = retreatSeeds(state);
  assert.deepEqual(seeds.map(seed => seed.payload), [
    { unitId: 'ret', fromHexId: 'C0101', toHexId: 'C0301', direction: 'SE' },
  ]);

  const { next, context } = doRetreat(state, 'C0301');
  const unit = next.units.ret;
  assert.equal(unit?.hexId, 'C0301');
  assert.equal(unit?.capability.expendedCp, 4); // 2 CP movement + 2 CP break-off (8.24 contact)
  assert.equal(next.retreatBeforeAssault?.adjacentAtStartByUnitId.ret, true);
  assert.deepEqual(next.retreatBeforeAssault?.cpExpendedByUnitId, { ret: 2 }); // movement CPs only
  assert.doesNotThrow(() => module_.validateState(next));

  const event = context.events.find(entry => entry.type === 'combat.retreated');
  assert.equal(event?.ruleId, 'cna.13.21');
  assert.deepEqual(event?.data, {
    unitId: 'ret',
    fromHexId: 'C0101',
    toHexId: 'C0301',
    cp: 2,
    breakOffCp: 2,
    phaseStartCp: 2,
    segmentCp: 2,
    breakOffStatus: 'contact',
    disorganizationPointsEarned: 0,
    ceasedInEnemyZoc: false,
  });

  const breakContact = context.events.find(entry => entry.type === 'combat.retreat-break-contact');
  assert.equal(breakContact?.ruleId, 'cna.8.24');
  assert.deepEqual(breakContact?.data, {
    unitId: 'ret',
    fromHexId: 'C0101',
    cp: 2,
    phaseStartCp: 2,
    segmentCp: 2,
    status: 'contact',
  });
});

test('13.23: a unit beginning the step adjacent to an enemy combat unit may expend unlimited CPs', () => {
  // Enemy at C0501 (SW of C0101) has CA 9: adjacent for 13.23 but exerts no
  // ZOC (10.15), so no break-off cost pollutes the unlimited-CP assertion.
  const enemy = zocEnemyAt('C0501', { stackingPoints: 1, rawDefensiveCaPoints: 9 });
  let state = stateAtRetreat([syntheticUnit(), enemy], ADJ_LINE);

  for (const toHexId of ['C0201', 'C0301', 'C0401']) {
    const { next, context } = doRetreat(state, toHexId);
    assert.equal(context.events.filter(entry => entry.type === 'combat.retreated').length, 1);
    assert.equal(context.events.some(entry => entry.type.startsWith('combat.retreat-break')), false);
    state = next;
  }

  // 6 CP over 3 hexes would violate the 13.24 4-CP/1-hex cap, allowed only
  // because the unit began the step adjacent to an enemy combat unit.
  assert.equal(state.units.ret?.hexId, 'C0401');
  assert.equal(state.units.ret?.capability.expendedCp, 6);
  assert.deepEqual(state.retreatBeforeAssault?.hexesMovedByUnitId, { ret: 3 });
  assert.deepEqual(state.retreatBeforeAssault?.cpExpendedByUnitId, { ret: 6 });
  assert.equal(state.retreatBeforeAssault?.adjacentAtStartByUnitId.ret, true);
  assert.doesNotThrow(() => module_.validateState(state));
});

test('13.24: a unit NOT beginning adjacent to an enemy may not expend more than 4 CPs (or move one hex)', () => {
  let state = stateAtRetreat([syntheticUnit()], LINE_FOUR);

  // 2 CP / 1 hex, then 4 CP / 2 hexes: both within the cap.
  state = doRetreat(state, 'C0201').next;
  state = doRetreat(state, 'C0301').next;
  assert.equal(state.units.ret?.capability.expendedCp, 4);

  // A third hex (6 CP / 3 hexes) exceeds both limits: no seed, only pass.
  assert.deepEqual(retreatSeeds(state), []);
  assert.ok(passSeed(state));
  assert.deepEqual(state.retreatBeforeAssault?.hexesMovedByUnitId, { ret: 2 });
  assert.doesNotThrow(() => module_.validateState(state));
});

test('13.24 one-hex alternative: a single 6 CP move (down-escarpment hexside) is allowed', () => {
  const state = stateAtRetreat([syntheticUnit()], ESCARPMENT);
  const seeds = retreatSeeds(state);
  assert.deepEqual(seeds.map(seed => seed.payload), [
    { unitId: 'ret', fromHexId: 'C0101', toHexId: 'C0201', direction: 'N' },
  ]);

  const { next, context } = doRetreat(state, 'C0201');
  assert.equal(next.units.ret?.capability.expendedCp, 6); // 4 (down-escarpment) + 2 (clear)
  assert.deepEqual(next.retreatBeforeAssault?.cpExpendedByUnitId, { ret: 6 });
  assert.deepEqual(next.retreatBeforeAssault?.hexesMovedByUnitId, { ret: 1 });

  const event = context.events.find(entry => entry.type === 'combat.retreated');
  assert.equal(event?.data?.cp, 6);
  assert.doesNotThrow(() => module_.validateState(next));
});

test('13.26: retreat must cease when entering an enemy ZOC; the unit may not retreat further this step', () => {
  // Enemy at C0401 exerts ZOC into C0201 (but not into C0101/C0301 on STAR).
  const state = stateAtRetreat([syntheticUnit(), zocEnemyAt('C0401')], STAR);
  const seeds = retreatSeeds(state);
  assert.deepEqual(
    seeds.map(seed => seed.payload.toHexId).sort(),
    ['C0201', 'C0301'],
  );

  const { next, context } = doRetreat(state, 'C0201');
  const event = context.events.find(entry => entry.type === 'combat.retreated');
  assert.equal(event?.data?.ceasedInEnemyZoc, true);
  assert.deepEqual(next.retreatBeforeAssault?.haltedByZocThisStep, ['ret']);
  assert.doesNotThrow(() => module_.validateState(next));

  // Ceased units get no further retreat seeds; only the 13.27 pass remains.
  assert.deepEqual(retreatSeeds(next), []);
  assert.ok(passSeed(next));
});

test('13.26: no ZOC-to-ZOC retreat — a unit already in an enemy ZOC may not retreat into another', () => {
  const state = stateAtRetreat(
    [syntheticUnit({ hexId: 'C0201' }), zocEnemyAt('C0101'), zocEnemyAt('C0401')],
    LINE_FOUR,
  );
  // C0101 is enemy-occupied; C0301 is both from-controlled and to-controlled.
  assert.deepEqual(retreatSeeds(state), []);
  assert.ok(passSeed(state));
});

test('13.27: retreat is voluntary — passing completes the step and clears the retreat state (exit hook)', () => {
  let state = stateAtRetreat([syntheticUnit()], STAR);
  state = doRetreat(state, 'C0201').next;
  assert.ok(state.retreatBeforeAssault);

  const pass = passSeed(state);
  assert.equal(pass.type, 'pass-retreat');
  const next = module_.applyAction(state, toAction(pass), new ScriptedRulesContext([]));
  assert.equal(next.phase, 'force-assignment');
  assert.equal(next.retreatBeforeAssault, undefined);
  assert.doesNotThrow(() => module_.validateState(next));
});

test('13.1 eligibility negatives: wrong side, cohesion -26, enemy-occupied and prohibited destinations', () => {
  // Only the non-Phasing (commonwealth) side may retreat.
  const axisOnly = stateAtRetreat([syntheticUnit({ id: 'ax', side: 'axis' })], LINE_FOUR);
  assert.deepEqual(retreatSeeds(axisOnly), []);
  assert.ok(passSeed(axisOnly));

  // Cohesion level -26 (or worse) may NOT retreat (13.1); -25 still may.
  const disabled = stateAtRetreat(
    [syntheticUnit({ capability: { cpa: 8, expendedCp: 0, cohesionLevel: DISABLED_COHESION_LEVEL } })],
    LINE_FOUR,
  );
  assert.deepEqual(retreatSeeds(disabled), []);
  const almostDisabled = stateAtRetreat(
    [syntheticUnit({ capability: { cpa: 8, expendedCp: 0, cohesionLevel: DISABLED_COHESION_LEVEL + 1 } })],
    LINE_FOUR,
  );
  assert.equal(retreatSeeds(almostDisabled).length, 1);

  // Enemy-occupied destination is not a legal retreat hex.
  const occupied = stateAtRetreat(
    [syntheticUnit(), zocEnemyAt('C0201', { stackingPoints: 1, rawDefensiveCaPoints: 9 })],
    STAR,
  );
  assert.deepEqual(
    retreatSeeds(occupied).map(seed => seed.payload.toHexId),
    ['C0301'],
  );

  // Swamp surface prohibits entry: no seed to the swamp hex.
  const swamp = makeMap(
    { C0101: {}, C0201: { surface: 'swamp' }, C0301: {} },
    [
      ['C0101', 'N', 'C0201', 'S'],
      ['C0101', 'SE', 'C0301', 'NW'],
    ],
  );
  const swampState = stateAtRetreat([syntheticUnit()], swamp);
  assert.deepEqual(
    retreatSeeds(swampState).map(seed => seed.payload.toHexId),
    ['C0301'],
  );
});

test('13.23 guard: an adjacent enemy without a combat-unit classification fails loudly (missing canonical data)', () => {
  const state = stateAtRetreat(
    [syntheticUnit(), zocEnemyAt('C0201', { combatUnit: null })],
    STAR,
  );
  assert.throws(
    () => module_.listLegalActions(state),
    (error: unknown) =>
      error instanceof MissingCanonicalDataError &&
      error.dataId === 'counter-characteristics' &&
      /cna\.13\.23/.test(error.message),
  );
});

test('13.21 deferred vehicle rule: a motorized unit retreating into desert needs vehicle-class data (8.44/8.45)', () => {
  const desert = makeMap(
    { C0101: {}, C0201: { baseTerrain: 'desert' } },
    [['C0101', 'N', 'C0201', 'S']],
  );
  const state = stateAtRetreat(
    [syntheticUnit({ motorized: true, truckLine: null })],
    desert,
  );
  assert.throws(
    () => module_.listLegalActions(state),
    (error: unknown) =>
      error instanceof MissingCanonicalDataError &&
      /cna\.8\.44\/8\.45/.test(error.message),
  );
});

test('illegal action: a hand-crafted retreat action that is not among the legal seeds is rejected', () => {
  const state = stateAtRetreat([syntheticUnit()], LINE_FOUR);
  const forged = createAction({
    ruleId: 'cna.13.21',
    type: 'retreat-unit',
    actor: 'commonwealth',
    payload: { unitId: 'ret', fromHexId: 'C0101', toHexId: 'C0401' },
  });
  assert.throws(
    () => module_.applyAction(state, forged, new ScriptedRulesContext([])),
    (error: unknown) => error instanceof IllegalActionError,
  );
});
