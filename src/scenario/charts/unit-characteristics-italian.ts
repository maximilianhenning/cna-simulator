import type { SourceReference } from '../campaign.js';

export const ITALIAN_CHARACTERISTICS_CHART_SOURCES = {
  chart: { sourceId: 'S1', pdfPage: 169, reference: 'chart 4.46b Italian Unit Characteristics Chart, first page, rows a–hh' },
  duplicateChart: { sourceId: 'S6.6', pdfPage: 26, reference: 'chart 4.46b Italian Unit Characteristics Chart, first page, rows a–hh (duplicate printing)' },
  continuationKey: { sourceId: 'S1', pdfPage: 170, reference: 'chart 4.46b Italian Unit Characteristics Chart continuation page, rows jj–bbb, and Key defining footnote markers' },
  duplicateContinuationKey: { sourceId: 'S6.6', pdfPage: 27, reference: 'chart 4.46b Italian Unit Characteristics Chart continuation page, rows jj–bbb, and Key (duplicate printing)' },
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
  | 'Infantry Coy-Eq'
  | 'Artillery Bn-Eq'
  | 'Artillery Coy-Eq'
  | 'Anti-tank Bn-Eq'
  | 'Anti-tank Coy-Eq'
  | 'Anti-air Bn-Eq'
  | 'Anti-air Coy-Eq'
  | 'Recce Bn-Eq'
  | 'Reconnaissance Company-Eq'
  | 'Engineer Battalion-Eq';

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

function makeRow(input: RowInput, source: SourceReference, corroboratingSource: SourceReference): ItalianChartUnitCharacteristics {
  return {
    idCode: input.idCode,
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
    source,
    corroboratingSource,
  };
}

function row(input: RowInput): ItalianChartUnitCharacteristics {
  const { idCode } = input;
  return makeRow(
    input,
    { sourceId: 'S1', pdfPage: 169, reference: `chart 4.46b Italian Unit Characteristics Chart, first page, row ${idCode}` },
    { sourceId: 'S6.6', pdfPage: 26, reference: `chart 4.46b Italian Unit Characteristics Chart, first page, row ${idCode} (duplicate printing)` },
  );
}

function rowContinuation(input: RowInput): ItalianChartUnitCharacteristics {
  const { idCode } = input;
  return makeRow(
    input,
    { sourceId: 'S1', pdfPage: 170, reference: `chart 4.46b Italian Unit Characteristics Chart continuation page, row ${idCode}` },
    { sourceId: 'S6.6', pdfPage: 27, reference: `chart 4.46b Italian Unit Characteristics Chart continuation page, row ${idCode} (duplicate printing)` },
  );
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

/**
 * Continuation page (S1 PDF 170; duplicate S6.6 PDF 27): support rows jj–bbb.
 * The chart prints no row oo. Rows jj–uu print dashes on the data line and carry
 * their Close Maximum TOE value on the assigned-TOE note line (same convention
 * as the first page); rows vv–bbb print values on the data line.
 */
export const ITALIAN_CHART_SUPPORT_UNIT_CHARACTERISTICS: readonly ItalianChartUnitCharacteristics[] = [
  rowContinuation({ idCode: 'jj', unitType: 'Artillery Bn-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '12', maximumToe: toe(12), assignedToeNote: 'may assign up to twelve artillery TOE Strength Points' }),
  rowContinuation({ idCode: 'kk', unitType: 'Artillery Bn-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '9 +3', maximumToe: toe(9), assignedToeNote: 'may assign up to nine artillery TOE Strength Points & up to three Heavy AA or up to three Light AA TOE Strength Points' }),
  rowContinuation({ idCode: 'll', unitType: 'Artillery Bn-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '9', maximumToe: toe(9), assignedToeNote: 'may assign up to nine artillery TOE Strength Points' }),
  rowContinuation({ idCode: 'mm', unitType: 'Artillery Bn-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '4', maximumToe: toe(4), assignedToeNote: 'may assign up to four artillery TOE Strength Points' }),
  rowContinuation({ idCode: 'nn', unitType: 'Artillery Coy-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '1', maximumToe: toe(1), assignedToeNote: 'may assign one artillery TOE Strength Point' }),
  rowContinuation({ idCode: 'pp', unitType: 'Artillery Coy-Eq', printedCpa: '0', cpa: 0, printedMaximumToe: '8AA', maximumToe: toe(8), assignedToeNote: 'the emplaced guns and may assign up to eight anti-air TOE Strength Points' }),
  rowContinuation({ idCode: 'qq', unitType: 'Anti-tank Bn-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '6', maximumToe: toe(6), assignedToeNote: 'may assign up to six anti-tank TOE Strength Points' }),
  rowContinuation({ idCode: 'rr', unitType: 'Anti-tank Coy-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '2', maximumToe: toe(2), assignedToeNote: 'may assign up to two anti-tank TOE Strength Points' }),
  rowContinuation({ idCode: 'ss', unitType: 'Anti-air Bn-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '8', maximumToe: toe(8), assignedToeNote: 'may assign up to eight Light anti-air TOE Strength Points' }),
  rowContinuation({ idCode: 'tt', unitType: 'Anti-air Bn-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '6', maximumToe: toe(6), assignedToeNote: 'may assign up to six anti-air TOE Strength Points' }),
  rowContinuation({ idCode: 'uu', unitType: 'Anti-air Coy-Eq', printedCpa: '15', cpa: 15, printedMaximumToe: '3', maximumToe: toe(3), assignedToeNote: 'may assign up to three anti-air TOE Strength Points' }),
  rowContinuation({ idCode: 'vv', unitType: 'Recce Bn-Eq', printedCpa: '45', cpa: 45, antiArmor: rating(1), armorProtection: rating(1), closeAssaultOffensive: rating(3), closeAssaultDefensive: rating(2), printedMaximumToe: '6', maximumToe: toe(6) }),
  rowContinuation({ idCode: 'ww', unitType: 'Recce Bn-Eq', printedCpa: '45', cpa: 45, armorProtection: rating(1), closeAssaultOffensive: rating(3), closeAssaultDefensive: rating(2), printedMaximumToe: '6', maximumToe: toe(6) }),
  rowContinuation({ idCode: 'xx', unitType: 'Recce Bn-Eq', printedCpa: '35', cpa: 35, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(2), printedMaximumToe: '3', maximumToe: toe(3) }),
  rowContinuation({ idCode: 'yy', unitType: 'Recce Bn-Eq', printedCpa: '15', cpa: 15, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '5', maximumToe: toe(5) }),
  rowContinuation({ idCode: 'zz', unitType: 'Recce Bn-Eq', printedCpa: '10', cpa: 10, closeAssaultOffensive: rating(1), closeAssaultDefensive: rating(1), printedMaximumToe: '5', maximumToe: toe(5) }),
  rowContinuation({ idCode: 'aaa', unitType: 'Reconnaissance Company-Eq', printedCpa: '25', cpa: 25, closeAssaultOffensive: rating(4), closeAssaultDefensive: rating(3), printedMaximumToe: '1', maximumToe: toe(1) }),
  rowContinuation({ idCode: 'bbb', unitType: 'Engineer Battalion-Eq', printedCpa: '25', cpa: 25, closeAssaultOffensive: rating(0), closeAssaultDefensive: rating(1, true), printedMaximumToe: '(1)', maximumToe: toe(1, true) }),
];

export interface ItalianChartKeyEntry {
  /** The printed key marker or label ('–', '( )', '*', '+', 'Note 1', …). */
  marker: string;
  /** The key line exactly as printed (line hyphenation rejoined), verbatim. */
  text: string;
  source: SourceReference;
  corroboratingSource: SourceReference;
}

function keyEntry(marker: string, text: string): ItalianChartKeyEntry {
  return {
    marker,
    text,
    source: { sourceId: 'S1', pdfPage: 170, reference: `chart 4.46b Italian Unit Characteristics Chart continuation page, Key entry ${marker}` },
    corroboratingSource: { sourceId: 'S6.6', pdfPage: 27, reference: `chart 4.46b Italian Unit Characteristics Chart continuation page, Key entry ${marker} (duplicate printing)` },
  };
}

/** The Key block at the bottom of the continuation page, transcribed verbatim. */
export const ITALIAN_CHARACTERISTICS_CHART_KEY: readonly ItalianChartKeyEntry[] = [
  keyEntry('column headings', 'CPA = Capability Point Allowance. AA = Anti-Air Rating. Barrage = Barrage Rating. Anti-armor = Anti-armor Rating. Vulnerability = Vulnerability Rating. Armor Protection = Armor Protection Rating. Close Assault Off/Def = The respective Offensive and Defensive Close Assault Ratings. Maximum TOE = The maximum number of TOE Strength Points that the unit may contain. Note that this may be exceeded only due to the unit\'s arrival/deployment TOE Strength.'),
  keyEntry('–', '– = Not applicable (e.g., an infantry unit has no Vulnerability and may therefore not be harmed by Anti-armor fire).'),
  keyEntry('( )', '( ) = May not use that rating if there are any units in that hex that possess Ammo and non-parenthesized numbers for that rating. Note that replacement points do not prevent the unit from using this rating.'),
  keyEntry('*', '* = The unit retains this Capability Point Allowance regardless of the CPA of the TOE Strength Points assigned.'),
  keyEntry('+', '+ = The unit was historically supplied with enough trucks to entirely motorize its components. If motorized, only the unit\'s Capability Point Allowance changes during the period of its motorization.'),
  keyEntry('Note 1', '1) Beginning with 1/39 Game-Turn \'ww\' reconnaissance units may be upgraded (see Case 20.5).'),
  keyEntry('Note 2', '2) Beginning with the 1/75 Game-Turn, all Italian Battle Groups and certain headquarters may be augmented by anti-tank TOE Strength Points (see Case 19.8).'),
  keyEntry('Note 3', '3) \'vv\' ID Code units are comprised of Autoblinda 41\'s; \'ww\' ID Code units are comprised of Autoblinda 40\'s. Units of both ID Codes possess a BAR of 1 Left.'),
  keyEntry('Note 4', '4) All units deployed/arriving with Heavy Anti-air TOE Strength Points possess 75/46 anti-aircraft guns (see Italian Tank & Gun Characteristics Chart).'),
  keyEntry('Note 5', '5) \'\'t\'\' ID Code units only possess and Armor Protection Rating if they are being transported by truck/motorization points, the unit then being considered to be mounted in halftracks (see Case 14.88).'),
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
    text: 'Reconciliation with src/scenario/italian-characteristics.ts (issues #40 and #41): rows b, u, and bb are also the previously verified rows of that module (primary S1 PDF 169, corroborating duplicate printing S1 PDF 136); that module now derives all five of its rows — b, u, bb from the first page (S1 PDF 169) and aaa, bbb from the continuation page (S1 PDF 170) — from this chart module so the verified values have a single source of truth, and test/charts/unit-characteristics-italian.test.ts asserts value equality across the two modules.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.chart,
  },
];

export const ITALIAN_CHARACTERISTICS_CHART_CONTINUATION_SOURCE_NOTES: readonly ItalianCharacteristicsSourceNote[] = [
  {
    text: 'All 18 continuation rows (ID codes jj, kk, ll, mm, nn, pp, qq, rr, ss, tt, uu, vv, ww, xx, yy, zz, aaa, bbb — the chart prints no row oo) and the page-bottom Key transcribed from the continuation page of chart 4.46b, S1 PDF 170, visually verified row by row and line by line against the rendered page image, and cross-checked against the duplicate printing S6.6 PDF 27: rendered at 150 DPI both pages are byte-identical (md5 0b02748b09e06eda257681fae260a0d4 over the raw pixel samples), so every cell, note line, and Key line agrees between the two printings. Every row and Key entry carries its own S1 PDF 170 / S6.6 PDF 27 source references.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.continuationKey,
  },
  {
    text: 'Scan artifacts on both printings (S1 PDF 170 and S6.6 PDF 27) are excluded as non-data: a diagonal black scan wedge across the top strip of the page and a solid black bar at the right page edge (x2451–2458 at 300 DPI). Neither overlaps any chart cell or Key line of rows jj–bbb.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.continuationKey,
  },
  {
    text: 'Dash cells (–) are recorded as null ratings per the chart Key "– = Not applicable" on the same page. Rows jj–uu print dashes across the whole data line and carry the Close Maximum TOE value on the assigned-TOE note line (the same note-line convention as first-page rows a, d, g, h, j, k, l); rows vv–bbb print their values on the data line and have no note. Close Assault prints as Off/Def pairs such as "3/2" and "0/(1)", split into closeAssaultOffensive/closeAssaultDefensive with parentheses preserved in the parenthesized flag (bbb defensive rating (1) and Maximum TOE (1) are parenthesized as printed).',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.continuationKey,
  },
  {
    text: 'The note-line TOE cells on rows jj–uu are preserved verbatim in printedMaximumToe, including the two non-plain forms: kk prints "9 +3" (nine artillery plus up to three Heavy AA or up to three Light AA TOE Strength Points, per its two-line note) and pp prints "8AA" (up to eight anti-air TOE Strength Points). maximumToe carries the parsed numeric value (9 and 8 respectively); the parenthetical/AA qualifier text stays only in printedMaximumToe and the verbatim assignedToeNote.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.continuationKey,
  },
  {
    text: 'Row pp is the only row on either chart page with CPA 0: printedCpa is exactly "0" and cpa is 0. Its assigned-TOE note begins mid-sentence as printed ("the emplaced guns and may assign up to eight anti-air TOE Strength Points") and is transcribed verbatim without repair.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.continuationKey,
  },
  {
    text: 'Key Notes 2 and 5 contain wording that looks anomalous but is transcribed exactly as printed after glyph-level verification against the page image: Note 2 reads "Beginning with the 1/75 Game-Turn" (the "1/75" glyph cluster matches a reference "1/75" rendering) and Note 5 reads "only possess and Armor Protection Rating" (the "and" cluster is glyph-identical to a reference "and"). Both are recorded verbatim and flagged here for human review rather than silently corrected; no needs-human escalation was filed because both printings agree byte-for-byte.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.continuationKey,
  },
  {
    text: 'Rows aaa (Reconnaissance Company-Eq) and bbb (Engineer Battalion-Eq) on this continuation page are the same ID codes as the two support rows previously transcribed only in the legacy module src/scenario/italian-characteristics.ts (primary S1 PDF 170, corroborating duplicate printing S1 PDF 136); the chart values agree exactly (aaa: CPA 25, Close Assault 4/3, Maximum TOE 1; bbb: CPA 25, Close Assault 0/(1), Maximum TOE (1)). As of issue #41 the legacy module derives those rows from this chart module, so the chart is the single source of truth; see ITALIAN_CHARACTERISTICS_CHART_SOURCE_NOTES note 5.',
    source: ITALIAN_CHARACTERISTICS_CHART_SOURCES.continuationKey,
  },
];

const ALL_CHART_ROWS: readonly ItalianChartUnitCharacteristics[] = [
  ...ITALIAN_CHART_UNIT_CHARACTERISTICS,
  ...ITALIAN_CHART_SUPPORT_UNIT_CHARACTERISTICS,
];

export function getItalianChartUnitCharacteristics(idCode: string): ItalianChartUnitCharacteristics {
  const entry = ALL_CHART_ROWS.find(candidate => candidate.idCode === idCode);
  if (!entry) {
    throw new TypeError(`unknown or not yet transcribed Italian chart 4.46b characteristics ID code ${idCode}`);
  }
  return entry;
}

/** Continuation-page (S1 PDF 170) rows only: ID codes jj–bbb. */
export function getItalianChartSupportUnitCharacteristics(idCode: string): ItalianChartUnitCharacteristics {
  const entry = ITALIAN_CHART_SUPPORT_UNIT_CHARACTERISTICS.find(candidate => candidate.idCode === idCode);
  if (!entry) {
    throw new TypeError(`unknown or not yet transcribed Italian chart 4.46b continuation characteristics ID code ${idCode}`);
  }
  return entry;
}

export function findItalianChartCharacteristicsByGroup(unitType: ItalianUnitGroup): readonly ItalianChartUnitCharacteristics[] {
  return ALL_CHART_ROWS.filter(entry => entry.unitType === unitType);
}

const FIRST_PAGE_IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z', 'aa', 'bb', 'cc', 'dd', 'ee', 'ff', 'gg', 'hh'];
const CONTINUATION_IDS = ['jj', 'kk', 'll', 'mm', 'nn', 'pp', 'qq', 'rr', 'ss', 'tt', 'uu', 'vv', 'ww', 'xx', 'yy', 'zz', 'aaa', 'bbb'];

function validateRows(
  rows: readonly ItalianChartUnitCharacteristics[],
  expectedIds: readonly string[],
  pdfPage: number,
  duplicatePdfPage: number,
  requirePositiveCpa: boolean,
  issues: string[],
): void {
  const ids = new Set<string>();
  for (const entry of rows) {
    if (ids.has(entry.idCode)) {
      issues.push(`duplicate Italian chart characteristics ID code ${entry.idCode}`);
    }
    ids.add(entry.idCode);
    if (!Number.isSafeInteger(entry.cpa) || entry.cpa < 0 || (requirePositiveCpa && entry.cpa <= 0)) {
      issues.push(`${entry.idCode}: invalid CPA`);
    }
    if (entry.maximumToe !== null && (!Number.isSafeInteger(entry.maximumToe.value) || entry.maximumToe.value <= 0)) {
      issues.push(`${entry.idCode}: invalid maximum TOE`);
    }
    if (entry.source.sourceId !== 'S1' || entry.source.pdfPage !== pdfPage) {
      issues.push(`${entry.idCode}: missing S1 PDF ${pdfPage} source reference`);
    }
    if (entry.corroboratingSource.sourceId !== 'S6.6' || entry.corroboratingSource.pdfPage !== duplicatePdfPage) {
      issues.push(`${entry.idCode}: missing S6.6 PDF ${duplicatePdfPage} corroborating source reference`);
    }
  }
  for (const id of expectedIds) {
    if (!ids.has(id)) {
      issues.push(`missing required Italian chart characteristics ID code ${id}`);
    }
  }
}

export function validateItalianChartCharacteristicsData(): string[] {
  const issues: string[] = [];
  validateRows(ITALIAN_CHART_UNIT_CHARACTERISTICS, FIRST_PAGE_IDS, 169, 26, true, issues);
  validateRows(ITALIAN_CHART_SUPPORT_UNIT_CHARACTERISTICS, CONTINUATION_IDS, 170, 27, false, issues);
  for (const keyEntry of ITALIAN_CHARACTERISTICS_CHART_KEY) {
    if (keyEntry.source.sourceId !== 'S1' || keyEntry.source.pdfPage !== 170) {
      issues.push(`Key entry ${keyEntry.marker}: missing S1 PDF 170 source reference`);
    }
    if (keyEntry.corroboratingSource.sourceId !== 'S6.6' || keyEntry.corroboratingSource.pdfPage !== 27) {
      issues.push(`Key entry ${keyEntry.marker}: missing S6.6 PDF 27 corroborating source reference`);
    }
    if (keyEntry.marker.length === 0 || keyEntry.text.length === 0) {
      issues.push(`Key entry ${keyEntry.marker}: empty marker or text`);
    }
  }
  return issues;
}
