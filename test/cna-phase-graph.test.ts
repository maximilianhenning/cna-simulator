import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COMBINED_SEQUENCE_NODES,
  currentActionable,
  currentActivePlayer,
  currentPhaseId,
  initialCursor,
  nextStageInstanceId,
  advanceStage,
  completeActionable,
  resolveActor,
  validatePhaseCursor,
} from '../src/index.js';
import type { GraphContext, PhaseCursor, SequenceNode } from '../src/index.js';
import { StateInvariantError } from '../src/index.js';
import { cursorAt, makeGraphContext } from './cna-fixtures.js';

function completeOne(cursor: PhaseCursor, context: GraphContext, decision?: { cycleContinue?: boolean }): PhaseCursor {
  const actionable = currentActionable(cursor, context);
  assert.ok(actionable.length > 0, 'expected at least one actionable node');
  const target = actionable[0];
  assert.ok(target);
  return completeActionable(cursor, target.nodePath, context, decision);
}

test('initial cursor acts at the initiative determination stage with the system actor', () => {
  const cursor = initialCursor();
  assert.equal(cursor.stageInstanceId, 'initiative-determination');
  const context = makeGraphContext();
  const actionable = currentActionable(cursor, context);
  assert.equal(actionable.length, 1);
  assert.equal(actionable[0]?.node.id, 'initiative-determination');
  assert.equal(actionable[0]?.actor, 'system');
  assert.equal(currentPhaseId(cursor, context), 'initiative-determination');
  assert.equal(currentActivePlayer(cursor, context), 'system');
  validatePhaseCursor(cursor);
});

test('completing a leaf root stage empties the path and advanceStage moves to the next root stage', () => {
  const context = makeGraphContext();
  const completed = completeOne(initialCursor(), context);
  assert.equal(completed.path.length, 0);
  const next = advanceStage(completed);
  assert.equal(next.stageInstanceId, 'strategic-air-planning');
  const actionable = currentActionable(next, context);
  assert.equal(actionable.length, 1);
  assert.equal(actionable[0]?.node.id, 'air-designation');
  assert.equal(actionable[0]?.actor, 'axis');
  assert.deepEqual(actionable[0]?.nodePath, ['strategic-air-planning', 'air-designation']);
});

test('sequential phases advance in sibling order with side-specific actors', () => {
  const context = makeGraphContext();
  let cursor = advanceStage(completeOne(initialCursor(), context));
  cursor = completeOne(cursor, context);
  let actionable = currentActionable(cursor, context);
  assert.equal(actionable[0]?.node.id, 'axis-malta-availability');
  assert.equal(actionable[0]?.actor, 'axis');
  cursor = completeOne(cursor, context);
  actionable = currentActionable(cursor, context);
  assert.equal(actionable[0]?.node.id, 'strategic-mission-assignment');
  cursor = completeOne(cursor, context);
  actionable = currentActionable(cursor, context);
  assert.equal(actionable[0]?.node.id, 'malta-raid');
  assert.equal(actionable[0]?.actor, 'axis');
});

test('condition-false nodes are skipped and condition-true nodes are entered', () => {
  const base = makeGraphContext();
  const skipped = currentActionable(cursorAt('first-operations-stage', 5), base);
  assert.equal(skipped[0]?.node.id, 'reserve-designation');
  const entered = currentActionable(cursorAt('first-operations-stage', 5), makeGraphContext({
    conditions: {
      'land-support-missions-assigned': true,
      'no-combat-in-current-operations-stage': true,
      'player-a-commonwealth': false,
    },
  }));
  assert.equal(entered[0]?.node.id, 'mission-assignment');
  assert.deepEqual(entered[0]?.nodePath, ['first-operations-stage', 'land-support-air', 'mission-assignment']);
});

test('unknown condition ids fail loudly', () => {
  const context = makeGraphContext({ conditions: {} });
  assert.throws(() => currentActionable(cursorAt('first-operations-stage', 5), context), /unknown sequence condition/);
});

