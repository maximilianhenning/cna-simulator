import type { Action, ActionSeed } from '../actions.js';
import { computeActionId } from '../actions.js';
import type { RulesContext, RulesModule } from '../engine.js';
import { IllegalActionError } from '../engine.js';
import type { JsonObject } from '../json.js';
import type { Actor, Side } from '../types.js';
import { StateInvariantError, otherSide } from '../types.js';
import { DISABLED_COHESION_LEVEL, expendCapabilityPoints } from '../../scenario/cohesion.js';
import { getTerrainRow } from '../../scenario/terrain.js';
import type { CNAMapState, CNAHexState, HexDirection } from './map.js';
import { HEX_DIRECTIONS, MissingMapDataError, ProhibitedTerrainError, getHex, requireMap } from './map.js';
import { evaluateHexEntryCp } from './movement-cost.js';
import {
  directionBetween,
  friendlyCombatUnitPresent,
  isHexControlledBy,
  stackingPointsAt,
} from './zoc.js';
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
import type { CNAReactionTrigger, CNARetreatBeforeAssaultState, CNAState, CNATruckMovementState, CNAUnitState } from './state.js';
import { applyOperationStageEntryRollover, expendCpForRow, expendCpForRowEach } from './cp-economy.js';
import {
  isEligibleForContinualMovement,
  movementCombatCycleIndex,
} from './continual-movement.js';
import {
  clearReserveStatusAtOperationStageEnd,
  isFirstReserveReleaseSegment,
  RESERVE_STATUS_RULE_IDS,
  reserveIMoveDestinations,
  reserveVoluntaryCpCap,
  validateReserveMove,
} from './reserve-status.js';
import {
  MOVEMENT_CYCLE_RULE_IDS,
  ensurePhaseStartContactSnapshot,
  markPhaseStartContactPaid,
} from './movement-cycle.js';
import {
  BREAKING_OFF_RULE_IDS,
  breakingOffKeys,
  ensureSegmentBreakingOffState,
  evaluateBreakOffForMove,
  markSegmentBreakOffPaid,
  markTruckDetachmentPaid,
  truckAttachmentBreakOffCp,
  truckDetachmentBreakOff,
} from './breaking-off.js';
import {
  OPERATIONS_STAGE_END_RULE_IDS,
  expireEngagedMarkersAtOperationStageEnd,
} from './operations-stage-end.js';
import {
  mergeReactionTriggers,
  REACTION_RULE_IDS,
  reactionTriggersForMove,
} from './reaction-movement.js';
import { RAIL_RULE_IDS } from './rail-movement.js';
import {
  applyTruckMovementSeed,
  ensureTruckMovementState,
  TRUCK_RULE_IDS,
  truckConvoyMoveCpCost,
  truckConvoyMoveSeeds,
  validateTruckMovementSeed,
} from './truck-movement.js';
import {
  RETREAT_RULE_IDS,
  ensureRetreatBeforeAssaultState,
  isEligibleForRetreat,
  retreatMoveWithinCap,
} from './retreat-before-assault.js';
import {
  CNA_SETUP_BLOCKERS,
  deriveGraphContext,
  effectiveHexId,
  MissingCanonicalDataError,
  STAGE_OPERATION_STAGE,
  UnimplementedMechanicError,
  validateCNAState,
} from './state.js';
import {
  applyFormationAssignment,
  assignableFormationPairs,
  FORMATION_ASSIGNMENT_RULE_IDS,
} from './formation-assignment.js';

export const CNA_MODULE_RULE_IDS = {
  determineInitiative: INITIATIVE_RULE_IDS.determine,
  declareInitiative: INITIATIVE_RULE_IDS.declaration,
  determineWeather: WEATHER_RULE_IDS.determination,
  advanceGameTurn: 'cna.64.2',
  attachAssigned: 'cna.6.3.attach-assigned-unit',
  detachUnit: 'cna.6.3.detach-unit',
  assignUnit: FORMATION_ASSIGNMENT_RULE_IDS.assignUnit,
  passReorganization: 'cna.19.0',
  moveUnit: 'cna.8.11',
  reactUnit: 'cna.8.5',
  retreatUnit: RETREAT_RULE_IDS.voluntaryMovement,
  moveUnitRail: RAIL_RULE_IDS.railMovement,
  moveTruckConvoy: TRUCK_RULE_IDS.convoyMovement,
  passTruckConvoy: TRUCK_RULE_IDS.passTruckConvoy,
  passMovement: 'cna.8.0',
  passRetreat: RETREAT_RULE_IDS.voluntary,
  movementCost: 'cna.8.31',
  placeInReserve: RESERVE_STATUS_RULE_IDS.designation,
  flipToReserveII: RESERVE_STATUS_RULE_IDS.firstSegmentReleaseOrFlip,
  releaseReserveI: RESERVE_STATUS_RULE_IDS.reserveIRelease,
  releaseReserveII: RESERVE_STATUS_RULE_IDS.reserveIIRelease,
  moveReserveUnit: RESERVE_STATUS_RULE_IDS.movementEffects,
  passReserve: RESERVE_STATUS_RULE_IDS.section,
} as const;

const OPERATIONS_STAGE_IDS = new Set([
  'first-operations-stage',
  'second-operations-stage',
  'third-operations-stage',
]);

