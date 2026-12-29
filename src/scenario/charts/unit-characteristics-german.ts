import type { SourceReference } from '../campaign.js';

export const GERMAN_CHARACTERISTICS_SOURCES = {
  chart: { sourceId: 'S1', pdfPage: 171, reference: 'chart 4.46c German Unit Characteristics Chart, upper page region, rows a–t (Headquarters, Tank Bn-Eq, Infantry Bn-Eq, Infantry Coy-Eq; the Artillery Bn-Eq block starting at row u is out of scope)' },
  duplicateChart: { sourceId: 'S6.6', pdfPage: 28, reference: 'chart 4.46c German Unit Characteristics Chart, upper page region, rows a–t (duplicate printing; rendered page image pixel-identical to S1 PDF 171)' },
  duplicatePrinting: { sourceId: 'S6.5', pdfPage: 26, reference: 'chart 4.46c German Unit Characteristics Chart, rows a–t (second duplicate printing)' },
  key: { sourceId: 'S1', pdfPage: 171, reference: 'chart 4.46c Key/footnote block at the bottom of the page defining CPA, Anti-Air, Barrage, Anti-Armor, Vulnerability, Armor Prtctn, Close Assault Off/Def, Maximum TOE and the *, **, ‡, + markers (out of scope for this transcription)' },
} as const satisfies Record<string, SourceReference>;

export interface PrintedNumericValue {
  value: number;
  parenthesized: boolean;
}

export type CharacteristicRating = PrintedNumericValue | null;

export type GermanUnitGroup =
  | 'Headquarters'
  | 'Tank Bn-Equivalent'
  | 'Infantry Bn-Equivalents'
  | 'Infantry Company-Equivalents';

export interface GermanUnitCharacteristics {
  idCode: string;
  /** ID Code exactly as printed, preserving suffix markers ('b*', 'e*'). */
  printedIdCode: string;
  unitType: GermanUnitGroup;
  cpa: number;
  /** CPA exactly as printed, preserving footnote/suffix markers ('30†', '10+‡', '10+', '8+'). */
  printedCpa: string;
  /** Duplicate-printing glyph for the CPA cell where S6.5 PDF 26 differs from S1/S6.6; undefined where all printings agree. */
  corroboratingPrintedCpa: string | undefined;
  antiAir: CharacteristicRating;
  barrage: CharacteristicRating;
  antiArmor: CharacteristicRating;
  vulnerability: CharacteristicRating;
  armorProtection: CharacteristicRating;
  closeAssaultOffensive: CharacteristicRating;
  closeAssaultDefensive: CharacteristicRating;
  /** Maximum TOE; null where the cell prints only a dash. */
  maximumToe: PrintedNumericValue | null;
  /** Maximum TOE cell exactly as printed ('–', '(1)', '15', …). */
  printedMaximumToe: string;
  /** Verbatim assigned-TOE note printed with the row; null when the row has none. */
  assignedToeNote: string | null;
  source: SourceReference;
  corroboratingSource: SourceReference;
  corroboratingSourceS65: SourceReference;
}

export interface GermanCharacteristicsSourceNote {
  text: string;
  source: SourceReference;
}

const NA: CharacteristicRating = null;

const rating = (value: number, parenthesized = false): CharacteristicRating => ({ value, parenthesized });

interface RowInput {
  idCode: string;
  printedIdCode?: string;
  unitType: GermanUnitGroup;
  printedCpa: string;
  cpa: number;
  corroboratingPrintedCpa?: string;
  antiAir?: CharacteristicRating;
  barrage?: CharacteristicRating;
  antiArmor?: CharacteristicRating;
  vulnerability?: CharacteristicRating;
  armorProtection?: CharacteristicRating;
  closeAssaultOffensive?: CharacteristicRating;
  closeAssaultDefensive?: CharacteristicRating;
  printedMaximumToe?: string;
  maximumToe?: PrintedNumericValue | null;
  assignedToeNote?: string | null;
}

function row(input: RowInput): GermanUnitCharacteristics {
  const { idCode } = input;
  return {
    idCode,
    printedIdCode: input.printedIdCode ?? idCode,
    unitType: input.unitType,
    cpa: input.cpa,
    printedCpa: input.printedCpa,
    corroboratingPrintedCpa: input.corroboratingPrintedCpa,
    antiAir: input.antiAir ?? NA,
    barrage: input.barrage ?? NA,
    antiArmor: input.antiArmor ?? NA,
    vulnerability: input.vulnerability ?? NA,
    armorProtection: input.armorProtection ?? NA,
    closeAssaultOffensive: input.closeAssaultOffensive ?? NA,
    closeAssaultDefensive: input.closeAssaultDefensive ?? NA,
    maximumToe: input.maximumToe ?? null,
    printedMaximumToe: input.printedMaximumToe ?? '–',
    assignedToeNote: input.assignedToeNote ?? null,
    source: {
      sourceId: 'S1',
      pdfPage: 171,
      reference: `chart 4.46c German Unit Characteristics Chart, upper page region, row ${idCode}`,
    },
    corroboratingSource: {
      sourceId: 'S6.6',
      pdfPage: 28,
      reference: `chart 4.46c German Unit Characteristics Chart, upper page region, row ${idCode} (duplicate printing)`,
    },
    corroboratingSourceS65: {
      sourceId: 'S6.5',
      pdfPage: 26,
      reference: `chart 4.46c German Unit Characteristics Chart, row ${idCode} (second duplicate printing)`,
    },
  };
}

