import type { Actor, Side } from '../types.js';
import { StateInvariantError } from '../types.js';
import type { SequenceNode } from '../../scenario/sequence.js';
import { COMBINED_SEQUENCE_NODES, getSequenceChildren, getSequenceNode } from '../../scenario/sequence.js';

/**
 * Executable traversal of the combined S1 Sections 33/48 sequence
 * (src/scenario/sequence.ts, 64 source-linked nodes). This module is pure
 * graph machinery: it knows nothing about CNA mechanics. The CNA module
 * derives GraphContext from state, uses currentActionable() to generate
 * legal actions, and uses completeActionable() to advance after an action.
 *
 * Project conventions (implementation decisions, not rule data):
 * - A cursor path starts at the stage-root frame; template stages
 *   (second/third Operations Stage) resolve children through templateRef.
 * - Condition-false nodes are skipped canonically (the sequence marks them
 *   conditional); unknown condition ids fail loudly.
 * - 'player-b-swap' repeats re-run the node subtree with Player A/Player B
 *   roles swapped (swapIndex 0 = first occurrence, 1 = swapped occurrence).
 * - 'segment-cycle' repeats require an explicit cycleContinue decision from
 *   the completing mechanic; the traversal never decides this itself.
 * - 'both-players' nodes resolve activePlayer to the phasing player
 *   (Player A role); 'phasing-player' is the Player A role.
 */

export interface CursorFrame {
  nodeId: string;
  childIndex: number;
  swapIndex: number;
  cycleIndex: number;
  completedChildren: readonly string[];
}

export interface PhaseCursor {
  stageInstanceId: string;
  path: readonly CursorFrame[];
}

export interface GraphContext {
  playerA: Side;
  playerB: Side;
  initiativeWinner: Side | null;
  conditions: Readonly<Record<string, boolean>>;
}

export interface ActionableNode {
  node: SequenceNode;
  actor: Actor;
  nodePath: readonly string[];
}

export interface CycleDecision {
  cycleContinue?: boolean;
}

const ROOT_STAGE_IDS: readonly string[] = getSequenceChildren(null).map(node => node.id);

export function initialCursor(stageInstanceId: string = ROOT_STAGE_IDS[0] as string): PhaseCursor {
  const root = getSequenceNode(stageInstanceId);
  if (root.parentId !== null) {
    throw new StateInvariantError(`stage instance '${stageInstanceId}' is not a root stage`);
  }
  return {
    stageInstanceId,
    path: [frame(stageInstanceId)],
  };
}

export function nextStageInstanceId(stageInstanceId: string): string | null {
  const index = ROOT_STAGE_IDS.indexOf(stageInstanceId);
  if (index < 0) {
    throw new StateInvariantError(`unknown stage instance '${stageInstanceId}'`);
  }
  return ROOT_STAGE_IDS[index + 1] ?? null;
}

export function advanceStage(cursor: Readonly<PhaseCursor>): PhaseCursor {
  if (cursor.path.length !== 0) {
    throw new StateInvariantError('advanceStage requires a completed stage (empty cursor path)');
  }
  const next = nextStageInstanceId(cursor.stageInstanceId);
  if (next === null) {
    throw new StateInvariantError(`stage '${cursor.stageInstanceId}' is the last root stage`);
  }
  return initialCursor(next);
}

function frame(nodeId: string): CursorFrame {
  return { nodeId, childIndex: 0, swapIndex: 0, cycleIndex: 0, completedChildren: [] };
}

function cloneCursor(cursor: Readonly<PhaseCursor>): { stageInstanceId: string; path: CursorFrame[] } {
  return {
    stageInstanceId: cursor.stageInstanceId,
    path: cursor.path.map(entry => ({ ...entry, completedChildren: [...entry.completedChildren] })),
  };
}

function effectiveChildren(nodeId: string, stageInstanceId: string): readonly SequenceNode[] {
  const stageRoot = getSequenceNode(stageInstanceId);
  const effectiveParentId = nodeId === stageInstanceId && stageRoot.templateRef !== null
    ? stageRoot.templateRef
    : nodeId;
  return getSequenceChildren(effectiveParentId);
}

function isConditionMet(node: SequenceNode, context: Readonly<GraphContext>): boolean {
  if (node.conditionId === null) {
    return true;
  }
  const value = context.conditions[node.conditionId];
  if (value === undefined) {
    throw new StateInvariantError(`unknown sequence condition '${node.conditionId}' on node '${node.id}'`);
  }
  return value;
}

function hasRepeat(node: SequenceNode, type: 'player-b-swap' | 'segment-cycle'): boolean {
  return node.repeats.some(repeat => repeat.type === type);
}

function swapParity(path: readonly CursorFrame[]): number {
  let parity = 0;
  for (const entry of path) {
    parity ^= entry.swapIndex;
  }
  return parity;
}

