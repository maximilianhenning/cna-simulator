import type { Action, ActionSeed } from '../actions.js';
import { computeActionId } from '../actions.js';
import type { RulesContext, RulesModule } from '../engine.js';
import { IllegalActionError } from '../engine.js';
import type { JsonObject } from '../json.js';
import type { Side } from '../types.js';
import { StateInvariantError } from '../types.js';
import type { SourceReference } from '../../scenario/campaign.js';
import { CNA_RULES_VERSION, CNA_SCENARIO_ID } from '../../scenario/campaign.js';
import type { DieRoller } from '../random.js';
import {
  declareOperationStageOrder,
  determineInitiative,
  INITIATIVE_RULE_IDS,
  initiativeRatings,
} from '../../scenario/initiative.js';
import type { OperationStageOrder } from '../../scenario/initiative.js';
import { determineWeather, WEATHER_RULE_IDS } from '../../scenario/weather.js';
import type { WeatherDetermination } from '../../scenario/weather.js';
import type { ActionableNode, CycleDecision, GraphContext, PhaseCursor } from './phase-graph.js';
import {
  completeActionable,
  currentActionable,
  currentActivePlayer,
  currentPhaseId,
  initialCursor,
  nextStageInstanceId,
} from './phase-graph.js';
import type { CNAState, CNAUnitState } from './state.js';
import { applyOperationStageEntryRollover, expendCpForRowEach } from './cp-economy.js';
import {
  CNA_SETUP_BLOCKERS,
  deriveGraphContext,
  effectiveHexId,
  MissingCanonicalDataError,
  STAGE_OPERATION_STAGE,
  UnimplementedMechanicError,
  validateCNAState,
} from './state.js';

export const CNA_MODULE_RULE_IDS = {
  determineInitiative: INITIATIVE_RULE_IDS.determine,
  declareInitiative: INITIATIVE_RULE_IDS.declaration,
  determineWeather: WEATHER_RULE_IDS.determination,
  advanceGameTurn: 'cna.64.2',
  attachAssigned: 'cna.6.3.attach-assigned-unit',
  detachUnit: 'cna.6.3.detach-unit',
  passReorganization: 'cna.19.0',
} as const;

const OPERATIONS_STAGE_IDS = new Set([
  'first-operations-stage',
  'second-operations-stage',
  'third-operations-stage',
]);

const AXIS_INITIATIVE_CONTEXT_SOURCES: readonly SourceReference[] = [
  { sourceId: 'S1', pdfPage: 42, reference: '31.0 Rommel (not present at Section 60 start)' },
  { sourceId: 'S1', pdfPage: 78, reference: '60.31 Axis initial deployment (Italian units only)' },
];

interface MechanicResult {
  updates: Partial<CNAState>;
  decision?: CycleDecision;
  cursorOverride?: PhaseCursor;
  /** Default true; false keeps the node actionable (multi-action segments). */
  completeNode?: boolean;
}

interface LegalGroup {
  actionable: ActionableNode;
  seeds: readonly ActionSeed[];
}

/**
 * RulesModule for the CNA overall campaign. Assembles only what current
 * canonical data supports: the campaign position, the executable phase graph,
 * initiative (S1 7/31/60.6) and weather (S1 29) turn-start mechanics. Every
 * other sequence node fails loudly with UnimplementedMechanicError, and
 * mechanics needing untranscribed data fail with MissingCanonicalDataError
 * naming exactly what is missing (see CNA_SETUP_BLOCKERS).
 */
export class CnaModule implements RulesModule<CNAState> {
  readonly scenarioId = CNA_SCENARIO_ID;
  readonly rulesVersion = CNA_RULES_VERSION;

  createInitialState(seed: string): CNAState {
    const cursor = initialCursor('initiative-determination');
    const state: CNAState = {
      turn: 1,
      operationStage: 1,
      phase: 'initiative-determination',
      activePlayer: 'system',
      revision: 0,
      pendingDecisions: [],
      status: 'active',
      result: null,
      seed,
      cursor,
      initiative: {
        context: {
          rommelOnGameMaps: false,
          germanLandCombatUnitsOnGameMaps: false,
          rommelInGermanyThisTurn: false,
          sources: AXIS_INITIATIVE_CONTEXT_SOURCES,
        },
        determination: null,
      },
      operationStageOrder: null,
      weather: { determinations: [] },
      flags: {
        landSupportMissionsAssigned: false,
        combatOccurredThisOperationStage: false,
      },
      units: {},
      formations: {},
      map: null,
      setupBlockers: CNA_SETUP_BLOCKERS,
    };
    const context = deriveGraphContext(state);
    return {
      ...state,
      phase: currentPhaseId(cursor, context),
      activePlayer: currentActivePlayer(cursor, context),
    };
  }

