import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COMBINED_SEQUENCE_NODES,
  getSequenceChildren,
  getSequenceNode,
  SEQUENCE_EDITORIAL_RESOLUTIONS,
  SEQUENCE_PROJECT_RULINGS,
  validateSequenceData,
} from '../src/index.js';

const ids = (parentId: string | null): readonly string[] => getSequenceChildren(parentId).map(node => node.id);

test('S1 33.0 and 48.0 combined sequence has nine stages and 64 valid nodes', () => {
  assert.deepEqual(validateSequenceData(), []);
  assert.equal(COMBINED_SEQUENCE_NODES.length, 64);
  assert.deepEqual(ids(null), [
    'initiative-determination',
    'strategic-air-planning',
    'naval-convoy-stage',
    'stores-expenditure',
    'first-operations-stage',
    'second-operations-stage',
    'third-operations-stage',
    'strategic-air-recovery',
    'end-of-game-turn',
  ]);
  for (const node of COMBINED_SEQUENCE_NODES) {
    assert.ok(node.sources.length > 0, node.id);
    assert.ok(node.title.length > 0, node.id);
  }
});

test('combined sequence preserves every strategic-air and convoy child', () => {
  assert.deepEqual(ids('strategic-air-planning'), [
    'air-designation',
    'axis-malta-availability',
    'strategic-mission-assignment',
    'malta-raid',
  ]);
  assert.deepEqual(ids('naval-convoy-stage'), ['naval-convoy-schedule', 'convoy-resolution']);
  assert.deepEqual(ids('convoy-resolution'), ['convoy-reconnaissance', 'convoy-lane-assignment', 'convoy-bombing']);
});

test('full Land + Air + Logistics sequence includes stores, water, and attrition', () => {
  assert.equal(getSequenceNode('stores-expenditure').parentId, null);
  assert.deepEqual(ids('organization'), [
    'water-distribution',
    'reorganization',
    'attrition',
    'construction',
    'training',
    'supply-distribution',
    'tactical-shipping',
  ]);
  assert.equal(getSequenceNode('organization').ordering, 'any-order');
  assert.deepEqual(ids('construction'), ['construction-completion', 'construction-initiation-continuation']);
  assert.deepEqual(ids('training'), ['training-completion', 'training-initiation-continuation']);
});

test('first Operations Stage preserves all twelve phases in printed order', () => {
  assert.deepEqual(ids('first-operations-stage'), [
    'initiative-declaration',
    'weather-determination',
    'organization',
    'naval-convoy-arrival',
    'commonwealth-fleet',
    'land-support-air',
    'reserve-designation',
    'movement-combat',
    'truck-convoy-movement',
    'commonwealth-rail-movement',
    'repair',
    'patrol',
  ]);
  assert.deepEqual(ids('commonwealth-fleet'), ['fleet-assignment', 'fleet-repair']);
  assert.deepEqual(ids('land-support-air'), [
    'mission-assignment',
    'mission-deployment',
    'air-to-air-resolution',
    'flak-resolution',
    'mission-completion',
    'tactical-return-to-base',
    'tactical-maintenance',
  ]);
});

test('movement and combat preserves four segments, six combat steps, and repeat rules', () => {
  assert.deepEqual(ids('movement-combat'), ['movement', 'breakdown-determination', 'combat', 'reserve-release']);
  assert.deepEqual(ids('combat'), [
    'position-determination',
    'barrage',
    'retreat-before-assault',
    'force-assignment',
    'anti-armor',
    'close-assault',
  ]);
  const repeats = getSequenceNode('movement-combat').repeats;
  assert.deepEqual(repeats.map(repeat => repeat.type), ['segment-cycle', 'player-b-swap']);
  const cycle = repeats.find(repeat => repeat.type === 'segment-cycle');
  assert.ok(cycle);
  assert.equal(cycle.minimumOccurrences, 1);
  assert.equal(cycle.maximumOccurrences, null);
  assert.equal(cycle.requiresAllChildren, true);
});

test('Player B repeats exactly G, H, J, K, L, and M with A/B swapped', () => {
  const repeated = COMBINED_SEQUENCE_NODES.filter(node => node.repeats.some(repeat => repeat.type === 'player-b-swap'));
  assert.deepEqual(repeated.map(node => node.id), [
    'reserve-designation',
    'movement-combat',
    'truck-convoy-movement',
    'commonwealth-rail-movement',
    'repair',
    'patrol',
  ]);
  for (const node of repeated) {
    const repeat = node.repeats.find(candidate => candidate.type === 'player-b-swap');
    assert.ok(repeat);
    assert.equal(repeat.minimumOccurrences, 1);
    assert.equal(repeat.maximumOccurrences, 1);
    assert.equal(repeat.requiresAllChildren, true);
  }
  assert.equal(getSequenceNode('land-support-air').repeats.length, 0);
});

test('second and third stages reuse the first-stage template and recovery has two phases', () => {
  assert.equal(getSequenceNode('second-operations-stage').templateRef, 'first-operations-stage');
  assert.equal(getSequenceNode('third-operations-stage').templateRef, 'first-operations-stage');
  assert.deepEqual(ids('second-operations-stage'), []);
  assert.deepEqual(ids('third-operations-stage'), []);
  assert.deepEqual(ids('strategic-air-recovery'), ['strategic-return-to-base', 'strategic-aircraft-maintenance']);
  assert.deepEqual(ids('repair'), ['towing', 'maintenance']);
});

test('SI-011 uses stricter no-combat patrol condition and preserves the Air alternate', () => {
  const patrol = getSequenceNode('patrol');
  assert.equal(patrol.conditionId, 'no-combat-in-current-operations-stage');
  assert.deepEqual(patrol.alternateConditionIds, ['no-assault-by-phasing-player']);
  assert.deepEqual(patrol.projectRulingIds, ['SI-011']);
  assert.equal(SEQUENCE_PROJECT_RULINGS['SI-011'].communityConsensus, 'none-found');
  assert.match(SEQUENCE_PROJECT_RULINGS['SI-011'].resolution, /not official errata/);
});

test('printing conflicts use duplicate-primary or official-addendum resolutions', () => {
  assert.equal(SEQUENCE_EDITORIAL_RESOLUTIONS.nonPhasingPlayer.actor, 'player-b');
  assert.equal(SEQUENCE_EDITORIAL_RESOLUTIONS.railMovementCase.caseId, '8.7');
  assert.equal(SEQUENCE_EDITORIAL_RESOLUTIONS.commonwealthProductionPlanningLeadMonths.months, 1);
  assert.equal(SEQUENCE_EDITORIAL_RESOLUTIONS.commonwealthProductionPlanningLeadMonths.sources[0]?.sourceId, 'S4');
  assert.equal(SEQUENCE_EDITORIAL_RESOLUTIONS.commonwealthProductionPlanningLeadMonths.sources[0]?.reference, '20.72 correction');
  assert.equal(getSequenceNode('commonwealth-rail-movement').conditionId, 'player-a-commonwealth');
  assert.deepEqual(getSequenceNode('movement').actors, ['player-a', 'player-b']);
});

test('sequence lookups are ordered, fail clearly, and registry data is immutable', () => {
  assert.deepEqual(getSequenceChildren('combat').map(node => node.order), [1, 2, 3, 4, 5, 6]);
  assert.throws(() => getSequenceNode('unknown'), /unknown sequence node/);
  assert.throws(() => getSequenceChildren('unknown'), /unknown sequence node/);
  assert.throws(() => {
    const node = getSequenceNode('patrol') as { title: string };
    node.title = 'changed';
  }, TypeError);
});
