import { deepFreeze } from '../engine/json.js';
import type { OperationsStage } from '../engine/types.js';
import type { SourceReference } from './campaign.js';

export interface WeaponSystem {
  weapon: string;
  quantity: number;
}

export type ToeSpecification =
  | { kind: 'normal'; code: 'N' }
  | { kind: 'weapons'; systems: readonly WeaponSystem[] };

export type OaArrival =
  | { kind: 'deployed'; code: 'D' }
  | { kind: 'scheduled'; operationStage: OperationsStage; turn: number };

export interface OaUnit {
  formationId: string;
  name: string;
  counterAbbreviation: string;
  idCode: string;
  toe: ToeSpecification;
  arrival: OaArrival;
  parentFormationId: string | null;
  source: SourceReference;
  additionalSources: readonly SourceReference[];
}

export interface OaFormation {
  id: string;
  name: string;
  type: 'semi-motorized';
  basicMorale: number;
  units: readonly OaUnit[];
  source: SourceReference;
}

const ADDENDA_3: SourceReference = { sourceId: 'S4', pdfPage: 3, reference: '4.44b OA addenda' };
const ADDENDA_4: SourceReference = { sourceId: 'S4', pdfPage: 4, reference: '4.44b OA addenda' };
const LIBYAN_TANK_COMMAND: SourceReference = { sourceId: 'S1', pdfPage: 149, reference: 'Libyan Tank Command OA' };
const N: ToeSpecification = { kind: 'normal', code: 'N' };
const D: OaArrival = { kind: 'deployed', code: 'D' };
const SIRTE_ARRIVAL: OaArrival = { kind: 'scheduled', operationStage: 3, turn: 10 };

function weapons(...systems: readonly WeaponSystem[]): ToeSpecification {
  return { kind: 'weapons', systems };
}

function unit(
  formationId: string,
  source: SourceReference,
  name: string,
  counterAbbreviation: string,
  idCode: string,
  toe: ToeSpecification,
  arrival: OaArrival,
  parentFormationId: string | null = null,
  additionalSources: readonly SourceReference[] = [],
): OaUnit {
  return {
    formationId,
    name,
    counterAbbreviation,
    idCode,
    toe,
    arrival,
    parentFormationId,
    source,
    additionalSources,
  };
}

function infantryRegiment(
  formationId: string,
  source: SourceReference,
  number: number,
  arrival: OaArrival,
): OaUnit[] {
  return [
    unit(formationId, source, `${number}th Infantry Regt HQ`, `${number}`, 'h', weapons({ weapon: '65/17 Gun', quantity: 1 }), arrival),
    unit(formationId, source, `I/${number} Infantry Bn`, `I/${number}`, 'u', N, arrival),
    unit(formationId, source, `II/${number} Infantry Bn`, `II/${number}`, 'u', N, arrival),
    unit(formationId, source, `III/${number} Infantry Bn`, `III/${number}`, 'u', N, arrival),
  ];
}

