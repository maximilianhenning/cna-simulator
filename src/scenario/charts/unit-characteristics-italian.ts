import type { SourceReference } from '../campaign.js';

export const ITALIAN_CHARACTERISTICS_CHART_SOURCES = {
  chart: { sourceId: 'S1', pdfPage: 169, reference: 'chart 4.46b Italian Unit Characteristics Chart, first page, rows a–hh' },
  duplicateChart: { sourceId: 'S6.6', pdfPage: 26, reference: 'chart 4.46b Italian Unit Characteristics Chart, first page, rows a–hh (duplicate printing)' },
  continuationKey: { sourceId: 'S1', pdfPage: 170, reference: 'chart 4.46b Italian Unit Characteristics Chart continuation page and Key defining footnote markers (out of scope for this transcription)' },
} as const satisfies Record<string, SourceReference>;

export interface PrintedNumericValue {
  value: number;
  parenthesized: boolean;
}

export type CharacteristicRating = PrintedNumericValue | null;

export type ItalianUnitGroup =
  | 'Headquarters'
  | 'Tank Bn-Eq'
  | 'Infantry Bde-Eq'
  | 'Infantry Bn-Eq'
  | 'Infantry Coy-Eq';

export interface ItalianChartUnitCharacteristics {
  idCode: string;
  unitType: ItalianUnitGroup;
  cpa: number;
  /** CPA exactly as printed, preserving footnote/suffix markers ('30*', '20*', '10+', '8+'). */
  printedCpa: string;
  antiAir: CharacteristicRating;
  barrage: CharacteristicRating;
  antiArmor: CharacteristicRating;
  vulnerability: CharacteristicRating;
  armorProtection: CharacteristicRating;
  closeAssaultOffensive: CharacteristicRating;
  closeAssaultDefensive: CharacteristicRating;
  /** Structured Close Maximum TOE; null where the cell prints only a dash. */
  maximumToe: PrintedNumericValue | null;
  /** Close Maximum TOE cell exactly as printed ('(1)', '4', '10', …). */
  printedMaximumToe: string;
  /** Verbatim assigned-TOE note printed with the row; null when the row has none. */
  assignedToeNote: string | null;
  source: SourceReference;
  corroboratingSource: SourceReference;
}

export interface ItalianCharacteristicsSourceNote {
  text: string;
  source: SourceReference;
}

const NA: CharacteristicRating = null;

const rating = (value: number, parenthesized = false): CharacteristicRating => ({ value, parenthesized });
const toe = (value: number, parenthesized = false): PrintedNumericValue => ({ value, parenthesized });

interface RowInput {
  idCode: string;
  unitType: ItalianUnitGroup;
  printedCpa: string;
  cpa: number;
  antiAir?: CharacteristicRating;
  barrage?: CharacteristicRating;
  antiArmor?: CharacteristicRating;
  vulnerability?: CharacteristicRating;
  armorProtection?: CharacteristicRating;
  closeAssaultOffensive?: CharacteristicRating;
  closeAssaultDefensive?: CharacteristicRating;
  printedMaximumToe: string;
  maximumToe: PrintedNumericValue;
  assignedToeNote?: string | null;
}

function row(input: RowInput): ItalianChartUnitCharacteristics {
  const { idCode } = input;
  return {
    idCode,
    unitType: input.unitType,
    cpa: input.cpa,
    printedCpa: input.printedCpa,
    antiAir: input.antiAir ?? NA,
    barrage: input.barrage ?? NA,
    antiArmor: input.antiArmor ?? NA,
    vulnerability: input.vulnerability ?? NA,
    armorProtection: input.armorProtection ?? NA,
    closeAssaultOffensive: input.closeAssaultOffensive ?? NA,
    closeAssaultDefensive: input.closeAssaultDefensive ?? NA,
    maximumToe: input.maximumToe,
    printedMaximumToe: input.printedMaximumToe,
    assignedToeNote: input.assignedToeNote ?? null,
    source: {
      sourceId: 'S1',
      pdfPage: 169,
      reference: `chart 4.46b Italian Unit Characteristics Chart, first page, row ${idCode}`,
    },
    corroboratingSource: {
      sourceId: 'S6.6',
      pdfPage: 26,
      reference: `chart 4.46b Italian Unit Characteristics Chart, first page, row ${idCode} (duplicate printing)`,
    },
  };
}

