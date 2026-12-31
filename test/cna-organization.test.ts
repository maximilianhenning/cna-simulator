import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ATTACH_ASSIGNED_RULE,
  ATTACH_UNASSIGNED_RULE,
  CNA_MODULE_RULE_IDS,
  CnaModule,
  CP_COST_ROWS,
  DETACH_ASSIGNED_RULE,
  DETACH_UNASSIGNED_RULE,
  effectiveHexId,
  expendCpForRowEach,
  FORMATION_ASSIGNMENT_RULE_IDS,
  FORMATION_ASSIGNMENT_SOURCES,
  MissingCanonicalDataError,
  UNASSIGNED_ATTACHMENT_RULE_IDS,
  validateFormationAssignment,
  validateUnassignedAttachment,
} from '../src/index.js';
import type { CNAState, CNAUnitState, PhaseCursor } from '../src/index.js';
import { StateInvariantError } from '../src/index.js';
import {
  cursorAt,
  findSeed,
  makeCnaState,
  ScriptedRulesContext,
  toAction,
} from './cna-fixtures.js';

/**
 * S1 19.41/19.43/19.44 reorganization-segment tests plus 19.21 formation
 * assignment (issue #52). Units are explicitly synthetic fixtures (canonical
 * counter/OA data is blocked); all mechanics, costs, and timings are
 * canonical values verified against S1 PDF 29-30 and the S6.1 duplicate
 * printing on 2026-12-26. The 19.21 tests additionally use the transcribed
 * German chart 19.33 (S6.6 PDF 32, duplicate S1 PDF 175).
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

function stateAtReorganization(units: CNAUnitState[]): CNAState {
  const record: Record<string, CNAUnitState> = {};
  for (const unit of units) {
    record[unit.id] = unit;
  }
  return makeCnaState(module_, {
    cursor: cursorAt('first-operations-stage', 2),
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
  });
}

function hq(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({ id: 'hq', label: 'Synthetic Brigade HQ', stackingPoints: 5, ...overrides });
}

test('source data: section 19 rules record costs, timing, and blocked charts', () => {
  assert.equal(ATTACH_ASSIGNED_RULE.cpEachPayer, 1);
  assert.equal(ATTACH_ASSIGNED_RULE.requiresSameHex, true);
  assert.equal(ATTACH_UNASSIGNED_RULE.cpEachPayer, 2);
  assert.match(ATTACH_UNASSIGNED_RULE.blockedOn, /Maximum Attachment Chart/);
  assert.equal(DETACH_ASSIGNED_RULE.cpEachPayer, 1);
  assert.match(DETACH_UNASSIGNED_RULE.timing, /Reorganization Segment or Movement Segment/);
});

test('19.41 attach-assigned: generated for same-hex assigned units, applies CP each and removes the counter', () => {
  const parent = hq({ hexId: 'C0101' });
  const battalion = syntheticUnit({ id: 'bn', assignedToUnitId: 'hq', hexId: 'C0101' });
  const state = stateAtReorganization([parent, battalion]);
  const seeds = module_.listLegalActions(state);
  const attach = seeds.find(seed => seed.ruleId === 'cna.6.3.attach-assigned-unit');
  assert.ok(attach, 'expected an attach-assigned action');
  assert.deepEqual(attach.payload, { unitId: 'bn', parentUnitId: 'hq' });
  assert.equal(attach.actor, 'axis');

  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(attach), context);
  const attached = next.units.bn;
  assert.ok(attached);
  assert.equal(attached.attachedToUnitId, 'hq');
  assert.equal(attached.hexId, null);
  assert.equal(attached.capability.expendedCp, 1);
  assert.equal(next.units.hq?.capability.expendedCp, 1);
  assert.equal(effectiveHexId(next, 'bn'), 'C0101');
  const event = context.events.find(entry => entry.type === 'organization.attached');
  assert.ok(event);
  assert.deepEqual(event.data?.cpExpendedEach, [1, 1]);
  // Multi-action segment: the node stays actionable after attaching.
  assert.equal(next.phase, 'organization');
  const remaining = module_.listLegalActions(next);
  assert.ok(remaining.some(seed => seed.ruleId === 'cna.6.3.detach-unit'));
  assert.ok(!remaining.some(seed => seed.ruleId === 'cna.6.3.attach-assigned-unit'));
});

test('19.41 negatives: no attach action when not assigned, not same hex, already attached, or wrong side', () => {
  const parent = hq({ hexId: 'C0101' });
  const notAssigned = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  const farAway = syntheticUnit({ id: 'far', assignedToUnitId: 'hq', hexId: 'C0102' });
  const alreadyAttached = syntheticUnit({ id: 'att', assignedToUnitId: 'hq', attachedToUnitId: 'hq', hexId: null });
  const enemy = syntheticUnit({ id: 'enemy', side: 'commonwealth', assignedToUnitId: 'hq', hexId: 'C0101' });
  const state = stateAtReorganization([parent, notAssigned, farAway, alreadyAttached, enemy]);
  const seeds = module_.listLegalActions(state);
  const attachPayloads = seeds
    .filter(seed => seed.ruleId === 'cna.6.3.attach-assigned-unit')
    .map(seed => seed.payload.unitId);
  assert.deepEqual(attachPayloads, []);
  // attach-unassigned (19.42) is not generated here: the parent carries no
  // transcribed chart 19.5 row key, so 19.42 generation is inert (no seed, no throw).
  assert.ok(!seeds.some(seed => seed.ruleId === CNA_MODULE_RULE_IDS.attachUnassigned));
  assert.ok(!seeds.some(seed => seed.ruleId === 'cna.6.3.attach-unassigned-unit'));
  // Detach is generated for the attached unit only (own side).
  const detachPayloads = seeds
    .filter(seed => seed.ruleId === 'cna.6.3.detach-unit')
    .map(seed => seed.payload.unitId);
  assert.deepEqual(detachPayloads, ['att']);
});

test('19.43/19.44 detach: pays CP each and returns the counter to the parent hex', () => {
  const parent = hq({ hexId: 'C0101' });
  const assignedAttached = syntheticUnit({ id: 'aa', assignedToUnitId: 'hq', attachedToUnitId: 'hq', hexId: null });
  const unassignedAttached = syntheticUnit({ id: 'ua', attachedToUnitId: 'hq', hexId: null });
  const state = stateAtReorganization([parent, assignedAttached, unassignedAttached]);
  const seeds = module_.listLegalActions(state);
  const detaches = seeds.filter(seed => seed.ruleId === 'cna.6.3.detach-unit');
  assert.deepEqual(detaches.map(seed => seed.payload.unitId).sort(), ['aa', 'ua']);

  const context = new ScriptedRulesContext([]);
  const detachAa = detaches.find(seed => seed.payload.unitId === 'aa');
  assert.ok(detachAa);
  const next = module_.applyAction(state, toAction(detachAa), context);
  const detached = next.units.aa;
  assert.ok(detached);
  assert.equal(detached.attachedToUnitId, null);
  assert.equal(detached.hexId, 'C0101');
  assert.equal(detached.assignedToUnitId, 'hq');
  assert.equal(detached.capability.expendedCp, 1);
  assert.equal(next.units.hq?.capability.expendedCp, 1);
  assert.equal(effectiveHexId(next, 'aa'), 'C0101');
  assert.ok(context.events.some(entry => entry.type === 'organization.detached'));
  assert.doesNotThrow(() => module_.validateState(next));
});

test('detach during the segment keeps the node actionable; pass completes it', () => {
  const parent = hq({ hexId: 'C0101' });
  const battalion = syntheticUnit({ id: 'bn', assignedToUnitId: 'hq', attachedToUnitId: 'hq', hexId: null });
  const state = stateAtReorganization([parent, battalion]);
  const passSeed = findSeed(module_.listLegalActions(state), 'cna.19.0');
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(passSeed), context);
  // Reorganization completed within the any-order organization parent.
  const organizationFrame = next.cursor.path.find(frame => frame.nodeId === 'organization');
  assert.ok(organizationFrame);
  assert.ok(organizationFrame.completedChildren.includes('reorganization'));
  assert.equal(next.phase, 'organization');
});

test('attach beyond CPA earns Disorganization Points for each payer (6.21)', () => {
  const parent = hq({ hexId: 'C0101', capability: { cpa: 1, expendedCp: 1, cohesionLevel: 0 } });
  const battalion = syntheticUnit({
    id: 'bn',
    assignedToUnitId: 'hq',
    hexId: 'C0101',
    capability: { cpa: 1, expendedCp: 1, cohesionLevel: -1 },
  });
  const state = stateAtReorganization([parent, battalion]);
  const attach = findSeed(module_.listLegalActions(state), 'cna.6.3.attach-assigned-unit');
  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(attach), context);
  assert.equal(next.units.bn?.capability.expendedCp, 2);
  assert.equal(next.units.bn?.capability.cohesionLevel, -2);
  assert.equal(next.units.hq?.capability.expendedCp, 2);
  assert.equal(next.units.hq?.capability.cohesionLevel, -1);
  const event = context.events.find(entry => entry.type === 'organization.attached');
  assert.deepEqual(event?.data?.disorganizationPointsEach, [1, 1]);
});

test('expendCpForRowEach: pays every payer against its own CPA and rejects duplicates', () => {
  const parent = hq({ capability: { cpa: 8, expendedCp: 0, cohesionLevel: 0 } });
  const battalion = syntheticUnit({ id: 'bn', capability: { cpa: 3, expendedCp: 2, cohesionLevel: 0 } });
  const units = { hq: parent, bn: battalion };
  const { units: next, results } = expendCpForRowEach(units, ['bn', 'hq'], 'detach-unit');
  assert.equal(results.length, 2);
  assert.equal(next.bn?.capability.expendedCp, 3);
  assert.equal(next.hq?.capability.expendedCp, 1);
  assert.throws(() => expendCpForRowEach(units, ['bn', 'bn'], 'detach-unit'), /unique/);
  assert.throws(() => expendCpForRowEach(units, [], 'detach-unit'), /at least one payer/);
});

test('effectiveHexId resolves attachment chains (19.46) and rejects cycles', () => {
  const top = hq({ id: 'top', hexId: 'C0201' });
  const mid = syntheticUnit({ id: 'mid', attachedToUnitId: 'top', hexId: null });
  const low = syntheticUnit({ id: 'low', attachedToUnitId: 'mid', hexId: null });
  const state = stateAtReorganization([top, mid, low]);
  assert.equal(effectiveHexId(state, 'low'), 'C0201');
  assert.equal(effectiveHexId(state, 'mid'), 'C0201');
  assert.equal(effectiveHexId(state, 'top'), 'C0201');
  const cyclic = stateAtReorganization([
    syntheticUnit({ id: 'a', attachedToUnitId: 'b', hexId: null }),
    syntheticUnit({ id: 'b', attachedToUnitId: 'a', hexId: null }),
  ]);
  assert.throws(() => effectiveHexId(cyclic, 'a'), StateInvariantError);
  assert.throws(() => module_.validateState(cyclic), /attachment cycle/);
});

test('illegal organization actions are rejected without state change', () => {
  const parent = hq({ hexId: 'C0101' });
  const battalion = syntheticUnit({ id: 'bn', assignedToUnitId: 'hq', hexId: 'C0102' });
  const state = stateAtReorganization([parent, battalion]);
  const context = new ScriptedRulesContext([]);
  assert.throws(() => module_.applyAction(state, {
    ruleId: 'cna.6.3.attach-assigned-unit',
    type: 'attach-assigned',
    actor: 'axis',
    payload: { unitId: 'bn', parentUnitId: 'hq' },
    id: 'forged-action-id',
  }, context), /illegal or unknown action ID/);
  assert.equal(state.units.bn?.attachedToUnitId, null);
});

// ---------------------------------------------------------------------------
// S1 19.21 formation assignment (issue #52). All units are synthetic fixtures.
// Chart data is the transcribed German chart 19.33 (S6.6 PDF 32, duplicate
// S1 PDF 175): row 19.33-row-08 'Ramcke Brigade' allows five
// 'II-crossed-rectangle' battalions; row 19.33-row-06 'Armored Regiment'
// allows two 'II-armor-rectangle' battalions; row 19.33-row-01 '5 Le' prints
// a null-quantity tick mark for 'II-crossed-rectangle' (composition symbol 3).

const RAMCKE_ROW = '19.33-row-08';
const ARMORED_REGIMENT_ROW = '19.33-row-06';
const FIVE_LE_ROW = '19.33-row-01';

function parentFormation(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return hq({ formationChartRowId: RAMCKE_ROW, ...overrides });
}

function crossedBn(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({ formationSymbolId: 'II-crossed-rectangle', ...overrides });
}

function armorBn(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return syntheticUnit({ formationSymbolId: 'II-armor-rectangle', ...overrides });
}

function assignSeeds(state: CNAState) {
  return module_.listLegalActions(state).filter(seed => seed.ruleId === CNA_MODULE_RULE_IDS.assignUnit);
}

function stateAtCursor(units: CNAUnitState[], cursor: PhaseCursor): CNAState {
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
    units: record,
  });
}

test('19.21 source data: rule id cna.19.21 registered and chart 6.3 prints no assignment row (0 CP)', () => {
  assert.equal(CNA_MODULE_RULE_IDS.assignUnit, 'cna.19.21');
  assert.equal(FORMATION_ASSIGNMENT_RULE_IDS.assignUnit, 'cna.19.21');
  // Chart 6.3 CP Expenditure Summary (S1 PDF 96) has Detach/Attach/Absorb/TOE-RSP
  // rows but no assignment row (the lookahead excludes 'attach-assigned-unit',
  // which is 19.41 attachment, not 19.21 assignment); case 19.21 names no CP cost.
  assert.ok(CP_COST_ROWS.every(row => !/assign(?!ed)/.test(row.id)));
  assert.equal(FORMATION_ASSIGNMENT_SOURCES.rule.sourceId, 'S1');
  assert.equal(FORMATION_ASSIGNMENT_SOURCES.rule.pdfPage, 29);
  assert.equal(FORMATION_ASSIGNMENT_SOURCES.cpAbsence.pdfPage, 96);
  assert.equal(FORMATION_ASSIGNMENT_SOURCES.chart.pdfPage, 32);
});

test('19.21 positive: independent attached battalion is assigned to its parent formation for 0 CP', () => {
  const parent = parentFormation({ id: 'ramcke' });
  const bn = crossedBn({ id: 'bn', attachedToUnitId: 'ramcke', hexId: null });
  const state = stateAtReorganization([parent, bn]);
  const seeds = assignSeeds(state);
  assert.equal(seeds.length, 1);
  const seed = seeds[0];
  assert.ok(seed);
  assert.deepEqual(seed.payload, { unitId: 'bn', parentUnitId: 'ramcke' });
  assert.equal(seed.actor, 'axis');

  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(seed), context);
  assert.equal(next.units.bn?.assignedToUnitId, 'ramcke');
  // 19.1.3/19.28: attachment and hex are untouched; the assigned unit occupies
  // its allotted TOE space even if not attached.
  assert.equal(next.units.bn?.attachedToUnitId, 'ramcke');
  assert.equal(next.units.bn?.hexId, null);
  // Chart 6.3 prints no assignment row (S1 PDF 96): 0 CP on both units.
  assert.equal(next.units.bn?.capability.expendedCp, 0);
  assert.equal(next.units.ramcke?.capability.expendedCp, 0);
  assert.equal(effectiveHexId(next, 'bn'), 'C0101');
  const event = context.events.find(entry => entry.type === 'organization.assigned');
  assert.ok(event);
  assert.equal(event.ruleId, 'cna.19.21');
  assert.deepEqual(event.data, {
    unitId: 'bn',
    parentUnitId: 'ramcke',
    symbolId: 'II-crossed-rectangle',
    capacity: 5,
    assignedCount: 1,
    cpExpended: 0,
  });
  assert.doesNotThrow(() => module_.validateState(next));
  // Multi-action segment: the node stays actionable after assigning.
  assert.equal(next.phase, 'organization');
});

test('19.21/19.28 example analog: assigned units occupy TOE space even when not attached; the armored regiment fills up', () => {
  const parent = parentFormation({ id: 'regt', formationChartRowId: ARMORED_REGIMENT_ROW });
  // One assigned armored battalion NOT attached (own hex) still counts (19.28).
  const assignedFar = armorBn({ id: 'a1', assignedToUnitId: 'regt', hexId: 'C0102' });
  const assignedAttached = armorBn({ id: 'a2', assignedToUnitId: 'regt', attachedToUnitId: 'regt', hexId: null });
  // Independent attached candidate: with 2 assigned, the regiment (19.3 capacity 2) is full.
  const candidate = armorBn({ id: 'c', attachedToUnitId: 'regt', hexId: null });
  const full = stateAtReorganization([parent, assignedFar, assignedAttached, candidate]);
  assert.deepEqual(assignSeeds(full), []);

  // With only one assigned unit, capacity 2 leaves room for the candidate.
  const open = stateAtReorganization([parent, assignedFar, candidate]);
  const seeds = assignSeeds(open);
  assert.equal(seeds.length, 1);
  assert.deepEqual(seeds[0]?.payload, { unitId: 'c', parentUnitId: 'regt' });
});

test('19.21/19.28 negatives: no assign seed when not independent, not attached, wrong side, or eliminated', () => {
  const parent = parentFormation({ id: 'ramcke' });
  const other = hq({ id: 'other', hexId: 'C0202' });
  const alreadyAssigned = crossedBn({ id: 'aa', assignedToUnitId: 'ramcke', attachedToUnitId: 'ramcke', hexId: null });
  const notAttached = crossedBn({ id: 'na', hexId: 'C0101' });
  const attachedElsewhere = crossedBn({ id: 'ae', attachedToUnitId: 'other', hexId: null });
  const enemy = crossedBn({ id: 'en', side: 'commonwealth', attachedToUnitId: 'ramcke', hexId: null });
  const destroyed = crossedBn({ id: 'dead', attachedToUnitId: 'ramcke', hexId: null, status: 'destroyed' });
  const state = stateAtReorganization([parent, other, alreadyAssigned, notAttached, attachedElsewhere, enemy, destroyed]);
  assert.deepEqual(assignSeeds(state), []);
  // The strict apply-path validator throws StateInvariantError with the reason.
  assert.throws(() => validateFormationAssignment(state, 'na', 'ramcke'), /not-attached-to-parent/);
  assert.throws(() => validateFormationAssignment(state, 'aa', 'ramcke'), /not-independent/);
  assert.throws(() => validateFormationAssignment(state, 'en', 'ramcke'), /side-mismatch/);
  assert.throws(() => validateFormationAssignment(state, 'dead', 'ramcke'), /unit-eliminated/);
});

test('19.22/19.23: an eliminated parent receives no assignments', () => {
  const parent = parentFormation({ id: 'ramcke', status: 'destroyed' });
  const bn = crossedBn({ id: 'bn', attachedToUnitId: 'ramcke', hexId: null });
  const state = stateAtReorganization([parent, bn]);
  assert.deepEqual(assignSeeds(state), []);
  assert.throws(() => validateFormationAssignment(state, 'bn', 'ramcke'), /parent-eliminated/);
});

test('19.3 boundary: assignment allowed at capacity-1, blocked at capacity; destroyed assigned units do not count (19.23)', () => {
  const assigned = (ids: readonly string[], overrides: Partial<CNAUnitState> = {}) =>
    ids.map((id, i) => crossedBn({ id, assignedToUnitId: 'ramcke', hexId: `C010${i + 2}`, ...overrides }));
  const candidate = crossedBn({ id: 'cand', attachedToUnitId: 'ramcke', hexId: null });

  // 4 assigned of capacity 5 -> candidate eligible.
  let state = stateAtReorganization([parentFormation({ id: 'ramcke' }), ...assigned(['a1', 'a2', 'a3', 'a4']), candidate]);
  assert.equal(assignSeeds(state).length, 1);

  // 5 assigned -> at capacity, no seed.
  state = stateAtReorganization([parentFormation({ id: 'ramcke' }), ...assigned(['a1', 'a2', 'a3', 'a4', 'a5']), candidate]);
  assert.deepEqual(assignSeeds(state), []);

  // 5 assigned but one destroyed -> only 4 count (19.23), candidate eligible again.
  const dead = assigned(['a5'], { status: 'destroyed' })[0];
  assert.ok(dead);
  state = stateAtReorganization([parentFormation({ id: 'ramcke' }), ...assigned(['a1', 'a2', 'a3', 'a4']), dead, candidate]);
  assert.equal(assignSeeds(state).length, 1);
});

test('19.21 generation is inert for parents without a transcribed chart row (no seed, no throw)', () => {
  const parent = hq({ id: 'plain' }); // formationChartRowId unset: counter→row mapping pending
  const bn = crossedBn({ id: 'bn', attachedToUnitId: 'plain', hexId: null });
  const state = stateAtReorganization([parent, bn]);
  assert.doesNotThrow(() => module_.listLegalActions(state));
  assert.deepEqual(assignSeeds(state), []);
});

test('19.21 loud missing-data failures: formation-symbol, formation-chart-row, formation-chart-quantity', () => {
  const expectMissing = (state: CNAState, dataId: string) => {
    assert.throws(() => module_.listLegalActions(state), (err: unknown) => {
      assert.ok(err instanceof MissingCanonicalDataError);
      assert.equal(err.dataId, dataId);
      return true;
    });
  };
  const parent = parentFormation({ id: 'ramcke' });

  // Candidate attached to a row-bearing parent but without a transcribed symbol.
  const noSymbol = syntheticUnit({ id: 'ns', attachedToUnitId: 'ramcke', hexId: null });
  expectMissing(stateAtReorganization([parent, noSymbol]), 'formation-symbol');

  // Parent references a chart row that is not transcribed.
  const badRow = parentFormation({ id: 'bad', formationChartRowId: '19.33-row-99' });
  const bn = crossedBn({ id: 'bn', attachedToUnitId: 'bad', hexId: null });
  expectMissing(stateAtReorganization([badRow, bn]), 'formation-chart-row');

  // Row 19.33-row-01 prints a null-quantity tick for II-crossed-rectangle.
  const fiveLe = parentFormation({ id: '5le', formationChartRowId: FIVE_LE_ROW });
  const bn2 = crossedBn({ id: 'bn2', attachedToUnitId: '5le', hexId: null });
  expectMissing(stateAtReorganization([fiveLe, bn2]), 'formation-chart-quantity');

  // An already-assigned unit without a symbol makes capacity accounting loud.
  const assignedNoSymbol = syntheticUnit({ id: 'ans', assignedToUnitId: 'ramcke', hexId: 'C0102' });
  const bn3 = crossedBn({ id: 'bn3', attachedToUnitId: 'ramcke', hexId: null });
  expectMissing(stateAtReorganization([parent, assignedNoSymbol, bn3]), 'formation-symbol');
});

test('19.21 assign-unit seeds are generated only at the reorganization segment', () => {
  const parent = parentFormation({ id: 'ramcke' });
  const bn = crossedBn({ id: 'bn', attachedToUnitId: 'ramcke', hexId: null });
  // Initiative-declaration node (child 0 of the first Operations Stage): not reorganization.
  const state = stateAtCursor([parent, bn], cursorAt('first-operations-stage', 0));
  const seeds = module_.listLegalActions(state);
  assert.ok(seeds.length > 0);
  assert.ok(!seeds.some(seed => seed.ruleId === CNA_MODULE_RULE_IDS.assignUnit));
});

test('19.21 forged assign-unit action id is rejected without state change', () => {
  const parent = parentFormation({ id: 'ramcke' });
  const bn = crossedBn({ id: 'bn', attachedToUnitId: 'ramcke', hexId: null });
  const state = stateAtReorganization([parent, bn]);
  const context = new ScriptedRulesContext([]);
  assert.throws(() => module_.applyAction(state, {
    ruleId: CNA_MODULE_RULE_IDS.assignUnit,
    type: 'assign-unit',
    actor: 'axis',
    payload: { unitId: 'bn', parentUnitId: 'ramcke' },
    id: 'forged-action-id',
  }, context), /illegal or unknown action ID/);
  assert.equal(state.units.bn?.assignedToUnitId, null);
});

test('19.21 segment stays actionable: assigned unit is no longer independent; each eligible pair gets a seed', () => {
  const p1 = parentFormation({ id: 'ramcke' });
  const p2 = parentFormation({ id: 'ramcke2', hexId: 'C0202' });
  const b1 = crossedBn({ id: 'b1', attachedToUnitId: 'ramcke', hexId: null });
  const b2 = crossedBn({ id: 'b2', attachedToUnitId: 'ramcke', hexId: null });
  const b3 = crossedBn({ id: 'b3', attachedToUnitId: 'ramcke2', hexId: null });
  const state = stateAtReorganization([p1, p2, b1, b2, b3]);
  let seeds = assignSeeds(state);
  assert.deepEqual(
    seeds.map(seed => JSON.stringify(seed.payload)).sort(),
    [
      JSON.stringify({ unitId: 'b1', parentUnitId: 'ramcke' }),
      JSON.stringify({ unitId: 'b2', parentUnitId: 'ramcke' }),
      JSON.stringify({ unitId: 'b3', parentUnitId: 'ramcke2' }),
    ].sort(),
  );

  const context = new ScriptedRulesContext([]);
  const first = seeds.find(seed => (seed.payload as { unitId: string }).unitId === 'b1');
  assert.ok(first);
  const next = module_.applyAction(state, toAction(first), context);
  assert.equal(next.units.b1?.assignedToUnitId, 'ramcke');
  seeds = assignSeeds(next);
  assert.ok(!seeds.some(seed => (seed.payload as { unitId: string }).unitId === 'b1'), 'assigned unit is no longer independent (19.28)');
  assert.equal(seeds.length, 2);
});

// ---------------------------------------------------------------------------
// S1 19.42 unassigned-unit attachment (issue #53). A non-assigned unit in the
// same hex may attach to a Parent Formation in the owning player's
// Reorganization Segment, paying 2 CP for EACH of both units (chart 6.3 row
// 'attach-unassigned-unit', S1 PDF 96), subject to the chart 19.5 Maximum
// Attachment limits (S6.4 PDF 6; rule text S1 PDF 29-30, duplicate S6.1
// PDF 29-30) counted by the 19.46 chain. All units are synthetic fixtures;
// the chart 19.5 rows are the transcribed canonical values.

const BATTLE_GROUP_ROW = 'german/Battle Group'; // chart 19.5: '4 units.'
const ARMOR_DIVISION_ROW = 'german/Armor Division'; // '1 Brigade and 1 unit or 4 units. No Tank.'
const ANY_BATTALION_ROW = 'german/any Battalion'; // '1 Company.'

function attachParent(overrides: Partial<CNAUnitState> = {}): CNAUnitState {
  return hq({ maximumAttachmentRowKey: BATTLE_GROUP_ROW, ...overrides });
}

function attachSeeds(state: CNAState) {
  return module_.listLegalActions(state).filter(seed => seed.ruleId === CNA_MODULE_RULE_IDS.attachUnassigned);
}

test('19.42 source data: rule id cna.19.42, canonical sources, and chart 6.3 row prints 2 CP paid by each of both units', () => {
  assert.equal(CNA_MODULE_RULE_IDS.attachUnassigned, 'cna.19.42');
  assert.equal(UNASSIGNED_ATTACHMENT_RULE_IDS.attachUnassigned, 'cna.19.42');
  const cpRow = CP_COST_ROWS.find(row => row.id === 'attach-unassigned-unit');
  assert.ok(cpRow, 'chart 6.3 row attach-unassigned-unit (S1 PDF 96)');
  assert.deepEqual(cpRow.cost, { kind: 'fixed', cp: 2 });
  assert.equal(cpRow.payer, 'parent-and-acting-unit-each');
  assert.equal(cpRow.source.sourceId, 'S1');
  assert.equal(cpRow.source.pdfPage, 96);
});

test('19.42 positive: same-hex unassigned unit attaches for 2 CP on EACH of both units; assignment state untouched', () => {
  const parent = attachParent({ id: 'hq' });
  const bn = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  const state = stateAtReorganization([parent, bn]);
  const seeds = attachSeeds(state);
  assert.equal(seeds.length, 1);
  const seed = seeds[0];
  assert.ok(seed);
  assert.deepEqual(seed.payload, { unitId: 'bn', parentUnitId: 'hq' });
  assert.equal(seed.actor, 'axis');

  const context = new ScriptedRulesContext([]);
  const next = module_.applyAction(state, toAction(seed), context);
  const attached = next.units.bn;
  assert.ok(attached);
  assert.equal(attached.attachedToUnitId, 'hq');
  assert.equal(attached.hexId, null);
  // 19.42 attaches only; assignment (19.21) is a separate action.
  assert.equal(attached.assignedToUnitId, null);
  // Chart 6.3 row 'attach-unassigned-unit' (S1 PDF 96): 2 CP for EACH of both units.
  assert.equal(attached.capability.expendedCp, 2);
  assert.equal(next.units.hq?.capability.expendedCp, 2);
  assert.equal(effectiveHexId(next, 'bn'), 'C0101');
  const event = context.events.find(entry => entry.type === 'organization.attached' && entry.ruleId === 'cna.19.42');
  assert.ok(event);
  assert.deepEqual(event.data?.cpExpendedEach, [2, 2]);
  assert.equal(event.data?.unitId, 'bn');
  assert.equal(event.data?.parentUnitId, 'hq');
  assert.equal(event.data?.rowKey, BATTLE_GROUP_ROW);
  assert.equal(event.data?.printedMaximum, '4 units.');
  assert.equal(event.data?.attachedCount, 1);
  assert.doesNotThrow(() => module_.validateState(next));
  // Multi-action segment: the node stays actionable; the attached unit is no longer a candidate.
  assert.equal(next.phase, 'organization');
  assert.deepEqual(attachSeeds(next), []);
});

test('19.42 negatives: no seed when not same hex, assigned, already attached, wrong side, eliminated, or self', () => {
  const parent = attachParent({ id: 'hq' });
  const farAway = syntheticUnit({ id: 'far', hexId: 'C0102' });
  const assigned = syntheticUnit({ id: 'asg', assignedToUnitId: 'hq', hexId: 'C0101' });
  const alreadyAttached = syntheticUnit({ id: 'att', attachedToUnitId: 'hq', hexId: null });
  const enemy = syntheticUnit({ id: 'en', side: 'commonwealth', hexId: 'C0101' });
  const destroyed = syntheticUnit({ id: 'dead', hexId: 'C0101', status: 'destroyed' });
  const state = stateAtReorganization([parent, farAway, assigned, alreadyAttached, enemy, destroyed]);
  assert.deepEqual(attachSeeds(state), []);
  // The strict apply-path validator throws StateInvariantError with the reason.
  assert.throws(() => validateUnassignedAttachment(state, 'far', 'hq'), /not-same-hex/);
  assert.throws(() => validateUnassignedAttachment(state, 'asg', 'hq'), /not-unassigned/);
  assert.throws(() => validateUnassignedAttachment(state, 'att', 'hq'), /already-attached/);
  assert.throws(() => validateUnassignedAttachment(state, 'en', 'hq'), /side-mismatch/);
  assert.throws(() => validateUnassignedAttachment(state, 'dead', 'hq'), /unit-eliminated/);
  assert.throws(() => validateUnassignedAttachment(state, 'hq', 'hq'), /same-unit/);
  // An eliminated parent receives no attachments either.
  const deadParent = attachParent({ id: 'dhq', status: 'surrendered', hexId: 'C0202' });
  const ok = syntheticUnit({ id: 'ok', hexId: 'C0202' });
  const deadState = stateAtReorganization([deadParent, ok]);
  assert.deepEqual(attachSeeds(deadState), []);
  assert.throws(() => validateUnassignedAttachment(deadState, 'ok', 'dhq'), /parent-eliminated/);
});

test('19.5 boundary: attach seed at capacity-1, none at capacity (chart 19.5 counts the 19.46 chain)', () => {
  const attachedN = (ids: readonly string[]) =>
    ids.map(id => syntheticUnit({ id, attachedToUnitId: 'hq', hexId: null }));
  const candidate = syntheticUnit({ id: 'cand', hexId: 'C0101' });

  // '4 units.': 3 attached -> one slot left.
  let state = stateAtReorganization([attachParent({ id: 'hq' }), ...attachedN(['a1', 'a2', 'a3']), candidate]);
  const seeds = attachSeeds(state);
  assert.equal(seeds.length, 1);
  assert.deepEqual(seeds[0]?.payload, { unitId: 'cand', parentUnitId: 'hq' });

  // 4 attached -> at the printed maximum, no seed.
  state = stateAtReorganization([attachParent({ id: 'hq' }), ...attachedN(['a1', 'a2', 'a3', 'a4']), candidate]);
  assert.deepEqual(attachSeeds(state), []);

  // A chained attachment (attached to an attached unit) also counts (19.46).
  const chained = syntheticUnit({ id: 'ch', attachedToUnitId: 'a1', hexId: null });
  state = stateAtReorganization([attachParent({ id: 'hq' }), ...attachedN(['a1', 'a2', 'a3']), chained, candidate]);
  assert.deepEqual(attachSeeds(state), []);
});

test('19.5 class constraints through the engine: prohibited tank, required Company, loud missing attachment class', () => {
  // 'No Tank.' (german/Armor Division): a tank candidate gets no seed, an infantry one does.
  const armorParent = attachParent({ id: 'ad', maximumAttachmentRowKey: ARMOR_DIVISION_ROW });
  const tank = syntheticUnit({ id: 'tank', hexId: 'C0101', attachmentClasses: ['tank'] });
  const inf = syntheticUnit({ id: 'inf', hexId: 'C0101', attachmentClasses: ['infantry'] });
  let state = stateAtReorganization([armorParent, tank, inf]);
  const payloads = attachSeeds(state).map(seed => (seed.payload as { unitId: string }).unitId).sort();
  assert.deepEqual(payloads, ['inf']);

  // '1 Company.' (german/any Battalion): an infantry-only candidate lacks the required class.
  const bnParent = attachParent({ id: 'bn', maximumAttachmentRowKey: ANY_BATTALION_ROW });
  const infOnly = syntheticUnit({ id: 'io', hexId: 'C0101', attachmentClasses: ['infantry'] });
  const company = syntheticUnit({ id: 'co', hexId: 'C0101', attachmentClasses: ['company'] });
  state = stateAtReorganization([bnParent, infOnly, company]);
  const bnPayloads = attachSeeds(state).map(seed => (seed.payload as { unitId: string }).unitId);
  assert.deepEqual(bnPayloads, ['co']);

  // A class-constrained row makes a missing/unknown attachment class loud.
  const noClass = syntheticUnit({ id: 'nc', hexId: 'C0101' });
  const badClass = syntheticUnit({ id: 'bc', hexId: 'C0101', attachmentClasses: ['hovercraft'] });
  for (const candidate of [noClass, badClass]) {
    const s = stateAtReorganization([armorParent, candidate]);
    assert.throws(() => module_.listLegalActions(s), (err: unknown) => {
      assert.ok(err instanceof MissingCanonicalDataError);
      assert.equal(err.dataId, 'maximum-attachment-class');
      return true;
    });
  }
});

test('19.42 timing: seeds are generated only in the owning player’s Reorganization Segment', () => {
  const parent = attachParent({ id: 'hq' });
  const bn = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  // Initiative-declaration node (child 0 of the first Operations Stage): not reorganization.
  const early = stateAtCursor([parent, bn], cursorAt('first-operations-stage', 0));
  const earlySeeds = module_.listLegalActions(early);
  assert.ok(earlySeeds.length > 0);
  assert.ok(!earlySeeds.some(seed => seed.ruleId === CNA_MODULE_RULE_IDS.attachUnassigned));
  // Reorganization segment (child 2, axis first): generated.
  assert.equal(attachSeeds(stateAtReorganization([parent, bn])).length, 1);
});

test('19.42 generation is inert for parents without a transcribed chart 19.5 row key (no seed, no throw)', () => {
  const parent = hq({ id: 'plain' }); // maximumAttachmentRowKey unset: counter→row mapping pending
  const bn = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  const state = stateAtReorganization([parent, bn]);
  assert.doesNotThrow(() => module_.listLegalActions(state));
  assert.deepEqual(attachSeeds(state), []);
});

test('19.42 forged attach-unassigned action id is rejected without state change', () => {
  const parent = attachParent({ id: 'hq' });
  const bn = syntheticUnit({ id: 'bn', hexId: 'C0101' });
  const state = stateAtReorganization([parent, bn]);
  const context = new ScriptedRulesContext([]);
  assert.throws(() => module_.applyAction(state, {
    ruleId: CNA_MODULE_RULE_IDS.attachUnassigned,
    type: 'attach-unassigned',
    actor: 'axis',
    payload: { unitId: 'bn', parentUnitId: 'hq' },
    id: 'forged-action-id',
  }, context), /illegal or unknown action ID/);
  assert.equal(state.units.bn?.attachedToUnitId, null);
  assert.equal(state.units.bn?.capability.expendedCp, 0);
});
