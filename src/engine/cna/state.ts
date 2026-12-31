import type { EngineState, OperationsStage, Side } from '../types.js';
import { StateInvariantError } from '../types.js';
import type { SourceReference } from '../../scenario/campaign.js';
import type { AxisInitiativeSituation, InitiativeDetermination, OperationStageOrder } from '../../scenario/initiative.js';
import type { WeatherDetermination } from '../../scenario/weather.js';
import type { CapabilityState } from '../../scenario/cohesion.js';
import { isValidHexId } from '../../scenario/map-grid.js';
import type { GraphContext, PhaseCursor } from './phase-graph.js';
import { currentActivePlayer, currentPhaseId, validatePhaseCursor } from './phase-graph.js';
import type { CNAMapState } from './map.js';
import { validateCNAMap } from './map.js';

/**
 * CNA-specific game state for the overall campaign (S1 Section 60 start,
 * Game-Turn 1, Operations Stage 1). Only what current canonical data supports
 * is assembled by the module; everything else is listed in setupBlockers and
 * any mechanic that needs it fails loudly with MissingCanonicalDataError.
 *
 * Project conventions (implementation decisions, not rule data):
 * - `phase` is the id of the current actionable sequence node (a leaf node, or
 *   an any-order parent whose children are actionable).
 * - `operationStage` is 1 during the pre-Operations-Stage root stages
 *   (initiative determination through stores expenditure), matches the stage
 *   instance inside the three Operations Stages, and is 3 during the
 *   post-Operations-Stage root stages (strategic air recovery, end of turn).
 * - `activePlayer` is the resolved actor of the current actionable node;
 *   'both-players' nodes resolve to Player A (the phasing player).
 */
export interface CNAState extends EngineState {
  seed: string;
  cursor: PhaseCursor;
  initiative: CNAInitiativeState;
  operationStageOrder: OperationStageOrder | null;
  weather: CNAWeatherState;
  flags: CNAOperationStageFlags;
  movementCycle?: CNAMovementCycleState;
  breakingOff?: CNABreakingOffState;
  reaction?: CNAReactionState;
  railMovement?: CNARailMovementState;
  truckMovement?: CNATruckMovementState;
  retreatBeforeAssault?: CNARetreatBeforeAssaultState | undefined;
  repair?: CNARepairState | undefined;
  units: Readonly<Record<string, CNAUnitState>>;
  formations: Readonly<Record<string, CNAFormationState>>;
  /** Serializable map datum; null = canonical map data missing (M3 mechanics fail loudly). */
  map: CNAMapState | null;
  setupBlockers: readonly SetupBlocker[];
}

export interface CNAInitiativeState {
  context: CNAAxisInitiativeContext;
  determination: InitiativeDetermination | null;
}

export interface CNAAxisInitiativeContext extends AxisInitiativeSituation {
  sources: readonly SourceReference[];
}

export interface CNAWeatherState {
  determinations: readonly WeatherDetermination[];
}

export function currentWeather(state: Readonly<CNAState>): WeatherDetermination | null {
  const match = state.weather.determinations.filter(
    entry => entry.turn === state.turn && entry.operationStage === state.operationStage,
  );
  if (match.length > 1) {
    throw new StateInvariantError('duplicate weather determinations for the current position');
  }
  return match[0] ?? null;
}

export interface CNAOperationStageFlags {
  landSupportMissionsAssigned: boolean;
  combatOccurredThisOperationStage: boolean;
}

export interface CNAPhaseStartContactSnapshot {
  phaseKey: string;
  contactByUnitId: Readonly<Record<string, boolean>>;
  paidUnitIds: readonly string[];
}

export interface CNAMovementCycleState {
  phaseStartContact: CNAPhaseStartContactSnapshot | null;
}

export type CNABreakOffStatus = 'contact' | 'engaged';

export interface CNABreakOffMarker {
  id: string;
  status: CNABreakOffStatus;
  hexId: string;
  enemyUnitId: string;
  segmentKey: string;
  operationStageKey: string;
  paid: boolean;
}

export interface CNABreakingOffState {
  segmentKey: string | null;
  operationStageKey: string | null;
  nextMarkerId: number;
}

/** S1 8.51: an enemy combat unit moved adjacent to a non-Phasing combat unit. */
export interface CNAReactionTrigger {
  unitId: string;
  enemyUnitId: string;
  operationStageKey: string;
}

/**
 * S1 8.5 pending reaction triggers. Triggers are recorded when an enemy combat
 * unit moves adjacent to a non-Phasing combat unit (8.51) and are NOT
 * consumed by reacting (8.52 unlimited repeats); they are cleared when the
 * Movement and Combat Phase segment ends.
 */
export interface CNAReactionState {
  pending: readonly CNAReactionTrigger[];
}

/**
 * S1 22.0 Repair (S1 PDF 34–35): vehicle classes for broken-down/destroyed
 * vehicle markers. Truck classes split Light/Medium/Heavy per the 22.23 field
 * repair results (S1 PDF 34); armored cars and recce units share the 22.24
 * die; tanks, guns and SP artillery are repaired by type (22.25/22.33).
 */
export const CNA_REPAIR_VEHICLE_CLASSES = [
  'truck-light',
  'truck-medium',
  'truck-heavy',
  'armored-car',
  'recce',
  'tank',
  'gun',
  'sp-artillery',
] as const;

export type CNARepairVehicleClass = (typeof CNA_REPAIR_VEHICLE_CLASSES)[number];

/**
 * S1 22.14 (S1 PDF 34): the Commonwealth repairs all vehicles together; the
 * Axis must repair German vehicles separately from Italian, and captured
 * vehicles separately.
 */
export const CNA_REPAIR_VEHICLE_NATIONALITIES = ['commonwealth', 'german', 'italian', 'captured'] as const;

export type CNARepairVehicleNationality = (typeof CNA_REPAIR_VEHICLE_NATIONALITIES)[number];

/**
 * S1 22.0 (S1 PDF 34): a Broken Down Vehicle / Destroyed Tank marker eligible
 * for repair. `controlledBy` encodes 22.11 — the only requirement to repair a
 * vehicle is controlling it, own nationality or not. `typeLabel` is required
 * for tank/gun/sp-artillery markers because repairs are rolled per type
 * (22.25/22.33). `towedThisRepairPhase` (22.13c) and `towedThisOperationsStage`
 * (22.32) track towing; 21.63 (S1 PDF 34): each marker may move 10 CP per
 * Repair Phase.
 */