function roleSide(role: string, context: Readonly<GraphContext>, swapped: boolean): Side {
  switch (role) {
    case 'player-a':
    case 'phasing-player':
      return swapped ? context.playerB : context.playerA;
    case 'player-b':
      return swapped ? context.playerA : context.playerB;
    case 'initiative-player':
      if (context.initiativeWinner === null) {
        throw new StateInvariantError('initiative-player actor requires an initiative determination');
      }
      return context.initiativeWinner;
    case 'axis-player':
      return 'axis';
    case 'commonwealth-player':
    case 'allied-player':
      return 'commonwealth';
    default:
      throw new StateInvariantError(`unknown sequence actor role '${role}'`);
  }
}

export function resolveActor(
  node: SequenceNode,
  path: readonly CursorFrame[],
  context: Readonly<GraphContext>,
): Actor {
  const swapped = swapParity(path) === 1;
  if (node.actors.includes('system')) {
    return 'system';
  }
  if (node.actors.includes('both-players')) {
    return swapped ? context.playerB : context.playerA;
  }
  const role = node.actors[0];
  if (role === undefined) {
    throw new StateInvariantError(`node '${node.id}' has no actors`);
  }
  return roleSide(role, context, swapped);
}

function completeFrame(
  cursor: { stageInstanceId: string; path: CursorFrame[] },
  context: Readonly<GraphContext>,
  decision: CycleDecision | undefined,
): void {
  const current = cursor.path[cursor.path.length - 1];
  if (!current) {
    throw new StateInvariantError('completeFrame requires a non-empty path');
  }
  const node = getSequenceNode(current.nodeId);
  if (hasRepeat(node, 'player-b-swap') && current.swapIndex === 0) {
    current.swapIndex = 1;
    current.childIndex = 0;
    current.completedChildren = [];
    return;
  }
  if (hasRepeat(node, 'segment-cycle')) {
    if (decision?.cycleContinue === true) {
      current.cycleIndex += 1;
      current.swapIndex = 0;
      current.childIndex = 0;
      current.completedChildren = [];
      return;
    }
    if (decision?.cycleContinue !== false) {
      throw new StateInvariantError(
        `segment-cycle node '${node.id}' requires an explicit cycleContinue decision ` +
        `(S1 8.22, rule ID cna.8.22: the Phasing Player decides whether the Movement/Combat cycle repeats)`,
      );
    }
  }
  cursor.path.pop();
  const parent = cursor.path[cursor.path.length - 1];
  if (!parent) {
    return;
  }
  const parentNode = getSequenceNode(parent.nodeId);
  if (parentNode.ordering === 'any-order') {
    parent.completedChildren = [...parent.completedChildren, node.id];
  } else {
    parent.childIndex += 1;
  }
}

function settle(
  cursor: Readonly<PhaseCursor>,
  context: Readonly<GraphContext>,
  decision?: CycleDecision,
): { stageInstanceId: string; path: CursorFrame[] } {
  const settled = cloneCursor(cursor);
  for (;;) {
    const current = settled.path[settled.path.length - 1];
    if (!current) {
      return settled;
    }
    const node = getSequenceNode(current.nodeId);
    const children = effectiveChildren(node.id, settled.stageInstanceId);
    if (children.length === 0) {
      return settled;
    }
    if (node.ordering === 'any-order') {
      const required = children.filter(child => isConditionMet(child, context));
      const allCompleted = required.every(child => current.completedChildren.includes(child.id));
      if (!allCompleted) {
        return settled;
      }
    } else {
      while (
        current.childIndex < children.length &&
        !isConditionMet(children[current.childIndex] as SequenceNode, context)
      ) {
        current.childIndex += 1;
      }
      if (current.childIndex < children.length) {
        return settled;
      }
    }
    completeFrame(settled, context, decision);
  }
}

export function currentActionable(
  cursor: Readonly<PhaseCursor>,
  context: Readonly<GraphContext>,
): ActionableNode[] {
  const settled = settle(cursor, context);
  const results: ActionableNode[] = [];
  descend(settled, settled.path.map(entry => entry.nodeId), context, results);
  return results;
}

function descend(
  cursor: { stageInstanceId: string; path: CursorFrame[] },
  nodePath: readonly string[],
  context: Readonly<GraphContext>,
  results: ActionableNode[],
): void {
  const current = cursor.path[cursor.path.length - 1];
  if (!current) {
    return;
  }
  const node = getSequenceNode(current.nodeId);
  const children = effectiveChildren(node.id, cursor.stageInstanceId);
  if (children.length === 0) {
    results.push({
      node,
      actor: resolveActor(node, cursor.path, context),
      nodePath: [...nodePath],
    });
    return;
  }
  if (node.ordering === 'any-order') {
    for (const child of children) {
      if (!isConditionMet(child, context) || current.completedChildren.includes(child.id)) {
        continue;
      }
      const childFrame = frame(child.id);
      cursor.path.push(childFrame);
      descend(cursor, [...nodePath, child.id], context, results);
      cursor.path.pop();
    }
    return;
  }
  const child = children[current.childIndex];
  if (!child) {
    return;
  }
  cursor.path.push(frame(child.id));
  descend(cursor, [...nodePath, child.id], context, results);
  cursor.path.pop();
}

