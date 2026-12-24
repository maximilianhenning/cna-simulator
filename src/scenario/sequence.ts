import { deepFreeze } from '../engine/json.js';
import type { SourceReference } from './campaign.js';

export type SequenceNodeKind = 'stage' | 'phase' | 'segment' | 'step';
export type SequenceOrdering = 'sequential' | 'any-order';
export type SequenceActor = 'system' | 'player-a' | 'player-b' | 'both-players' | 'initiative-player' | 'phasing-player' | 'axis-player' | 'commonwealth-player' | 'allied-player';
export type SequenceRepeatType = 'player-b-swap' | 'segment-cycle';

export interface SequenceRepeat {
  type: SequenceRepeatType;
  minimumOccurrences: number;
  maximumOccurrences: number | null;
  requiresAllChildren: boolean;
}

export interface SequenceNode {
  id: string;
  parentId: string | null;
  order: number;
  kind: SequenceNodeKind;
  title: string;
  actors: readonly SequenceActor[];
  ordering: SequenceOrdering;
  conditionId: string | null;
  alternateConditionIds: readonly string[];
  repeats: readonly SequenceRepeat[];
  templateRef: string | null;
  projectRulingIds: readonly string[];
  sources: readonly SourceReference[];
}

export interface SequenceNodeOptions {
  actors?: readonly SequenceActor[];
  ordering?: SequenceOrdering;
  conditionId?: string | null;
  alternateConditionIds?: readonly string[];
  repeats?: readonly SequenceRepeat[];
  templateRef?: string | null;
  projectRulingIds?: readonly string[];
}

const s1 = (pdfPage: number, reference: string): SourceReference => ({ sourceId: 'S1', pdfPage, reference });
const s4 = (pdfPage: number, reference: string): SourceReference => ({ sourceId: 'S4', pdfPage, reference });

export const SEQUENCE_SOURCES = {
  air: s1(50, '33.0 Land/Air Game-Turn Sequence'),
  airContinuation: s1(51, '33.0 sequence continuation'),
  logistics: s1(66, '48.0 Sequence of Play'),
  logisticsContinuation: s1(67, '48.0 sequence continuation'),
  land: s1(12, '5.0 Land sequence continuation'),
  rail: s1(15, '8.7 Rail Movement of Land Units'),
  productionAddendum: s4(2, '20.72 correction'),
} as const;

export const SEQUENCE_PROJECT_RULINGS = {
  'SI-011': {
    communityConsensus: 'none-found',
    conditionId: 'no-combat-in-current-operations-stage',
    alternateConditionId: 'no-assault-by-phasing-player',
    resolution: 'Project decision: the combined Land + Air + Logistics campaign uses the stricter Logistics patrol condition, no combat in the current Operations Stage. The Air sequence no-assault wording is preserved as an alternate condition. This is not official errata.',
    sources: [s1(51, '33.0 M Patrol Phase'), s1(67, '48.0 M Patrol Phase')],
  },
} as const;

export const SEQUENCE_EDITORIAL_RESOLUTIONS = {
  nonPhasingPlayer: {
    actor: 'player-b',
    resolution: 'Use Player B, supported by the Air and Land sequences; the Logistics printing says Player A in this one label.',
    sources: [s1(50, '33.0 H.1 Movement Segment'), s1(12, '5.0 Movement Segment'), s1(66, '48.0 H.1 Movement Segment')],
  },
  railMovementCase: {
    caseId: '8.7',
    resolution: 'Use Case 8.7, the actual Rail Movement section and the Air sequence reference; Logistics Case 8.9 is Motorized Units/Trucks.',
    sources: [s1(15, '8.7 Rail Movement'), s1(16, '8.9 Motorized Units/Trucks'), s1(51, '33.0 K Commonwealth Rail Movement')],
  },
  commonwealthProductionPlanningLeadMonths: {
    months: 1,
    resolution: 'Use one month under the official S4 Case 20.72 correction, which also matches the Air sequence; the Logistics two-month printing is superseded.',
    sources: [SEQUENCE_SOURCES.productionAddendum, s1(50, '33.0 D Naval Convoy Arrival'), s1(66, '48.0 D Naval Convoy Arrival')],
  },
} as const;