  listLegalActions(state: Readonly<CNAState>): readonly ActionSeed[] {
    return this.legalGroups(state).flatMap(group => group.seeds);
  }

  applyAction(state: Readonly<CNAState>, action: Readonly<Action>, context: RulesContext): CNAState {
    const groups = this.legalGroups(state);
    const group = groups.find(candidate =>
      candidate.seeds.some(seed => computeActionId(seed) === action.id),
    );
    if (!group) {
      throw new IllegalActionError(action.id);
    }
    const seed = group.seeds.find(candidate => computeActionId(candidate) === action.id) as ActionSeed;
    const result = this.applyMechanic(state, seed, group.actionable, context);
    let working: CNAState = { ...state, ...result.updates };
    let cursor: PhaseCursor = state.cursor;
    if (result.completeNode !== false || result.cursorOverride !== undefined) {
      cursor = result.cursorOverride ?? completeActionable(
        state.cursor,
        group.actionable.nodePath,
        deriveGraphContext(working),
        result.decision,
      );
      while (cursor.path.length === 0) {
        const next = nextStageInstanceId(cursor.stageInstanceId);
        if (next === null) {
          throw new StateInvariantError(
            `stage '${cursor.stageInstanceId}' completed at the last root stage without a turn advance`,
          );
        }
        cursor = initialCursor(next);
        working = this.applyStageBoundary(working, next, context);
      }
    }
    const graphContext = deriveGraphContext(working);
    const phase = currentPhaseId(cursor, graphContext);
    const activePlayer = currentActivePlayer(cursor, graphContext);
    const positioned: CNAState = { ...working, cursor, phase, activePlayer };
    const nextState: CNAState = {
      ...positioned,
      pendingDecisions: this.syncPendingDecisions(positioned, phase, graphContext),
    };
    validateCNAState(nextState);
    return nextState;
  }

  validateState(state: Readonly<CNAState>): void {
    validateCNAState(state);
  }

  getPlayerView(state: Readonly<CNAState>, viewer: Side | 'referee'): unknown {
    if (viewer === 'referee') {
      return state;
    }
    // No hidden-information mechanics are implemented yet; player views
    // currently mirror referee state minus internal cursor frames.
    return {
      turn: state.turn,
      operationStage: state.operationStage,
      phase: state.phase,
      activePlayer: state.activePlayer,
      status: state.status,
      result: state.result,
      initiative: state.initiative,
      operationStageOrder: state.operationStageOrder,
      weather: state.weather,
      flags: state.flags,
      units: state.units,
      formations: state.formations,
      setupBlockers: state.setupBlockers,
    };
  }

  private legalGroups(state: Readonly<CNAState>): LegalGroup[] {
    if (state.status === 'concluded') {
      return [];
    }
    const context = deriveGraphContext(state);
    const actionable = currentActionable(state.cursor, context);
    const groups: LegalGroup[] = [];
    const blocked: ActionableNode[] = [];
    for (const node of actionable) {
      const seeds = this.seedsForNode(state, node, context);
      if (seeds === null) {
        blocked.push(node);
      } else {
        groups.push({ actionable: node, seeds });
      }
    }
    // Any-order parents may mix implemented and unimplemented children: the
    // implemented children's actions are generated, while blocked children
    // keep the phase from completing (they never complete without mechanics)
    // and are surfaced as 'cna.unimplemented' pending decisions. Only when no
    // actionable node has any mechanic do we fail loudly.
    if (blocked.length > 0 && groups.length === 0) {
      const first = blocked[0] as ActionableNode;
      const error = new UnimplementedMechanicError(first.node.id, first.node.title, first.node.sources);
      if (blocked.length > 1) {
        error.message += `; ${blocked.length - 1} other blocked node(s): ${blocked.slice(1).map(node => node.node.id).join(', ')}`;
      }
      throw error;
    }
    return groups;
  }