/** 9.14: destination stacking limit from the base terrain TEC row. */
function stackingLimitAt(hex: Readonly<CNAHexState>): number {
  const limit = getTerrainRow(hex.baseTerrain).stackingLimit;
  if (typeof limit !== 'number') {
    throw new StateInvariantError(`hex ${hex.hexId} base terrain '${hex.baseTerrain}' has no numeric stacking limit`);
  }
  return limit;
}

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
      movementCycle: { phaseStartContact: null },
      breakingOff: { segmentKey: null, operationStageKey: null, nextMarkerId: 0 },
      reaction: { pending: [] },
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
    let positioned: CNAState = { ...working, cursor, phase, activePlayer };
    // 8.14/10.23 ZOC halts and 8.23 movement flags last only within one
    // Movement Segment; clear them when the segment ends (the phase leaves
    // 'movement'). Segment-ENTRY clearing is unreachable through implemented
    // actions (no implemented action completes the node preceding the Movement
    // Segment), so clearing happens at segment exit — equivalent semantics,
    // since no movement actions exist between segments.
    if (state.phase === 'movement' && phase !== 'movement') {
      const cleared: Record<string, CNAUnitState> = {};
      for (const [unitId, unit] of Object.entries(positioned.units)) {
        cleared[unitId] = { ...unit, haltedByZocThisSegment: false, hasMovedThisSegment: false };
      }
      // 8.52: reaction triggers live only within the Movement and Combat
      // Phase; pending triggers do not survive the segment.
      positioned = { ...positioned, units: cleared, reaction: { pending: [] } };
    }
    // 13.0: Retreat Before Assault step state lives only within the step;
    // clear it when the phase leaves 'retreat-before-assault' (e.g. after the
    // voluntary pass, 13.27).
    if (state.phase === 'retreat-before-assault' && phase !== 'retreat-before-assault') {
      positioned = { ...positioned, retreatBeforeAssault: undefined };
    }
    if (phase === 'movement' && activePlayer !== 'system') {
      const movementCycle = ensurePhaseStartContactSnapshot(
        positioned,
        activePlayer,
        movementCombatCycleIndex(cursor),
      );
      positioned = ensureSegmentBreakingOffState({ ...positioned, movementCycle }, activePlayer);
    }
    if (phase === 'truck-convoy-movement' && activePlayer !== 'system') {
      // S1 8.9 (8.18/8.98, S1 PDF 14 / PDF 16): snapshot truck-convoy start
      // hexes and paths when the Truck Convoy Movement Phase is entered.
      positioned = ensureTruckMovementState(positioned);
    }
    if (phase === 'retreat-before-assault' && activePlayer !== 'system') {
      // S1 13.0/13.23 (S1 PDF 21): snapshot each retreating-side unit's
      // step-start hex and step-start adjacency to enemy combat units when
      // the Retreat Before Assault step is entered.
      if (positioned.map !== null) {
        positioned = ensureRetreatBeforeAssaultState(positioned, activePlayer, positioned.map);
      }
    }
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
    const view: Record<string, unknown> = {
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
      movementCycle: state.movementCycle,
      breakingOff: state.breakingOff,
      reaction: state.reaction,
      units: state.units,
      formations: state.formations,
      setupBlockers: state.setupBlockers,
    };
    // Optional stage state is only present once its phase has run; an explicit
    // `undefined` value would not survive the JSON view clone.
    if (state.truckMovement !== undefined) {
      view.truckMovement = state.truckMovement;
    }
    if (state.retreatBeforeAssault !== undefined) {
      view.retreatBeforeAssault = state.retreatBeforeAssault;
    }
    return view;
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
      case 'reserve-designation':
        return this.reserveDesignationSeeds(state, actionable);
      case 'reserve-release':
        return this.reserveReleaseSeeds(state, actionable);
      case 'movement':
        return this.movementSeeds(state, actionable);
      case 'truck-convoy-movement':
        return this.truckConvoySeeds(state, actionable);
      case 'retreat-before-assault':
        return this.retreatSeeds(state, actionable);
      default:
        return null;
    }
  }

  /**
   * S1 8.9 (8.18, 8.98; S1 PDF 14 and S1 PDF 16): Truck Convoy Movement Phase
   * seeds. Unattached Second/Third Line Trucks of the acting side move
   * here — one hex per action, any order, stops and starts allowed (8.98),
   * each leg capped by the 8.98 rule that trucks moved in the Truck Convoy
   * Phase may NOT exceed their CPA — plus a pass action (flow convention)
   * ending the phase.
   */
  private truckConvoySeeds(state: Readonly<CNAState>, actionable: ActionableNode): readonly ActionSeed[] {
    const actor = actionable.actor;
    if (actor === 'system') {
      throw new StateInvariantError('truck convoy movement phase requires a player actor');
    }
    const positioned = ensureTruckMovementState(state);
    return truckConvoyMoveSeeds(positioned, actor);
  }

  /**
   * S1 18.11/18.12/18.15/18.26 (S1 PDF 28; phase placement 33.0 IV.G S1 PDF
   * 51 / 48.0 V.G S1 PDF 66) Reserve Designation Phase seeds: place the
   * Reserve I marker on any of the acting (Phasing) player's own units
   * (18.11: enemy units may never be designated), 0 CP (18.26), plus a pass
   * action (flow convention) ending the phase. Units already in Reserve
   * are skipped. Designation is only ever offered at this node — 18.15
   * forbids placing units in Reserve during the Movement/Combat Phase.
   */
  private reserveDesignationSeeds(state: Readonly<CNAState>, actionable: ActionableNode): readonly ActionSeed[] {
    const actor = actionable.actor;
    if (actor === 'system') {
      throw new StateInvariantError('reserve designation phase requires a player actor');
    }
    const seeds: ActionSeed[] = [];
    for (const unit of Object.values(state.units)) {
      if (unit.side !== actor) {
        continue;
      }
      if (unit.status === 'destroyed' || unit.status === 'surrendered') {
        continue;
      }
      if (unit.reserveStatus != null) {
        continue;
      }
      seeds.push({
        ruleId: CNA_MODULE_RULE_IDS.placeInReserve,
        type: 'place-in-reserve',
        actor,
        payload: { unitId: unit.id },
      });
    }
    seeds.push({ ruleId: CNA_MODULE_RULE_IDS.passReserve, type: 'pass-reserve-designation', actor, payload: {} });
    return seeds;
  }

  /**
   * S1 18.13/18.14/18.23/18.24/18.26 (S1 PDF 28) Reserve Release Segment
   * seeds. In the FIRST Reserve Release Segment of the Movement/Combat Phase
   * (cycleIndex 0) every Reserve I unit of the acting side must either be
   * released (18.23) or flipped to Reserve II (18.13) — both seeds are
   * offered per unit and the pass action is withheld while any of the
   * actor's units remain Reserve I (18.13 "must"). Reserve II units cannot
   * be released in the first segment (18.24: subsequent segments only) and
   * stay in Reserve (18.14). In later segments (cycleIndex >= 1) Reserve II
   * units may be released (18.24); Reserve I units get no release seed
   * (18.23: first segment only). Release costs 0 CP (18.26).
   */
  private reserveReleaseSeeds(state: Readonly<CNAState>, actionable: ActionableNode): readonly ActionSeed[] {
    const actor = actionable.actor;
    if (actor === 'system') {
      throw new StateInvariantError('reserve release segment requires a player actor');
    }
    const firstSegment = isFirstReserveReleaseSegment(movementCombatCycleIndex(state.cursor));
    const seeds: ActionSeed[] = [];
    let reserveIRemains = false;
    for (const unit of Object.values(state.units)) {
      if (unit.side !== actor) {
        continue;
      }
      if (unit.status === 'destroyed' || unit.status === 'surrendered') {
        continue;
      }
      if (unit.reserveStatus === 'reserve-I') {
        if (firstSegment) {
          seeds.push({
            ruleId: CNA_MODULE_RULE_IDS.releaseReserveI,
            type: 'release-from-reserve',
            actor,
            payload: { unitId: unit.id },
          });
          seeds.push({
            ruleId: CNA_MODULE_RULE_IDS.flipToReserveII,
            type: 'flip-reserve-ii',
            actor,
            payload: { unitId: unit.id },
          });
          reserveIRemains = true;
        }
      } else if (unit.reserveStatus === 'reserve-II' && !firstSegment) {
        seeds.push({
          ruleId: CNA_MODULE_RULE_IDS.releaseReserveII,
          type: 'release-from-reserve',
          actor,
          payload: { unitId: unit.id },
        });
      }
    }
    if (!reserveIRemains) {
      seeds.push({ ruleId: CNA_MODULE_RULE_IDS.passReserve, type: 'pass-reserve-release', actor, payload: {} });
    }
    return seeds;
  }

  /**
   * S1 8.11/8.13/8.14/8.17/8.31 movement-segment actions: single-hex moves
   * with TEC cost payment, enemy-occupancy and ZOC restrictions, the 8.17
   * voluntary cap, and destination stacking checks (9.14/9.31), plus a pass
   * action (flow convention) ending the segment. 8.2/8.21/8.23
   * continual-movement eligibility filters which units may move at all:
   * unrestricted in the phasing player's first segment of the Movement and
   * Combat Phase, two-hex-filtered in later segments (continual-movement.ts);
   * the 18.25 exception lets a unit released from Reserve move in the
   * immediately subsequent segment. 18.0/18.22 Reserve moves are handled
   * in the reserve branch below: a Reserve I unit may move ONE hex
   * regardless of CP expenditure (bypassing the 8.23 eligibility filter),
   * a Reserve II unit never moves (reserve-status.ts). 8.24 adds a
   * preserved phase-start Contact break-off charge of 2 CP at cycleIndex 0,
   * counted once toward the 8.17 cap (movement-cycle.ts).
   * Unit-class terrain prohibitions (8.32/8.44/8.45) and ZOC thresholds
   * (10.15) fail loudly when their counter-characteristics data is missing.
   * S1 8.5 reaction (reaction-movement.ts): pending 8.51 triggers generate
   * react-unit seeds for the non-Phasing player, actor = other side.
   * Deferred (documented in docs/mechanics-progress.md): 8.6
   * breaking-off costs, 8.7 rail engine wiring (the 8.7 rules module lives
   * in rail-movement.ts and exposes moveUnitRail seeds; wiring them into
   * movementSeeds/applyMechanic is a follow-up issue), 9.33 road
   * space, 9.12 HQ stacking values, 10.21c, 10.3 holding off, 8.19 Marble
   * Arch, weather effects.
   * 8.9 trucks are wired separately: 8.18 excludes second/third-line
   * trucks from these seeds, and the Truck Convoy Movement Phase is served
   * by truckConvoySeeds (case 8.9, truck-movement.ts).
   */
  private movementSeeds(state: Readonly<CNAState>, actionable: ActionableNode): readonly ActionSeed[] {
    const actor = actionable.actor;
    if (actor === 'system') {
      throw new StateInvariantError('movement segment requires a player actor');
    }
    const map = requireMap(state, CNA_MODULE_RULE_IDS.moveUnit);
    const cycleIndex = movementCombatCycleIndex(state.cursor);
    const seeds: ActionSeed[] = [];
    for (const unit of Object.values(state.units)) {
      if (unit.side !== actor || unit.status !== 'active') {
        continue;
      }
      if (unit.attachedToUnitId !== null || unit.haltedByZocThisSegment) {
        continue;
      }
      // 8.18 (S1 PDF 14): Second and Third Line Trucks may NOT move
      // voluntarily in normal Movement Segments; they move in their own Truck
      // Convoy Movement Phase (truckConvoySeeds, case 8.9).
      if (unit.truckLine === 'second' || unit.truckLine === 'third') {
        continue;
      }
      if (unit.truckLine === undefined && unit.motorized && unit.combatUnit === false) {
        throw new MissingCanonicalDataError(
          'truck-line-classification',
          TRUCK_RULE_IDS.truckConvoyPhase,
          `motorized non-combat unit ${unit.id} has no truck-line classification (8.18); cannot tell whether it moves in the Movement Segment or the Truck Convoy Phase`,
        );
      }
      if (unit.capability.cohesionLevel <= DISABLED_COHESION_LEVEL) {
        continue;
      }
      // S1 18.22 (S1 PDF 28): Reserve status overrides normal movement
      // rules — a Reserve II unit may NEVER move in a Movement Segment;
      // a Reserve I unit may move exactly ONE hex regardless of CP
      // expenditure, even outside the 8.23 two-hex filter, and never into
      // an enemy-controlled hex (reserve-status.ts). No CP is charged
      // (18.26; "regardless of CP expenditure" read as a free move).
      if (unit.reserveStatus === 'reserve-II') {
        continue; // 18.22
      }
      if (unit.reserveStatus === 'reserve-I') {
        if (unit.hasMovedThisSegment !== true) {
          const reserveFromHexId = effectiveHexId(state, unit.id);
          if (reserveFromHexId !== null) {
            for (const dest of reserveIMoveDestinations(state, map, unit)) {
              seeds.push({
                ruleId: CNA_MODULE_RULE_IDS.moveReserveUnit,
                type: 'move-reserve-unit',
                actor,
                payload: { unitId: unit.id, fromHexId: reserveFromHexId, toHexId: dest.toHexId, direction: dest.direction },
              });
            }
          }
        }
        continue; // 18.0/18.22 reserve branch bypasses the 8.23 filter
      }
      if (!isEligibleForContinualMovement(state, map, unit, cycleIndex)) {
        continue;
      }
      const fromHexId = effectiveHexId(state, unit.id);
      if (fromHexId === null) {
        continue;
      }
      const fromHex = getHex(map, fromHexId);
      const breakOffCp = evaluateBreakOffForMove(state, unit, fromHexId, cycleIndex).cp;
      for (const direction of HEX_DIRECTIONS) {
        const toHexId = fromHex.neighbors[direction];
        if (toHexId === undefined) {
          continue;
        }
        const seed = this.tryMoveSeed(state, map, unit, fromHexId, toHexId, direction, actor, breakOffCp);
        if (seed !== null) {
          seeds.push(seed);
        }
      }
    }
    seeds.push(...this.reactionSeeds(state, map, actor));
    seeds.push({ ruleId: CNA_MODULE_RULE_IDS.passMovement, type: 'pass-movement', actor, payload: {} });
    return seeds;
  }

  /**
   * S1 8.5 reaction seeds (S1 PDF 15): for each pending 8.51 trigger (an
   * enemy combat unit moved adjacent to a non-Phasing combat unit this
   * Operations Stage), the non-Phasing player may move that unit one hex —
   * repeatable without limit (8.52), so there is no overall distance limit.
   * Eligibility (8.53 exceptions) is checked here and fails loudly where it
   * depends on untranscribed data: missing combat-unit classification
   * (8.51), missing truck-line classification (8.53a), the 8.53b Close
   * Assault announcement (not representable in state), and the 8.53c/8.54
   * pinning size classification. Destinations follow normal movement rules
   * except 8.55: a reacting unit may NEVER enter an enemy ZOC (raw control
   * check, no 10.26 negation — conservative project reading), and no
   * Breaking Contact/Engaged CPs are charged (8.52).
   */
  private reactionSeeds(state: Readonly<CNAState>, map: Readonly<CNAMapState>, phasingActor: Side): ActionSeed[] {
    const reaction = state.reaction;
    if (!reaction || reaction.pending.length === 0) {
      return [];
    }
    const nonPhasingSide = otherSide(phasingActor);
    const seeds: ActionSeed[] = [];
    for (const trigger of reaction.pending) {
      const unit = state.units[trigger.unitId];
      if (!unit || unit.side !== nonPhasingSide || unit.status !== 'active') {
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
      // 8.53a: non-motorized units may never React.
      if (!unit.motorized) {
        continue;
      }
      // 8.53a: truck convoys not stacked with a Friendly combat unit may
      // never React; the truck-line classification itself must be present.
      if (unit.truckLine === undefined) {
        throw new MissingCanonicalDataError(
          'truck-line-classification',
          REACTION_RULE_IDS.exceptions,
          `unit ${unit.id} truck-line classification is required to apply the 8.53a truck-convoy reaction exception`,
        );
      }
      if (unit.truckLine !== null) {
        const fromHexId = effectiveHexId(state, unit.id);
        if (fromHexId === null || !friendlyCombatUnitPresent(state, fromHexId, unit.side, unit.id)) {
          continue;
        }
      }
      // 8.53b: no reaction when the adjacent enemy's CPA is 6+ greater AND
      // the Phasing owner announces Close Assault; the announcement is not
      // representable in state, so the CPA half fails loudly.
      const enemy = state.units[trigger.enemyUnitId];
      if (enemy && enemy.capability.cpa >= unit.capability.cpa + 6) {
        throw new MissingCanonicalDataError(
          'close-assault-announcement',
          REACTION_RULE_IDS.exceptions,
          `enemy ${enemy.id} CPA ${enemy.capability.cpa} is >= 6 above unit ${unit.id} CPA ${unit.capability.cpa}: ` +
            '8.53b also depends on a Close Assault announcement, which is not representable; failing loudly',
        );
      }
      const fromHexId = effectiveHexId(state, unit.id);
      if (fromHexId === null) {
        continue;
      }
      // 8.53c: a unit already in an enemy ZOC may not React (pin); the 8.54
      // size limits on pinning need unit-size data. The trigger enemy is
      // excluded — "already" means before it moved adjacent.
      if (isHexControlledBy(state, fromHexId, phasingActor, trigger.enemyUnitId) &&
          !friendlyCombatUnitPresent(state, fromHexId, unit.side, unit.id)) {
        throw new MissingCanonicalDataError(
          'unit-size-classification',
          `${REACTION_RULE_IDS.exceptions}/${REACTION_RULE_IDS.pinningLimits}`,
          `unit ${unit.id} is already in an enemy ZOC at ${fromHexId}: 8.53c forbids reacting and the 8.54 pinning ` +
            'size limits (battalion cannot pin a division, company cannot pin a brigade+) require unit-size data that is not transcribed',
        );
      }
      // 8.53d: a unit in combat (Engaged marker) may not react. The "in
      // combat" half of 8.53d has no state representation yet (M4 combat);
      // the Engaged half is checked here.
      if ((unit.breakOffMarkers ?? []).some(marker => marker.status === 'engaged')) {
        continue;
      }
      if (unit.capability.cohesionLevel <= DISABLED_COHESION_LEVEL) {
        continue;
      }
      const fromHex = getHex(map, fromHexId);
      for (const direction of HEX_DIRECTIONS) {
        const toHexId = fromHex.neighbors[direction];
        if (toHexId === undefined) {
          continue;
        }
        const seed = this.tryReactionSeed(state, map, unit, trigger, fromHexId, toHexId, direction, nonPhasingSide);
        if (seed !== null) {
          seeds.push(seed);
        }
      }
    }
    return seeds;
  }

  /**
   * One reaction destination (8.5): like a normal 8.11 move (enemy
   * occupancy, TEC cost, 8.17 voluntary cap with no break-off CP per 8.52,
   * 9.14/9.31 stacking) except 8.55 — a reacting unit may never enter an enemy
   * ZOC, checked raw (no 10.26 negation; conservative project reading).
   */
  private tryReactionSeed(
    state: Readonly<CNAState>,
    map: Readonly<CNAMapState>,
    unit: Readonly<CNAUnitState>,
    trigger: Readonly<CNAReactionTrigger>,
    fromHexId: string,
    toHexId: string,
    direction: HexDirection,
    actor: Actor,
  ): ActionSeed | null {
    const toHex = getHex(map, toHexId);
    for (const other of Object.values(state.units)) {
      if (other.side === unit.side || other.status === 'destroyed' || other.status === 'surrendered') {
        continue;
      }
      if (effectiveHexId(state, other.id) === toHexId) {
        return null;
      }
    }
    if (unit.motorized && (toHex.baseTerrain === 'salt-marsh' || toHex.baseTerrain === 'desert')) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        'cna.8.44/8.45',
        `vehicle-class data is required to evaluate ${toHex.baseTerrain} entry prohibitions (8.32/8.44/8.45) for motorized unit ${unit.id}`,
      );
    }
    let cost: number;
    try {
      cost = evaluateHexEntryCp(map, fromHexId, direction, unit, unit.capability.cpa);
    } catch (error) {
      if (error instanceof ProhibitedTerrainError) {
        return null;
      }
      throw error;
    }
    // 8.55: never enter an enemy ZOC during reaction (raw, no 10.26 negation).
    if (isHexControlledBy(state, toHexId, otherSide(unit.side))) {
      return null;
    }
    // 8.17 voluntary cap; 8.52: no Breaking Contact/Engaged CPs on reaction.
    if (unit.capability.cpa <= 10 && unit.capability.expendedCp + cost > unit.capability.cpa * 1.5) {
      return null;
    }
    const limit = stackingLimitAt(toHex);
    if (stackingPointsAt(state, toHexId) + unit.stackingPoints > limit) {
      return null;
    }
    if (unit.stackingPoints === 0 && toHex.baseTerrain !== 'major-city') {
      const zeroSpCount = Object.values(state.units).filter(
        other => other.stackingPoints === 0 && other.attachedToUnitId === null &&
          other.status !== 'destroyed' && other.status !== 'surrendered' &&
          effectiveHexId(state, other.id) === toHexId,
      ).length;
      if (zeroSpCount + 1 > 5) {
        return null;
      }
    }
    return {
      ruleId: CNA_MODULE_RULE_IDS.reactUnit,
      type: 'react-unit',
      actor,
      payload: { unitId: unit.id, fromHexId, toHexId, direction },
    };
  }

  private tryMoveSeed(
    state: Readonly<CNAState>,
    map: Readonly<CNAMapState>,
    unit: Readonly<CNAUnitState>,
    fromHexId: string,
    toHexId: string,
    direction: HexDirection,
    actor: Actor,
    breakOffCp: number,
  ): ActionSeed | null {
    const toHex = getHex(map, toHexId);
    for (const other of Object.values(state.units)) {
      if (other.side === unit.side || other.status === 'destroyed' || other.status === 'surrendered') {
        continue;
      }
      if (effectiveHexId(state, other.id) === toHexId) {
        return null;
      }
    }
    if (unit.motorized && (toHex.baseTerrain === 'salt-marsh' || toHex.baseTerrain === 'desert')) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        'cna.8.44/8.45',
        `vehicle-class data is required to evaluate ${toHex.baseTerrain} entry prohibitions (8.32/8.44/8.45) for motorized unit ${unit.id}`,
      );
    }
    let cost: number;
    try {
      cost = evaluateHexEntryCp(map, fromHexId, direction, unit, unit.capability.cpa);
    } catch (error) {
      if (error instanceof ProhibitedTerrainError) {
        return null;
      }
      throw error;
    }
    const enemySide = otherSide(unit.side);
    const fromControlled = isHexControlledBy(state, fromHexId, enemySide) &&
      !friendlyCombatUnitPresent(state, fromHexId, unit.side, unit.id);
    // S1 18.23(1)/18.24(1) (S1 PDF 28): a unit released from Reserve in
    // this Operations Stage may not voluntarily exceed its CPA (Reserve I)
    // or one-half CPA rounded down (Reserve II) that stage — this cap
    // replaces the 8.17 1.5x cap for such units (reserve-status.ts).
    const reserveCap = reserveVoluntaryCpCap(unit);
    if (reserveCap !== null) {
      if (unit.capability.expendedCp + cost + breakOffCp > reserveCap) {
        return null; // 18.23(1) / 18.24(1)
      }
    } else if (unit.capability.cpa <= 10 && unit.capability.expendedCp + cost + breakOffCp > unit.capability.cpa * 1.5) {
      return null;
    }
    const toControlledRaw = isHexControlledBy(state, toHexId, enemySide);
    const toControlled = toControlledRaw && !friendlyCombatUnitPresent(state, toHexId, unit.side);
    if (fromControlled && toControlled) {
      return null;
    }
    if (toControlled && unit.combatUnit === false) {
      const friendlyPresent = Object.values(state.units).some(
        other => other.side === unit.side && other.status !== 'destroyed' && other.status !== 'surrendered' &&
          effectiveHexId(state, other.id) === toHexId,
      );
      if (!friendlyPresent) {
        return null;
      }
    }
    const limit = stackingLimitAt(toHex);
    if (stackingPointsAt(state, toHexId) + unit.stackingPoints > limit) {
      return null;
    }
    if (unit.stackingPoints === 0 && toHex.baseTerrain !== 'major-city') {
      const zeroSpCount = Object.values(state.units).filter(
        other => other.stackingPoints === 0 && other.attachedToUnitId === null &&
          other.status !== 'destroyed' && other.status !== 'surrendered' &&
          effectiveHexId(state, other.id) === toHexId,
      ).length;
      if (zeroSpCount + 1 > 5) {
        return null;
      }
    }
    return {
      ruleId: CNA_MODULE_RULE_IDS.moveUnit,
      type: 'move-unit',
      actor,
      payload: { unitId: unit.id, fromHexId, toHexId, direction },
    };
  }

  /**
   * S1 13.0-13.28 Retreat Before Assault step seeds (S1 PDF 21): after all
   * Barrages, each eligible non-Phasing unit of the acting side (13.0/13.1:
   * active, unattached, not Pinned [barrage marker — see
   * retreat-before-assault.ts header], cohesion level above -26, not already
   * ceased in an enemy ZOC this step per 13.26) may retreat one hex per
   * action, any order, repeatable, plus a voluntary pass (13.27) ending the
   * step. Movement consumes CPs (13.21); units beginning the step in an enemy
   * ZOC pay the 8.6 break-off cost (13.22); units beginning adjacent to an
   * enemy combat unit may expend unlimited CPs (13.23), all others are capped
   * at 4 CPs or one hex, whichever is greater (13.24); retreat must cease when
   * entering an enemy ZOC and may never go ZOC-to-ZOC (13.26). The 8.17
   * 1.5x-CPA voluntary cap is a Movement Segment rule and is not applied in
   * this step (13.24 supplies the cap here). Deferred: 13.28 combat effects
   * on units retreating into attacked/occupied hexes, fuel (13.21) and
   * Breakdown (13.21) costs for vehicles, and blowing supply dumps (13.25).
   */
  private retreatSeeds(state: Readonly<CNAState>, actionable: ActionableNode): readonly ActionSeed[] {
    const actor = actionable.actor;
    if (actor === 'system') {
      throw new StateInvariantError('retreat before assault step requires a player actor');
    }
    const map = requireMap(state, CNA_MODULE_RULE_IDS.retreatUnit);
    const positioned = ensureRetreatBeforeAssaultState(state, actor, map);
    const retreat = positioned.retreatBeforeAssault as CNARetreatBeforeAssaultState;
    const cycleIndex = movementCombatCycleIndex(state.cursor);
    const seeds: ActionSeed[] = [];
    for (const unit of Object.values(positioned.units)) {
      if (!isEligibleForRetreat(positioned, unit, actor, retreat)) {
        continue;
      }
      const fromHexId = effectiveHexId(positioned, unit.id) as string;
      const fromHex = getHex(map, fromHexId);
      // 13.22/8.6: a unit beginning the move in an enemy ZOC pays the
      // break-off cost on top of the movement cost.
      const breakOffCp = evaluateBreakOffForMove(positioned, unit, fromHexId, cycleIndex).cp;
      for (const direction of HEX_DIRECTIONS) {
        const toHexId = fromHex.neighbors[direction];
        if (toHexId === undefined) {
          continue;
        }
        const seed = this.tryRetreatSeed(positioned, map, unit, fromHexId, toHexId, direction, actor, breakOffCp, retreat);
        if (seed !== null) {
          seeds.push(seed);
        }
      }
    }
    seeds.push({ ruleId: CNA_MODULE_RULE_IDS.passRetreat, type: 'pass-retreat', actor, payload: {} });
    return seeds;
  }

  /**
   * One Retreat Before Assault destination (13.2). Like a normal movement
   * destination — enemy-occupied hexes are excluded, prohibited terrain
   * yields no seed, stacking limits (9.14/9.31) apply — except: no 8.17
   * 1.5x-CPA cap (13.24 supplies the retreat cap instead), no 10.29-style
   * non-combat-unit ZOC-entry restriction, ZOC-to-ZOC retreat is banned
   * (13.26), and the 13.23/13.24 CP/hex cap is enforced against the step's
   * accumulated counters.
   */
  private tryRetreatSeed(
    state: Readonly<CNAState>,
    map: Readonly<CNAMapState>,
    unit: Readonly<CNAUnitState>,
    fromHexId: string,
    toHexId: string,
    direction: HexDirection,
    actor: Actor,
    breakOffCp: number,
    retreat: Readonly<CNARetreatBeforeAssaultState>,
  ): ActionSeed | null {
    const toHex = getHex(map, toHexId);
    for (const other of Object.values(state.units)) {
      if (other.side === unit.side || other.status === 'destroyed' || other.status === 'surrendered') {
        continue;
      }
      if (effectiveHexId(state, other.id) === toHexId) {
        return null;
      }
    }
    if (unit.motorized && (toHex.baseTerrain === 'salt-marsh' || toHex.baseTerrain === 'desert')) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        'cna.8.44/8.45',
        `vehicle-class data is required to evaluate ${toHex.baseTerrain} entry prohibitions (8.32/8.44/8.45) for motorized unit ${unit.id}`,
      );
    }
    let cost: number;
    try {
      cost = evaluateHexEntryCp(map, fromHexId, direction, unit, unit.capability.cpa);
    } catch (error) {
      if (error instanceof ProhibitedTerrainError) {
        return null;
      }
      throw error;
    }
    const enemySide = otherSide(unit.side);
    const fromControlled = isHexControlledBy(state, fromHexId, enemySide) &&
      !friendlyCombatUnitPresent(state, fromHexId, unit.side, unit.id);
    const toControlledRaw = isHexControlledBy(state, toHexId, enemySide);
    const toControlled = toControlledRaw && !friendlyCombatUnitPresent(state, toHexId, unit.side);
    // 13.26: no retreat from one enemy ZOC into another.
    if (fromControlled && toControlled) {
      return null;
    }
    // 13.23/13.24: CP/hex cap for units not beginning the step adjacent to an
    // enemy combat unit (break-off CPs of 13.22 are charged on top and do not
    // count toward this cap).
    const newCp = (retreat.cpExpendedByUnitId[unit.id] ?? 0) + cost;
    const newHexes = (retreat.hexesMovedByUnitId[unit.id] ?? 0) + 1;
    if (!retreatMoveWithinCap(retreat, unit.id, newCp, newHexes)) {
      return null;
    }
    const limit = stackingLimitAt(toHex);
    if (stackingPointsAt(state, toHexId) + unit.stackingPoints > limit) {
      return null;
    }
    if (unit.stackingPoints === 0 && toHex.baseTerrain !== 'major-city') {
      const zeroSpCount = Object.values(state.units).filter(
        other => other.stackingPoints === 0 && other.attachedToUnitId === null &&
          other.status !== 'destroyed' && other.status !== 'surrendered' &&
          effectiveHexId(state, other.id) === toHexId,
      ).length;
      if (zeroSpCount + 1 > 5) {
        return null;
      }
    }
    return {
      ruleId: CNA_MODULE_RULE_IDS.retreatUnit,
      type: 'retreat-unit',
      actor,
      payload: { unitId: unit.id, fromHexId, toHexId, direction },
    };
  }

  private mechanicMoveUnit(state: Readonly<CNAState>, seed: ActionSeed, context: RulesContext): MechanicResult {
    const unitId = seed.payload.unitId;
    const toHexId = seed.payload.toHexId;
    if (typeof unitId !== 'string' || typeof toHexId !== 'string') {
      throw new StateInvariantError('move-unit requires string unitId and toHexId');
    }
    const unit = state.units[unitId];
    if (!unit) {
      throw new StateInvariantError(`move-unit references unknown unit ${unitId}`);
    }
    const map = requireMap(state, CNA_MODULE_RULE_IDS.moveUnit);
    const fromHexId = effectiveHexId(state, unitId);
    if (fromHexId === null) {
      throw new StateInvariantError(`move-unit unit ${unitId} is not on the map`);
    }
    const direction = directionBetween(map, fromHexId, toHexId);
    if (direction === null) {
      throw new StateInvariantError(`move-unit ${fromHexId} -> ${toHexId} is not adjacent`);
    }
    const cost = evaluateHexEntryCp(map, fromHexId, direction, unit, unit.capability.cpa);
    const cycleIndex = movementCombatCycleIndex(state.cursor);
    const evaluation = evaluateBreakOffForMove(state, unit, fromHexId, cycleIndex);
    const breakOffCp = evaluation.cp;
    const expenditure = expendCapabilityPoints(unit.capability, cost + breakOffCp);
    const enemySide = otherSide(unit.side);
    const halted = isHexControlledBy(state, toHexId, enemySide) &&
      !friendlyCombatUnitPresent(state, toHexId, unit.side);
    let paidState = evaluation.state;
    if (evaluation.phaseStartCp > 0) {
      paidState = {
        ...paidState,
        movementCycle: markPhaseStartContactPaid(
          paidState.movementCycle ?? { phaseStartContact: null },
          unitId,
        ),
      };
    }
    const segmentTransition = evaluation.segmentCp > 0
      ? markSegmentBreakOffPaid(paidState, unitId, fromHexId)
      : { state: paidState, cleared: [] };
    paidState = segmentTransition.state;
    const paidUnit = paidState.units[unitId] as CNAUnitState;
    const units = {
      ...paidState.units,
      [unitId]: {
        ...paidUnit,
        capability: expenditure.state,
        hexId: toHexId,
        haltedByZocThisSegment: halted,
        hasMovedThisSegment: true,
      },
    };
    context.emit(CNA_MODULE_RULE_IDS.movementCost, 'movement.moved', {
      unitId,
      fromHexId,
      toHexId,
      cp: cost,
      breakOffCp,
      phaseStartCp: evaluation.phaseStartCp,
      segmentCp: evaluation.segmentCp,
      breakOffStatus: evaluation.status,
      disorganizationPointsEarned: expenditure.disorganizationPointsEarned,
      haltedByZoc: halted,
    });
    if (breakOffCp > 0) {
      const usePhaseStartRule = evaluation.phaseStartCp > 0 && evaluation.phaseStartCp >= evaluation.segmentCp;
      const ruleId = usePhaseStartRule
        ? MOVEMENT_CYCLE_RULE_IDS.breakContactAtPhaseStart
        : evaluation.status === 'engaged' ? BREAKING_OFF_RULE_IDS.engaged : BREAKING_OFF_RULE_IDS.contact;
      context.emit(ruleId, usePhaseStartRule ? 'movement.break-contact' : 'movement.break-off', {
        unitId,
        fromHexId,
        cp: breakOffCp,
        phaseStartCp: evaluation.phaseStartCp,
        segmentCp: evaluation.segmentCp,
        status: evaluation.status,
      });
    }
    for (const clearance of segmentTransition.cleared) {
      context.emit(BREAKING_OFF_RULE_IDS.cleared, 'movement.break-off-cleared', {
        unitId,
        ...clearance,
      });
    }
    // 8.51: an enemy combat unit moving adjacent to a non-Phasing combat unit
    // records a reaction trigger for the non-Phasing player.
    const triggers = reactionTriggersForMove(state, map, unit, fromHexId, toHexId);
    return {
      updates: {
        units,
        ...(paidState.movementCycle !== undefined ? { movementCycle: paidState.movementCycle } : {}),
        ...(paidState.breakingOff !== undefined ? { breakingOff: paidState.breakingOff } : {}),
        ...(triggers.length > 0 ? { reaction: mergeReactionTriggers(state.reaction, triggers) } : {}),
      },
      completeNode: false,
    };
  }

  /**
   * S1 8.5 reaction (S1 PDF 15): the non-Phasing player moves a triggered unit
   * one hex to get out of the way. Only CPs for the move itself are expended —
   * never Breaking Contact/Engaged CPs (8.52) — and the trigger is NOT
   * consumed (8.52 unlimited repeats within the Operations Stage). No
   * halted/hasMovedThisSegment flags: those belong to the phasing player's own
   * segment (8.14/8.23) and do not apply to reaction.
   */
  private mechanicReactUnit(state: Readonly<CNAState>, seed: ActionSeed, context: RulesContext): MechanicResult {
    const unitId = seed.payload.unitId;
    const toHexId = seed.payload.toHexId;
    if (typeof unitId !== 'string' || typeof toHexId !== 'string') {
      throw new StateInvariantError('react-unit requires string unitId and toHexId');
    }
    const unit = state.units[unitId];
    if (!unit) {
      throw new StateInvariantError(`react-unit references unknown unit ${unitId}`);
    }
    if (state.activePlayer === 'system') {
      throw new StateInvariantError('react-unit requires a phasing player (non-system activePlayer)');
    }
    const nonPhasingSide = otherSide(state.activePlayer);
    if (unit.side !== nonPhasingSide) {
      throw new StateInvariantError(`react-unit unit ${unitId} is not the non-Phasing side (${nonPhasingSide})`);
    }
    if (unit.status !== 'active') {
      throw new StateInvariantError(`react-unit unit ${unitId} is not active`);
    }
    const map = requireMap(state, CNA_MODULE_RULE_IDS.reactUnit);
    const fromHexId = effectiveHexId(state, unitId);
    if (fromHexId === null) {
      throw new StateInvariantError(`react-unit unit ${unitId} is not on the map`);
    }
    const direction = directionBetween(map, fromHexId, toHexId);
    if (direction === null) {
      throw new StateInvariantError(`react-unit ${fromHexId} -> ${toHexId} is not adjacent`);
    }
    const trigger = state.reaction?.pending.find(entry => entry.unitId === unitId);
    if (!trigger) {
      throw new StateInvariantError(`react-unit unit ${unitId} has no pending 8.51 reaction trigger`);
    }
    // Re-validate 8.51/8.53 eligibility (defense in depth; seeds were
    // generated by the same checks in reactionSeeds).
    if (unit.combatUnit === null) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        REACTION_RULE_IDS.definition,
        `unit ${unitId} combat-unit classification is required: 8.51 reaction is movement by a Friendly non-Phasing combat unit`,
      );
    }
    if (!unit.combatUnit || !unit.motorized) {
      throw new StateInvariantError(`react-unit unit ${unitId} is not a motorized combat unit (8.51/8.53a)`);
    }
    if (unit.truckLine === undefined) {
      throw new MissingCanonicalDataError(
        'truck-line-classification',
        REACTION_RULE_IDS.exceptions,
        `unit ${unitId} truck-line classification is required to apply the 8.53a truck-convoy reaction exception`,
      );
    }
    if (unit.truckLine !== null && !friendlyCombatUnitPresent(state, fromHexId, unit.side, unit.id)) {
      throw new StateInvariantError(`react-unit truck convoy ${unitId} is not stacked with a Friendly combat unit (8.53a)`);
    }
    const enemy = state.units[trigger.enemyUnitId];
    if (!enemy) {
      throw new StateInvariantError(`react-unit trigger enemy ${trigger.enemyUnitId} is unknown`);
    }
    if (enemy.capability.cpa >= unit.capability.cpa + 6) {
      throw new MissingCanonicalDataError(
        'close-assault-announcement',
        REACTION_RULE_IDS.exceptions,
        `enemy ${enemy.id} CPA ${enemy.capability.cpa} is >= 6 above unit ${unitId} CPA ${unit.capability.cpa}: ` +
          '8.53b also depends on a Close Assault announcement, which is not representable; failing loudly',
      );
    }
    if (isHexControlledBy(state, fromHexId, otherSide(unit.side), trigger.enemyUnitId) &&
        !friendlyCombatUnitPresent(state, fromHexId, unit.side, unit.id)) {
      throw new MissingCanonicalDataError(
        'unit-size-classification',
        `${REACTION_RULE_IDS.exceptions}/${REACTION_RULE_IDS.pinningLimits}`,
        `unit ${unitId} is already in an enemy ZOC at ${fromHexId}: 8.53c forbids reacting and the 8.54 pinning size limits require untranscribed unit-size data`,
      );
    }
    if ((unit.breakOffMarkers ?? []).some(marker => marker.status === 'engaged')) {
      throw new StateInvariantError(`react-unit unit ${unitId} is Engaged and may not react (8.53d)`);
    }
    if (unit.capability.cohesionLevel <= DISABLED_COHESION_LEVEL) {
      throw new StateInvariantError(`react-unit unit ${unitId} is cohesion-disabled`);
    }
    // Destination re-validation (mirrors tryReactionSeed).
    for (const other of Object.values(state.units)) {
      if (other.side === unit.side || other.status === 'destroyed' || other.status === 'surrendered') {
        continue;
      }
      if (effectiveHexId(state, other.id) === toHexId) {
        throw new StateInvariantError(`react-unit destination ${toHexId} is enemy-occupied`);
      }
    }
    let cost: number;
    try {
      cost = evaluateHexEntryCp(map, fromHexId, direction, unit, unit.capability.cpa);
    } catch (error) {
      if (error instanceof ProhibitedTerrainError) {
        throw new StateInvariantError(`react-unit destination ${toHexId} is prohibited terrain for unit ${unitId}`);
      }
      throw error;
    }
    if (isHexControlledBy(state, toHexId, otherSide(unit.side))) {
      throw new StateInvariantError(`react-unit may never enter an enemy ZOC (8.55): ${toHexId}`);
    }
    if (unit.capability.cpa <= 10 && unit.capability.expendedCp + cost > unit.capability.cpa * 1.5) {
      throw new StateInvariantError(`react-unit ${unitId} exceeds the 8.17 voluntary movement cap`);
    }
    const toHex = getHex(map, toHexId);
    const limit = stackingLimitAt(toHex);
    if (stackingPointsAt(state, toHexId) + unit.stackingPoints > limit) {
      throw new StateInvariantError(`react-unit destination ${toHexId} exceeds the stacking limit (9.14/9.31)`);
    }
    // 8.52: expend CPs for the move only — no Breaking Contact/Engaged CPs.
    const expenditure = expendCapabilityPoints(unit.capability, cost);
    const units = {
      ...state.units,
      [unitId]: { ...unit, capability: expenditure.state, hexId: toHexId },
    };
    context.emit(REACTION_RULE_IDS.reaction, 'movement.reacted', {
      unitId,
      fromHexId,
      toHexId,
      cp: cost,
      enemyUnitId: trigger.enemyUnitId,
      disorganizationPointsEarned: expenditure.disorganizationPointsEarned,
    });
    return {
      updates: { units },
      completeNode: false,
    };
  }

  /**
   * S1 13.0-13.28 Retreat Before Assault (S1 PDF 21): the non-Phasing side
   * voluntarily retreats one eligible unit one hex. CPs for the move are
   * expended (13.21) plus the 8.6 break-off cost when beginning in an enemy
   * ZOC (13.22); the 13.23/13.24 cap (unlimited when beginning adjacent to an
   * enemy combat unit, else 4 CPs or one hex, whichever is greater) and the
   * 13.26 ZOC rules are re-validated. Entering an enemy ZOC ceases the
   * retreat for that unit this step (13.26) — recorded in
   * haltedByZocThisStep. No haltedByZocThisSegment/hasMovedThisSegment flags:
   * those belong to the Movement Segment (8.14/8.23). Deferred: 13.28 combat
   * effects, vehicle fuel/Breakdown (13.21), blowing supply dumps (13.25).
   */
  private mechanicRetreatUnit(state: Readonly<CNAState>, seed: ActionSeed, context: RulesContext): MechanicResult {
    const unitId = seed.payload.unitId;
    const toHexId = seed.payload.toHexId;
    if (typeof unitId !== 'string' || typeof toHexId !== 'string') {
      throw new StateInvariantError('retreat-unit requires string unitId and toHexId');
    }
    const unit = state.units[unitId];
    if (!unit) {
      throw new StateInvariantError(`retreat-unit references unknown unit ${unitId}`);
    }
    if (state.activePlayer === 'system') {
      throw new StateInvariantError('retreat-unit requires a non-system activePlayer (the retreating side)');
    }
    if (unit.side !== state.activePlayer) {
      throw new StateInvariantError(`retreat-unit unit ${unitId} is not of the active retreating side ${state.activePlayer}`);
    }
    if (unit.status !== 'active') {
      throw new StateInvariantError(`retreat-unit unit ${unitId} is not active`);
    }
    const map = requireMap(state, CNA_MODULE_RULE_IDS.retreatUnit);
    const positioned = ensureRetreatBeforeAssaultState(state, state.activePlayer, map);
    const retreat = positioned.retreatBeforeAssault as CNARetreatBeforeAssaultState;
    // Re-validate 13.0/13.1/13.26 eligibility (defense in depth; seeds were
    // generated by the same checks in retreatSeeds).
    if (!isEligibleForRetreat(positioned, unit, state.activePlayer, retreat)) {
      throw new StateInvariantError(`retreat-unit unit ${unitId} is not eligible to retreat (13.0/13.1/13.26)`);
    }
    const fromHexId = effectiveHexId(positioned, unitId);
    if (fromHexId === null) {
      throw new StateInvariantError(`retreat-unit unit ${unitId} is not on the map`);
    }
    const direction = directionBetween(map, fromHexId, toHexId);
    if (direction === null) {
      throw new StateInvariantError(`retreat-unit ${fromHexId} -> ${toHexId} is not adjacent`);
    }
    const toHex = getHex(map, toHexId);
    // Destination re-validation (mirrors tryRetreatSeed).
    for (const other of Object.values(positioned.units)) {
      if (other.side === unit.side || other.status === 'destroyed' || other.status === 'surrendered') {
        continue;
      }
      if (effectiveHexId(positioned, other.id) === toHexId) {
        throw new StateInvariantError(`retreat-unit destination ${toHexId} is enemy-occupied`);
      }
    }
    if (unit.motorized && (toHex.baseTerrain === 'salt-marsh' || toHex.baseTerrain === 'desert')) {
      throw new MissingCanonicalDataError(
        'counter-characteristics',
        'cna.8.44/8.45',
        `vehicle-class data is required to evaluate ${toHex.baseTerrain} entry prohibitions (8.32/8.44/8.45) for motorized unit ${unit.id}`,
      );
    }
    let cost: number;
    try {
      cost = evaluateHexEntryCp(map, fromHexId, direction, unit, unit.capability.cpa);
    } catch (error) {
      if (error instanceof ProhibitedTerrainError) {
        throw new StateInvariantError(`retreat-unit destination ${toHexId} is prohibited terrain for unit ${unitId}`);
      }
      throw error;
    }
    const enemySide = otherSide(unit.side);
    const fromControlled = isHexControlledBy(positioned, fromHexId, enemySide) &&
      !friendlyCombatUnitPresent(positioned, fromHexId, unit.side, unit.id);
    const toControlledRaw = isHexControlledBy(positioned, toHexId, enemySide);
    const toControlled = toControlledRaw && !friendlyCombatUnitPresent(positioned, toHexId, unit.side);
    if (fromControlled && toControlled) {
      throw new StateInvariantError(`retreat-unit may not retreat from one enemy ZOC into another (13.26): ${fromHexId} -> ${toHexId}`);
    }
    const newCp = (retreat.cpExpendedByUnitId[unitId] ?? 0) + cost;
    const newHexes = (retreat.hexesMovedByUnitId[unitId] ?? 0) + 1;
    if (!retreatMoveWithinCap(retreat, unitId, newCp, newHexes)) {
      throw new StateInvariantError(
        `retreat-unit ${unitId} exceeds the 13.24 cap (more than ${4} CPs and more than one hex while not beginning the step adjacent to an enemy combat unit)`,
      );
    }
    const limit = stackingLimitAt(toHex);
    if (stackingPointsAt(positioned, toHexId) + unit.stackingPoints > limit) {
      throw new StateInvariantError(`retreat-unit destination ${toHexId} exceeds the stacking limit (9.14/9.31)`);
    }
    if (unit.stackingPoints === 0 && toHex.baseTerrain !== 'major-city') {
      const zeroSpCount = Object.values(positioned.units).filter(
        other => other.stackingPoints === 0 && other.attachedToUnitId === null &&
          other.status !== 'destroyed' && other.status !== 'surrendered' &&
          effectiveHexId(positioned, other.id) === toHexId,
      ).length;
      if (zeroSpCount + 1 > 5) {
        throw new StateInvariantError(`retreat-unit destination ${toHexId} exceeds the 0-SP unit limit (9.31)`);
      }
    }
    // 13.22/8.6: retreating out of an enemy ZOC pays the break-off cost.
    const cycleIndex = movementCombatCycleIndex(state.cursor);
    const evaluation = evaluateBreakOffForMove(positioned, unit, fromHexId, cycleIndex);
    const breakOffCp = evaluation.cp;
    const expenditure = expendCapabilityPoints(unit.capability, cost + breakOffCp);
    let paidState = evaluation.state;
    if (evaluation.phaseStartCp > 0) {
      paidState = {
        ...paidState,
        movementCycle: markPhaseStartContactPaid(
          paidState.movementCycle ?? { phaseStartContact: null },
          unitId,
        ),
      };
    }
    const segmentTransition = evaluation.segmentCp > 0
      ? markSegmentBreakOffPaid(paidState, unitId, fromHexId)
      : { state: paidState, cleared: [] };
    paidState = segmentTransition.state;
    const paidUnit = paidState.units[unitId] as CNAUnitState;
    const units = {
      ...paidState.units,
      [unitId]: {
        ...paidUnit,
        capability: expenditure.state,
        hexId: toHexId,
      },
    };
    // 13.26: entering an enemy ZOC ceases the retreat for this unit this step.
    const retreatBeforeAssault: CNARetreatBeforeAssaultState = {
      ...retreat,
      cpExpendedByUnitId: { ...retreat.cpExpendedByUnitId, [unitId]: newCp },
      hexesMovedByUnitId: { ...retreat.hexesMovedByUnitId, [unitId]: newHexes },
      haltedByZocThisStep: toControlled && !retreat.haltedByZocThisStep.includes(unitId)
        ? [...retreat.haltedByZocThisStep, unitId]
        : retreat.haltedByZocThisStep,
    };
    context.emit(CNA_MODULE_RULE_IDS.retreatUnit, 'combat.retreated', {
      unitId,
      fromHexId,
      toHexId,
      cp: cost,
      breakOffCp,
      phaseStartCp: evaluation.phaseStartCp,
      segmentCp: evaluation.segmentCp,
      breakOffStatus: evaluation.status,
      disorganizationPointsEarned: expenditure.disorganizationPointsEarned,
      ceasedInEnemyZoc: toControlled,
    });
    if (breakOffCp > 0) {
      const usePhaseStartRule = evaluation.phaseStartCp > 0 && evaluation.phaseStartCp >= evaluation.segmentCp;
      const ruleId = usePhaseStartRule
        ? MOVEMENT_CYCLE_RULE_IDS.breakContactAtPhaseStart
        : evaluation.status === 'engaged' ? BREAKING_OFF_RULE_IDS.engaged : BREAKING_OFF_RULE_IDS.contact;
      context.emit(ruleId, usePhaseStartRule ? 'combat.retreat-break-contact' : 'combat.retreat-break-off', {
        unitId,
        fromHexId,
        cp: breakOffCp,
        phaseStartCp: evaluation.phaseStartCp,
        segmentCp: evaluation.segmentCp,
        status: evaluation.status,
      });
    }
    for (const clearance of segmentTransition.cleared) {
      context.emit(BREAKING_OFF_RULE_IDS.cleared, 'combat.retreat-break-off-cleared', {
        unitId,
        ...clearance,
      });
    }
    return {
      updates: {
        units,
        retreatBeforeAssault,
        ...(paidState.movementCycle !== undefined ? { movementCycle: paidState.movementCycle } : {}),
        ...(paidState.breakingOff !== undefined ? { breakingOff: paidState.breakingOff } : {}),
      },
      completeNode: false,
    };
  }

  /**
   * S1 19.41/19.43/19.44 reorganization-segment actions plus 19.21 assignment
   * of independent units to Parent Formations (rule id cna.19.21; see
   * formation-assignment.ts). Assign-unit seeds are generated for every
   * eligible pair and expend 0 CP (chart 6.3 prints no assignment row,
   * S1 PDF 96). Attach-unassigned (19.42) is deliberately NOT generated:
   * its limit checks require the Maximum Attachment Chart (19.5), which is
   * not yet transcribed (see ATTACH_UNASSIGNED_RULE.blockedOn). The pass
   * action is a flow convention (project decision, not rule data) ending
   * the any-order segment.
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
          truckAttachmentBreakOffCp(state, unit, parent);
          seeds.push({
            ruleId: CNA_MODULE_RULE_IDS.attachAssigned,
            type: 'attach-assigned',
            actor,
            payload: { unitId: unit.id, parentUnitId: parent.id },
          });
        }
      }
      if (unit.attachedToUnitId !== null) {
        const parent = state.units[unit.attachedToUnitId];
        if (parent) {
          truckDetachmentBreakOff(state, unit, parent);
        }
        seeds.push({
          ruleId: CNA_MODULE_RULE_IDS.detachUnit,
          type: 'detach-unit',
          actor,
          payload: { unitId: unit.id },
        });
      }
    }
    for (const pair of assignableFormationPairs(state, actor)) {
      seeds.push({
        ruleId: CNA_MODULE_RULE_IDS.assignUnit,
        type: 'assign-unit',
        actor,
        payload: { unitId: pair.unitId, parentUnitId: pair.parentUnitId },
      });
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
      case CNA_MODULE_RULE_IDS.assignUnit:
        return this.mechanicAssignUnit(state, seed, context);
      case CNA_MODULE_RULE_IDS.passReorganization:
        return { updates: {} };
      case CNA_MODULE_RULE_IDS.moveUnit:
        return this.mechanicMoveUnit(state, seed, context);
      case CNA_MODULE_RULE_IDS.reactUnit:
        return this.mechanicReactUnit(state, seed, context);
      case CNA_MODULE_RULE_IDS.passMovement:
        return { updates: {} };
      case CNA_MODULE_RULE_IDS.retreatUnit:
        return this.mechanicRetreatUnit(state, seed, context);
      case CNA_MODULE_RULE_IDS.passRetreat:
        return { updates: {} };
      case CNA_MODULE_RULE_IDS.moveTruckConvoy:
        return this.mechanicMoveTruckConvoy(state, seed, context);
      case CNA_MODULE_RULE_IDS.passTruckConvoy:
        return { updates: {} };
      case CNA_MODULE_RULE_IDS.placeInReserve:
        return this.mechanicPlaceInReserve(state, seed, actionable, context);
      case CNA_MODULE_RULE_IDS.flipToReserveII:
        return this.mechanicFlipToReserveII(state, seed, actionable, context);
      case CNA_MODULE_RULE_IDS.releaseReserveI:
      case CNA_MODULE_RULE_IDS.releaseReserveII:
        return this.mechanicReleaseFromReserve(state, seed, actionable, context);
      case CNA_MODULE_RULE_IDS.moveReserveUnit:
        return this.mechanicMoveReserveUnit(state, seed, context);
      case CNA_MODULE_RULE_IDS.passReserve:
        return { updates: {} };
      default:
        throw new StateInvariantError(`no mechanic registered for rule ${seed.ruleId} at node '${actionable.node.id}'`);
    }
  }

  /**
   * S1 18.11/18.12/18.15/18.26 (S1 PDF 28; phase 33.0 IV.G S1 PDF 51 /
   * 48.0 V.G S1 PDF 66): place the Reserve I marker on one of the Phasing
   * player's own units during the Reserve Designation Phase. Only the
   * Phasing player's units qualify (18.11), designation happens only at this
   * node (18.15), and it costs 0 CP (18.26). completeNode false so the
   * player may designate several units before passing.
   */
  private mechanicPlaceInReserve(
    state: Readonly<CNAState>,
    seed: ActionSeed,
    actionable: ActionableNode,
    context: RulesContext,
  ): MechanicResult {
    if (actionable.node.id !== 'reserve-designation') {
      throw new IllegalActionError(`place-in-reserve is only legal in the Reserve Designation Phase (18.15), not at node '${actionable.node.id}'`);
    }
    const payload = seed.payload as { unitId: string };
    if (typeof payload.unitId !== 'string' || payload.unitId.length === 0) {
      throw new IllegalActionError('place-in-reserve payload requires a non-empty unitId string');
    }
    const unit = state.units[payload.unitId];
    if (unit === undefined) {
      throw new IllegalActionError(`place-in-reserve: unit '${payload.unitId}' does not exist`);
    }
    if (unit.side !== seed.actor) {
      throw new IllegalActionError(`18.11: only the Phasing player's own units may be placed in Reserve; unit '${unit.id}' belongs to '${unit.side}'`);
    }
    if (unit.status === 'destroyed' || unit.status === 'surrendered') {
      throw new IllegalActionError(`unit '${unit.id}' is ${unit.status} and cannot be placed in Reserve`);
    }
    if (unit.reserveStatus != null) {
      throw new IllegalActionError(`unit '${unit.id}' is already in Reserve (${unit.reserveStatus})`);
    }
    const updates: Partial<CNAState> = {
      units: {
        ...state.units,
        [unit.id]: { ...unit, reserveStatus: 'reserve-I' as const },
      },
    };
    context.emit(CNA_MODULE_RULE_IDS.placeInReserve, 'reserve.designated', {
      unitId: unit.id,
      reserveStatus: 'reserve-I',
      cp: 0, // 18.26
    });
    return { updates, completeNode: false };
  }

  /**
   * S1 18.13/18.21 (S1 PDF 28): during the FIRST Reserve Release Segment of
   * the Movement/Combat Phase, a Reserve I unit that is not released is
   * flipped to Reserve II. Costs 0 CP (18.26). completeNode false so the
   * player can release or flip every Reserve I unit before passing.
   */
  private mechanicFlipToReserveII(
    state: Readonly<CNAState>,
    seed: ActionSeed,
    actionable: ActionableNode,
    context: RulesContext,
  ): MechanicResult {
    if (actionable.node.id !== 'reserve-release') {
      throw new IllegalActionError(`flip-to-reserve-II is only legal in the Reserve Release Segment, not at node '${actionable.node.id}'`);
    }
    const payload = seed.payload as { unitId: string };
    if (typeof payload.unitId !== 'string' || payload.unitId.length === 0) {
      throw new IllegalActionError('flip-reserve-ii payload requires a non-empty unitId string');
    }
    const unit = state.units[payload.unitId];
    if (unit === undefined) {
      throw new IllegalActionError(`flip-reserve-ii: unit '${payload.unitId}' does not exist`);
    }
    if (unit.side !== seed.actor) {
      throw new IllegalActionError(`only the Phasing player's own units may be flipped; unit '${unit.id}' belongs to '${unit.side}'`);
    }
    if (unit.reserveStatus !== 'reserve-I') {
      throw new IllegalActionError(`18.13: only Reserve I units may be flipped to Reserve II; unit '${unit.id}' is ${unit.reserveStatus ?? 'not in Reserve'}`);
    }
    const cycleIndex = movementCombatCycleIndex(state.cursor);
    if (!isFirstReserveReleaseSegment(cycleIndex)) {
      throw new IllegalActionError(`18.13: the flip to Reserve II is only available in the first Reserve Release Segment; current movement cycle ${cycleIndex}`);
    }
    const updates: Partial<CNAState> = {
      units: {
        ...state.units,
        [unit.id]: { ...unit, reserveStatus: 'reserve-II' as const },
      },
    };
    context.emit(CNA_MODULE_RULE_IDS.flipToReserveII, 'reserve.flipped-ii', {
      unitId: unit.id,
      reserveStatus: 'reserve-II',
      cp: 0, // 18.26
    });
    return { updates, completeNode: false };
  }

  /**
   * S1 18.13/18.14/18.23/18.24/18.26 (S1 PDF 28): release a unit from
   * Reserve. Reserve I releases only in the FIRST Reserve Release Segment
   * of the Operations Stage (18.23); Reserve II releases only in a
   * SUBSEQUENT Reserve Release Segment (18.24). The unit is marked
   * released for this Operations Stage (releasedFromReserveStatus /
   * releasedFromReserveAtCycle) so that the 18.23(1)/18.24(1) voluntary CP
   * caps and the 18.25 movement exception can key off it. Release costs
   * 0 CP (18.26). completeNode false so several units may be released
   * before passing. The combat restrictions of 18.23(2)/18.24(2)/18.24(3)
   * are deferred (see docs/mechanics-progress.md).
   */
  private mechanicReleaseFromReserve(
    state: Readonly<CNAState>,
    seed: ActionSeed,
    actionable: ActionableNode,
    context: RulesContext,
  ): MechanicResult {
    if (actionable.node.id !== 'reserve-release') {
      throw new IllegalActionError(`release-from-reserve is only legal in the Reserve Release Segment, not at node '${actionable.node.id}'`);
    }
    const payload = seed.payload as { unitId: string };
    if (typeof payload.unitId !== 'string' || payload.unitId.length === 0) {
      throw new IllegalActionError('release-from-reserve payload requires a non-empty unitId string');
    }
    const unit = state.units[payload.unitId];
    if (unit === undefined) {
      throw new IllegalActionError(`release-from-reserve: unit '${payload.unitId}' does not exist`);
    }
    if (unit.side !== seed.actor) {
      throw new IllegalActionError(`only the Phasing player's own units may be released; unit '${unit.id}' belongs to '${unit.side}'`);
    }
    if (unit.status === 'destroyed' || unit.status === 'surrendered') {
      throw new IllegalActionError(`unit '${unit.id}' is ${unit.status} and cannot be released from Reserve`);
    }
    const cycleIndex = movementCombatCycleIndex(state.cursor);
    const firstSegment = isFirstReserveReleaseSegment(cycleIndex);
    if (unit.reserveStatus === 'reserve-I') {
      if (!firstSegment || seed.ruleId !== CNA_MODULE_RULE_IDS.releaseReserveI) {
        throw new IllegalActionError(`18.23: a Reserve I unit may only be released in the first Reserve Release Segment of the Operations Stage; current movement cycle ${cycleIndex}`);
      }
    } else if (unit.reserveStatus === 'reserve-II') {
      if (firstSegment || seed.ruleId !== CNA_MODULE_RULE_IDS.releaseReserveII) {
        throw new IllegalActionError(`18.24: a Reserve II unit may only be released in a Reserve Release Segment subsequent to the first; current movement cycle ${cycleIndex}`);
      }
    } else {
      throw new IllegalActionError(`unit '${unit.id}' is not in Reserve (${unit.reserveStatus ?? 'no reserve status'})`);
    }
    const previous = unit.reserveStatus;
    const updates: Partial<CNAState> = {
      units: {
        ...state.units,
        [unit.id]: {
          ...unit,
          reserveStatus: null,
          releasedFromReserveStatus: previous,
          releasedFromReserveAtCycle: cycleIndex,
        },
      },
    };
    context.emit(seed.ruleId, 'reserve.released', {
      unitId: unit.id,
      releasedFrom: previous,
      cycleIndex,
      cp: 0, // 18.26
    });
    return { updates, completeNode: false };
  }

  /**
   * S1 18.22/18.26 (S1 PDF 28): a Reserve I unit moves exactly ONE hex in a
   * Movement Segment, regardless of CP expenditure (no CP is charged,
   * 18.26), never into an enemy-controlled hex and never onto an
   * overstacked hex (validation in reserve-status.ts). A Reserve II unit
   * may never move. The move sets hasMovedThisSegment so the unit cannot
   * move twice in one segment. completeNode false.
   */
  private mechanicMoveReserveUnit(state: Readonly<CNAState>, seed: ActionSeed, context: RulesContext): MechanicResult {
    const payload = seed.payload as { unitId: string; fromHexId: string; toHexId: string };
    if (typeof payload.unitId !== 'string' || typeof payload.fromHexId !== 'string' || typeof payload.toHexId !== 'string') {
      throw new IllegalActionError('move-reserve-unit payload requires unitId, fromHexId and toHexId strings');
    }
    const unit = state.units[payload.unitId];
    if (unit === undefined) {
      throw new IllegalActionError(`move-reserve-unit: unit '${payload.unitId}' does not exist`);
    }
    if (unit.side !== seed.actor) {
      throw new IllegalActionError(`only the Phasing player's own units may move; unit '${unit.id}' belongs to '${unit.side}'`);
    }
    if (unit.reserveStatus === 'reserve-II') {
      throw new IllegalActionError('18.22: a Reserve II unit may never move in a Movement Segment');
    }
    if (unit.reserveStatus !== 'reserve-I') {
      throw new IllegalActionError(`18.22: only a Reserve I unit may use the reserve move; unit '${unit.id}' is ${unit.reserveStatus ?? 'not in Reserve'}`);
    }
    if (unit.hasMovedThisSegment === true) {
      throw new IllegalActionError(`18.22: unit '${unit.id}' has already moved this Movement Segment (one hex only)`);
    }
    const map = requireMap(state, CNA_MODULE_RULE_IDS.moveReserveUnit);
    const fromHexId = effectiveHexId(state, unit.id);
    if (fromHexId === null || fromHexId !== payload.fromHexId) {
      throw new IllegalActionError(`move-reserve-unit: unit '${unit.id}' is at '${fromHexId ?? 'none'}', not '${payload.fromHexId}'`);
    }
    let direction: HexDirection;
    try {
      direction = validateReserveMove(state, map, unit, fromHexId, payload.toHexId);
    } catch (error) {
      if (error instanceof StateInvariantError) {
        throw new IllegalActionError(`18.22: illegal reserve move for unit '${unit.id}': ${error.message}`);
      }
      throw error;
    }
    const updates: Partial<CNAState> = {
      units: {
        ...state.units,
        [unit.id]: { ...unit, hexId: payload.toHexId, hasMovedThisSegment: true },
      },
    };
    context.emit(CNA_MODULE_RULE_IDS.moveReserveUnit, 'movement.reserve-moved', {
      unitId: unit.id,
      fromHexId,
      toHexId: payload.toHexId,
      direction,
      cp: 0, // 18.22 "regardless of CP expenditure" + 18.26
    });
    return { updates, completeNode: false };
  }

  /**
   * S1 8.98 (S1 PDF 16): one Truck Convoy Movement leg — move the truck
   * unit one hex, expend the leg's CP (8.98 CPA cap enforced by the leg
   * evaluation), record the path. Pure state transition + one event.
   */
  private mechanicMoveTruckConvoy(state: Readonly<CNAState>, seed: ActionSeed, context: RulesContext): MechanicResult {
    const positioned = ensureTruckMovementState(state);
    validateTruckMovementSeed(positioned, seed);
    const cp = truckConvoyMoveCpCost(positioned, seed);
    const next = applyTruckMovementSeed(positioned, seed);
    const payload = seed.payload as { unitId: string; fromHexId: string; toHexId: string };
    // validateTruckMovementSeed guarantees the unit exists.
    const before = (positioned.units[payload.unitId] as CNAUnitState).capability;
    const after = (next.units[payload.unitId] as CNAUnitState).capability;
    context.emit(TRUCK_RULE_IDS.convoyMovement, 'truck-convoy.moved', {
      unitId: payload.unitId,
      fromHexId: payload.fromHexId,
      toHexId: payload.toHexId,
      cp,
      disorganizationPointsEarned: before.cohesionLevel - after.cohesionLevel,
    });
    return {
      updates: { units: next.units, truckMovement: next.truckMovement as CNATruckMovementState },
      completeNode: false,
    };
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
    const breakOffCp = truckAttachmentBreakOffCp(state, unit, parent);
    const expenditure = expendCpForRowEach(state.units, [unitId, parentUnitId], 'attach-assigned-unit');
    const units = { ...expenditure.units };
    units[unitId] = { ...units[unitId] as CNAUnitState, attachedToUnitId: parentUnitId, hexId: null };
    context.emit(CNA_MODULE_RULE_IDS.attachAssigned, 'organization.attached', {
      unitId,
      parentUnitId,
      cpExpendedEach: expenditure.results.map(result => result.cpExpended),
      disorganizationPointsEach: expenditure.results.map(result => result.disorganizationPointsEarned),
      breakOffCp,
    } as unknown as JsonObject);
    return { updates: { units }, completeNode: false };
  }

  /**
   * S1 19.21 (S1 PDF 29): assign an independent, currently-attached unit to
   * its Parent Formation. Sets `assignedToUnitId` only — attachment and hex
   * are untouched (19.1.3), and the assigned unit still occupies TOE space
   * even if not attached (19.28). Expends 0 CP: chart 6.3 prints no
   * assignment row (S1 PDF 96). Eligibility/capacity are validated by
   * validateFormationAssignment (19.21/19.28/19.3/19.23); missing chart data
   * throws MissingCanonicalDataError loudly.
   */
  private mechanicAssignUnit(
    state: Readonly<CNAState>,
    seed: ActionSeed,
    context: RulesContext,
  ): MechanicResult {
    const payload = seed.payload as { unitId?: unknown; parentUnitId?: unknown };
    const unitId = payload.unitId;
    const parentUnitId = payload.parentUnitId;
    if (typeof unitId !== 'string' || typeof parentUnitId !== 'string') {
      throw new StateInvariantError('assign-unit requires string unitId and parentUnitId');
    }
    const { units, evaluation } = applyFormationAssignment(state, unitId, parentUnitId);
    context.emit(CNA_MODULE_RULE_IDS.assignUnit, 'organization.assigned', {
      unitId,
      parentUnitId,
      symbolId: evaluation.symbolId,
      capacity: evaluation.capacity,
      assignedCount: evaluation.assignedCount + 1,
      // No chart 6.3 row for assignment (S1 PDF 96): 0 CP.
      cpExpended: 0,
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
    const parent = state.units[parentUnitId];
    if (!parent) {
      throw new StateInvariantError(`detach-unit references unknown parent ${parentUnitId}`);
    }
    const parentHex = effectiveHexId(state, parentUnitId);
    const breakOff = truckDetachmentBreakOff(state, unit, parent);
    const expenditure = expendCpForRowEach(state.units, [unitId, parentUnitId], 'detach-unit');
    let units = { ...expenditure.units };
    let breakOffDisorganizationPoints = 0;
    if (breakOff.cp > 0) {
      const additional = expendCpForRow(
        units,
        unitId,
        breakOff.status === 'engaged' ? 'disengage' : 'break-contact',
        {},
      );
      if (additional.result.cpExpended !== breakOff.cp) {
        throw new StateInvariantError(`detach break-off CP mismatch for ${unitId}`);
      }
      units = additional.units;
      breakOffDisorganizationPoints = additional.result.disorganizationPointsEarned;
    }
    units[unitId] = { ...units[unitId] as CNAUnitState, attachedToUnitId: null, hexId: parentHex };
    let paidState: CNAState = { ...state, units };
    let cleared: readonly { side: Side; enemyUnitId: string }[] = [];
    if (breakOff.cp > 0) {
      const transition = markTruckDetachmentPaid(paidState, unitId, parentUnitId);
      paidState = transition.state;
      cleared = transition.cleared;
      units = { ...paidState.units };
    }
    context.emit(CNA_MODULE_RULE_IDS.detachUnit, 'organization.detached', {
      unitId,
      parentUnitId,
      reattachedHexId: parentHex,
      cpExpendedEach: expenditure.results.map(result => result.cpExpended),
      disorganizationPointsEach: expenditure.results.map(result => result.disorganizationPointsEarned),
      breakOffCp: breakOff.cp,
      breakOffDisorganizationPoints,
    } as unknown as JsonObject);
    if (breakOff.cp > 0) {
      context.emit(
        breakOff.status === 'engaged' ? BREAKING_OFF_RULE_IDS.engaged : BREAKING_OFF_RULE_IDS.contact,
        'movement.break-off',
        {
          unitId,
          parentUnitId,
          fromHexId: parentHex,
          cp: breakOff.cp,
          status: breakOff.status,
        },
      );
    }
    for (const clearance of cleared) {
      context.emit(BREAKING_OFF_RULE_IDS.cleared, 'movement.break-off-cleared', {
        unitId,
        ...clearance,
      });
    }
    return {
      updates: {
        units,
        ...(paidState.breakingOff !== undefined ? { breakingOff: paidState.breakingOff } : {}),
      },
      completeNode: false,
    };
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
    // S1 15.81: Engaged markers are removed at the end of the Operations
    // Stage. The incoming state still carries the leaving stage's cursor, so
    // exiting an Operations Stage expires its markers and resets the
    // stage-scoped break-off keys before the next stage's boundary state is
    // built.
    let entering = state;
    const leavingStageId = state.cursor.stageInstanceId;
    if (OPERATIONS_STAGE_IDS.has(leavingStageId)) {
      const expiry = expireEngagedMarkersAtOperationStageEnd(state);
      entering = expiry.state;
      if (expiry.expired.length > 0) {
        context.emit(OPERATIONS_STAGE_END_RULE_IDS.engagedMarkerExpiry, 'engaged-markers.expired', {
          leavingStageId,
          operationStageKey: expiry.operationStageKey,
          expired: expiry.expired.map(marker => ({ ...marker })),
        });
      }
      // S1 18.14 (S1 PDF 28): Reserve status (I/II) and the released-from-
      // Reserve markers are scoped to one Operations Stage — a unit that
      // remained in Reserve II stays there only until the Operations Stage
      // ends; at the stage boundary all reserve markers are cleared
      // (reserve-status.ts).
      const reserveClearance = clearReserveStatusAtOperationStageEnd(entering);
      entering = reserveClearance.state;
      if (reserveClearance.cleared.length > 0) {
        context.emit(RESERVE_STATUS_RULE_IDS.reserveIIPersistence, 'reserve.status-cleared', {
          leavingStageId,
          cleared: reserveClearance.cleared.map(entry => ({ ...entry })),
        });
      }
    }
    const boundaryState: CNAState = OPERATIONS_STAGE_IDS.has(nextStageId)
      ? {
          ...entering,
          operationStage,
          operationStageOrder: null,
          flags: { landSupportMissionsAssigned: false, combatOccurredThisOperationStage: false },
        }
      : { ...entering, operationStage };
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
      let seeds: readonly ActionSeed[] | null = null;
      let blockedReason: string | null = null;
      try {
        seeds = this.seedsForNode(state, node, context);
      } catch (error) {
        if (error instanceof MissingCanonicalDataError || error instanceof MissingMapDataError) {
          blockedReason = error.message;
        } else {
          throw error;
        }
      }
      if (seeds === null || blockedReason !== null) {
        decisions.push({
          id: `unimplemented-${node.node.id}`,
          actor: node.actor,
          ruleId: 'cna.unimplemented',
          payload: {
            nodeId: node.node.id,
            title: node.node.title,
            ...(blockedReason !== null ? { reason: blockedReason } : {}),
          },
        });
      }
    }
    return decisions;
  }
}