export const ITALIAN_CHART_UNIT_CHARACTERISTICS: readonly ItalianChartUnitCharacteristics[] = [
  row({ idCode: 'a', unitType: 'Headquarters', printedCpa: '45', cpa: 45, printedMaximumToe: '(1)', maximumToe: toe(1, true), assignedToeNote: 'may assign one reconnaissance TOE Strength Point' }),
  row({ idCode: 'b', unitType: 'Headquarters', printedCpa: '30', cpa: 30, closeAssaultOffensive: rating(0), closeAssaultDefensive: rating(1, true), printedMaximumToe: '(1)', maximumToe: toe(1, true) }),
  row({ idCode: 'c', unitType: 'Headquarters', printedCpa: '30*', cpa: 30, antiArmor: rating(1, true), armorProtection: rating(1, true), closeAssaultOffensive: rating(3, true), closeAssaultDefensive: rating(2, true), printedMaximumToe: '(1)', maximumToe: toe(1, true) }),
  row({ idCode: 'd', unitType: 'Headquarters', printedCpa: '30*', cpa: 30, printedMaximumToe: '(1)', maximumToe: toe(1, true), assignedToeNote: 'may assign one tank TOE Strength Point' }),
  row({ idCode: 'e', unitType: 'Headquarters', printedCpa: '30*', cpa: 30, antiAir: rating(1), closeAssaultOffensive: rating(0), closeAssaultDefensive: rating(1, true), printedMaximumToe: '4', maximumToe: toe(4) }),
  row({ idCode: 'f', unitType: 'Headquarters', printedCpa: '20', cpa: 20, closeAssaultOffensive: rating(0), closeAssaultDefensive: rating(1, true), printedMaximumToe: '(1)', maximumToe: toe(1, true) }),
  row({ idCode: 'g', unitType: 'Headquarters', printedCpa: '20', cpa: 20, printedMaximumToe: '1', maximumToe: toe(1), assignedToeNote: 'may assign one artillery TOE Strength Point' }),
  row({ idCode: 'h', unitType: 'Headquarters', printedCpa: '20*', cpa: 20, printedMaximumToe: '1', maximumToe: toe(1), assignedToeNote: 'may assign one artillery TOE Strength Point' }),
  row({ idCode: 'j', unitType: 'Headquarters', printedCpa: '20*', cpa: 20, printedMaximumToe: '2', maximumToe: toe(2), assignedToeNote: 'may assign up to two artillery TOE Strength Points' }),
  row({ idCode: 'k', unitType: 'Tank Bn-Eq', printedCpa: '30', cpa: 30, printedMaximumToe: '9', maximumToe: toe(9), assignedToeNote: 'may assign up to nine tank TOE Strength Points' }),
  row({ idCode: 'l', unitType: 'Tank Bn-Eq', printedCpa: '30', cpa: 30, printedMaximumToe: '7', maximumToe: toe(7), assignedToeNote: 'may assign up to seven tank TOE Strength Points' }),
  row({ idCode: 'm', unitType: 'Infantry Bde-Eq', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '10', maximumToe: toe(10) }),
  row({ idCode: 'n', unitType: 'Infantry Bn-Eq', printedCpa: '25', cpa: 25, closeAssaultOffensive: rating(4), closeAssaultDefensive: rating(3), printedMaximumToe: '6', maximumToe: toe(6) }),
  row({ idCode: 'p', unitType: 'Infantry Bn-Eq', printedCpa: '15', cpa: 15, antiAir: rating(2), barrage: rating(2), antiArmor: rating(5), vulnerability: rating(1), closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(3), printedMaximumToe: '4', maximumToe: toe(4) }),
  row({ idCode: 'q', unitType: 'Infantry Bn-Eq', printedCpa: '15', cpa: 15, antiAir: rating(1), barrage: rating(6), antiArmor: rating(4), vulnerability: rating(4), closeAssaultOffensive: rating(3), closeAssaultDefensive: rating(3), printedMaximumToe: '3', maximumToe: toe(3) }),
  row({ idCode: 'r', unitType: 'Infantry Bn-Eq', printedCpa: '15', cpa: 15, antiAir: rating(1), barrage: rating(6), antiArmor: rating(4), vulnerability: rating(4), closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(2), printedMaximumToe: '3', maximumToe: toe(3) }),
  row({ idCode: 's', unitType: 'Infantry Bn-Eq', printedCpa: '10', cpa: 10, antiArmor: rating(2), closeAssaultOffensive: rating(3), closeAssaultDefensive: rating(3), printedMaximumToe: '7', maximumToe: toe(7) }),
  row({ idCode: 't', unitType: 'Infantry Bn-Eq', printedCpa: '10+', cpa: 10, antiArmor: rating(1), armorProtection: rating(1), closeAssaultOffensive: rating(3), closeAssaultDefensive: rating(2), printedMaximumToe: '7', maximumToe: toe(7) }),
  row({ idCode: 'u', unitType: 'Infantry Bn-Eq', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '7', maximumToe: toe(7) }),
  row({ idCode: 'v', unitType: 'Infantry Bn-Eq', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '6', maximumToe: toe(6) }),
  row({ idCode: 'w', unitType: 'Infantry Bn-Eq', printedCpa: '10+', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '5', maximumToe: toe(5) }),
  row({ idCode: 'x', unitType: 'Infantry Bn-Eq', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '5', maximumToe: toe(5) }),
  row({ idCode: 'y', unitType: 'Infantry Bn-Eq', printedCpa: '8', cpa: 8, closeAssaultOffensive: rating(4), closeAssaultDefensive: rating(6), printedMaximumToe: '6', maximumToe: toe(6) }),
  row({ idCode: 'z', unitType: 'Infantry Bn-Eq', printedCpa: '8', cpa: 8, closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(7), printedMaximumToe: '5', maximumToe: toe(5) }),
  row({ idCode: 'aa', unitType: 'Infantry Bn-Eq', printedCpa: '8', cpa: 8, closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(3), printedMaximumToe: '3', maximumToe: toe(3) }),
  row({ idCode: 'bb', unitType: 'Infantry Bn-Eq', printedCpa: '8', cpa: 8, closeAssaultOffensive: rating(5), closeAssaultDefensive: rating(7), printedMaximumToe: '2', maximumToe: toe(2) }),
  row({ idCode: 'cc', unitType: 'Infantry Coy-Eq', printedCpa: '25', cpa: 25, closeAssaultOffensive: rating(5), closeAssaultDefensive: rating(7), printedMaximumToe: '1', maximumToe: toe(1) }),
  row({ idCode: 'dd', unitType: 'Infantry Coy-Eq', printedCpa: '15', cpa: 15, antiAir: rating(1), barrage: rating(5), antiArmor: rating(1), vulnerability: rating(2), closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '1', maximumToe: toe(1) }),
  row({ idCode: 'ee', unitType: 'Infantry Coy-Eq', printedCpa: '15', cpa: 15, antiAir: rating(1), antiArmor: rating(4), closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '1', maximumToe: toe(1) }),
  row({ idCode: 'ff', unitType: 'Infantry Coy-Eq', printedCpa: '15', cpa: 15, antiAir: rating(2), antiArmor: rating(5), closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '1', maximumToe: toe(1) }),
  row({ idCode: 'gg', unitType: 'Infantry Coy-Eq', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '1', maximumToe: toe(1) }),
  row({ idCode: 'hh', unitType: 'Infantry Coy-Eq', printedCpa: '8+', cpa: 8, closeAssaultOffensive: rating(5), closeAssaultDefensive: rating(7), printedMaximumToe: '1', maximumToe: toe(1) }),
];