export interface CNARepairVehicleMarker {
  id: string;
  hexId: string;
  controlledBy: Side;
  nationality: CNARepairVehicleNationality;
  vehicleClass: CNARepairVehicleClass;
  /** TOE type label, e.g. 'PzIV Special'; required for tank/gun/sp-artillery (22.25/22.33). */
  typeLabel: string | null;
  toeStrengthPoints: number;
  /** true = Destroyed Tank (22.4, facility-only, S1 PDF 35); false = Broken Down Vehicle. */
  destroyed: boolean;
  towedThisRepairPhase: boolean;
  towedThisOperationsStage: boolean;
}

/**
 * S1 22.3 (S1 PDF 35): Repair Facility bookkeeping. `temporaryFacilityHexIds`
 * holds Temporary Repair Facilities (constructed per 24.8 or scenario-
 * designated, 22.31); Major Repair Facilities are Tripoli (the off-map Tripoli
 * Box), Tobruk (for whoever controls it), and Alexandria and Cairo (all of
 * their hexes) — no hex IDs are invented here for the off-map Tripoli Box.
 * `majorCityFortificationReductions` records, per major-city hex, by how many
 * Fortification Levels the enemy reduced the city (22.34a dieroll modifier).
 */
export interface CNARepairState {
  vehicles: Readonly<Record<string, CNARepairVehicleMarker>>;
  temporaryFacilityHexIds: readonly string[];
  majorCityFortificationReductions: Readonly<Record<string, number>>;
}

/** S1 22.6/22.7 (S1 PDF 35): Desert Tank Delivery Organization / German Mobile Tank Repair Squad. */
export type CNATankDeliverySquadronKind = 'desert-tank-delivery' | 'german-mobile-tank-repair';

/**
 * S1 22.6/22.7 (S1 PDF 35): state carried on the TDS / German Mobile Tank
 * Repair Squad counter unit. 22.61: the Commonwealth receives THREE Tank
 * Delivery Squadrons; 22.7: ONE German Mobile Tank Repair Squad.
 */
export interface CNATankDeliverySquadronState {
  kind: CNATankDeliverySquadronKind;
  /** 22.64: up to 3 TOE SPs of tanks held as Reserves (stacking value '0'). */
  reserveTankToePoints: number;
  /** 22.65: up to 3 TOE's of tanks towed in addition to Reserves (stacking value '0'). */
  towedTankToes: number;
  /** 22.65: a TDS may not attempt Field Repair in a turn in which it tows. */
  towedThisTurn: boolean;
  /** 22.66: a TDS that exceeded its CPA may not attempt repairs in the ensuing Operations Stage. */
  exceededCpa: boolean;
  /** 22.63: an eliminated TDS returns 8 Game-Turns after elimination. */
  eliminatedAtTurn: number | null;
}

/** S1 8.74: the two directions a railroad line may be used in per Operations Stage. */
export type CNARailDirection = 'east' | 'west';

/**
 * S1 8.7 Rail Movement stage state, keyed to one Operations Stage
 * (operationStageKey, same format as breaking-off keys). 8.73: a unit must
 * start the Operations Stage on a rail hex, so the start hex of every
 * active non-attached unit is snapshotted when the stage begins;
 * usedDirections records the directions already used (8.74: each direction
 * once per Operations Stage). Assembled by ensureRailMovementState in
 * rail-movement.ts (engine wiring deferred to a follow-up issue).
 */
export interface CNARailMovementState {
  operationStageKey: string;
  startHexIdByUnitId: Readonly<Record<string, string>>;
  usedDirections: readonly CNARailDirection[];
}

/**
 * S1 8.9 Truck Convoy Movement stage state (8.98), keyed to one Operations
 * Stage like breaking-off keys. startHexIdByUnitId snapshots the hex each
 * active, unattached Second/Third Line Truck unit (8.18) started the
 * Operations Stage in; pathsByUnitId records the hex path each convoy unit
 * has travelled this Operations Stage (8.98: any order, stops and starts,
 * same-start-same-end-same-path group bookkeeping). Assembled by
 * ensureTruckMovementState in truck-movement.ts.
 */
export interface CNATruckMovementState {
  operationStageKey: string;
  startHexIdByUnitId: Readonly<Record<string, string>>;
  pathsByUnitId: Readonly<Record<string, readonly string[]>>;
}

/**
 * S1 13.0-13.28 Retreat Before Assault step state (S1 PDF 21), keyed to one
 * Operations Stage like breaking-off keys. startHexIdByUnitId snapshots the
 * hex each active, unattached unit of the retreating (non-Phasing) side
 * started the step in; adjacentAtStartByUnitId records whether the unit
 * began the step adjacent to an enemy combat unit (13.23 unlimited-CP
 * eligibility); cpExpendedByUnitId / hexesMovedByUnitId accumulate the 13.24
 * cap counters; haltedByZocThisStep lists units that ceased retreat by
 * entering an enemy ZOC this step (13.26). Assembled by
 * ensureRetreatBeforeAssaultState in retreat-before-assault.ts.
 */
export interface CNARetreatBeforeAssaultState {
  operationStageKey: string;
  startHexIdByUnitId: Readonly<Record<string, string>>;
  adjacentAtStartByUnitId: Readonly<Record<string, boolean>>;
  cpExpendedByUnitId: Readonly<Record<string, number>>;
  hexesMovedByUnitId: Readonly<Record<string, number>>;
  haltedByZocThisStep: readonly string[];
}

/**
 * Structural unit state. Canonical counter values (CPA, stacking points,
 * characteristics) arrive with counter/OA transcription; nothing here
 * invents values. `capability` mirrors the S1 6.11-6.27 capability model.
 *
 * Organization model (S1 19.1): parent formations are themselves units (HQ
 * counters) so they can pay CP. `assignedToUnitId` is the 19.1.1 assignment
 * (organizational membership, need not share a hex); `attachedToUnitId` is
 * the 19.1.2 attachment (functionally combined, same hex, counter removed
 * from the map per 19.41). A unit may hold one of each simultaneously
 * (19.1.3). `hexId: null` means either off-map (no attachment) or represented
 * by the attached parent's counter (attachment set) — `effectiveHexId`
 * distinguishes them.
 */