export const GERMAN_UNIT_CHARACTERISTICS: readonly GermanUnitCharacteristics[] = [
  row({ idCode: 'a', unitType: 'Headquarters', printedCpa: '60', cpa: 60 }),
  row({ idCode: 'b', printedIdCode: 'b*', unitType: 'Headquarters', printedCpa: '30', cpa: 30 }),
  row({ idCode: 'c', unitType: 'Headquarters', printedCpa: '30†', cpa: 30, corroboratingPrintedCpa: '30 **', printedMaximumToe: '(1)', maximumToe: { value: 1, parenthesized: true }, assignedToeNote: 'may assign one tank TOE Strength Point' }),
  row({ idCode: 'd', unitType: 'Headquarters', printedCpa: '30†', cpa: 30, corroboratingPrintedCpa: '30 **', printedMaximumToe: '1', maximumToe: { value: 1, parenthesized: false }, assignedToeNote: 'may assign one artillery TOE Strength Point' }),
  row({ idCode: 'e', printedIdCode: 'e*', unitType: 'Headquarters', printedCpa: '30', cpa: 30, antiAir: rating(1), closeAssaultOffensive: rating(0), closeAssaultDefensive: rating(1, true), printedMaximumToe: '3', maximumToe: { value: 3, parenthesized: false } }),
  row({ idCode: 'f', unitType: 'Tank Bn-Equivalent', printedCpa: '25', cpa: 25, printedMaximumToe: '15', maximumToe: { value: 15, parenthesized: false }, assignedToeNote: 'may assign up to fifteen tank TOE Strength Points' }),
  row({ idCode: 'g', unitType: 'Infantry Bn-Equivalents', printedCpa: '25', cpa: 25, closeAssaultOffensive: rating(3), closeAssaultDefensive: rating(2), printedMaximumToe: '7', maximumToe: { value: 7, parenthesized: false } }),
  row({ idCode: 'h', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(3), closeAssaultDefensive: rating(5), printedMaximumToe: '7', maximumToe: { value: 7, parenthesized: false }, assignedToeNote: 'may assign one paradroppable artillery TOE Strength Point' }),
  row({ idCode: 'j', unitType: 'Infantry Bn-Equivalents', printedCpa: '10+‡', cpa: 10, antiArmor: rating(1), armorProtection: rating(1), closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '7', maximumToe: { value: 7, parenthesized: false } }),
  row({ idCode: 'k', unitType: 'Infantry Bn-Equivalents', printedCpa: '10+', cpa: 10, closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '7', maximumToe: { value: 7, parenthesized: false } }),
  row({ idCode: 'l', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(2), printedMaximumToe: '7', maximumToe: { value: 7, parenthesized: false } }),
  row({ idCode: 'm', unitType: 'Infantry Bn-Equivalents', printedCpa: '10+', cpa: 10, closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '4', maximumToe: { value: 4, parenthesized: false } }),
  row({ idCode: 'n', unitType: 'Infantry Bn-Equivalents', printedCpa: '8+', cpa: 8, closeAssaultOffensive: rating(4), closeAssaultDefensive: rating(6), printedMaximumToe: '9', maximumToe: { value: 9, parenthesized: false } }),
  row({ idCode: 'p', unitType: 'Infantry Bn-Equivalents', printedCpa: '8+', cpa: 8, antiAir: rating(1), antiArmor: rating(1), closeAssaultOffensive: rating(5), closeAssaultDefensive: rating(7), printedMaximumToe: '4', maximumToe: { value: 4, parenthesized: false } }),
  row({ idCode: 'q', unitType: 'Infantry Bn-Equivalents', printedCpa: '8+', cpa: 8, closeAssaultOffensive: rating(4), closeAssaultDefensive: rating(6), printedMaximumToe: '4', maximumToe: { value: 4, parenthesized: false } }),
  row({ idCode: 'r', unitType: 'Infantry Company-Equivalents', printedCpa: '25', cpa: 25, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '1', maximumToe: { value: 1, parenthesized: false } }),
  row({ idCode: 's', unitType: 'Infantry Company-Equivalents', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '2', maximumToe: { value: 2, parenthesized: false } }),
  row({ idCode: 't', unitType: 'Infantry Company-Equivalents', printedCpa: '8', cpa: 8, antiAir: rating(1), closeAssaultOffensive: rating(5), closeAssaultDefensive: rating(7), printedMaximumToe: '1', maximumToe: { value: 1, parenthesized: false } }),
];