  private seedsForNode(
    state: Readonly<CNAState>,
    actionable: ActionableNode,
    context: Readonly<GraphContext>,
  ): readonly ActionSeed[] | null {
    const nodeId = actionable.node.id;
    switch (nodeId) {
      case 'initiative-determination':
        if (state.initiative.determination !== null) {
          throw new StateInvariantError('initiative already determined for this turn');
        }
        return [{
          ruleId: CNA_MODULE_RULE_IDS.determineInitiative,
          type: 'determine-initiative',
          actor: 'system',
          payload: { turn: state.turn },
        }];
      case 'initiative-declaration': {
        const winner = context.initiativeWinner;
        if (winner === null) {
          throw new StateInvariantError('initiative declaration requires a determination');
        }
        if (state.operationStageOrder !== null) {
          throw new StateInvariantError('Operations Stage order already declared');
        }
        return (['first', 'last'] as const).map(choice => ({
          ruleId: CNA_MODULE_RULE_IDS.declareInitiative,
          type: 'declare-initiative',
          actor: winner,
          payload: { turn: state.turn, operationStage: state.operationStage, choice },
        }));
      }
      case 'weather-determination': {
        const winner = context.initiativeWinner;
        if (winner === null) {
          throw new StateInvariantError('weather determination requires an initiative determination');
        }
        return [{
          ruleId: CNA_MODULE_RULE_IDS.determineWeather,
          type: 'determine-weather',
          actor: winner,
          payload: { turn: state.turn, operationStage: state.operationStage },
        }];
      }
      case 'end-of-game-turn':
        return [{
          ruleId: CNA_MODULE_RULE_IDS.advanceGameTurn,
          type: 'advance-game-turn',
          actor: 'system',
          payload: { turn: state.turn },
        }];
      case 'reorganization':
        return this.reorganizationSeeds(state, actionable);
      default:
        return null;
    }
  }

  /**
   * S1 19.41/19.43/19.44 reorganization-segment actions. Attach-unassigned
   * (19.42) is deliberately NOT generated: its limit checks require the
   * Maximum Attachment Chart (19.5), which is not yet transcribed (see
   * ATTACH_UNASSIGNED_RULE.blockedOn). The pass action is a flow convention
   * (project decision, not rule data) ending the any-order segment.
   */
  private reorganizationSeeds(state: Readonly<CNAState>, actionable: ActionableNode): readonly ActionSeed[] {
    const actor = actionable.actor;
    if (actor === 'system') {
      throw new StateInvariantError('reorganization segment requires a player actor');
    }
    const seeds: ActionSeed[] = [];
    for (const unit of Object.values(state.units)) {
      if (unit.side !== actor || unit.status === 'destroyed' || unit.status === 'surrendered') {
        continue;
      }
      if (unit.assignedToUnitId !== null && unit.attachedToUnitId === null) {
        const parent = state.units[unit.assignedToUnitId];
        if (parent && this.sameEffectiveHex(state, unit.id, parent.id)) {
          seeds.push({
            ruleId: CNA_MODULE_RULE_IDS.attachAssigned,
            type: 'attach-assigned',
            actor,
            payload: { unitId: unit.id, parentUnitId: parent.id },
          });
        }
      }
      if (unit.attachedToUnitId !== null) {
        seeds.push({
          ruleId: CNA_MODULE_RULE_IDS.detachUnit,
          type: 'detach-unit',
          actor,
          payload: { unitId: unit.id },
        });
      }
    }
    seeds.push({
      ruleId: CNA_MODULE_RULE_IDS.passReorganization,
      type: 'pass-reorganization',
      actor,
      payload: {},
    });
    return seeds;
  }

  private sameEffectiveHex(state: Readonly<CNAState>, unitId: string, parentId: string): boolean {
    const unitHex = effectiveHexId(state, unitId);
    return unitHex !== null && unitHex === effectiveHexId(state, parentId);
  }

  private applyMechanic(
    state: Readonly<CNAState>,
    seed: ActionSeed,
    actionable: ActionableNode,
    context: RulesContext,
  ): MechanicResult {
    switch (seed.ruleId) {
      case CNA_MODULE_RULE_IDS.determineInitiative:
        return this.mechanicDetermineInitiative(state, context);
      case CNA_MODULE_RULE_IDS.declareInitiative:
        return this.mechanicDeclareInitiative(state, seed, context);
      case CNA_MODULE_RULE_IDS.determineWeather:
        return this.mechanicDetermineWeather(state, context);
      case CNA_MODULE_RULE_IDS.advanceGameTurn:
        return this.mechanicAdvanceGameTurn(state, context);
      case CNA_MODULE_RULE_IDS.attachAssigned:
        return this.mechanicAttachAssigned(state, seed, context);
      case CNA_MODULE_RULE_IDS.detachUnit:
        return this.mechanicDetachUnit(state, seed, context);
      case CNA_MODULE_RULE_IDS.passReorganization:
        return { updates: {} };
      default:
        throw new StateInvariantError(`no mechanic registered for rule ${seed.ruleId} at node '${actionable.node.id}'`);
    }
  }