test('player-b-swap repeats re-run the node with swapped roles before advancing', () => {
  const context = makeGraphContext();
  const start = cursorAt('first-operations-stage', 6);
  let actionable = currentActionable(start, context);
  assert.equal(actionable[0]?.node.id, 'reserve-designation');
  assert.equal(actionable[0]?.actor, 'axis');
  const swapped = completeOne(start, context);
  actionable = currentActionable(swapped, context);
  assert.equal(actionable[0]?.node.id, 'reserve-designation');
  assert.equal(actionable[0]?.actor, 'commonwealth');
  const advanced = completeOne(swapped, context);
  actionable = currentActionable(advanced, context);
  assert.equal(actionable[0]?.node.id, 'movement');
  assert.deepEqual(actionable[0]?.nodePath, ['first-operations-stage', 'movement-combat', 'movement']);
});

test('any-order organization exposes all incomplete children and completes after all are done', () => {
  const context = makeGraphContext();
  const start = cursorAt('first-operations-stage', 2);
  const actionable = currentActionable(start, context);
  const ids = actionable.map(entry => entry.node.id);
  assert.ok(ids.includes('water-distribution'));
  assert.ok(ids.includes('reorganization'));
  assert.ok(ids.includes('attrition'));
  assert.ok(ids.includes('construction-completion'));
  assert.ok(ids.includes('training-completion'));
  assert.ok(ids.includes('supply-distribution'));
  assert.ok(ids.includes('tactical-shipping'));
  assert.equal(currentPhaseId(start, context), 'organization');

  const tactical = actionable.find(entry => entry.node.id === 'tactical-shipping');
  assert.ok(tactical);
  let cursor = completeActionable(start, tactical.nodePath, context);
  assert.equal(currentPhaseId(cursor, context), 'organization');
  const remaining = currentActionable(cursor, context).map(entry => entry.node.id);
  assert.ok(!remaining.includes('tactical-shipping'));
  assert.ok(remaining.includes('water-distribution'));

  let guard = 0;
  for (;;) {
    const current = currentActionable(cursor, context);
    if (current.length === 0 || current[0]?.node.id === 'naval-convoy-arrival') {
      break;
    }
    cursor = completeOne(cursor, context);
    guard += 1;
    assert.ok(guard < 50, 'any-order completion did not terminate');
  }
  const after = currentActionable(cursor, context);
  assert.equal(after[0]?.node.id, 'naval-convoy-arrival');
});

test('template Operations Stages reuse the first Operations Stage subtree', () => {
  const context = makeGraphContext();
  for (const stageId of ['second-operations-stage', 'third-operations-stage']) {
    const cursor = cursorAt(stageId, 0);
    const actionable = currentActionable(cursor, context);
    assert.equal(actionable[0]?.node.id, 'initiative-declaration');
    assert.equal(actionable[0]?.actor, 'axis');
    assert.deepEqual(actionable[0]?.nodePath, [stageId, 'initiative-declaration']);
    validatePhaseCursor(cursor);
  }
  assert.equal(nextStageInstanceId('first-operations-stage'), 'second-operations-stage');
  assert.equal(nextStageInstanceId('third-operations-stage'), 'strategic-air-recovery');
  assert.equal(nextStageInstanceId('end-of-game-turn'), null);
});

test('segment-cycle movement-combat alternates players and requires an explicit cycle decision', () => {
  const context = makeGraphContext();
  const start = cursorAt('first-operations-stage', 7);
  let cursor = start;
  const cycleLength = 9;
  for (let index = 0; index < cycleLength; index += 1) {
    cursor = completeOne(cursor, context);
  }
  let actionable = currentActionable(cursor, context);
  assert.equal(actionable[0]?.node.id, 'movement');
  assert.equal(actionable[0]?.actor, 'commonwealth');
  for (let index = 0; index < cycleLength - 1; index += 1) {
    cursor = completeOne(cursor, context);
  }
  assert.throws(() => completeOne(cursor, context), /cycleContinue/);
  const continued = completeOne(cursor, context, { cycleContinue: true });
  actionable = currentActionable(continued, context);
  assert.equal(actionable[0]?.node.id, 'movement');
  assert.equal(actionable[0]?.actor, 'axis');
  const exited = completeOne(cursor, context, { cycleContinue: false });
  actionable = currentActionable(exited, context);
  assert.equal(actionable[0]?.node.id, 'truck-convoy-movement');
});