export const GERMAN_CHARACTERISTICS_SOURCE_NOTES: readonly GermanCharacteristicsSourceNote[] = [
  {
    text: 'All 18 in-scope rows (ID codes a–t; the chart prints no rows i or o) transcribed from the upper page region of chart 4.46c, S1 PDF 171, and cross-checked row by row against the duplicate printing S6.6 PDF 28 (rendered page image pixel-identical to S1 PDF 171) and the second duplicate printing S6.5 PDF 26; every row carries its own S1/S6.6/S6.5 source references. The Artillery Bn-Eq block starting at row u and the chart Key at the bottom of S1 PDF 171 are out of scope for this transcription.',
    source: GERMAN_CHARACTERISTICS_SOURCES.chart,
  },
  {
    text: 'The printings agree on every row a–t, value and note text, except the CPA footnote glyph of rows c and d: S1 PDF 171 and S6.6 PDF 28 print \'30†\' while S6.5 PDF 26 prints \'30 **\'; the numeric value 30 agrees. Both glyphs are preserved as printed (printedCpa / corroboratingPrintedCpa). The marker definitions live in the chart Key at the bottom of S1 PDF 171 (out of scope here).',
    source: GERMAN_CHARACTERISTICS_SOURCES.duplicatePrinting,
  },
  {
    text: 'Printed markers are preserved verbatim and not interpreted: ID Code suffix \'*\' on rows b and e (printedIdCode \'b*\', \'e*\'), CPA suffixes \'30†\' on c/d, \'10+‡\' on j, \'10+\' on k/m, \'8+\' on n/p/q (printedCpa). Their meanings are defined in the chart Key at the bottom of S1 PDF 171.',
    source: GERMAN_CHARACTERISTICS_SOURCES.key,
  },
  {
    text: 'Rows c and d print a dash on the data line of the Maximum TOE column and \'(1)\' (c) / \'1\' (d) on the assigned-TOE note line; c is recorded as maximumToe { value: 1, parenthesized: true } with printedMaximumToe \'(1)\', d as { value: 1, parenthesized: false } with \'1\'. Parenthesized ratings per S1 PDF 6 case 3.4 and S4 PDF 1.',
    source: GERMAN_CHARACTERISTICS_SOURCES.chart,
  },
  {
    text: 'Assigned-TOE notes are transcribed verbatim from the note lines of rows c, d, f, and h; the two-line note of row h is joined with a single space. The combined Close Assault Off/Def cell is split into closeAssaultOffensive/closeAssaultDefensive; row e prints \'0/(1)\' and is recorded as offensive 0 (plain) and defensive { value: 1, parenthesized: true }. Dash cells (–) are recorded as null ratings / null maximumToe; the Barrage column prints only dashes across rows a–t.',
    source: GERMAN_CHARACTERISTICS_SOURCES.chart,
  },
];

export function getGermanUnitCharacteristics(idCode: string): GermanUnitCharacteristics {
  const entry = GERMAN_UNIT_CHARACTERISTICS.find(candidate => candidate.idCode === idCode);
  if (!entry) {
    throw new TypeError(`unknown or not yet transcribed German characteristics ID code ${idCode}`);
  }
  return entry;
}

export function findGermanCharacteristicsByGroup(unitType: GermanUnitGroup): readonly GermanUnitCharacteristics[] {
  return GERMAN_UNIT_CHARACTERISTICS.filter(entry => entry.unitType === unitType);
}

export function validateGermanCharacteristicsData(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const entry of GERMAN_UNIT_CHARACTERISTICS) {
    if (ids.has(entry.idCode)) {
      issues.push(`duplicate German characteristics ID code ${entry.idCode}`);
    }
    ids.add(entry.idCode);
    if (!Number.isSafeInteger(entry.cpa) || entry.cpa <= 0) {
      issues.push(`${entry.idCode}: invalid CPA`);
    }
    if (entry.maximumToe !== null && (!Number.isSafeInteger(entry.maximumToe.value) || entry.maximumToe.value <= 0)) {
      issues.push(`${entry.idCode}: invalid maximum TOE`);
    }
    if (entry.source.sourceId !== 'S1' || entry.source.pdfPage !== 171) {
      issues.push(`${entry.idCode}: missing S1 PDF 171 source reference`);
    }
    if (entry.corroboratingSource.sourceId !== 'S6.6' || entry.corroboratingSource.pdfPage !== 28) {
      issues.push(`${entry.idCode}: missing S6.6 PDF 28 corroborating source reference`);
    }
    if (entry.corroboratingSourceS65.sourceId !== 'S6.5' || entry.corroboratingSourceS65.pdfPage !== 26) {
      issues.push(`${entry.idCode}: missing S6.5 PDF 26 corroborating source reference`);
    }
  }
  const expectedIds = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't'];
  for (const id of expectedIds) {
    if (!ids.has(id)) {
      issues.push(`missing required German characteristics ID code ${id}`);
    }
  }
  return issues;
}
