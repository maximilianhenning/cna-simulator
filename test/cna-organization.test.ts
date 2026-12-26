import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ATTACH_ASSIGNED_RULE,
  ATTACH_UNASSIGNED_RULE,
  CnaModule,
  DETACH_ASSIGNED_RULE,
  DETACH_UNASSIGNED_RULE,
  effectiveHexId,
  expendCpForRowEach,
} from '../src/index.js';
import type { CNAState, CNAUnitState } from '../src/index.js';
import { StateInvariantError } from '../src/index.js';
import {
  cursorAt,
  findSeed,
  makeCnaState,
  ScriptedRulesContext,
  toAction,
} from './cna-fixtures.js';

/**
 * S1 19.41/19.43/19.44 reorganization-segment tests. Units are explicitly
 * synthetic fixtures (canonical counter/OA data is blocked); all mechanics,
 * costs, and timings are canonical values verified against S1 PDF 29-30 and
 * the S6.1 duplicate printing on 2026-12-26.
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
  // attach-unassigned (19.42) is never generated: blocked on the 19.5 chart.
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
