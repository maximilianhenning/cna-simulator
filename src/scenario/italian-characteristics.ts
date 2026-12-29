import { deepFreeze } from '../engine/json.js';
import type { SourceReference } from './campaign.js';
import type { OaUnit, WeaponSystem } from './italian-oa.js';
import { getItalianChartUnitCharacteristics } from './charts/unit-characteristics-italian.js';

export interface PrintedNumericValue {
  value: number;
  parenthesized: boolean;
}

export type CharacteristicRating = PrintedNumericValue | null;

export interface ItalianUnitCharacteristics {
  idCode: string;
  unitType: string;
  cpa: number;
  cpaQualifier: 'none';
  antiAir: CharacteristicRating;
  barrage: CharacteristicRating;
  antiArmor: CharacteristicRating;
  vulnerability: CharacteristicRating;
  armorProtection: CharacteristicRating;
  closeAssaultOffensive: CharacteristicRating;
  closeAssaultDefensive: CharacteristicRating;
  maximumToe: PrintedNumericValue;
  source: SourceReference;
  corroboratingSource: SourceReference;
}

export type ResolvedItalianToe =
  | { kind: 'normal'; code: 'N'; quantity: number; parenthesized: boolean }
  | { kind: 'weapons'; systems: readonly WeaponSystem[] };

export const ITALIAN_CHARACTERISTICS_SOURCES = {
  headquartersAndInfantry: { sourceId: 'S1', pdfPage: 169, reference: '4.46b Italian Unit Characteristics Chart' },
  supportUnits: { sourceId: 'S1', pdfPage: 170, reference: '4.46b Italian Unit Characteristics Chart continuation and key' },
  duplicateChart: { sourceId: 'S1', pdfPage: 136, reference: '4.46b duplicate Italian Unit Characteristics Chart' },
  normalToe: { sourceId: 'S1', pdfPage: 147, reference: '4.44b OA chart explanation, N' },
  parenthesizedRatings: { sourceId: 'S1', pdfPage: 6, reference: '3.4 Units with Parenthesized Strengths' },
  parenthesizedClarification: { sourceId: 'S4', pdfPage: 1, reference: '3.4 clarification' },
} as const satisfies Record<string, SourceReference>;

const value = (numericValue: number, parenthesized = false): PrintedNumericValue => ({ value: numericValue, parenthesized });
const NA: CharacteristicRating = null;

function characteristics(
  idCode: string,
  unitType: string,
  cpa: number,
  closeAssaultOffensive: CharacteristicRating,
  closeAssaultDefensive: CharacteristicRating,
  maximumToe: PrintedNumericValue,
  source: SourceReference,
): ItalianUnitCharacteristics {
  return {
    idCode,
    unitType,
    cpa,
    cpaQualifier: 'none',
    antiAir: NA,
    barrage: NA,
    antiArmor: NA,
    vulnerability: NA,
    armorProtection: NA,
    closeAssaultOffensive,
    closeAssaultDefensive,
    maximumToe,
    source,
    corroboratingSource: ITALIAN_CHARACTERISTICS_SOURCES.duplicateChart,
  };
}

// Issue #40 reconciliation: rows b, u, and bb are first-page (S1 PDF 169) rows of chart 4.46b,
// transcribed in full in ./charts/unit-characteristics-italian.ts. The legacy rows are derived
// from that single source of truth instead of duplicated literals; the verified values are
// unchanged (asserted equal by test/charts/unit-characteristics-italian.test.ts). The legacy
// module keeps its original primary source (S1 PDF 169), its corroborating duplicate printing
// (S1 PDF 136), and cpaQualifier 'none' exactly as before.
function fromChartRow(idCode: string): ItalianUnitCharacteristics {
  const chartRow = getItalianChartUnitCharacteristics(idCode);
  if (chartRow.maximumToe === null) {
    throw new TypeError(`chart 4.46b row ${idCode} has no numeric maximum TOE`);
  }
  return {
    idCode: chartRow.idCode,
    unitType: chartRow.unitType,
    cpa: chartRow.cpa,
    cpaQualifier: 'none',
    antiAir: chartRow.antiAir,
    barrage: chartRow.barrage,
    antiArmor: chartRow.antiArmor,
    vulnerability: chartRow.vulnerability,
    armorProtection: chartRow.armorProtection,
    closeAssaultOffensive: chartRow.closeAssaultOffensive,
    closeAssaultDefensive: chartRow.closeAssaultDefensive,
    maximumToe: chartRow.maximumToe,
    source: ITALIAN_CHARACTERISTICS_SOURCES.headquartersAndInfantry,
    corroboratingSource: ITALIAN_CHARACTERISTICS_SOURCES.duplicateChart,
  };
}

export const ITALIAN_UNIT_CHARACTERISTICS: readonly ItalianUnitCharacteristics[] = deepFreeze([
  fromChartRow('b'),
  fromChartRow('u'),
  fromChartRow('bb'),
  characteristics(
    'aaa',
    'Reconnaissance Company-Eq',
    25,
    value(4),
    value(3),
    value(1),
    ITALIAN_CHARACTERISTICS_SOURCES.supportUnits,
  ),
  characteristics(
    'bbb',
    'Engineer Battalion-Eq',
    25,
    value(0),
    value(1, true),
    value(1, true),
    ITALIAN_CHARACTERISTICS_SOURCES.supportUnits,
  ),
]);

export function getItalianUnitCharacteristics(idCode: string): ItalianUnitCharacteristics {
  const characteristics = ITALIAN_UNIT_CHARACTERISTICS.find(candidate => candidate.idCode === idCode);
  if (!characteristics) {
    throw new TypeError(`unknown or not yet transcribed Italian characteristics ID code ${idCode}`);
  }
  return characteristics;
}

export function resolveItalianOaUnitToe(unit: OaUnit): ResolvedItalianToe {
  if (unit.toe.kind === 'weapons') {
    return { kind: 'weapons', systems: unit.toe.systems };
  }
  const characteristics = getItalianUnitCharacteristics(unit.idCode);
  return {
    kind: 'normal',
    code: 'N',
    quantity: characteristics.maximumToe.value,
    parenthesized: characteristics.maximumToe.parenthesized,
  };
}

export function validateItalianCharacteristicsData(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const characteristics of ITALIAN_UNIT_CHARACTERISTICS) {
    if (ids.has(characteristics.idCode)) {
      issues.push(`duplicate Italian characteristics ID code ${characteristics.idCode}`);
    }
    ids.add(characteristics.idCode);
    if (!Number.isSafeInteger(characteristics.cpa) || characteristics.cpa < 0) {
      issues.push(`${characteristics.idCode}: invalid CPA`);
    }
    if (!Number.isSafeInteger(characteristics.maximumToe.value) || characteristics.maximumToe.value <= 0) {
      issues.push(`${characteristics.idCode}: invalid maximum TOE`);
    }
  }
  for (const required of ['b', 'u', 'bb', 'aaa', 'bbb']) {
    if (!ids.has(required)) {
      issues.push(`missing required Italian characteristics ID code ${required}`);
    }
  }
  return issues;
}