export interface CNAUnitState {
  id: string;
  side: Side;
  label: string;
  hexId: string | null;
  assignedToUnitId: string | null;
  attachedToUnitId: string | null;
  /**
   * S1 19.3 (chart 19.31/19.32/19.33): Formation Organization Chart row whose
   * TOE limits this unit when it is a Parent Formation (e.g. '19.33-row-08').
   * Optional because the counter→chart-row mapping is not yet transcribed for
   * all counters; undefined/null = not transcribed, and 19.21 generation is
   * inert for such parents. Once set, 19.21 evaluation fails loudly with
   * MissingCanonicalDataError('formation-chart-row') if the row is unknown.
   */
  formationChartRowId?: string | null;
  /**
   * S1 19.3: chart composition symbolId matching this unit's type (e.g.
   * 'II-crossed-rectangle'), used for 19.3/19.21 capacity accounting.
   * undefined/null = not yet transcribed; 19.21 evaluation that needs it
   * fails loudly with MissingCanonicalDataError('formation-symbol').
   */
  formationSymbolId?: string | null;
  capability: CapabilityState;
  stackingPoints: number;
  motorized: boolean;
  engineer: boolean;
  /** S1 6.24.1 exception: units undergoing or conducting Training earn no idle RPs. */
  conductingTraining: boolean;
  status: CNAUnitStatus;
  /**
   * S1 10.15 raw defensive Close Assault points (ZOC threshold). Null =
   * counter characteristics not yet transcribed; ZOC evaluation that needs
   * it fails loudly with MissingCanonicalDataError('counter-characteristics').
   */
  rawDefensiveCaPoints: number | null;
  /**
   * Combat-unit classification (10.11/10.26/10.29). Null = not yet
   * transcribed; checks that need it fail loudly.
   */
  combatUnit: boolean | null;
  /** S1 8.14/10.23: set when a unit enters an enemy-controlled hex; cleared when the Movement Segment ends. */
  haltedByZocThisSegment: boolean;
  /**
   * S1 8.23: set once the unit has moved during the current Movement Segment.
   * Optional because older saved states and synthetic fixtures predate the
   * field; undefined reads as false. Cleared when the Movement Segment ends.
   */
  hasMovedThisSegment?: boolean;
  /**
   * S1 18.21/18.12 (S1 PDF 28): Reserve marker on top of the counter —
   * 'reserve-I' or 'reserve-II'; undefined/null = not in Reserve. Set only in
   * the Reserve Designation Phase (18.12/18.15), flipped I→II in the first
   * Reserve Release Segment if not released (18.13), cleared on release
   * (18.23/18.24) or at the end of the Operations Stage (18.14).
   */
  reserveStatus?: CNAReserveStatus | null;
  /**
   * S1 18.23/18.24 (S1 PDF 28): the Reserve state the unit was released
   * from. Stays set for the rest of the Operations Stage and drives the
   * release restrictions: 18.23(1) voluntary CPA cap = CPA (Reserve I),
   * 18.24(1) voluntary CPA cap = half CPA rounded down (Reserve II), and
   * 18.25 the move exception in the immediately subsequent Movement
   * Segment. Cleared at Operations Stage end (18.14).
   */
  releasedFromReserveStatus?: CNAReserveStatus | null;
  /**
   * S1 18.25 (S1 PDF 28): movement-combat cycleIndex of the Reserve Release
   * Segment in which the unit was released. The unit may move in the
   * immediately subsequent Movement Segment (cycleIndex === value + 1) even
   * if it is not within two hexes of an enemy unit (exception to 8.23).
   * Cleared at Operations Stage end (18.14).
   */
  releasedFromReserveAtCycle?: number | null;
  breakOffMarkers?: readonly CNABreakOffMarker[];
  truckLine?: 'first' | 'second' | 'third' | null;
  /**
   * S1 22.6/22.7 (S1 PDF 35): present only on Desert Tank Delivery Organization
   * (Commonwealth, 22.61: three over the game) and German Mobile Tank Repair
   * Squad (one counter, 22.7) units.
   */
  tankDeliverySquadron?: CNATankDeliverySquadronState | null;
}

export type CNAUnitStatus = 'active' | 'disabled' | 'destroyed' | 'surrendered';

/**
 * S1 18.21 (S1 PDF 28): the two Reserve states, shown by which side of the
 * Reserve marker is on top of the counter.
 */
export type CNAReserveStatus = 'reserve-I' | 'reserve-II';

export interface CNAFormationState {
  id: string;
  side: Side;
  label: string;
  parentFormationId: string | null;
  reserveStatus: boolean;
}

export interface HexOccupancy {
  hexId: string;
  unitIds: readonly string[];
  totalStackingPoints: number;
}

export interface SetupBlocker {
  dataId: string;
  description: string;
  requiredBy: readonly string[];
  sources: readonly SourceReference[];
}

export class MissingCanonicalDataError extends Error {
  readonly dataId: string;
  readonly requiredBy: string;

  constructor(dataId: string, requiredBy: string, description: string) {
    super(`missing canonical data '${dataId}' required by ${requiredBy}: ${description}`);
    this.name = 'MissingCanonicalDataError';
    this.dataId = dataId;
    this.requiredBy = requiredBy;
  }
}

export class UnimplementedMechanicError extends Error {
  readonly nodeId: string;
  readonly sources: readonly SourceReference[];

  constructor(nodeId: string, title: string, sources: readonly SourceReference[]) {
    const sourceText = sources.map(source => `${source.sourceId} PDF ${source.pdfPage} (${source.reference})`).join('; ');
    super(`no implemented mechanic for sequence node '${nodeId}' (${title}); sources: ${sourceText}`);
    this.name = 'UnimplementedMechanicError';
    this.nodeId = nodeId;
    this.sources = sources;
  }
}

const s1 = (pdfPage: number, reference: string): SourceReference => ({ sourceId: 'S1', pdfPage, reference });

/**
 * Canonical data that Section 60 official setup needs but that is not yet
 * transcribed. The module assembles everything else and fails loudly when a
 * mechanic requires one of these. This list is data attribution, not rules.
 */