const playerBSwap: SequenceRepeat = { type: 'player-b-swap', minimumOccurrences: 1, maximumOccurrences: 1, requiresAllChildren: true };
const segmentCycle: SequenceRepeat = { type: 'segment-cycle', minimumOccurrences: 1, maximumOccurrences: null, requiresAllChildren: true };

function node(
  id: string,
  parentId: string | null,
  order: number,
  kind: SequenceNodeKind,
  title: string,
  sources: readonly SourceReference[],
  options: SequenceNodeOptions = {},
): SequenceNode {
  return {
    id,
    parentId,
    order,
    kind,
    title,
    actors: options.actors ?? ['both-players'],
    ordering: options.ordering ?? 'sequential',
    conditionId: options.conditionId ?? null,
    alternateConditionIds: options.alternateConditionIds ?? [],
    repeats: options.repeats ?? [],
    templateRef: options.templateRef ?? null,
    projectRulingIds: options.projectRulingIds ?? [],
    sources,
  };
}

const bothAirLogistics = (airReference: string, logisticsReference: string): readonly SourceReference[] => [
  s1(50, airReference),
  s1(66, logisticsReference),
];

export const COMBINED_SEQUENCE_NODES: readonly SequenceNode[] = deepFreeze([
  node('initiative-determination', null, 1, 'stage', 'Initiative Determination Stage', bothAirLogistics('33.0 I', '48.0 I'), { actors: ['system'] }),
  node('strategic-air-planning', null, 2, 'stage', 'Strategic Air Planning Stage', bothAirLogistics('33.0 II', '48.0 II')),
  node('air-designation', 'strategic-air-planning', 1, 'phase', 'Designation Phase', bothAirLogistics('33.0 II.A', '48.0 II.A')),
  node('axis-malta-availability', 'strategic-air-planning', 2, 'phase', 'Axis Malta Availability Determination Phase', bothAirLogistics('33.0 II.B', '48.0 II.B'), { actors: ['axis-player'] }),
  node('strategic-mission-assignment', 'strategic-air-planning', 3, 'phase', 'Strategic Mission Assignment Phase', bothAirLogistics('33.0 II.C', '48.0 II.C')),
  node('malta-raid', 'strategic-air-planning', 4, 'phase', 'Malta Raid Phase', bothAirLogistics('33.0 II.D', '48.0 II.D'), { actors: ['axis-player'] }),
  node('naval-convoy-stage', null, 3, 'stage', 'Naval Convoy Stage', bothAirLogistics('33.0 III', '48.0 III')),
  node('naval-convoy-schedule', 'naval-convoy-stage', 1, 'phase', 'Naval Convoy Schedule Phase', bothAirLogistics('33.0 III.A', '48.0 III.A'), { actors: ['axis-player'] }),
  node('convoy-resolution', 'naval-convoy-stage', 2, 'phase', 'Convoy Resolution Phase', bothAirLogistics('33.0 III.B', '48.0 III.B')),
  node('convoy-reconnaissance', 'convoy-resolution', 1, 'segment', 'Naval Convoy Reconnaissance Segment', bothAirLogistics('33.0 III.B.1', '48.0 III.B.1'), { actors: ['allied-player'] }),
  node('convoy-lane-assignment', 'convoy-resolution', 2, 'segment', 'Convoy Lane Assignment Segment', bothAirLogistics('33.0 III.B.2', '48.0 III.B.2')),
  node('convoy-bombing', 'convoy-resolution', 3, 'segment', 'Convoy Bombing Segment', bothAirLogistics('33.0 III.B.3', '48.0 III.B.3')),
  node('stores-expenditure', null, 4, 'stage', 'Stores Expenditure Stage', [s1(66, '48.0 IV Stores Expenditure Stage')]),
  node('first-operations-stage', null, 5, 'stage', 'First Operations Stage', bothAirLogistics('33.0 IV', '48.0 V')),
  node('initiative-declaration', 'first-operations-stage', 1, 'phase', 'Initiative Declaration Phase', bothAirLogistics('33.0 IV.A', '48.0 V.A'), { actors: ['initiative-player'] }),
  node('weather-determination', 'first-operations-stage', 2, 'phase', 'Weather Determination Phase', bothAirLogistics('33.0 IV.B', '48.0 V.B'), { actors: ['initiative-player'] }),
  node('organization', 'first-operations-stage', 3, 'phase', 'Organization Phase', bothAirLogistics('33.0 IV.C', '48.0 V.C'), { ordering: 'any-order' }),
  node('water-distribution', 'organization', 1, 'segment', 'Water Distribution Segment', [s1(66, '48.0 V.C.1')]),
  node('reorganization', 'organization', 2, 'segment', 'Reorganization Segment', bothAirLogistics('33.0 IV.C.1', '48.0 V.C.2')),
  node('attrition', 'organization', 3, 'segment', 'Attrition Segment', [s1(66, '48.0 V.C.3')]),
  node('construction', 'organization', 4, 'segment', 'Construction Segment', bothAirLogistics('33.0 IV.C.2', '48.0 V.C.4')),
  node('construction-completion', 'construction', 1, 'step', 'Construction Completion Step', bothAirLogistics('33.0 IV.C.2.a', '48.0 V.C.4.a')),
  node('construction-initiation-continuation', 'construction', 2, 'step', 'Construction Initiation/Continuation Step', bothAirLogistics('33.0 IV.C.2.b', '48.0 V.C.4.b')),
  node('training', 'organization', 5, 'segment', 'Training Segment', bothAirLogistics('33.0 IV.C.3', '48.0 V.C.5')),
  node('training-completion', 'training', 1, 'step', 'Training Completion Step', bothAirLogistics('33.0 IV.C.3.a', '48.0 V.C.5.a')),
  node('training-initiation-continuation', 'training', 2, 'step', 'Training Initiation/Continuation Step', bothAirLogistics('33.0 IV.C.3.b', '48.0 V.C.5.b')),
  node('supply-distribution', 'organization', 6, 'segment', 'Supply Distribution Segment', bothAirLogistics('33.0 IV.C.4', '48.0 V.C.6')),
  node('tactical-shipping', 'organization', 7, 'segment', 'Tactical Shipping Segment', bothAirLogistics('33.0 IV.C.5', '48.0 V.C.7')),
  node('naval-convoy-arrival', 'first-operations-stage', 4, 'phase', 'Naval Convoy Arrival Phase', bothAirLogistics('33.0 IV.D', '48.0 V.D')),
  node('commonwealth-fleet', 'first-operations-stage', 5, 'phase', 'Commonwealth Fleet Phase', bothAirLogistics('33.0 IV.E', '48.0 V.E'), { actors: ['commonwealth-player'] }),
  node('fleet-assignment', 'commonwealth-fleet', 1, 'segment', 'Fleet Assignment Segment', bothAirLogistics('33.0 IV.E.1', '48.0 V.E.1'), { actors: ['commonwealth-player'] }),
  node('fleet-repair', 'commonwealth-fleet', 2, 'segment', 'Fleet Repair Segment', bothAirLogistics('33.0 IV.E.2', '48.0 V.E.2'), { actors: ['commonwealth-player'] }),
  node('land-support-air', 'first-operations-stage', 6, 'phase', 'Land Support Air Phase', bothAirLogistics('33.0 IV.F', '48.0 V.F'), { conditionId: 'land-support-missions-assigned' }),
  node('mission-assignment', 'land-support-air', 1, 'segment', 'Mission Assignment Segment', bothAirLogistics('33.0 IV.F.1', '48.0 V.F.1')),
  node('mission-deployment', 'land-support-air', 2, 'segment', 'Mission Deployment Segment', bothAirLogistics('33.0 IV.F.2', '48.0 V.F.2')),
  node('air-to-air-resolution', 'land-support-air', 3, 'segment', 'Air-to-Air Combat Resolution Segment', bothAirLogistics('33.0 IV.F.3', '48.0 V.F.3')),
  node('flak-resolution', 'land-support-air', 4, 'segment', 'Flak Resolution Segment', bothAirLogistics('33.0 IV.F.4', '48.0 V.F.4')),
  node('mission-completion', 'land-support-air', 5, 'segment', 'Mission Completion Segment', bothAirLogistics('33.0 IV.F.5', '48.0 V.F.5')),
  node('tactical-return-to-base', 'land-support-air', 6, 'segment', 'Return to Base Segment', bothAirLogistics('33.0 IV.F.6', '48.0 V.F.6')),
  node('tactical-maintenance', 'land-support-air', 7, 'segment', 'Tactical Maintenance Segment', bothAirLogistics('33.0 IV.F.7', '48.0 V.F.7')),
  node('reserve-designation', 'first-operations-stage', 7, 'phase', 'Reserve Designation Phase', bothAirLogistics('33.0 IV.G', '48.0 V.G'), { actors: ['player-a'], repeats: [playerBSwap] }),
  node('movement-combat', 'first-operations-stage', 8, 'phase', 'Movement and Combat Phase', bothAirLogistics('33.0 IV.H', '48.0 V.H'), { actors: ['player-a'], repeats: [segmentCycle, playerBSwap] }),
  node('movement', 'movement-combat', 1, 'segment', 'Movement Segment', bothAirLogistics('33.0 IV.H.1', '48.0 V.H.1'), { actors: ['player-a', 'player-b'] }),
  node('breakdown-determination', 'movement-combat', 2, 'segment', 'Breakdown Determination Segment', bothAirLogistics('33.0 IV.H.2', '48.0 V.H.2')),
  node('combat', 'movement-combat', 3, 'segment', 'Combat Segment', bothAirLogistics('33.0 IV.H.3', '48.0 V.H.3')),
  node('position-determination', 'combat', 1, 'step', 'Position Determination Step', bothAirLogistics('33.0 IV.H.3.a', '48.0 V.H.3.a')),
  node('barrage', 'combat', 2, 'step', 'Barrage Step', bothAirLogistics('33.0 IV.H.3.b', '48.0 V.H.3.b')),
  node('retreat-before-assault', 'combat', 3, 'step', 'Retreat Before Assault Step', bothAirLogistics('33.0 IV.H.3.c', '48.0 V.H.3.c'), { actors: ['player-b'] }),
  node('force-assignment', 'combat', 4, 'step', 'Force Assignment Step', bothAirLogistics('33.0 IV.H.3.d', '48.0 V.H.3.d')),
  node('anti-armor', 'combat', 5, 'step', 'Anti-Armor Step', [s1(50, '33.0 IV.H.3.e'), s1(51, '33.0 IV.H.3.e continuation'), s1(66, '48.0 V.H.3.e')]),
  node('close-assault', 'combat', 6, 'step', 'Close Assault Step', [s1(51, '33.0 IV.H.3.f'), s1(66, '48.0 V.H.3.f')]),
  node('reserve-release', 'movement-combat', 4, 'segment', 'Reserve Release Segment', [s1(51, '33.0 IV.H.4'), s1(66, '48.0 V.H.4')], { actors: ['player-a'] }),
  node('truck-convoy-movement', 'first-operations-stage', 9, 'phase', 'Truck Convoy Movement Phase', [s1(51, '33.0 J'), s1(66, '48.0 J')], { actors: ['player-a'], repeats: [playerBSwap] }),
  node('commonwealth-rail-movement', 'first-operations-stage', 10, 'phase', 'Commonwealth Rail Movement Phase', [s1(51, '33.0 K'), s1(66, '48.0 K')], { actors: ['commonwealth-player'], conditionId: 'player-a-commonwealth', repeats: [playerBSwap] }),
  node('repair', 'first-operations-stage', 11, 'phase', 'Repair Phase', [s1(51, '33.0 L'), s1(66, '48.0 L')], { actors: ['player-a'], repeats: [playerBSwap] }),
  node('towing', 'repair', 1, 'segment', 'Towing Segment', [s1(51, '33.0 L.1'), s1(66, '48.0 L.1')], { actors: ['player-a'] }),
  node('maintenance', 'repair', 2, 'segment', 'Maintenance Segment', [s1(51, '33.0 L.2'), s1(66, '48.0 L.2'), s1(67, '48.0 L.2 continuation')], { actors: ['player-a'] }),
  node('patrol', 'first-operations-stage', 12, 'phase', 'Patrol Phase', [s1(51, '33.0 M'), s1(67, '48.0 M')], { actors: ['phasing-player'], conditionId: 'no-combat-in-current-operations-stage', alternateConditionIds: ['no-assault-by-phasing-player'], repeats: [playerBSwap], projectRulingIds: ['SI-011'] }),
  node('second-operations-stage', null, 6, 'stage', 'Second Operations Stage', [s1(51, '33.0 V'), s1(67, '48.0 VI')], { templateRef: 'first-operations-stage' }),
  node('third-operations-stage', null, 7, 'stage', 'Third Operations Stage', [s1(51, '33.0 VI'), s1(67, '48.0 VII')], { templateRef: 'first-operations-stage' }),
  node('strategic-air-recovery', null, 8, 'stage', 'Strategic Air Recovery Stage', [s1(51, '33.0 VII'), s1(67, '48.0 VIII')]),
  node('strategic-return-to-base', 'strategic-air-recovery', 1, 'phase', 'Return to Base Phase', [s1(51, '33.0 VII.A'), s1(67, '48.0 VIII.A')]),
  node('strategic-aircraft-maintenance', 'strategic-air-recovery', 2, 'phase', 'Aircraft Maintenance Phase', [s1(51, '33.0 VII.B'), s1(67, '48.0 VIII.B')]),
  node('end-of-game-turn', null, 9, 'stage', 'End of Game-Turn', [s1(51, '33.0 VIII'), s1(67, '48.0 IX')], { actors: ['system'] }),
]);