export const ITALIAN_OA_FORMATIONS: readonly OaFormation[] = deepFreeze([
  {
    id: '61-sirte',
    name: '61st Sirte Division',
    type: 'semi-motorized',
    basicMorale: -1,
    source: ADDENDA_3,
    units: [
      unit('61-sirte', ADDENDA_3, '61st Sirte Div HQ', '61 Srt', 'b', N, SIRTE_ARRIVAL),
      ...infantryRegiment('61-sirte', ADDENDA_3, 69, SIRTE_ARRIVAL),
      ...infantryRegiment('61-sirte', ADDENDA_3, 70, SIRTE_ARRIVAL),
      unit('61-sirte', ADDENDA_3, '61st Machinegun Bn', '61', 'bb', N, SIRTE_ARRIVAL),
      unit('61-sirte', ADDENDA_3, '61st Anti-tank Coy', '61', 'rr', weapons({ weapon: '47/32 Gun', quantity: 2 }), SIRTE_ARRIVAL),
      unit('61-sirte', ADDENDA_3, '43rd Artillery Regt', '43', 'kk', weapons(
        { weapon: '75/27 Gun', quantity: 6 },
        { weapon: '100/17 Howitzer', quantity: 3 },
        { weapon: 'Light AA', quantity: 6 },
      ), SIRTE_ARRIVAL),
      unit('61-sirte', ADDENDA_3, '61st Engineer Bn', '61', 'bbb', N, SIRTE_ARRIVAL),
      unit('61-sirte', ADDENDA_3, '61st Bersaglieri Mitrg Coy', '61 Brs', 'aaa', N, SIRTE_ARRIVAL),
    ],
  },
  {
    id: '62-marmarica',
    name: '62nd Marmarica Division',
    type: 'semi-motorized',
    basicMorale: -1,
    source: ADDENDA_3,
    units: [
      unit('62-marmarica', ADDENDA_3, '62nd Marmarica Div HQ', '62 Mrm', 'b', N, D),
      ...infantryRegiment('62-marmarica', ADDENDA_3, 115, D),
      ...infantryRegiment('62-marmarica', ADDENDA_3, 116, D),
      unit('62-marmarica', ADDENDA_3, '62nd Machinegun Bn', '62', 'bb', N, D),
      unit('62-marmarica', ADDENDA_3, '62nd Anti-tank Coy', '62', 'rr', weapons({ weapon: '47/32 Gun', quantity: 2 }), D),
      unit('62-marmarica', ADDENDA_3, '44th Artillery Regt', '44', 'kk', weapons(
        { weapon: '75/27 Gun', quantity: 6 },
        { weapon: '105/28 Gun', quantity: 3 },
        { weapon: 'Light AA', quantity: 3 },
      ), D),
      unit('62-marmarica', ADDENDA_3, '62nd Engineer Bn', '62', 'bbb', N, D),
      unit('62-marmarica', ADDENDA_3, 'LXII(L) Tank Bn', 'LXII(L)', 'k', weapons({ weapon: 'CV33', quantity: 9 }), D, 'libyan-tank-command', [LIBYAN_TANK_COMMAND]),
    ],
  },
  {
    id: '63-cirene',
    name: '63rd Cirene Division',
    type: 'semi-motorized',
    basicMorale: -1,
    source: ADDENDA_4,
    units: [
      unit('63-cirene', ADDENDA_4, '63rd Cirene Div HQ', '63 Cir', 'b', N, D),
      ...infantryRegiment('63-cirene', ADDENDA_4, 157, D),
      ...infantryRegiment('63-cirene', ADDENDA_4, 158, D),
      unit('63-cirene', ADDENDA_4, '63rd Machinegun Bn', '63', 'bb', N, D),
      unit('63-cirene', ADDENDA_4, '63rd Anti-tank Coy', '63', 'rr', weapons({ weapon: '47/32 Gun', quantity: 2 }), D),
      unit('63-cirene', ADDENDA_4, '45th Artillery Regt', '45', 'kk', weapons(
        { weapon: '75/18 Gun-Howitzer', quantity: 6 },
        { weapon: '100/17 Howitzer', quantity: 3 },
        { weapon: 'Light AA', quantity: 3 },
      ), D),
      unit('63-cirene', ADDENDA_4, '63rd Engineer Bn', '63', 'bbb', N, D),
      unit('63-cirene', ADDENDA_4, '63rd Bersaglieri Mitrg Coy', '63 Brs', 'aaa', N, D),
      unit('63-cirene', ADDENDA_4, 'LXIII(L) Tank Bn', 'LXIII(L)', 'k', weapons({ weapon: 'CV33', quantity: 9 }), D, 'libyan-tank-command', [LIBYAN_TANK_COMMAND]),
    ],
  },
]);

export const ITALIAN_OA_UNITS: readonly OaUnit[] = ITALIAN_OA_FORMATIONS.flatMap(formation => formation.units);

export function getOaUnitId(formationId: string, unitName: string): string {
  const slug = unitName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!formationId || !slug) {
    throw new TypeError('OA unit ID requires a formation ID and unit name');
  }
  return `${formationId}:${slug}`;
}

export function getItalianOaFormation(formationId: string): OaFormation {
  const formation = ITALIAN_OA_FORMATIONS.find(candidate => candidate.id === formationId);
  if (!formation) {
    throw new TypeError(`unknown Italian OA formation ${formationId}`);
  }
  return formation;
}

export function validateItalianOaData(): string[] {
  const issues: string[] = [];
  const expectedCounts: Readonly<Record<string, number>> = { '61-sirte': 14, '62-marmarica': 14, '63-cirene': 15 };
  const formationIds = new Set<string>();
  const unitIds = new Set<string>();
  for (const formation of ITALIAN_OA_FORMATIONS) {
    if (formationIds.has(formation.id)) {
      issues.push(`duplicate formation ID ${formation.id}`);
    }
    formationIds.add(formation.id);
    if (formation.units.length !== expectedCounts[formation.id]) {
      issues.push(`${formation.id}: expected ${expectedCounts[formation.id]} units, found ${formation.units.length}`);
    }
    if (formation.basicMorale !== -1 || formation.type !== 'semi-motorized') {
      issues.push(`${formation.id}: formation characteristics do not match the addenda`);
    }
    for (const unit of formation.units) {
      const id = getOaUnitId(formation.id, unit.name);
      if (unitIds.has(id)) {
        issues.push(`duplicate OA unit ID ${id}`);
      }
      unitIds.add(id);
      if (unit.formationId !== formation.id || !unit.counterAbbreviation || !unit.idCode) {
        issues.push(`${id}: incomplete unit identity`);
      }
      if (unit.arrival.kind === 'scheduled' && (
        unit.arrival.turn < 1 || unit.arrival.turn > 111 ||
        unit.arrival.operationStage < 1 || unit.arrival.operationStage > 3
      )) {
        issues.push(`${id}: invalid scheduled arrival`);
      }
      if (unit.toe.kind === 'weapons') {
        for (const system of unit.toe.systems) {
          if (!system.weapon || !Number.isSafeInteger(system.quantity) || system.quantity <= 0) {
            issues.push(`${id}: invalid weapon system`);
          }
        }
      }
    }
  }
  return issues;
}