export const CNA_SETUP_BLOCKERS: readonly SetupBlocker[] = [
  {
    dataId: 'commonwealth-oa',
    description: 'Commonwealth Order of Appearance and arrival charts are not transcribed; only Italian OA slices exist (src/scenario/italian-oa.ts).',
    requiredBy: ['60.41', '4.44', '20.0'],
    sources: [s1(78, '60.41 Commonwealth deployment'), s1(96, '4.0 OA charts')],
  },
  {
    dataId: 'counter-characteristics',
    description: 'Most counter characteristics chart rows are not transcribed; only five Italian rows exist (src/scenario/italian-characteristics.ts).',
    requiredBy: ['4.0', '11.0', '60.31', '60.41'],
    sources: [s1(136, 'unit characteristics charts'), s1(169, 'characteristics continuation')],
  },
  {
    dataId: 'oa-expansion-linking',
    description: 'Deployment groups exist (src/scenario/initial-deployment.ts) but OA expansion/linking of groups into individual counters is not implemented.',
    requiredBy: ['60.31', '60.41', '4.44'],
    sources: [s1(78, '60.31-60.41 initial deployment')],
  },
  {
    dataId: 'map-terrain',
    description: 'Full per-hex terrain is not transcribed (836 of ~7,800 hexes, partial; src/scenario/map-terrain.ts).',
    requiredBy: ['8.0', '9.0', '64.73'],
    sources: [s1(188, 'map prints'), s1(70, '8.37 Terrain Effects Chart')],
  },
  {
    dataId: 'map-adjacency',
    description: 'Hex adjacency and linear features (roads, rail, tracks, wadis, escarpments) are not transcribed.',
    requiredBy: ['8.0', '10.0', '64.73'],
    sources: [s1(188, 'map prints')],
  },
  {
    dataId: 'combat-crt-charts',
    description: 'Combat, barrage, anti-armor, and close-assault CRT charts are not transcribed.',
    requiredBy: ['11.0', '12.0', '14.0', '15.0'],
    sources: [s1(97, 'combat charts')],
  },
  {
    dataId: 'air-naval-logistics-charts',
    description: 'Aircraft, naval, and production charts beyond the initial-support registry are not transcribed.',
    requiredBy: ['34.0', '36.0', '55.0', '56.0', '20.0'],
    sources: [s1(144, 'aircraft charts'), s1(175, 'production and naval charts')],
  },
  {
    dataId: 'section-64-victory-evaluation',
    description: 'Section 64 victory evaluation needs map occupancy and supply state that depend on the missing map and counter data above.',
    requiredBy: ['64.2', '64.73'],
    sources: [s1(88, '64.2-64.76')],
  },
];

/**
 * Resolves a unit's map presence through the attachment chain (S1 19.1.2,
 * 19.46): an attached unit is represented by its parent's counter, and a
 * parent itself attached to a larger parent passes presence up the chain.
 * Returns null for off-map units. Attachment cycles are rejected by
 * validateCNAState; this helper still guards against them defensively.
 */
export function effectiveHexId(state: Readonly<CNAState>, unitId: string): string | null {
  const visited = new Set<string>();
  let currentId: string | null = unitId;
  while (currentId !== null) {
    if (visited.has(currentId)) {
      throw new StateInvariantError(`attachment cycle detected at unit ${currentId}`);
    }
    visited.add(currentId);
    const unit: CNAUnitState | undefined = state.units[currentId];
    if (!unit) {
      throw new StateInvariantError(`unknown unit ${currentId}`);
    }
    if (unit.attachedToUnitId === null) {
      return unit.hexId;
    }
    currentId = unit.attachedToUnitId;
  }
  return null;
}

function validateAttachmentCycles(state: Readonly<CNAState>): void {
  for (const unitId of Object.keys(state.units)) {
    effectiveHexId(state, unitId);
  }
}

export function computeHexOccupancy(state: Readonly<CNAState>): HexOccupancy[] {
  const byHex = new Map<string, { unitIds: string[]; totalStackingPoints: number }>();
  for (const unit of Object.values(state.units)) {
    if (unit.hexId === null || unit.status === 'destroyed' || unit.status === 'surrendered') {
      continue;
    }
    const entry = byHex.get(unit.hexId) ?? { unitIds: [], totalStackingPoints: 0 };
    entry.unitIds.push(unit.id);
    entry.totalStackingPoints += unit.stackingPoints;
    byHex.set(unit.hexId, entry);
  }
  return [...byHex.entries()]
    .map(([hexId, entry]) => ({
      hexId,
      unitIds: entry.unitIds.slice().sort(),
      totalStackingPoints: entry.totalStackingPoints,
    }))
    .sort((left, right) => (left.hexId < right.hexId ? -1 : left.hexId > right.hexId ? 1 : 0));
}

export function validateCNAState(state: Readonly<CNAState>): void {
  validatePhaseCursor(state.cursor);
  validateOperationStagePosition(state);
  validateInitiativeState(state);
  validateWeatherState(state);
  validateMovementCycleState(state);
  validateBreakingOffState(state);
  validateReactionState(state);
  validateRailMovementState(state);
  validateTruckMovementState(state);
  validateRetreatBeforeAssaultState(state);
  validateRepairState(state);
  validateUnits(state);
  validateAttachmentCycles(state);
  validateFormations(state);
  if (state.map !== null) {
    validateCNAMap(state.map);
  }
  validateSetupBlockers(state);
}

/**
 * Derives the traversal context from state. Project convention: before the
 * first initiative declaration of a turn, Player A defaults to the initiative
 * winner (or Axis before any determination); this only affects pre-Operations-
 * Stage 'both-players' nodes and is an implementation convention, not rule data.
 */
export function deriveGraphContext(state: Readonly<CNAState>): GraphContext {
  const determination = state.initiative.determination;
  const order = state.operationStageOrder;
  const playerA = order?.playerA ?? determination?.winner ?? 'axis';
  const playerB = order?.playerB ?? (playerA === 'axis' ? 'commonwealth' : 'axis');
  return {
    playerA,
    playerB,
    initiativeWinner: determination?.winner ?? null,
    conditions: {
      'land-support-missions-assigned': state.flags.landSupportMissionsAssigned,
      'no-combat-in-current-operations-stage': !state.flags.combatOccurredThisOperationStage,
      'player-a-commonwealth': playerA === 'commonwealth',
    },
  };
}

export const STAGE_OPERATION_STAGE: Readonly<Record<string, OperationsStage>> = {
  'initiative-determination': 1,
  'strategic-air-planning': 1,
  'naval-convoy-stage': 1,
  'stores-expenditure': 1,
  'first-operations-stage': 1,
  'second-operations-stage': 2,
  'third-operations-stage': 3,
  'strategic-air-recovery': 3,
  'end-of-game-turn': 3,
};