export function getSequenceNode(id: string): SequenceNode {
  const node = COMBINED_SEQUENCE_NODES.find(candidate => candidate.id === id);
  if (!node) {
    throw new TypeError(`unknown sequence node ${id}`);
  }
  return node;
}

export function getSequenceChildren(parentId: string | null): readonly SequenceNode[] {
  if (parentId !== null) {
    getSequenceNode(parentId);
  }
  return COMBINED_SEQUENCE_NODES
    .filter(node => node.parentId === parentId)
    .slice()
    .sort((left, right) => left.order - right.order);
}

export function validateSequenceData(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  const siblingOrders = new Set<string>();
  for (const node of COMBINED_SEQUENCE_NODES) {
    if (ids.has(node.id)) {
      issues.push(`duplicate sequence node ID ${node.id}`);
    }
    ids.add(node.id);
    if (node.sources.length === 0) {
      issues.push(`${node.id}: missing sources`);
    }
    if (!Number.isSafeInteger(node.order) || node.order < 1) {
      issues.push(`${node.id}: invalid sibling order`);
    }
    const siblingKey = `${node.parentId ?? 'root'}:${node.order}`;
    if (siblingOrders.has(siblingKey)) {
      issues.push(`duplicate sibling order ${siblingKey}`);
    }
    siblingOrders.add(siblingKey);
    if (node.templateRef !== null && !COMBINED_SEQUENCE_NODES.some(candidate => candidate.id === node.templateRef)) {
      issues.push(`${node.id}: unknown template ${node.templateRef}`);
    }
  }
  for (const node of COMBINED_SEQUENCE_NODES) {
    const ancestors = new Set<string>([node.id]);
    let parentId = node.parentId;
    while (parentId !== null) {
      if (ancestors.has(parentId)) {
        issues.push(`${node.id}: cycle at ${parentId}`);
        break;
      }
      ancestors.add(parentId);
      const parent = COMBINED_SEQUENCE_NODES.find(candidate => candidate.id === parentId);
      if (!parent) {
        issues.push(`${node.id}: missing parent ${parentId}`);
        break;
      }
      parentId = parent.parentId;
    }
  }
  const expectedChildren: Readonly<Record<string, number>> = {
    'strategic-air-planning': 4,
    'naval-convoy-stage': 2,
    'convoy-resolution': 3,
    'first-operations-stage': 12,
    organization: 7,
    construction: 2,
    training: 2,
    'commonwealth-fleet': 2,
    'land-support-air': 7,
    'movement-combat': 4,
    combat: 6,
    repair: 2,
    'strategic-air-recovery': 2,
  };
  if (getSequenceChildren(null).length !== 9) {
    issues.push(`expected 9 root stages, found ${getSequenceChildren(null).length}`);
  }
  if (COMBINED_SEQUENCE_NODES.length !== 64) {
    issues.push(`expected 64 sequence nodes, found ${COMBINED_SEQUENCE_NODES.length}`);
  }
  for (const [parentId, count] of Object.entries(expectedChildren)) {
    const actual = getSequenceChildren(parentId).length;
    if (actual !== count) {
      issues.push(`${parentId}: expected ${count} children, found ${actual}`);
    }
  }
  return issues;
}