  private mechanicAttachAssigned(
    state: Readonly<CNAState>,
    seed: ActionSeed,
    context: RulesContext,
  ): MechanicResult {
    const unitId = seed.payload.unitId;
    const parentUnitId = seed.payload.parentUnitId;
    if (typeof unitId !== 'string' || typeof parentUnitId !== 'string') {
      throw new StateInvariantError('attach-assigned requires string unitId and parentUnitId');
    }
    const unit = state.units[unitId];
    const parent = state.units[parentUnitId];
    if (!unit || !parent) {
      throw new StateInvariantError('attach-assigned references an unknown unit');
    }
    if (unit.assignedToUnitId !== parentUnitId || unit.attachedToUnitId !== null) {
      throw new StateInvariantError('attach-assigned preconditions (19.41) not met');
    }
    if (!this.sameEffectiveHex(state, unitId, parentUnitId)) {
      throw new StateInvariantError('attach-assigned requires both units in the same hex (19.41)');
    }
    const expenditure = expendCpForRowEach(state.units, [unitId, parentUnitId], 'attach-assigned-unit');
    const units = { ...expenditure.units };
    units[unitId] = { ...units[unitId] as CNAUnitState, attachedToUnitId: parentUnitId, hexId: null };
    context.emit(CNA_MODULE_RULE_IDS.attachAssigned, 'organization.attached', {
      unitId,
      parentUnitId,
      cpExpendedEach: expenditure.results.map(result => result.cpExpended),
      disorganizationPointsEach: expenditure.results.map(result => result.disorganizationPointsEarned),
    } as unknown as JsonObject);
    return { updates: { units }, completeNode: false };
  }

  private mechanicDetachUnit(
    state: Readonly<CNAState>,
    seed: ActionSeed,
    context: RulesContext,
  ): MechanicResult {
    const unitId = seed.payload.unitId;
    if (typeof unitId !== 'string') {
      throw new StateInvariantError('detach-unit requires a string unitId');
    }
    const unit = state.units[unitId];
    if (!unit || unit.attachedToUnitId === null) {
      throw new StateInvariantError('detach-unit requires an attached unit');
    }
    const parentUnitId = unit.attachedToUnitId;
    const parentHex = effectiveHexId(state, parentUnitId);
    const expenditure = expendCpForRowEach(state.units, [unitId, parentUnitId], 'detach-unit');
    const units = { ...expenditure.units };
    units[unitId] = { ...units[unitId] as CNAUnitState, attachedToUnitId: null, hexId: parentHex };
    context.emit(CNA_MODULE_RULE_IDS.detachUnit, 'organization.detached', {
      unitId,
      parentUnitId,
      reattachedHexId: parentHex,
      cpExpendedEach: expenditure.results.map(result => result.cpExpended),
      disorganizationPointsEach: expenditure.results.map(result => result.disorganizationPointsEarned),
    } as unknown as JsonObject);
    return { updates: { units }, completeNode: false };
  }

  private mechanicDetermineInitiative(state: Readonly<CNAState>, context: RulesContext): MechanicResult {
    const ratings = initiativeRatings(state.turn, state.initiative.context);
    const roller: DieRoller = {
      die: (sides = 6) => context.rollDie(sides, CNA_MODULE_RULE_IDS.determineInitiative, { turn: state.turn }),
    };
    const determination = determineInitiative(state.turn, ratings, roller);
    context.emit(CNA_MODULE_RULE_IDS.determineInitiative, 'initiative.determined', {
      turn: determination.turn,
      winner: determination.winner,
      predetermined: determination.predetermined,
      ratings: { ...determination.ratings },
      rounds: determination.rounds.map(round => ({ ...round })),
    } as unknown as JsonObject);
    return {
      updates: {
        initiative: { ...state.initiative, determination },
      },
    };
  }

  private mechanicDeclareInitiative(
    state: Readonly<CNAState>,
    seed: ActionSeed,
    context: RulesContext,
  ): MechanicResult {
    const determination = state.initiative.determination;
    if (determination === null) {
      throw new StateInvariantError('initiative declaration requires a determination');
    }
    const choice = seed.payload.choice;
    if (choice !== 'first' && choice !== 'last') {
      throw new StateInvariantError(`invalid initiative declaration choice ${choice}`);
    }
    const order: OperationStageOrder = declareOperationStageOrder(determination.winner, choice);
    context.emit(CNA_MODULE_RULE_IDS.declareInitiative, 'initiative.declared', {
      turn: state.turn,
      operationStage: state.operationStage,
      choice,
      playerA: order.playerA,
      playerB: order.playerB,
    });
    return { updates: { operationStageOrder: order } };
  }