function validateOperationStagePosition(state: Readonly<CNAState>): void {
  const stageId = state.cursor.stageInstanceId;
  const expected = STAGE_OPERATION_STAGE[stageId];
  if (expected === undefined) {
    throw new StateInvariantError(`unknown cursor stage instance '${stageId}'`);
  }
  if (state.operationStage !== expected) {
    throw new StateInvariantError(
      `operationStage ${state.operationStage} does not match cursor stage '${stageId}' (expected ${expected})`,
    );
  }
  const context = deriveGraphContext(state);
  const expectedPhase = currentPhaseId(state.cursor, context);
  if (state.phase !== expectedPhase) {
    throw new StateInvariantError(`phase '${state.phase}' does not match cursor position '${expectedPhase}'`);
  }
  const expectedActor = currentActivePlayer(state.cursor, context);
  if (state.activePlayer !== expectedActor) {
    throw new StateInvariantError(
      `activePlayer '${state.activePlayer}' does not match cursor actor '${expectedActor}'`,
    );
  }
}

function validateInitiativeState(state: Readonly<CNAState>): void {
  const context = state.initiative.context;
  for (const flag of ['rommelOnGameMaps', 'germanLandCombatUnitsOnGameMaps', 'rommelInGermanyThisTurn'] as const) {
    if (typeof context[flag] !== 'boolean') {
      throw new StateInvariantError(`initiative context flag ${flag} must be boolean`);
    }
  }
  if (context.rommelOnGameMaps && context.rommelInGermanyThisTurn) {
    throw new StateInvariantError('Rommel cannot be on the Game-Maps and in Germany in the same turn');
  }
  if (context.sources.length === 0) {
    throw new StateInvariantError('initiative context must cite sources');
  }
  const determination = state.initiative.determination;
  if (determination !== null) {
    if (determination.turn !== state.turn) {
      throw new StateInvariantError(
        `initiative determination turn ${determination.turn} does not match state turn ${state.turn}`,
      );
    }
    if (determination.winner !== 'axis' && determination.winner !== 'commonwealth') {
      throw new StateInvariantError(`invalid initiative winner ${determination.winner}`);
    }
  }
  const order = state.operationStageOrder;
  if (order !== null) {
    if (order.playerA === order.playerB) {
      throw new StateInvariantError('Player A and Player B must be different sides');
    }
    if (determination === null) {
      throw new StateInvariantError('an Operations Stage order requires an initiative determination');
    }
  }
}

function validateWeatherState(state: Readonly<CNAState>): void {
  const seen = new Set<string>();
  for (const determination of state.weather.determinations) {
    if (determination.turn !== state.turn) {
      throw new StateInvariantError(
        `weather determination turn ${determination.turn} does not match state turn ${state.turn}`,
      );
    }
    const key = `${determination.turn}-${determination.operationStage}`;
    if (seen.has(key)) {
      throw new StateInvariantError(`duplicate weather determination for turn ${key}`);
    }
    seen.add(key);
  }
  currentWeather(state);
}

function validateMovementCycleState(state: Readonly<CNAState>): void {
  if (state.movementCycle === undefined) {
    return;
  }
  const snapshot = state.movementCycle.phaseStartContact;
  if (snapshot === null) {
    return;
  }
  if (snapshot.phaseKey.length === 0) {
    throw new StateInvariantError('phase-start Contact snapshot requires a non-empty phase key');
  }
  for (const [unitId, contact] of Object.entries(snapshot.contactByUnitId)) {
    if (!state.units[unitId]) {
      throw new StateInvariantError(`phase-start Contact snapshot references unknown unit ${unitId}`);
    }
    if (typeof contact !== 'boolean') {
      throw new StateInvariantError(`phase-start Contact for unit ${unitId} must be boolean`);
    }
  }
  const paid = new Set<string>();
  for (const unitId of snapshot.paidUnitIds) {
    if (paid.has(unitId)) {
      throw new StateInvariantError(`duplicate phase-start Contact payment for unit ${unitId}`);
    }
    paid.add(unitId);
    if (snapshot.contactByUnitId[unitId] !== true) {
      throw new StateInvariantError(`phase-start Contact payment for unit ${unitId} has no recorded Contact`);
    }
  }
}

function validateBreakingOffState(state: Readonly<CNAState>): void {
  const breakingOff = state.breakingOff;
  if (breakingOff === undefined) {
    return;
  }
  if (!Number.isSafeInteger(breakingOff.nextMarkerId) || breakingOff.nextMarkerId < 0) {
    throw new StateInvariantError('breaking-off nextMarkerId must be a non-negative safe integer');
  }
  if ((breakingOff.segmentKey === null) !== (breakingOff.operationStageKey === null)) {
    throw new StateInvariantError('breaking-off segment and Operations Stage keys must both be set or both be null');
  }
  for (const key of [breakingOff.segmentKey, breakingOff.operationStageKey]) {
    if (key !== null && key.length === 0) {
      throw new StateInvariantError('breaking-off keys must be non-empty when present');
    }
  }
}