export const ITALIAN_CHARACTERISTICS_CHART_SOURCE_NOTES: readonly ItalianCharacteristicsSourceNote[] = [
  {
    text: 'All 32 rows (ID codes a–hh; the chart prints no rows i or o) transcribed from the first page of chart 4.46b, S1 PDF 169, visually verified row by row against the rendered page image, and cross-checked against the duplicate printing S6.6 PDF 26: rendered at 150 DPI both pages are byte-identical (md5 668d2b20fe9fb7541358edc6c6f5b8c2 over the raw pixel samples), so every cell, footnote glyph, and note line agrees between the two printings. Every row carries its own S1 PDF 169 / S6.6 PDF 26 source references. Rows beyond hh and the chart Key on S1 PDF 170 are out of scope for this transcription.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.chart,
  },
  {
    text: 'The two printings agree on every row a–hh with no glyph differences, so no per-row corroborating variant is needed (unlike chart 4.46a row g). Printed CPA suffixes are preserved verbatim in printedCpa (\'30*\' on c, d, e; \'20*\' on h, j; \'10+\' on t, w; \'8+\' on hh); their meanings are defined in the chart Key on S1 PDF 170 and are not interpreted here.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.duplicateChart,
  },
  {
    text: 'Rows a, d, g, h, j, k, l print a dash on the data line and the Close Maximum TOE value on the assigned-TOE note line; the note-line value is recorded as maximumToe with printedMaximumToe exactly as printed (\'(1)\' on a and d, \'1\' on g and h, \'2\' on j, \'9\' on k, \'7\' on l) — the same convention as chart 4.46a rows b and d (S1 PDF 167). Assigned-TOE notes are transcribed verbatim in assignedToeNote. Parenthesized ratings per S1 PDF 6 case 3.4 and S4 PDF 1.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.chart,
  },
  {
    text: 'Dash cells (–) are recorded as null ratings; every row a–hh prints a numeric Close Maximum TOE (on the data line or on the note line), so maximumToe is non-null for all 32 transcribed rows. Close Assault is printed as Off/Def pairs such as \'0/(1)\' and \'(3)/(2)\', split into closeAssaultOffensive/closeAssaultDefensive with parentheses preserved in the parenthesized flag.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.chart,
  },
  {
    text: 'Reconciliation with src/scenario/italian-characteristics.ts (issue #40): rows b, u, and bb are also the previously verified rows of that module (primary S1 PDF 169, corroborating duplicate printing S1 PDF 136); that module now derives its three first-page rows from this chart module so the verified values have a single source of truth, and test/charts/unit-characteristics-italian.test.ts asserts value equality across the two modules. Rows aaa and bbb (S1 PDF 170, second chart page) remain only in the legacy module and are out of scope here.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.chart,
  },
];