test('a full synthetic walk visits all 64 sequence nodes across the nine root stages', () => {
  const context = makeGraphContext({
    conditions: {
      'land-support-missions-assigned': true,
      'no-combat-in-current-operations-stage': true,
      'player-a-commonwealth': true,
    },
  });
  const visited = new Set<string>();
  const stages: string[] = [];
  let cursor = initialCursor();
  let done = false;
  let guard = 0;
  while (!done) {
    guard += 1;
    assert.ok(guard < 5000, 'full-tree walk did not terminate');
    if (stages[stages.length - 1] !== cursor.stageInstanceId) {
      stages.push(cursor.stageInstanceId);
    }
    visited.add(cursor.stageInstanceId);
    const actionable = currentActionable(cursor, context);
    assert.ok(actionable.length > 0, `no actionable node at ${cursor.stageInstanceId}`);
    for (const entry of actionable) {
      for (const id of entry.nodePath) {
        visited.add(id);
      }
    }
    cursor = completeActionable(cursor, actionable[0]?.nodePath ?? [], context, { cycleContinue: false });
    while (cursor.path.length === 0) {
      const next = nextStageInstanceId(cursor.stageInstanceId);
      if (next === null) {
        done = true;
        break;
      }
      cursor = initialCursor(next);
    }
  }
  assert.deepEqual(stages, [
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
  const allIds = COMBINED_SEQUENCE_NODES.map(node => node.id).sort();
  assert.deepEqual([...visited].sort(), allIds);
});

test('validatePhaseCursor accepts valid cursors and rejects malformed ones', () => {
  validatePhaseCursor(initialCursor());
  validatePhaseCursor(cursorAt('third-operations-stage', 3));
  assert.throws(() => validatePhaseCursor({ stageInstanceId: 'bogus', path: [] }), StateInvariantError);
  assert.throws(
    () => validatePhaseCursor({ stageInstanceId: 'first-operations-stage', path: [{ nodeId: 'organization', childIndex: 0, swapIndex: 0, cycleIndex: 0, completedChildren: [] }] }),
    /stage root/,
  );
  assert.throws(
    () => validatePhaseCursor({
      stageInstanceId: 'first-operations-stage',
      path: [
        { nodeId: 'first-operations-stage', childIndex: 0, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
        { nodeId: 'movement', childIndex: 0, swapIndex: 0, cycleIndex: 0, completedChildren: [] },
      ],
    }),
    /not a child/,
  );
  assert.throws(
    () => validatePhaseCursor({
      stageInstanceId: 'first-operations-stage',
      path: [{ nodeId: 'first-operations-stage', childIndex: 0, swapIndex: 2, cycleIndex: 0, completedChildren: [] }],
    }),
    /swapIndex/,
  );
});

test('resolveActor maps sequence roles and fails loudly on unknown roles (synthetic node)', () => {
  const context = makeGraphContext({ initiativeWinner: 'commonwealth' });
  const path = cursorAt('first-operations-stage').path;
  const synthetic = (actors: readonly string[]): SequenceNode => ({
    id: 'synthetic-node',
    parentId: null,
    order: 1,
    kind: 'phase',
    title: 'synthetic',
    actors: actors as SequenceNode['actors'],
    ordering: 'sequential',
    conditionId: null,
    alternateConditionIds: [],
    repeats: [],
    templateRef: null,
    projectRulingIds: [],
    sources: [],
  });
  assert.equal(resolveActor(synthetic(['system']), path, context), 'system');
  assert.equal(resolveActor(synthetic(['player-a']), path, context), 'axis');
  assert.equal(resolveActor(synthetic(['player-b']), path, context), 'commonwealth');
  assert.equal(resolveActor(synthetic(['initiative-player']), path, context), 'commonwealth');
  assert.equal(resolveActor(synthetic(['axis-player']), path, context), 'axis');
  assert.equal(resolveActor(synthetic(['commonwealth-player']), path, context), 'commonwealth');
  assert.equal(resolveActor(synthetic(['allied-player']), path, context), 'commonwealth');
  assert.equal(resolveActor(synthetic(['both-players']), path, context), 'axis');
  assert.throws(() => resolveActor(synthetic(['bogus-role']), path, context), /unknown sequence actor role/);
  const swappedPath = [
    { nodeId: 'first-operations-stage', childIndex: 0, swapIndex: 1, cycleIndex: 0, completedChildren: [] },
  ];
  assert.equal(resolveActor(synthetic(['player-a']), swappedPath, context), 'commonwealth');
  assert.equal(resolveActor(synthetic(['player-b']), swappedPath, context), 'axis');
});
