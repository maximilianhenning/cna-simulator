import type { SourceReference } from '../campaign.js';

export const COMMONWEALTH_CHARACTERISTICS_SOURCES = {
  chart: { sourceId: 'S1', pdfPage: 167, reference: 'chart 4.46a Commonwealth Unit Characteristics Chart, first page, rows a–bb' },
  duplicateChart: { sourceId: 'S6.5', pdfPage: 22, reference: 'chart 4.46a Commonwealth Unit Characteristics Chart, first page, rows a–bb (duplicate printing)' },
  continuationChart: { sourceId: 'S1', pdfPage: 168, reference: 'chart 4.46a Commonwealth Unit Characteristics Chart, continuation page, rows cc–ll' },
  duplicateContinuationChart: { sourceId: 'S6.5', pdfPage: 23, reference: 'chart 4.46a Commonwealth Unit Characteristics Chart, continuation page, rows cc–ll (duplicate printing)' },
  key: { sourceId: 'S1', pdfPage: 168, reference: 'chart 4.46a continuation page (S1 PDF 168) chart Key defining footnote markers — Key itself remains out of scope for this transcription' },
} as const satisfies Record<string, SourceReference>;

export interface PrintedNumericValue {
  value: number;
  parenthesized: boolean;
}

export type CharacteristicRating = PrintedNumericValue | null;

export type CommonwealthUnitGroup =
  | 'Headquarters'
  | 'Tank Bn-Equivalent'
  | 'Infantry Bn-Equivalents'
  | 'Infantry Company-Equivalents'
  | 'Artillery Battalion-Equivalents'
  | 'Anti-tank Battalion-Equivalents'
  | 'Anti-tank Company-Equivalents'
  | 'Light Anti-air'
  | 'Heavy Anti-air Battalion-Eq'
  | 'Reconnaissance Battalion-Eq';

export interface CommonwealthUnitCharacteristics {
  idCode: string;
  unitType: CommonwealthUnitGroup;
  cpa: number;
  /** CPA exactly as printed, preserving footnote/suffix markers ('30*', '20*', '10+'). */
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
  /** Close Maximum TOE cell exactly as printed ('–', '(1)', '3', '10**', …). */
  printedMaximumToe: string;
  /** Duplicate-printing glyph for the Close Maximum TOE cell where it differs from S1; undefined where both printings agree. */
  corroboratingPrintedMaximumToe: string | undefined;
  /** Verbatim assigned-TOE note printed with the row; null when the row has none. */
  assignedToeNote: string | null;
  source: SourceReference;
  corroboratingSource: SourceReference;
}

export interface CommonwealthCharacteristicsSourceNote {
  text: string;
  source: SourceReference;
}

const NA: CharacteristicRating = null;

const rating = (value: number, parenthesized = false): CharacteristicRating => ({ value, parenthesized });

interface RowInput {
  idCode: string;
  unitType: CommonwealthUnitGroup;
  printedCpa: string;
  cpa: number;
  antiAir?: CharacteristicRating;
  barrage?: CharacteristicRating;
  antiArmor?: CharacteristicRating;
  vulnerability?: CharacteristicRating;
  armorProtection?: CharacteristicRating;
  closeAssaultOffensive?: CharacteristicRating;
  closeAssaultDefensive?: CharacteristicRating;
  printedMaximumToe?: string;
  maximumToe?: PrintedNumericValue | null;
  corroboratingPrintedMaximumToe?: string;
  assignedToeNote?: string | null;
  /** Which chart page the row prints on: 'first' = S1 PDF 167 / S6.5 PDF 22, 'continuation' = S1 PDF 168 / S6.5 PDF 23. */
  page?: 'first' | 'continuation';
}