function validateRepairState(state: Readonly<CNAState>): void {
  const repair = state.repair;
  if (repair === undefined) {
    return;
  }
  for (const marker of Object.values(repair.vehicles)) {
    if (marker.id.length === 0 || repair.vehicles[marker.id] !== marker) {
      throw new StateInvariantError(`repair vehicle key mismatch for '${marker.id}'`);
    }
    if (!isValidHexId(marker.hexId)) {
      throw new StateInvariantError(`repair vehicle ${marker.id} has invalid hex ID ${marker.hexId}`);
    }
    if (marker.controlledBy !== 'axis' && marker.controlledBy !== 'commonwealth') {
      throw new StateInvariantError(`repair vehicle ${marker.id} has invalid controlling side ${marker.controlledBy}`);
    }
    if (!CNA_REPAIR_VEHICLE_NATIONALITIES.includes(marker.nationality)) {
      throw new StateInvariantError(`repair vehicle ${marker.id} has invalid nationality ${marker.nationality}`);
    }
    if (!CNA_REPAIR_VEHICLE_CLASSES.includes(marker.vehicleClass)) {
      throw new StateInvariantError(`repair vehicle ${marker.id} has invalid vehicle class ${marker.vehicleClass}`);
    }
    if (marker.typeLabel !== null && typeof marker.typeLabel !== 'string') {
      throw new StateInvariantError(`repair vehicle ${marker.id} typeLabel must be a string or null`);
    }
    if (!Number.isSafeInteger(marker.toeStrengthPoints) || marker.toeStrengthPoints < 0) {
      throw new StateInvariantError(`repair vehicle ${marker.id} toeStrengthPoints must be a non-negative safe integer`);
    }
    if (typeof marker.destroyed !== 'boolean' || typeof marker.towedThisRepairPhase !== 'boolean' ||
        typeof marker.towedThisOperationsStage !== 'boolean') {
      throw new StateInvariantError(`repair vehicle ${marker.id} destroyed/towed flags must be boolean`);
    }
  }
  const seenFacilities = new Set<string>();
  for (const hexId of repair.temporaryFacilityHexIds) {
    if (!isValidHexId(hexId) || seenFacilities.has(hexId)) {
      throw new StateInvariantError(`repair temporary facility list contains invalid or duplicate hex ${hexId}`);
    }
    seenFacilities.add(hexId);
  }
  for (const [hexId, reduction] of Object.entries(repair.majorCityFortificationReductions)) {
    if (!isValidHexId(hexId)) {
      throw new StateInvariantError(`repair fortification reduction key ${hexId} is not a valid hex ID`);
    }
    if (!Number.isSafeInteger(reduction) || reduction < 0 || reduction > 3) {
      throw new StateInvariantError(`repair fortification reduction for ${hexId} must be an integer 0..3 (22.34a)`);
    }
  }
}

function validateReactionState(state: Readonly<CNAState>): void {
  const reaction = state.reaction;
  if (reaction === undefined) {
    return;
  }
  const seen = new Set<string>();
  for (const trigger of reaction.pending) {
    if (trigger.unitId.length === 0 || trigger.enemyUnitId.length === 0 || trigger.operationStageKey.length === 0) {
      throw new StateInvariantError('reaction trigger fields must be non-empty');
    }
    const key = `${trigger.unitId}:${trigger.enemyUnitId}`;
    if (seen.has(key)) {
      throw new StateInvariantError(`duplicate reaction trigger ${key}`);
    }
    seen.add(key);
    const unit = state.units[trigger.unitId];
    const enemy = state.units[trigger.enemyUnitId];
    if (!unit || !enemy) {
      throw new StateInvariantError(`reaction trigger references unknown unit (${trigger.unitId}/${trigger.enemyUnitId})`);
    }
    if (unit.side === enemy.side) {
      throw new StateInvariantError(`reaction trigger units must be on opposite sides: ${key}`);
    }
  }
}

function validateRailMovementState(state: Readonly<CNAState>): void {
  const rail = state.railMovement;
  if (rail === undefined) {
    return;
  }
  if (rail.operationStageKey.length === 0) {
    throw new StateInvariantError('rail movement operationStageKey must be non-empty when present (cna.8.7)');
  }
  for (const [unitId, hexId] of Object.entries(rail.startHexIdByUnitId)) {
    if (state.units[unitId] === undefined) {
      throw new StateInvariantError(`rail movement start-hex snapshot references unknown unit ${unitId}`);
    }
    if (!isValidHexId(hexId)) {
      throw new StateInvariantError(`rail movement start-hex snapshot for ${unitId} is not a valid hex ID: ${hexId}`);
    }
  }
  const seen = new Set<string>();
  for (const direction of rail.usedDirections) {
    if (direction !== 'east' && direction !== 'west') {
      throw new StateInvariantError(`rail movement used direction must be 'east' or 'west', got ${direction}`);
    }
    if (seen.has(direction)) {
      throw new StateInvariantError(`rail movement direction '${direction}' recorded twice in one Operations Stage (8.74 allows each direction once)`);
    }
    seen.add(direction);
  }
}

function validateTruckMovementState(state: Readonly<CNAState>): void {
  const truck = state.truckMovement;
  if (truck === undefined) {
    return;
  }
  if (truck.operationStageKey.length === 0) {
    throw new StateInvariantError('truck movement operationStageKey must be non-empty when present (cna.8.9)');
  }
  for (const [unitId, hexId] of Object.entries(truck.startHexIdByUnitId)) {
    if (state.units[unitId] === undefined) {
      throw new StateInvariantError(`truck movement start-hex snapshot references unknown unit ${unitId}`);
    }
    if (!isValidHexId(hexId)) {
      throw new StateInvariantError(`truck movement start-hex snapshot for ${unitId} is not a valid hex ID: ${hexId}`);
    }
  }
  for (const [unitId, path] of Object.entries(truck.pathsByUnitId)) {
    if (state.units[unitId] === undefined) {
      throw new StateInvariantError(`truck movement path references unknown unit ${unitId}`);
    }
    if (path.length < 2) {
      throw new StateInvariantError(`truck movement path for ${unitId} must have at least a start hex and one destination hex`);
    }
    if (!path.every(hexId => isValidHexId(hexId))) {
      throw new StateInvariantError(`truck movement path for ${unitId} contains an invalid hex ID`);
    }
    const start = truck.startHexIdByUnitId[unitId];
    if (start !== undefined && path[0] !== start) {
      throw new StateInvariantError(`truck movement path for ${unitId} must begin at its Operations-Stage start hex (8.98)`);
    }
  }
}