export function getItalianChartUnitCharacteristics(idCode: string): ItalianChartUnitCharacteristics {
  const entry = ITALIAN_CHART_UNIT_CHARACTERISTICS.find(candidate => candidate.idCode === idCode);
  if (!entry) {
    throw new TypeError(`unknown or not yet transcribed Italian chart 4.46b characteristics ID code ${idCode}`);
  }
  return entry;
}

export function findItalianChartCharacteristicsByGroup(unitType: ItalianUnitGroup): readonly ItalianChartUnitCharacteristics[] {
  return ITALIAN_CHART_UNIT_CHARACTERISTICS.filter(entry => entry.unitType === unitType);
}

export function validateItalianChartCharacteristicsData(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const entry of ITALIAN_CHART_UNIT_CHARACTERISTICS) {
    if (ids.has(entry.idCode)) {
      issues.push(`duplicate Italian chart characteristics ID code ${entry.idCode}`);
    }
    ids.add(entry.idCode);
    if (!Number.isSafeInteger(entry.cpa) || entry.cpa <= 0) {
      issues.push(`${entry.idCode}: invalid CPA`);
    }
    if (entry.maximumToe !== null && (!Number.isSafeInteger(entry.maximumToe.value) || entry.maximumToe.value <= 0)) {
      issues.push(`${entry.idCode}: invalid maximum TOE`);
    }
    if (entry.source.sourceId !== 'S1' || entry.source.pdfPage !== 169) {
      issues.push(`${entry.idCode}: missing S1 PDF 169 source reference`);
    }
    if (entry.corroboratingSource.sourceId !== 'S6.6' || entry.corroboratingSource.pdfPage !== 26) {
      issues.push(`${entry.idCode}: missing S6.6 PDF 26 corroborating source reference`);
    }
  }
  const expectedIds = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z', 'aa', 'bb', 'cc', 'dd', 'ee', 'ff', 'gg', 'hh'];
  for (const id of expectedIds) {
    if (!ids.has(id)) {
      issues.push(`missing required Italian chart characteristics ID code ${id}`);
    }
  }
  return issues;
}