export function completeActionable(
  cursor: Readonly<PhaseCursor>,
  nodePath: readonly string[],
  context: Readonly<GraphContext>,
  decision?: CycleDecision,
): PhaseCursor {
  const settled = settle(cursor, context);
  const actionable = currentActionable(settled, context);
  const target = actionable.find(
    candidate => candidate.nodePath.length === nodePath.length &&
      candidate.nodePath.every((id, index) => id === nodePath[index]),
  );
  if (!target) {
    throw new StateInvariantError(`node path '${nodePath.join('/')}' is not currently actionable`);
  }
  const extended = cloneCursor(settled);
  for (let index = extended.path.length; index < nodePath.length; index += 1) {
    const nodeId = nodePath[index] as string;
    const parentFrame = extended.path[extended.path.length - 1] as CursorFrame;
    const parentNode = getSequenceNode(parentFrame.nodeId);
    const children = effectiveChildren(parentNode.id, extended.stageInstanceId);
    if (!children.some(child => child.id === nodeId)) {
      throw new StateInvariantError(`'${nodeId}' is not a child of '${parentNode.id}'`);
    }
    extended.path.push(frame(nodeId));
  }
  completeFrame(extended, context, decision);
  return settle(extended, context, decision);
}

function deepestCommonPath(actionable: readonly ActionableNode[]): readonly string[] {
  const first = actionable[0];
  if (!first) {
    throw new StateInvariantError('deepestCommonPath requires at least one actionable node');
  }
  let prefix = [...first.nodePath];
  for (const candidate of actionable.slice(1)) {
    let index = 0;
    while (index < prefix.length && index < candidate.nodePath.length && prefix[index] === candidate.nodePath[index]) {
      index += 1;
    }
    prefix = prefix.slice(0, index);
  }
  return prefix;
}

export function currentPhaseId(cursor: Readonly<PhaseCursor>, context: Readonly<GraphContext>): string {
  const settled = settle(cursor, context);
  const actionable = currentActionable(settled, context);
  if (actionable.length === 0) {
    throw new StateInvariantError(`cursor at stage '${settled.stageInstanceId}' has no actionable node`);
  }
  const prefix = deepestCommonPath(actionable);
  return prefix[prefix.length - 1] as string;
}

export function currentActivePlayer(cursor: Readonly<PhaseCursor>, context: Readonly<GraphContext>): Actor {
  const settled = settle(cursor, context);
  const actionable = currentActionable(settled, context);
  if (actionable.length === 0) {
    throw new StateInvariantError(`cursor at stage '${settled.stageInstanceId}' has no actionable node`);
  }
  if (actionable.length === 1) {
    return (actionable[0] as ActionableNode).actor;
  }
  const prefix = deepestCommonPath(actionable);
  const nodeId = prefix[prefix.length - 1] as string;
  const frames = prefix.map((id, index) => settled.path[index] ?? frame(id));
  return resolveActor(getSequenceNode(nodeId), frames, context);
}

export function validatePhaseCursor(cursor: Readonly<PhaseCursor>): void {
  const root = COMBINED_SEQUENCE_NODES.find(node => node.id === cursor.stageInstanceId && node.parentId === null);
  if (!root) {
    throw new StateInvariantError(`unknown root stage instance '${cursor.stageInstanceId}'`);
  }
  if (cursor.path.length === 0) {
    return;
  }
  const first = cursor.path[0] as CursorFrame;
  if (first.nodeId !== cursor.stageInstanceId) {
    throw new StateInvariantError('cursor path must start at the stage root frame');
  }
  for (let index = 0; index < cursor.path.length; index += 1) {
    const entry = cursor.path[index] as CursorFrame;
    getSequenceNode(entry.nodeId);
    if (!Number.isSafeInteger(entry.childIndex) || entry.childIndex < 0) {
      throw new StateInvariantError(`frame '${entry.nodeId}' has invalid childIndex`);
    }
    if (entry.swapIndex !== 0 && entry.swapIndex !== 1) {
      throw new StateInvariantError(`frame '${entry.nodeId}' has invalid swapIndex`);
    }
    if (!Number.isSafeInteger(entry.cycleIndex) || entry.cycleIndex < 0) {
      throw new StateInvariantError(`frame '${entry.nodeId}' has invalid cycleIndex`);
    }
    if (new Set(entry.completedChildren).size !== entry.completedChildren.length) {
      throw new StateInvariantError(`frame '${entry.nodeId}' has duplicate completedChildren`);
    }
    if (index > 0) {
      const parent = cursor.path[index - 1] as CursorFrame;
      const children = effectiveChildren(parent.nodeId, cursor.stageInstanceId);
      if (!children.some(child => child.id === entry.nodeId)) {
        throw new StateInvariantError(`'${entry.nodeId}' is not a child of '${parent.nodeId}'`);
      }
    }
  }
}