function validateRetreatBeforeAssaultState(state: Readonly<CNAState>): void {
  const retreat = state.retreatBeforeAssault;
  if (retreat === undefined) {
    return;
  }
  if (retreat.operationStageKey.length === 0) {
    throw new StateInvariantError('retreat before assault operationStageKey must be non-empty when present (cna.13.0)');
  }
  for (const [unitId, hexId] of Object.entries(retreat.startHexIdByUnitId)) {
    if (state.units[unitId] === undefined) {
      throw new StateInvariantError(`retreat before assault start-hex snapshot references unknown unit ${unitId}`);
    }
    if (!isValidHexId(hexId)) {
      throw new StateInvariantError(`retreat before assault start-hex snapshot for ${unitId} is not a valid hex ID: ${hexId}`);
    }
  }
  for (const [unitId, adjacent] of Object.entries(retreat.adjacentAtStartByUnitId)) {
    if (state.units[unitId] === undefined) {
      throw new StateInvariantError(`retreat before assault adjacency snapshot references unknown unit ${unitId}`);
    }
    if (typeof adjacent !== 'boolean') {
      throw new StateInvariantError(`retreat before assault adjacency snapshot for ${unitId} must be boolean`);
    }
    if (retreat.startHexIdByUnitId[unitId] === undefined) {
      throw new StateInvariantError(`retreat before assault adjacency snapshot for ${unitId} has no start-hex snapshot`);
    }
  }
  for (const [unitId, cp] of Object.entries(retreat.cpExpendedByUnitId)) {
    if (state.units[unitId] === undefined) {
      throw new StateInvariantError(`retreat before assault CP expenditure references unknown unit ${unitId}`);
    }
    if (!Number.isInteger(cp) || cp < 0) {
      throw new StateInvariantError(`retreat before assault CP expenditure for ${unitId} must be a non-negative integer`);
    }
  }
  for (const [unitId, hexes] of Object.entries(retreat.hexesMovedByUnitId)) {
    if (state.units[unitId] === undefined) {
      throw new StateInvariantError(`retreat before assault hex-movement counter references unknown unit ${unitId}`);
    }
    if (!Number.isInteger(hexes) || hexes < 0) {
      throw new StateInvariantError(`retreat before assault hex-movement counter for ${unitId} must be a non-negative integer`);
    }
  }
  const halted = new Set<string>();
  for (const unitId of retreat.haltedByZocThisStep) {
    if (state.units[unitId] === undefined) {
      throw new StateInvariantError(`retreat before assault ZOC-halt list references unknown unit ${unitId}`);
    }
    if (halted.has(unitId)) {
      throw new StateInvariantError(`retreat before assault ZOC-halt list contains duplicate unit ${unitId}`);
    }
    halted.add(unitId);
  }
}

function validateUnitBreakOffMarkers(state: Readonly<CNAState>, unit: Readonly<CNAUnitState>): void {
  if (unit.truckLine !== undefined && unit.truckLine !== null &&
      !['first', 'second', 'third'].includes(unit.truckLine)) {
    throw new StateInvariantError(`unit ${unit.id} has invalid truck line ${unit.truckLine}`);
  }
  if (unit.tankDeliverySquadron !== undefined && unit.tankDeliverySquadron !== null) {
    const tds = unit.tankDeliverySquadron;
    if (tds.kind !== 'desert-tank-delivery' && tds.kind !== 'german-mobile-tank-repair') {
      throw new StateInvariantError(`unit ${unit.id} has invalid tank delivery squadron kind ${tds.kind}`);
    }
    if (!Number.isSafeInteger(tds.reserveTankToePoints) || tds.reserveTankToePoints < 0) {
      throw new StateInvariantError(
        `unit ${unit.id} tank delivery squadron reserveTankToePoints must be a non-negative safe integer`,
      );
    }
    if (!Number.isSafeInteger(tds.towedTankToes) || tds.towedTankToes < 0) {
      throw new StateInvariantError(
        `unit ${unit.id} tank delivery squadron towedTankToes must be a non-negative safe integer`,
      );
    }
    if (typeof tds.towedThisTurn !== 'boolean' || typeof tds.exceededCpa !== 'boolean') {
      throw new StateInvariantError(
        `unit ${unit.id} tank delivery squadron towedThisTurn/exceededCpa must be boolean`,
      );
    }
    if (tds.eliminatedAtTurn !== null &&
        (!Number.isSafeInteger(tds.eliminatedAtTurn) || tds.eliminatedAtTurn < 1)) {
      throw new StateInvariantError(
        `unit ${unit.id} tank delivery squadron eliminatedAtTurn must be null or a positive safe integer`,
      );
    }
  }
  const markerIds = new Set<string>();
  for (const marker of unit.breakOffMarkers ?? []) {
    if (marker.id.length === 0 || markerIds.has(marker.id)) {
      throw new StateInvariantError(`unit ${unit.id} has missing or duplicate break-off marker ID ${marker.id}`);
    }
    markerIds.add(marker.id);
    if (marker.status !== 'contact' && marker.status !== 'engaged') {
      throw new StateInvariantError(`unit ${unit.id} has invalid break-off marker status ${marker.status}`);
    }
    if (!isValidHexId(marker.hexId)) {
      throw new StateInvariantError(`unit ${unit.id} has invalid break-off marker hex ${marker.hexId}`);
    }
    if (marker.segmentKey.length === 0 || marker.operationStageKey.length === 0) {
      throw new StateInvariantError(`unit ${unit.id} has empty break-off marker keys`);
    }
    if (typeof marker.paid !== 'boolean') {
      throw new StateInvariantError(`unit ${unit.id} break-off marker ${marker.id} paid must be boolean`);
    }
    const enemy = state.units[marker.enemyUnitId];
    if (!enemy || enemy.side === unit.side) {
      throw new StateInvariantError(`unit ${unit.id} break-off marker ${marker.id} has invalid enemy ${marker.enemyUnitId}`);
    }
    const breakingOff = state.breakingOff;
    if (breakingOff !== undefined && breakingOff.operationStageKey === null && marker.status === 'engaged') {
      throw new StateInvariantError(`Engaged marker ${marker.id} survived its Operations Stage`);
    }
    if (breakingOff !== undefined && breakingOff.operationStageKey !== null &&
        marker.operationStageKey !== breakingOff.operationStageKey) {
      throw new StateInvariantError(`break-off marker ${marker.id} belongs to a different Operations Stage`);
    }
    if (breakingOff !== undefined && breakingOff.segmentKey !== null && marker.status === 'contact' &&
        marker.segmentKey !== breakingOff.segmentKey) {
      throw new StateInvariantError(`Contact marker ${marker.id} belongs to a different Movement Segment`);
    }
  }
}