function row(input: RowInput): CommonwealthUnitCharacteristics {
  const { idCode } = input;
  const continuation = input.page === 'continuation';
  const sourcePage = continuation ? 168 : 167;
  const corroboratingPage = continuation ? 23 : 22;
  const pageLabel = continuation ? 'continuation page' : 'first page';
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
    maximumToe: input.maximumToe ?? null,
    printedMaximumToe: input.printedMaximumToe ?? '–',
    corroboratingPrintedMaximumToe: input.corroboratingPrintedMaximumToe,
    assignedToeNote: input.assignedToeNote ?? null,
    source: {
      sourceId: 'S1',
      pdfPage: sourcePage,
      reference: `chart 4.46a Commonwealth Unit Characteristics Chart, ${pageLabel}, row ${idCode}`,
    },
    corroboratingSource: {
      sourceId: 'S6.5',
      pdfPage: corroboratingPage,
      reference: `chart 4.46a Commonwealth Unit Characteristics Chart, ${pageLabel}, row ${idCode} (duplicate printing)`,
    },
  };
}

export const COMMONWEALTH_UNIT_CHARACTERISTICS: readonly CommonwealthUnitCharacteristics[] = [
  row({ idCode: 'a', unitType: 'Headquarters', printedCpa: '30', cpa: 30 }),
  row({ idCode: 'b', unitType: 'Headquarters', printedCpa: '30*', cpa: 30, printedMaximumToe: '(1)', maximumToe: rating(1, true) as PrintedNumericValue, assignedToeNote: 'may assign one tank TOE Strength Point' }),
  row({ idCode: 'c', unitType: 'Headquarters', printedCpa: '30', cpa: 30, printedMaximumToe: '3', maximumToe: { value: 3, parenthesized: false }, assignedToeNote: 'may assign up to three artillery TOE Strength Points' }),
  row({ idCode: 'd', unitType: 'Headquarters', printedCpa: '20*', cpa: 20, printedMaximumToe: '(1)', maximumToe: { value: 1, parenthesized: true }, assignedToeNote: 'may assign one tank TOE Strength Point' }),
  row({ idCode: 'e', unitType: 'Headquarters', printedCpa: '20', cpa: 20, antiArmor: rating(1), vulnerability: rating(1), closeAssaultOffensive: rating(0), closeAssaultDefensive: rating(1), printedMaximumToe: '1', maximumToe: { value: 1, parenthesized: false } }),
  row({ idCode: 'f', unitType: 'Headquarters', printedCpa: '20', cpa: 20, antiArmor: rating(2), vulnerability: rating(1), closeAssaultOffensive: rating(0), closeAssaultDefensive: rating(1), printedMaximumToe: '1', maximumToe: { value: 1, parenthesized: false } }),
  row({ idCode: 'g', unitType: 'Tank Bn-Equivalent', printedCpa: '25', cpa: 25, printedMaximumToe: '10**', corroboratingPrintedMaximumToe: '10†', maximumToe: { value: 10, parenthesized: false }, assignedToeNote: 'may assign up to ten tank TOE Strength Points' }),
  row({ idCode: 'h', unitType: 'Infantry Bn-Equivalents', printedCpa: '15', cpa: 15, closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '5', maximumToe: { value: 5, parenthesized: false } }),
  row({ idCode: 'j', unitType: 'Infantry Bn-Equivalents', printedCpa: '15', cpa: 15, closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '4', maximumToe: { value: 4, parenthesized: false } }),
  row({ idCode: 'k', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '7', maximumToe: { value: 7, parenthesized: false } }),
  row({ idCode: 'l', unitType: 'Infantry Bn-Equivalents', printedCpa: '10+', cpa: 10, closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '6', maximumToe: { value: 6, parenthesized: false } }),
  row({ idCode: 'm', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(2), printedMaximumToe: '6', maximumToe: { value: 6, parenthesized: false } }),
  row({ idCode: 'n', unitType: 'Infantry Bn-Equivalents', printedCpa: '10+', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(2), printedMaximumToe: '6', maximumToe: { value: 6, parenthesized: false } }),
  row({ idCode: 'p', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(2), printedMaximumToe: '6', maximumToe: { value: 6, parenthesized: false } }),
  row({ idCode: 'q', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '6', maximumToe: { value: 6, parenthesized: false } }),
  row({ idCode: 'r', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, antiArmor: rating(1), closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(2), printedMaximumToe: '5', maximumToe: { value: 5, parenthesized: false } }),
  row({ idCode: 's', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(2), printedMaximumToe: '5', maximumToe: { value: 5, parenthesized: false } }),
  row({ idCode: 't', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '3', maximumToe: { value: 3, parenthesized: false } }),
  row({ idCode: 'u', unitType: 'Infantry Bn-Equivalents', printedCpa: '8', cpa: 8, closeAssaultOffensive: rating(4), closeAssaultDefensive: rating(6), printedMaximumToe: '3', maximumToe: { value: 3, parenthesized: false } }),
  row({ idCode: 'v', unitType: 'Infantry Company-Equivalents', printedCpa: '10+', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '1', maximumToe: { value: 1, parenthesized: false } }),
  row({ idCode: 'w', unitType: 'Infantry Company-Equivalents', printedCpa: '8', cpa: 8, closeAssaultOffensive: rating(4), closeAssaultDefensive: rating(6), printedMaximumToe: '2', maximumToe: { value: 2, parenthesized: false } }),
  row({ idCode: 'x', unitType: 'Artillery Battalion-Equivalents', printedCpa: '20', cpa: 20, printedMaximumToe: '6', maximumToe: { value: 6, parenthesized: false }, assignedToeNote: 'may assign up to six artillery TOE Strength Points' }),
  row({ idCode: 'y', unitType: 'Artillery Battalion-Equivalents', printedCpa: '20', cpa: 20, printedMaximumToe: '4', maximumToe: { value: 4, parenthesized: false }, assignedToeNote: 'may assign up to four artillery TOE Strength Points' }),
  row({ idCode: 'z', unitType: 'Anti-tank Battalion-Equivalents', printedCpa: '15', cpa: 15, printedMaximumToe: '11', maximumToe: { value: 11, parenthesized: false }, assignedToeNote: 'may assign up to eight anti-tank TOE Strength Points and three artillery TOE Strength Points' }),
  row({ idCode: 'aa', unitType: 'Anti-tank Battalion-Equivalents', printedCpa: '15', cpa: 15, printedMaximumToe: '8', maximumToe: { value: 8, parenthesized: false }, assignedToeNote: 'may assign up to eight anti-tank TOE Strength Points' }),
  row({ idCode: 'bb', unitType: 'Anti-tank Battalion-Equivalents', printedCpa: '15', cpa: 15, printedMaximumToe: '6', maximumToe: { value: 6, parenthesized: false }, assignedToeNote: 'may assign up to four anti-tank TOE Strength Points and two Light Anti-Aircraft TOE Strength Points' }),
  row({ idCode: 'cc', unitType: 'Anti-tank Company-Equivalents', printedCpa: '15', cpa: 15, printedMaximumToe: '4', maximumToe: { value: 4, parenthesized: false }, assignedToeNote: 'may assign up to four anti-tank TOE Strength Points', page: 'continuation' }),
  row({ idCode: 'dd', unitType: 'Anti-tank Company-Equivalents', printedCpa: '15', cpa: 15, printedMaximumToe: '2', maximumToe: { value: 2, parenthesized: false }, assignedToeNote: 'may assign up to two anti-tank TOE Strength Points', page: 'continuation' }),
  row({ idCode: 'ee', unitType: 'Light Anti-air', printedCpa: '15', cpa: 15, printedMaximumToe: '6', maximumToe: { value: 6, parenthesized: false }, assignedToeNote: 'may assign up to six Light AA TOE Strength Points', page: 'continuation' }),
  row({ idCode: 'ff', unitType: 'Light Anti-air', printedCpa: '15', cpa: 15, printedMaximumToe: '4', maximumToe: { value: 4, parenthesized: false }, assignedToeNote: 'may assign up to four Light AA TOE Strength Point s', page: 'continuation' }),
  row({ idCode: 'gg', unitType: 'Heavy Anti-air Battalion-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '2', maximumToe: { value: 2, parenthesized: false }, assignedToeNote: 'may assign up to two Heavy AA TOE Strength Points', page: 'continuation' }),
  row({ idCode: 'hh', unitType: 'Reconnaissance Battalion-Eq', printedCpa: '45', cpa: 45, antiArmor: rating(1), armorProtection: rating(2), closeAssaultOffensive: rating(3), closeAssaultDefensive: rating(3), printedMaximumToe: '8', maximumToe: { value: 8, parenthesized: false }, page: 'continuation' }),
  row({ idCode: 'jj', unitType: 'Reconnaissance Battalion-Eq', printedCpa: '45', cpa: 45, armorProtection: rating(2), closeAssaultOffensive: rating(3), closeAssaultDefensive: rating(3), printedMaximumToe: '8', maximumToe: { value: 8, parenthesized: false }, page: 'continuation' }),
  row({ idCode: 'kk', unitType: 'Reconnaissance Battalion-Eq', printedCpa: '45', cpa: 45, armorProtection: rating(2), closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(3), printedMaximumToe: '8', maximumToe: { value: 8, parenthesized: false }, page: 'continuation' }),
  row({ idCode: 'll', unitType: 'Reconnaissance Battalion-Eq', printedCpa: '45', cpa: 45, armorProtection: rating(1), closeAssaultOffensive: rating(2), closeAssaultDefensive: rating(3), printedMaximumToe: '8', maximumToe: { value: 8, parenthesized: false }, page: 'continuation' }),
];

export const COMMONWEALTH_CHARACTERISTICS_SOURCE_NOTES: readonly CommonwealthCharacteristicsSourceNote[] = [
  {
    text: 'All 26 rows (ID codes a–bb; the chart prints no rows i or o) transcribed from the first page of chart 4.46a, S1 PDF 167, and cross-checked row by row against the duplicate printing S6.5 PDF 22; every row carries its own S1/S6.5 source references. Rows beyond bb and the chart Key on S1 PDF 168 are out of scope for this transcription.',
    source: COMMONWEALTH_CHARACTERISTICS_SOURCES.chart,
  },
  {
    text: 'The two printings agree on every row a–bb, value and note text, except the row g Close Maximum TOE footnote glyph: S1 PDF 167 prints \'10**\' while S6.5 PDF 22 prints \'10†\'; the numeric value 10 agrees. Both glyphs are preserved as printed (printedMaximumToe / corroboratingPrintedMaximumToe). The marker definitions live in the chart Key on S1 PDF 168 (out of scope here).',
    source: COMMONWEALTH_CHARACTERISTICS_SOURCES.duplicateChart,
  },
  {
    text: 'Printed CPA suffixes are preserved verbatim in printedCpa (\'30*\' on b, \'20*\' on d, \'10+\' on l/n/v); their meanings are defined in the chart Key on S1 PDF 168 and are not interpreted here.',
    source: COMMONWEALTH_CHARACTERISTICS_SOURCES.key,
  },
  {
    text: 'Rows b and d print a dash on the data line and \'(1)\' on the assigned-TOE note line in the Close Maximum TOE column; the parenthesized 1 is recorded as maximumToe { value: 1, parenthesized: true } with printedMaximumToe \'(1)\'. Parenthesized ratings per S1 PDF 6 case 3.4 and S4 PDF 1.',
    source: COMMONWEALTH_CHARACTERISTICS_SOURCES.chart,
  },
  {
    text: 'Assigned-TOE notes are transcribed verbatim from the note lines of rows b, c, d, g, x, y, z, aa, bb; the two-line notes of z and bb are joined with a single space. Dash cells (–) are recorded as null ratings / null maximumToe.',
    source: COMMONWEALTH_CHARACTERISTICS_SOURCES.chart,
  },
  {
    text: 'Rows cc–ll (9 ID codes: cc, dd, ee, ff, gg, hh, jj, kk, ll) transcribed from the continuation page of chart 4.46a, S1 PDF 168, and cross-checked row by row against the duplicate printing S6.5 PDF 23; the two printings agree on every cell and note line of these rows. Rows mm–uu and the chart Key further down S1 PDF 168 remain out of scope for this transcription (follow-up issue).',
    source: COMMONWEALTH_CHARACTERISTICS_SOURCES.continuationChart,
  },
  {
    text: 'Continuation-page unit-type labels are transcribed from the primary S1 printing: "Anti-tank Company-Equivalents" (cc–dd), "Light Anti-air" (ee–ff), "Heavy Anti-air Battalion-Eq" (gg), "Reconnaissance Battalion-Eq" (hh–ll). The S6.5 duplicate abbreviates the group labels ("Anti-tank Company-Eq", "Light Anti-air Bn-Eq") and its column headers ("Maximum TOE" for "Close Maximum TOE"); headers and group-label abbreviation are not data cells and the S1 labels are used.',
    source: COMMONWEALTH_CHARACTERISTICS_SOURCES.duplicateContinuationChart,
  },
  {
    text: 'Rows cc–gg print a dash on the data line of the Close Maximum TOE column and carry the assigned TOE as a plain (unparenthesized) number on the note line at the right of the note text, the same note-line convention as rows b/d but without parentheses; recorded as maximumToe { value: 4/2/6/4/2, parenthesized: false } with printedMaximumToe the printed digits (\'4\', \'2\', \'6\', \'4\', \'2\').',
    source: COMMONWEALTH_CHARACTERISTICS_SOURCES.continuationChart,
  },
  {
    text: 'Row ff note line prints "may assign up to four Light AA TOE Strength Point s" with a space between "Point" and the final "s" in BOTH printings (S1 PDF 168 and S6.5 PDF 23, glyph-verified at 600 DPI); transcribed verbatim with the printed spacing. Print specks: S6.5 PDF 23 shows a small dot just below the Armor Prtctn dash of row dd, and S1 PDF 168 shows a small mark just right of the Vulnerability dash of row ll; in both printings the affected cells are otherwise plain dashes (– = not applicable), so both cells are recorded as null and the specks are treated as print artifacts, not data.',
    source: COMMONWEALTH_CHARACTERISTICS_SOURCES.duplicateContinuationChart,
  },
];

export function getCommonwealthUnitCharacteristics(idCode: string): CommonwealthUnitCharacteristics {
  const entry = COMMONWEALTH_UNIT_CHARACTERISTICS.find(candidate => candidate.idCode === idCode);
  if (!entry) {
    throw new TypeError(`unknown or not yet transcribed Commonwealth characteristics ID code ${idCode}`);
  }
  return entry;
}

export function findCommonwealthCharacteristicsByGroup(unitType: CommonwealthUnitGroup): readonly CommonwealthUnitCharacteristics[] {
  return COMMONWEALTH_UNIT_CHARACTERISTICS.filter(entry => entry.unitType === unitType);
}

export function validateCommonwealthCharacteristicsData(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const entry of COMMONWEALTH_UNIT_CHARACTERISTICS) {
    if (ids.has(entry.idCode)) {
      issues.push(`duplicate Commonwealth characteristics ID code ${entry.idCode}`);
    }
    ids.add(entry.idCode);
    if (!Number.isSafeInteger(entry.cpa) || entry.cpa <= 0) {
      issues.push(`${entry.idCode}: invalid CPA`);
    }
    if (entry.maximumToe !== null && (!Number.isSafeInteger(entry.maximumToe.value) || entry.maximumToe.value <= 0)) {
      issues.push(`${entry.idCode}: invalid maximum TOE`);
    }
    const firstPage = entry.source.sourceId === 'S1' && entry.source.pdfPage === 167 && entry.corroboratingSource.sourceId === 'S6.5' && entry.corroboratingSource.pdfPage === 22;
    const continuationPage = entry.source.sourceId === 'S1' && entry.source.pdfPage === 168 && entry.corroboratingSource.sourceId === 'S6.5' && entry.corroboratingSource.pdfPage === 23;
    if (!firstPage && !continuationPage) {
      issues.push(`${entry.idCode}: missing S1/S6.5 source reference pair (PDF 167/22 first page or 168/23 continuation page)`);
    }
  }
  const expectedIds = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z', 'aa', 'bb', 'cc', 'dd', 'ee', 'ff', 'gg', 'hh', 'jj', 'kk', 'll'];
  for (const id of expectedIds) {
    if (!ids.has(id)) {
      issues.push(`missing required Commonwealth characteristics ID code ${id}`);
    }
  }
  return issues;
}
