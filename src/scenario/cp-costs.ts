import { deepFreeze } from '../engine/json.js';
import type { SourceReference } from './campaign.js';

export type CpCost =
  | { kind: 'fixed'; cp: number }
  | { kind: 'plus-tec'; baseCp: number | 'CPA' }
  | { kind: 'cpa-fraction'; numerator: number; denominator: number; rounding: 'ceiling' }
  | { kind: 'choice'; options: readonly CpCost[] };

export type CpPayer = 'acting-unit' | 'defending-unit' | 'parent-and-acting-unit-each';

export interface CpCostRow {
  id: string;
  ruleId: string;
  printedRowId: string;
  printedAction: string;
  variant: string | null;
  cost: CpCost;
  payer: CpPayer;
  asterisk: boolean;
  source: SourceReference;
  additionalSources: readonly SourceReference[];
  projectRulingIds: readonly string[];
}

export interface CpCostRowOptions {
  payer?: CpPayer;
  asterisk?: boolean;
  additionalSources?: readonly SourceReference[];
  projectRulingIds?: readonly string[];
  variant?: string | null;
}

export const CP_COST_SOURCE: SourceReference = { sourceId: 'S1', pdfPage: 96, reference: '6.3 Capability Point Expenditure Summary' };
export const CP_COST_CASE_SOURCES = {
  attachmentAssigned: { sourceId: 'S1', pdfPage: 29, reference: '19.41' },
  attachmentUnassigned: { sourceId: 'S1', pdfPage: 29, reference: '19.42' },
  detachment: { sourceId: 'S1', pdfPage: 29, reference: '19.43-19.44' },
  replacements: { sourceId: 'S1', pdfPage: 30, reference: '19.68' },
  segmentBreakingOff: { sourceId: 'S1', pdfPage: 14, reference: '8.15' },
  breakingOffContact: { sourceId: 'S1', pdfPage: 15, reference: '8.65' },
  breakingOffEngaged: { sourceId: 'S1', pdfPage: 15, reference: '8.66' },
  supplyDumpConstruction: { sourceId: 'S1', pdfPage: 37, reference: '24.9' },
  supplyDumpDemolition: { sourceId: 'S1', pdfPage: 74, reference: '54.14' },
  airdrop: { sourceId: 'S1', pdfPage: 60, reference: '42.41-42.48' },
  airdropAddendum: { sourceId: 'S4', pdfPage: 2, reference: '42.47 addition' },
  commandoSeaTransport: { sourceId: 'S1', pdfPage: 40, reference: '27.83' },
} as const satisfies Record<string, SourceReference>;

export const CP_COST_PROJECT_RULINGS = {
  'SI-009': {
    communityConsensus: 'none-found',
    resolution: 'Project decision: the grouped printed 3/2 supply-dump entry means real or dummy dump 3 CP and non-dump 2 CP, not 1.5 CP. Case 24.9 explicitly supports 3 CP for real and dummy dumps. This is not official errata.',
    sources: [CP_COST_SOURCE, CP_COST_CASE_SOURCES.supplyDumpConstruction],
  },
  'SI-010': {
    communityConsensus: 'none-found',
    resolution: 'Project decision: Addenda 42.47 establishes a minimum total of 5 expended CP after any airdrop, rather than adding 5 to the chart cost. Thus 0 becomes 5, 5 remains 5, and higher existing expenditure is unchanged. This is not official errata.',
    sources: [CP_COST_SOURCE, CP_COST_CASE_SOURCES.airdropAddendum],
  },
} as const;

export const AIRDROP_ADDENDUM = {
  minimumTotalExpendedCp: 5,
  projectRulingId: 'SI-010',
  source: CP_COST_CASE_SOURCES.airdropAddendum,
} as const;

export const CP_DEFENDING_REBATE = {
  maximumFinalAdjustedDifferential: -4,
  reacquiredCp: 2,
  requiresNotBarraged: true,
  requiresNotEngagedInBarrage: true,
  source: CP_COST_SOURCE,
} as const;

const fixed = (cp: number): CpCost => ({ kind: 'fixed', cp });
const tec = (baseCp: number | 'CPA'): CpCost => ({ kind: 'plus-tec', baseCp });
const fraction = (numerator: number, denominator: number): CpCost => ({ kind: 'cpa-fraction', numerator, denominator, rounding: 'ceiling' });

function row(
  id: string,
  printedRowId: string,
  printedAction: string,
  cost: CpCost,
  options: CpCostRowOptions = {},
): CpCostRow {
  return {
    id,
    ruleId: `cna.6.3.${id}`,
    printedRowId,
    printedAction,
    variant: options.variant ?? null,
    cost,
    payer: options.payer ?? 'acting-unit',
    asterisk: options.asterisk ?? false,
    source: CP_COST_SOURCE,
    additionalSources: options.additionalSources ?? [],
    projectRulingIds: options.projectRulingIds ?? [],
  };
}