function validateUnits(state: Readonly<CNAState>): void {
  for (const unit of Object.values(state.units)) {
    if (unit.id.length === 0 || state.units[unit.id] !== unit) {
      throw new StateInvariantError(`unit key mismatch for '${unit.id}'`);
    }
    if (unit.side !== 'axis' && unit.side !== 'commonwealth') {
      throw new StateInvariantError(`unit ${unit.id} has invalid side ${unit.side}`);
    }
    if (unit.hexId !== null && !isValidHexId(unit.hexId)) {
      throw new StateInvariantError(`unit ${unit.id} has invalid hex ID ${unit.hexId}`);
    }
    for (const parentId of [unit.assignedToUnitId, unit.attachedToUnitId]) {
      if (parentId === null) {
        continue;
      }
      if (parentId === unit.id) {
        throw new StateInvariantError(`unit ${unit.id} cannot be its own parent formation`);
      }
      if (!state.units[parentId]) {
        throw new StateInvariantError(`unit ${unit.id} references missing parent unit ${parentId}`);
      }
    }
    if (unit.attachedToUnitId !== null && unit.hexId !== null) {
      throw new StateInvariantError(
        `unit ${unit.id} is attached (19.41 counter removed) but has hexId ${unit.hexId}`,
      );
    }
    if (unit.formationChartRowId !== undefined && unit.formationChartRowId !== null &&
        typeof unit.formationChartRowId !== 'string') {
      throw new StateInvariantError(`unit ${unit.id} formationChartRowId must be a string or null (19.3)`);
    }
    if (unit.formationSymbolId !== undefined && unit.formationSymbolId !== null &&
        typeof unit.formationSymbolId !== 'string') {
      throw new StateInvariantError(`unit ${unit.id} formationSymbolId must be a string or null (19.3)`);
    }
    const capability = unit.capability;
    if (!Number.isFinite(capability.cpa) || capability.cpa < 0) {
      throw new StateInvariantError(`unit ${unit.id} has invalid CPA ${capability.cpa}`);
    }
    if (!Number.isFinite(capability.expendedCp) || capability.expendedCp < 0 ||
        !Number.isSafeInteger(capability.expendedCp * 2)) {
      throw new StateInvariantError(
        `unit ${unit.id} has invalid expended CP ${capability.expendedCp} (half-CP granularity required, SI-015)`,
      );
    }
    if (!Number.isSafeInteger(capability.cohesionLevel)) {
      throw new StateInvariantError(`unit ${unit.id} has non-integer cohesion level`);
    }
    if (!Number.isFinite(unit.stackingPoints) || unit.stackingPoints < 0) {
      throw new StateInvariantError(`unit ${unit.id} has invalid stacking points ${unit.stackingPoints}`);
    }
    if (!['active', 'disabled', 'destroyed', 'surrendered'].includes(unit.status)) {
      throw new StateInvariantError(`unit ${unit.id} has invalid status ${unit.status}`);
    }
    if (typeof unit.motorized !== 'boolean' || typeof unit.engineer !== 'boolean') {
      throw new StateInvariantError(`unit ${unit.id} motorized/engineer flags must be boolean`);
    }
    if (typeof unit.conductingTraining !== 'boolean') {
      throw new StateInvariantError(`unit ${unit.id} conductingTraining must be boolean`);
    }
    if (unit.rawDefensiveCaPoints !== null &&
        (!Number.isFinite(unit.rawDefensiveCaPoints) || unit.rawDefensiveCaPoints < 0)) {
      throw new StateInvariantError(`unit ${unit.id} has invalid rawDefensiveCaPoints`);
    }
    if (unit.combatUnit !== null && typeof unit.combatUnit !== 'boolean') {
      throw new StateInvariantError(`unit ${unit.id} combatUnit must be boolean or null`);
    }
    if (typeof unit.haltedByZocThisSegment !== 'boolean') {
      throw new StateInvariantError(`unit ${unit.id} haltedByZocThisSegment must be boolean`);
    }
    if (unit.hasMovedThisSegment !== undefined && typeof unit.hasMovedThisSegment !== 'boolean') {
      throw new StateInvariantError(`unit ${unit.id} hasMovedThisSegment must be boolean when present`);
    }
    if (unit.reserveStatus !== undefined && unit.reserveStatus !== null &&
        unit.reserveStatus !== 'reserve-I' && unit.reserveStatus !== 'reserve-II') {
      throw new StateInvariantError(
        `unit ${unit.id} reserveStatus must be 'reserve-I', 'reserve-II', or null when present (18.21)`,
      );
    }
    if (unit.releasedFromReserveStatus !== undefined && unit.releasedFromReserveStatus !== null &&
        unit.releasedFromReserveStatus !== 'reserve-I' && unit.releasedFromReserveStatus !== 'reserve-II') {
      throw new StateInvariantError(
        `unit ${unit.id} releasedFromReserveStatus must be 'reserve-I', 'reserve-II', or null when present (18.21)`,
      );
    }
    if (unit.releasedFromReserveAtCycle !== undefined && unit.releasedFromReserveAtCycle !== null &&
        (!Number.isSafeInteger(unit.releasedFromReserveAtCycle) || unit.releasedFromReserveAtCycle < 0)) {
      throw new StateInvariantError(
        `unit ${unit.id} releasedFromReserveAtCycle must be a non-negative integer or null when present (18.25)`,
      );
    }
    if (unit.reserveStatus != null && unit.releasedFromReserveStatus != null) {
      throw new StateInvariantError(
        `unit ${unit.id} cannot be in Reserve and released from Reserve at once (18.21/18.23/18.24)`,
      );
    }
    validateUnitBreakOffMarkers(state, unit);
  }
}

function validateFormations(state: Readonly<CNAState>): void {
  for (const formation of Object.values(state.formations)) {
    if (formation.id.length === 0 || state.formations[formation.id] !== formation) {
      throw new StateInvariantError(`formation key mismatch for '${formation.id}'`);
    }
    if (formation.side !== 'axis' && formation.side !== 'commonwealth') {
      throw new StateInvariantError(`formation ${formation.id} has invalid side ${formation.side}`);
    }
    if (formation.parentFormationId !== null) {
      const parent = state.formations[formation.parentFormationId];
      if (!parent) {
        throw new StateInvariantError(`formation ${formation.id} references missing parent ${formation.parentFormationId}`);
      }
      if (parent.side !== formation.side) {
        throw new StateInvariantError(`formation ${formation.id} parent side mismatch`);
      }
    }
    if (typeof formation.reserveStatus !== 'boolean') {
      throw new StateInvariantError(`formation ${formation.id} reserveStatus must be boolean`);
    }
  }
}

function validateSetupBlockers(state: Readonly<CNAState>): void {
  const seen = new Set<string>();
  for (const blocker of state.setupBlockers) {
    if (blocker.dataId.length === 0 || seen.has(blocker.dataId)) {
      throw new StateInvariantError(`missing or duplicate setup blocker data ID '${blocker.dataId}'`);
    }
    seen.add(blocker.dataId);
    if (blocker.description.length === 0 || blocker.sources.length === 0) {
      throw new StateInvariantError(`setup blocker '${blocker.dataId}' needs a description and sources`);
    }
  }
}