  private mechanicDetermineWeather(state: Readonly<CNAState>, context: RulesContext): MechanicResult {
    const roller: DieRoller = {
      die: (sides = 6) => context.rollDie(sides, CNA_MODULE_RULE_IDS.determineWeather, {
        turn: state.turn,
        operationStage: state.operationStage,
      }),
    };
    const determination: WeatherDetermination = determineWeather(state.turn, state.operationStage, roller);
    context.emit(CNA_MODULE_RULE_IDS.determineWeather, 'weather.determined', {
      ...determination,
      dice: [...determination.dice],
      foulWeatherMapSections: [...determination.foulWeatherMapSections],
      mapWeather: { ...determination.mapWeather },
      projectRulingIds: [...determination.projectRulingIds],
    } as unknown as JsonObject);
    return {
      updates: {
        weather: { determinations: [...state.weather.determinations, determination] },
      },
    };
  }

  private mechanicAdvanceGameTurn(state: Readonly<CNAState>, context: RulesContext): MechanicResult {
    if (state.turn === 111 && state.operationStage === 3) {
      throw new MissingCanonicalDataError(
        'section-64-victory-evaluation',
        CNA_MODULE_RULE_IDS.advanceGameTurn,
        'the campaign ends after Operations Stage 3 of Game-Turn 111 (S1 64.2), but Section 64 victory evaluation requires map occupancy and supply state that are not yet transcribed',
      );
    }
    const nextTurn = state.turn + 1;
    context.emit(CNA_MODULE_RULE_IDS.advanceGameTurn, 'game-turn.advanced', {
      fromTurn: state.turn,
      toTurn: nextTurn,
    });
    return {
      updates: {
        turn: nextTurn,
        operationStage: 1,
        initiative: { ...state.initiative, determination: null },
        operationStageOrder: null,
        weather: { determinations: [] },
        flags: { landSupportMissionsAssigned: false, combatOccurredThisOperationStage: false },
      },
      cursorOverride: initialCursor('initiative-determination'),
    };
  }

  private applyStageBoundary(state: CNAState, nextStageId: string, context: RulesContext): CNAState {
    const operationStage = STAGE_OPERATION_STAGE[nextStageId];
    if (operationStage === undefined) {
      throw new StateInvariantError(`unknown stage instance '${nextStageId}'`);
    }
    const boundaryState: CNAState = OPERATIONS_STAGE_IDS.has(nextStageId)
      ? {
          ...state,
          operationStage,
          operationStageOrder: null,
          flags: { landSupportMissionsAssigned: false, combatOccurredThisOperationStage: false },
        }
      : { ...state, operationStage };
    // S1 6.16 + 6.24.1: idle reorganization is evaluated and expended CP
    // resets on entry to each Operations Stage (no-op for other stages).
    const rollover = applyOperationStageEntryRollover(boundaryState, nextStageId);
    for (const entry of rollover.rollovers) {
      context.emit('cna.6.16', 'capability.operation-stage-rollover', {
        enteringStageId: nextStageId,
        unitId: entry.unitId,
        idleReorganizationPoints: entry.idleReorganizationPoints,
        expendedCpBefore: entry.expendedCpBefore,
      });
    }
    return rollover.state;
  }

  private syncPendingDecisions(
    state: Readonly<CNAState>,
    phase: string,
    context: Readonly<GraphContext>,
  ): CNAState['pendingDecisions'] {
    const others = state.pendingDecisions.filter(
      decision => decision.ruleId !== CNA_MODULE_RULE_IDS.declareInitiative && decision.ruleId !== 'cna.unimplemented',
    );
    const decisions = [...others];
    if (phase === 'initiative-declaration') {
      const winner = context.initiativeWinner;
      if (winner === null) {
        throw new StateInvariantError('initiative declaration pending decision requires a winner');
      }
      decisions.push({
        id: `initiative-declaration-t${state.turn}-os${state.operationStage}`,
        actor: winner,
        ruleId: CNA_MODULE_RULE_IDS.declareInitiative,
        payload: { choices: ['first', 'last'] },
      });
    }
    // Project convention: actionable nodes without an implemented mechanic
    // surface as 'cna.unimplemented' pending decisions so blockers are visible
    // in state and player views instead of failing silently. They never
    // complete, so the phase cannot advance past them.
    for (const node of currentActionable(state.cursor, context)) {
      if (this.seedsForNode(state, node, context) === null) {
        decisions.push({
          id: `unimplemented-${node.node.id}`,
          actor: node.actor,
          ruleId: 'cna.unimplemented',
          payload: { nodeId: node.node.id, title: node.node.title },
        });
      }
    }
    return decisions;
  }
}