const parent = { payer: 'parent-and-acting-unit-each' } as const;
const defender = { payer: 'defending-unit' } as const;

export const CP_COST_ROWS: readonly CpCostRow[] = deepFreeze([
  row('detach-unit', 'detach', 'Detach a unit (Parent Formation and detaching unit)', fixed(1), { ...parent, additionalSources: [CP_COST_CASE_SOURCES.detachment] }),
  row('attach-assigned-unit', 'attach-assigned', 'Attach an assigned unit (Parent Formation and attaching unit)', fixed(1), { ...parent, additionalSources: [CP_COST_CASE_SOURCES.attachmentAssigned] }),
  row('attach-unassigned-unit', 'attach-unassigned', 'Attach an unassigned unit (Parent Formation and attaching unit)', fixed(2), { ...parent, additionalSources: [CP_COST_CASE_SOURCES.attachmentUnassigned] }),
  row('absorb-replacement-toe', 'absorb-replacements', 'Absorb 2 TOE Replacement Strength Points (PF + absorbing unit)', fixed(1), { ...parent, additionalSources: [CP_COST_CASE_SOURCES.replacements] }),
  row('enter-non-minefield', 'enter-non-minefield', 'Enter a non-minefield hex', tec(0)),
  row('enter-friendly-minefield-engineer', 'enter-friendly-minefield-engineer', 'Any unit with an Eng unit', tec(0)),
  row('enter-friendly-minefield-nonmotorized-no-engineer', 'enter-friendly-minefield-nonmotorized-no-engineer', 'Non-motorized unit, no Eng unit', tec(1)),
  row('enter-friendly-minefield-motorized-no-engineer', 'enter-friendly-minefield-motorized-no-engineer', 'Motorized unit, no Eng unit', tec(4)),
  row('enter-enemy-minefield-nonmotorized-engineer', 'enter-enemy-minefield-nonmotorized-engineer', 'Non-motorized unit with an Eng unit', tec(2)),
  row('enter-enemy-minefield-motorized-engineer', 'enter-enemy-minefield-motorized-engineer', 'Motorized unit with an Eng unit', tec(4)),
  row('enter-enemy-minefield-nonmotorized-no-engineer', 'enter-enemy-minefield-nonmotorized-no-engineer', 'Non-motorized unit, no Eng unit', tec(4)),
  row('enter-enemy-minefield-motorized-no-engineer', 'enter-enemy-minefield-motorized-no-engineer', 'Motorized unit, no Eng unit', tec('CPA')),
  row('break-contact', 'break-contact', 'Break Contact', fixed(2), { additionalSources: [CP_COST_CASE_SOURCES.segmentBreakingOff, CP_COST_CASE_SOURCES.breakingOffContact] }),
  row('disengage', 'disengage', 'Disengage', fixed(4), { additionalSources: [CP_COST_CASE_SOURCES.segmentBreakingOff, CP_COST_CASE_SOURCES.breakingOffEngaged] }),
  row('place-in-reserve', 'reserve', 'Be placed in Reserve', fixed(0)),
  row('phasing-barrage-or-assault', 'phasing-barrage-assault', 'Barrage and/or an Assault other than a Probe', fixed(5)),
  row('phasing-undergo-barrage', 'phasing-undergo-barrage', 'Undergo a Barrage', fixed(3)),
  row('phasing-probe', 'phasing-probe', 'Probe', fixed(2)),
  row('nonphasing-barrage-or-defend-assault', 'nonphasing-barrage-defend', 'Barrage and/or undergo a Barrage and/or defend against an Assault other than a Probe', fixed(3), { ...defender, asterisk: true }),
  row('nonphasing-defend-probe', 'nonphasing-defend-probe', 'Defend against a Probe', fixed(2), { ...defender, asterisk: true }),
  row('patrol', 'patrol', 'Patrol', fixed(0)),
  row('desert-raider-raid', 'desert-raider-raid', 'Desert Raider Raid', fixed(5)),
  row('poison-water', 'poison-water', 'Attempt to Poison a water source', fixed(1)),
  row('sweeten-water', 'sweeten-water', 'Attempt to sweeten a poisoned water source', fixed(5)),
  row('blow-supply-dump', 'blow-supply-dump', 'Attempt to blow a supply dump', fraction(1, 3), { additionalSources: [CP_COST_CASE_SOURCES.supplyDumpDemolition] }),
  row('organization-draw-water-load-unload', 'organization-draw-load', 'Draw water, load/unload troops and/or supplies on trucks during an Organization Phase', fixed(0)),
  row('draw-water-outside-organization', 'draw-water-outside', 'Draw Water other than during an Organization Phase', fixed(1)),
  row('load-unload-outside-organization', 'load-unload-outside', 'Load/Unload troops and/or supplies on trucks other than during an Organization Phase', fixed(2)),
  row('construct-real-or-dummy-supply-dump', 'construct-supply-dump', 'Construct a Real or Dummy/Non-Dump Supply Dump', fixed(3), { variant: 'real-or-dummy', additionalSources: [CP_COST_CASE_SOURCES.supplyDumpConstruction], projectRulingIds: ['SI-009'] }),
  row('construct-non-dump-supply-dump', 'construct-supply-dump', 'Construct a Real or Dummy/Non-Dump Supply Dump', fixed(2), { variant: 'non-dump', projectRulingIds: ['SI-009'] }),
  row('construct-demolish-other', 'construct-demolish-other', 'Construction/Demolition of items other than Supply Dumps', fixed(0)),
  row('railroad-interport-troops', 'railroad-interport-troops', 'Railroad or inter port transport of troops', fixed(0)),
  row('air-transport-troops', 'air-transport-troops', 'Transport of troops by air', fixed(0)),
  row('paradrop-paratroops', 'paradrop-paratroops', 'Paradrop paratroops', fixed(0), { additionalSources: [CP_COST_CASE_SOURCES.airdrop, CP_COST_CASE_SOURCES.airdropAddendum], projectRulingIds: ['SI-010'] }),
  row('paradrop-commandos', 'paradrop-commandos', 'Paradrop commandos', fixed(5), { additionalSources: [CP_COST_CASE_SOURCES.airdrop, CP_COST_CASE_SOURCES.airdropAddendum], projectRulingIds: ['SI-010'] }),
  row('commando-amphibious-landing', 'commando-amphibious-landing', 'Commando amphibious landing', { kind: 'choice', options: [fixed(5), tec(10)] }, { additionalSources: [CP_COST_CASE_SOURCES.commandoSeaTransport] }),
  row('ready-airplanes', 'ready-airplanes', 'Ready airplanes', fixed(10)),
]);

