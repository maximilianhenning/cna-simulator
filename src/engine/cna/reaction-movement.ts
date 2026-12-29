import { otherSide } from '../types.js';
import type { CNAMapState } from './map.js';
import { directionBetween } from './zoc.js';
import { breakingOffKeys } from './breaking-off.js';
import type { CNAReactionTrigger, CNAReactionState, CNAState, CNAUnitState } from './state.js';
import { MissingCanonicalDataError, effectiveHexId } from './state.js';

/**
 * S1 8.5-8.56 Reaction (S1 PDF 15; S6.1 PDF 15 duplicate printing, wording
 * identical — both visually verified). Reaction is the non-Phasing Player's
 * movement, in the opposing Player's Movement and Combat Phase, to get out of
 * the way of an enemy combat unit moving adjacent to a non-Phasing combat
 * unit (8.51). It expends CPs but never CPs for Breaking Contact/Engaged
 * (8.52/8.24), and a unit may React as many times as wished during an
 * Operations Stage (8.52).
 */
export const REACTION_RULE_IDS = {
  reaction: 'cna.8.5',
  definition: 'cna.8.51',
  unlimitedRepeats: 'cna.8.52',
  exceptions: 'cna.8.53',
  pinningLimits: 'cna.8.54',
  noEnemyZoc: 'cna.8.55',
  attached: 'cna.8.56',
} as const;

export const REACTION_SOURCES = [
  { sourceId: 'S1', pdfPage: 15, reference: '8.5-8.56 Reaction' },
  { sourceId: 'S6.1', pdfPage: 15, reference: '8.5-8.56 Reaction (duplicate printing)' },
] as const;

/**
 * 8.51 trigger detection: an enemy combat unit "moving adjacent to" a Friendly
 * non-Phasing combat unit. Project interpretation (not errata): "moving
 * adjacent to" means the adjacency is NEW — the moving unit's destination hex
 * is adjacent to the non-Phasing unit's hex, while its origin hex was not.
 * Only such new adjacencies record a reaction trigger.
 *
 * Loud failures are scoped to actual trigger candidates so that unrelated
 * movement never demands untranscribed data: a missing combat-unit
 * classification on either the mover or the reacting unit fails loudly
 * (8.51 applies only to combat units), and an attached candidate requires
 * unit-size data for the 8.56 detachment rules.
 */
export function reactionTriggersForMove(
  state: Readonly<CNAState>,
  map: Readonly<CNAMapState>,
  movedUnit: Readonly<CNAUnitState>,
  fromHexId: string,
  toHexId: string,
): CNAReactionTrigger[] {
  const nonPhasingSide = otherSide(movedUnit.side);
  const operationStageKey = breakingOffKeys(state).operationStageKey;
  const triggers: CNAReactionTrigger[] = [];
  const seen = new Set<string>();
  for (const unit of Object.values(state.units)) {
    if (unit.side !== nonPhasingSide || unit.status !== 'active') {
      continue;
    }
    const unitHexId = effectiveHexId(state, unit.id);
    if (unitHexId === null) {
      continue;
    }
    if (directionBetween(map, toHexId, unitHexId) === null) {
      continue;
    }
    if (directionBetween(map, fromHexId, unitHexId) !== null) {
      continue;
    }
    if (movedUnit.combatUnit === null) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        REACTION_RULE_IDS.definition,
        `moving unit ${movedUnit.id} combat-unit classification is required: 8.51 reaction triggers only for an enemy combat unit moving adjacent`,
      );
    }
    if (!movedUnit.combatUnit) {
      continue;
    }
    if (unit.combatUnit === null) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        REACTION_RULE_IDS.definition,
        `unit ${unit.id} combat-unit classification is required: 8.51 reaction is movement by a Friendly non-Phasing combat unit`,
      );
    }
    if (!unit.combatUnit) {
      continue;
    }
    if (unit.attachedToUnitId !== null) {
      throw new MissingCanonicalDataError(
        'unit-size-classification',
        REACTION_RULE_IDS.attached,
        `attached unit ${unit.id} would react: 8.56 detachment-during-reaction and the 8.54 pinning limits require unit-size data that is not transcribed`,
      );
    }
    if (seen.has(unit.id)) {
      continue;
    }
    seen.add(unit.id);
    triggers.push({ unitId: unit.id, enemyUnitId: movedUnit.id, operationStageKey });
  }
  return triggers;
}

/**
 * Appends newly detected triggers to the pending reaction state, deduplicated
 * by (unitId, enemyUnitId): one trigger per reacting unit per enemy mover.
 * Triggers are NOT consumed by reacting — 8.52 allows unlimited repeats within
 * the Operations Stage.
 */
export function mergeReactionTriggers(
  current: CNAReactionState | undefined,
  incoming: readonly CNAReactionTrigger[],
): CNAReactionState {
  const pending = [...(current?.pending ?? [])];
  for (const trigger of incoming) {
    if (!pending.some(entry => entry.unitId === trigger.unitId && entry.enemyUnitId === trigger.enemyUnitId)) {
      pending.push(trigger);
    }
  }
  return { pending };
}