export function getCpCostRow(id: string): CpCostRow {
  const row = CP_COST_ROWS.find(candidate => candidate.id === id);
  if (!row) {
    throw new TypeError(`unknown CP cost row ${id}`);
  }
  return row;
}

export function supplyDumpBaseCp(basicCpa: number): number {
  assertNonNegativeInteger(basicCpa, 'basic CPA');
  return Math.ceil(basicCpa / 3);
}

export function reacquireDefendingCp(
  expendedCp: number,
  finalAdjustedDifferential: number,
  wasBarraged: boolean,
  engagedInBarrage: boolean,
): number {
  assertNonNegativeInteger(expendedCp, 'expended CP');
  if (!Number.isSafeInteger(finalAdjustedDifferential)) {
    throw new RangeError(`final adjusted differential must be a safe integer; received ${finalAdjustedDifferential}`);
  }
  if (typeof wasBarraged !== 'boolean' || typeof engagedInBarrage !== 'boolean') {
    throw new TypeError('barrage flags must be boolean');
  }
  if (finalAdjustedDifferential > CP_DEFENDING_REBATE.maximumFinalAdjustedDifferential || wasBarraged || engagedInBarrage) {
    return 0;
  }
  return Math.min(expendedCp, CP_DEFENDING_REBATE.reacquiredCp);
}

export function applyAirdropCpConsideration(expendedCp: number): number {
  assertNonNegativeInteger(expendedCp, 'expended CP');
  return Math.max(expendedCp, AIRDROP_ADDENDUM.minimumTotalExpendedCp);
}

export function validateCpCostData(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  const printedRows = new Set<string>();
  for (const row of CP_COST_ROWS) {
    if (ids.has(row.id)) {
      issues.push(`duplicate CP cost row ID ${row.id}`);
    }
    ids.add(row.id);
    printedRows.add(row.printedRowId);
    validateCost(row.cost, row.id, issues);
  }
  if (CP_COST_ROWS.length !== 37) {
    issues.push(`expected 37 normalized CP cost rows, found ${CP_COST_ROWS.length}`);
  }
  if (printedRows.size !== 36) {
    issues.push(`expected 36 printed CP cost rows, found ${printedRows.size}`);
  }
  return issues;
}

function validateCost(cost: CpCost, rowId: string, issues: string[]): void {
  if (cost.kind === 'fixed') {
    if (!Number.isSafeInteger(cost.cp) || cost.cp < 0) {
      issues.push(`${rowId}: invalid fixed CP cost`);
    }
  } else if (cost.kind === 'plus-tec') {
    if (cost.baseCp !== 'CPA' && (!Number.isSafeInteger(cost.baseCp) || cost.baseCp < 0)) {
      issues.push(`${rowId}: invalid TEC base cost`);
    }
  } else if (cost.kind === 'cpa-fraction') {
    if (!Number.isSafeInteger(cost.numerator) || cost.numerator <= 0 || !Number.isSafeInteger(cost.denominator) || cost.denominator <= 0) {
      issues.push(`${rowId}: invalid CPA fraction`);
    }
  } else if (cost.options.length === 0) {
    issues.push(`${rowId}: empty CP cost choice`);
  } else {
    for (const option of cost.options) {
      validateCost(option, rowId, issues);
    }
  }
}

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer; received ${value}`);
  }
}
