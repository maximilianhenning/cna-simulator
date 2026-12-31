/**
 * Chart 19.32 — Italian Formation Organization Chart (data transcription).
 *
 * Transcribed visually from S6.6 PDF page 31 (chart 19.32), cross-checked
 * against the verified duplicate printing S1 PDF page 174 (identical printing,
 * line for line, including the same typographical quirks).
 *
 * Scope (bounded): the 12 main-table formation rows AND the 17 legend entries
 * (8 left column + 9 right column) of chart 19.32 only. Rule context
 * (S1 PDF 29 / S6.1 PDF 29, cases 19.3 / 19.32) is referenced but NOT
 * transcribed. Neighboring charts (19.31, 19.33) live in their own modules.
 *
 * Printed text is transcribed verbatim, including sic spellings
 * ("thrid", "comapnies", "motoricyc recconnsaissance", "Territonal", "ofa",
 * "notfour", "'Light\"", "\"\"Medium'", "cne", "regi-/ment" hyphenations and
 * the chart header's own "FORMATI0N" / composition-header quirk).
 */

import type { SourceReference } from '../campaign.js';

export const ITALIAN_FORMATION_ORGANIZATION_SOURCES = {
  chart: {
    sourceId: 'S6.6',
    pdfPage: 31,
    reference:
      'chart 19.32 Italian Formation Organization Chart, main-table formation rows (12 rows) and legend columns (17 entries), transcribed top to bottom',
  },
  duplicate: {
    sourceId: 'S1',
    pdfPage: 174,
    reference:
      'chart 19.32 Italian Formation Organization Chart, duplicate printing on S1 PDF 174; visually verified identical to S6.6 PDF 31 (same rows, glyphs, quantities and typos)',
  },
  ruleContext: {
    sourceId: 'S1',
    pdfPage: 29,
    reference: 'case 19.3 Formation Organization, chart 19.32 reference (rule context only; not transcribed)',
  },
  ruleContextDuplicate: {
    sourceId: 'S6.1',
    pdfPage: 29,
    reference: 'case 19.32 rule text, duplicate printing (rule context only; not transcribed)',
  },
} as const satisfies Record<string, SourceReference>;

/**
 * Glyph vocabulary observed on chart 19.32 (shape-only names; NATO-style
 * semantics are NOT assigned beyond what the chart itself states).
 *
 * - 'armor-rectangle' — rectangle containing a rounded oval/track outline.
 * - 'crossed-rectangle' — white rectangle with an ink X across it.
 * - 'barred-rectangle' — rectangle with full-width horizontal bars near the
 *   top and bottom plus inner diagonal strokes; the exact form of the inner
 *   strokes (ink X vs triangle+dot) is ambiguous at print resolution — flagged
 *   needs-human. ONE name is used for all five such boxes (main-table row 1
 *   composition gap, row 3 symbol 3, row 8 unit cell, legend right entries 1
 *   and 4).
 * - 'dot-rectangle' — rectangle with a single center dot.
 * - 'triangle-dot-rectangle' — rectangle with a triangle above a center dot,
 *   no bars.
 * - 'slashed-rectangle' — rectangle with a single diagonal slash.
 * - 'car-rectangle' — rectangle with a car silhouette over wheel dots.
 * - 'm-rectangle' — rectangle with a blocky "m".
 * - 'rectangle-topbar-two-strokes' — rectangle with an inner bar along the
 *   top and two vertical strokes hanging down; shape-only, semantics
 *   unassigned — flagged needs-human.
 * - 'unread-rectangle' — rectangle whose inner glyph could not be resolved at
 *   print resolution (legend right entry 3 inline glyph) — flagged needs-human.
 */
export type ItalianFormationGlyph =
  | 'armor-rectangle'
  | 'crossed-rectangle'
  | 'barred-rectangle'
  | 'dot-rectangle'
  | 'triangle-dot-rectangle'
  | 'slashed-rectangle'
  | 'car-rectangle'
  | 'm-rectangle'
  | 'rectangle-topbar-two-strokes'
  | 'unread-rectangle';

/**
 * Echelon mark printed on unit-column symbols of chart 19.32. Only 'XX'
 * (division) is observed; main-table composition and legend symbols print no
 * echelon mark, so the field is omitted for them.
 */
export type ItalianFormationEchelonMark = 'XX';

/** A printed quantity: `value` as printed, `parenthesized` when "(n)". */
export interface PrintedQuantity {
  value: number;
  parenthesized: boolean;
}

export interface ItalianFormationSymbol {
  symbolId: string;
  glyph: ItalianFormationGlyph;
  /** Omitted when the symbol prints no echelon mark (composition/legend). */
  echelonMark?: ItalianFormationEchelonMark;
  /**
   * Quantity exactly as printed next to the symbol (digits above the box or
   * "(n)" to its left). Empty string when no quantity prints OR when the
   * quantity is not legible at print resolution (then `quantity` is null and
   * the row/entry note flags it needs-human).
   */
  printedQuantity: string;
  /** Parsed quantity; null when absent or not reliably legible. */
  quantity: PrintedQuantity | null;
  /** Stray printed marks adjacent to the symbol (e.g. a bare digit above). */
  marks: string[];
  /** Text label printed with/below the box (e.g. "(Game-Turn 1..26)", "Brs"). */
  label?: string;
  /** Short suffix printed between the glyph and the "=" (e.g. "Brs"). */
  suffix?: string;
  /** True when the word "or" prints immediately before the symbol. */
  orBefore?: boolean;
}

interface ItalianFormationSymbolInput
  extends Omit<ItalianFormationSymbol, 'marks'> {
  marks?: string[];
}

function symbol(input: ItalianFormationSymbolInput): ItalianFormationSymbol {
  return { ...input, marks: input.marks ?? [] };
}

export interface ItalianFormationRow {
  rowId: string;
  chart: '19.32';
  /** 1-based top-to-bottom order in the main table. */
  order: number;
  /** Unit-column symbol(s); row 5 prints two unit boxes side by side. */
  units: readonly ItalianFormationSymbol[];
  /** Labels printed in the unit cell (e.g. "Libyan", "RECAM"). */
  unitLabel: readonly string[];
  /** Composition symbols in printed left-to-right order. */
  composition: readonly ItalianFormationSymbol[];
  /** Inline glyphs printed inside the "=" text, referenced as {@1}..{@n}. */
  inlineSymbols: readonly ItalianFormationSymbol[];
  /** Verbatim text after the "=" (sic preserved), with {@n} placeholders. */
  printedText: string;
  notes: string[];
  source: SourceReference;
  duplicateSource: SourceReference;
}

export interface ItalianFormationLegendEntry {
  entryId: string;
  chart: '19.32';
  column: 'left' | 'right';
  /** 1-based order within the column. */
  order: number;
  symbol: ItalianFormationSymbol;
  inlineSymbols: readonly ItalianFormationSymbol[];
  printedText: string;
  notes: string[];
  source: SourceReference;
  duplicateSource: SourceReference;
}

const CHART = ITALIAN_FORMATION_ORGANIZATION_SOURCES.chart;
const DUPLICATE = ITALIAN_FORMATION_ORGANIZATION_SOURCES.duplicate;

function rowSource(order: number, rowId: string): SourceReference {
  return {
    ...CHART,
    reference: `chart 19.32 Italian Formation Organization Chart, formation row ${order} of 12 (${rowId})`,
  };
}

function rowDuplicateSource(order: number, rowId: string): SourceReference {
  return {
    ...DUPLICATE,
    reference: `chart 19.32 Italian Formation Organization Chart, duplicate printing, formation row ${order} of 12 (${rowId})`,
  };
}

function legendSource(
  column: 'left' | 'right',
  order: number,
  total: number,
  symbolId: string,
): SourceReference {
  return {
    ...CHART,
    reference: `chart 19.32 Italian Formation Organization Chart, ${column} legend column, entry ${order} of ${total} (${symbolId})`,
  };
}

function legendDuplicateSource(
  column: 'left' | 'right',
  order: number,
  total: number,
  symbolId: string,
): SourceReference {
  return {
    ...DUPLICATE,
    reference: `chart 19.32 Italian Formation Organization Chart, duplicate printing, ${column} legend column, entry ${order} of ${total} (${symbolId})`,
  };
}

interface RowInput
  extends Omit<
    ItalianFormationRow,
    'rowId' | 'chart' | 'source' | 'duplicateSource' | 'inlineSymbols'
  > {
  rowId: string;
  inlineSymbols?: readonly ItalianFormationSymbol[];
}

function row(input: RowInput): ItalianFormationRow {
  return {
    ...input,
    chart: '19.32',
    inlineSymbols: input.inlineSymbols ?? [],
    source: rowSource(input.order, input.rowId),
    duplicateSource: rowDuplicateSource(input.order, input.rowId),
  };
}

interface LegendEntryInput
  extends Omit<
    ItalianFormationLegendEntry,
    'entryId' | 'chart' | 'source' | 'duplicateSource' | 'inlineSymbols'
  > {
  entryId: string;
  inlineSymbols?: readonly ItalianFormationSymbol[];
}

function legendEntry(input: LegendEntryInput): ItalianFormationLegendEntry {
  const total = input.column === 'left' ? 8 : 9;
  return {
    ...input,
    chart: '19.32',
    inlineSymbols: input.inlineSymbols ?? [],
    source: legendSource(input.column, input.order, total, input.symbol.symbolId),
    duplicateSource: legendDuplicateSource(
      input.column,
      input.order,
      total,
      input.symbol.symbolId,
    ),
  };
}

const XX_ARMOR = (printedQuantity: string, quantity: PrintedQuantity | null, extra?: Partial<ItalianFormationSymbolInput>): ItalianFormationSymbol =>
  symbol({
    symbolId: 'XX-armor-rectangle',
    glyph: 'armor-rectangle',
    echelonMark: 'XX',
    printedQuantity,
    quantity,
    ...extra,
  });

const XX_CROSSED = (printedQuantity: string, quantity: PrintedQuantity | null, extra?: Partial<ItalianFormationSymbolInput>): ItalianFormationSymbol =>
  symbol({
    symbolId: 'XX-crossed-rectangle',
    glyph: 'crossed-rectangle',
    echelonMark: 'XX',
    printedQuantity,
    quantity,
    ...extra,
  });

const comp = (
  symbolId: string,
  glyph: ItalianFormationGlyph,
  printedQuantity: string,
  quantity: PrintedQuantity | null,
  extra?: Partial<ItalianFormationSymbolInput>,
): ItalianFormationSymbol =>
  symbol({ symbolId, glyph, printedQuantity, quantity, ...extra });

const UNREAD = 'quantity digit not legible at print resolution — needs-human';

export const ITALIAN_FORMATION_ROWS: readonly ItalianFormationRow[] = [
  row({
    rowId: '19.32-row-01',
    order: 1,
    units: [XX_ARMOR('(5)', { value: 5, parenthesized: true })],
    unitLabel: [],
    composition: [
      comp('armor-rectangle', 'armor-rectangle', '(2)', { value: 2, parenthesized: true }),
      comp('crossed-rectangle', 'crossed-rectangle', '(2)', { value: 2, parenthesized: true }),
      comp('barred-rectangle', 'barred-rectangle', '(1)', { value: 1, parenthesized: true }, {
        marks: ['parentheses print around the box itself (composition gap between the (2) crossed-rectangle and the 1 triangle-dot-rectangle)'],
      }),
      comp('triangle-dot-rectangle', 'triangle-dot-rectangle', '1', { value: 1, parenthesized: false }),
      comp('dot-rectangle', 'dot-rectangle', '1', { value: 1, parenthesized: false }),
    ],
    printedText: 'Armored division.',
    notes: [
      'Composition symbol 3 is the barred-rectangle glyph (see source notes for the inner-stroke ambiguity); its "(1)" prints with the parentheses around the box.',
    ],
  }),
  row({
    rowId: '19.32-row-02',
    order: 2,
    units: [
      XX_ARMOR('(5)', { value: 5, parenthesized: true }, {
        label: '(Game-Turn 1..26)',
      }),
    ],
    unitLabel: ['(Game-Turn 1..26)'],
    composition: [
      comp('armor-rectangle', 'armor-rectangle', '(3)', { value: 3, parenthesized: true }),
      comp('armor-rectangle', 'armor-rectangle', '(3)', { value: 3, parenthesized: true }),
    ],
    printedText: 'Tank Group. In CNA, specifically the Libyan Tank Command.',
    notes: [
      'Unit label "(Game-Turn 1..26)" prints with the unit cell, verbatim (two dots as printed).',
    ],
  }),
  row({
    rowId: '19.32-row-03',
    order: 3,
    units: [XX_CROSSED('(5)', { value: 5, parenthesized: true })],
    unitLabel: [],
    composition: [
      comp('crossed-rectangle', 'crossed-rectangle', '(2)', { value: 2, parenthesized: true }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('barred-rectangle', 'barred-rectangle', '', null, { marks: [UNREAD] }),
      comp('triangle-dot-rectangle', 'triangle-dot-rectangle', '', null, { marks: [UNREAD] }),
      comp('dot-rectangle', 'dot-rectangle', '', null, { marks: [UNREAD] }),
      comp('triangle-dot-rectangle', 'triangle-dot-rectangle', '', null, { marks: [UNREAD] }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('rectangle-topbar-two-strokes', 'rectangle-topbar-two-strokes', '', null, {
        marks: [UNREAD, 'shape-only glyph; semantics unassigned — needs-human'],
      }),
    ],
    printedText: 'Motorized infantry division.',
    notes: [
      'Composition symbol 2 (crossed-rectangle) and symbols 3–8 print no legible quantity digit at print resolution — quantity null for each, flagged needs-human.',
    ],
  }),
  row({
    rowId: '19.32-row-04',
    order: 4,
    units: [XX_CROSSED('(5)', { value: 5, parenthesized: true })],
    unitLabel: [],
    composition: [
      comp('crossed-rectangle', 'crossed-rectangle', '(2)', { value: 2, parenthesized: true }),
      comp('crossed-rectangle', 'crossed-rectangle', '(2)', { value: 2, parenthesized: true }),
      comp('triangle-dot-rectangle', 'triangle-dot-rectangle', '', null, { marks: [UNREAD] }),
      comp('dot-rectangle', 'dot-rectangle', '', null, { marks: [UNREAD] }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('rectangle-topbar-two-strokes', 'rectangle-topbar-two-strokes', '', null, {
        marks: [UNREAD, 'shape-only glyph; semantics unassigned — needs-human'],
      }),
      comp('crossed-rectangle', 'crossed-rectangle', '1', { value: 1, parenthesized: false }, { label: 'Brs' }),
      comp('slashed-rectangle', 'slashed-rectangle', '', null, {
        marks: [UNREAD],
        label: 'Brs.',
        orBefore: true,
      }),
    ],
    printedText: 'Semi-motorized infantry division.',
    notes: [
      'Composition symbol 8 prints the word "or" before it (orBefore); symbols 7–8 carry the printed labels "Brs" / "Brs." below the box.',
      'Composition quantities of symbols 3–6 and 8 not legible at print resolution — null, needs-human.',
    ],
  }),
  row({
    rowId: '19.32-row-05',
    order: 5,
    units: [
      XX_CROSSED('(5)', { value: 5, parenthesized: true }),
      XX_CROSSED('(5)', { value: 5, parenthesized: true }),
    ],
    unitLabel: ['Libyan'],
    composition: [
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('triangle-dot-rectangle', 'triangle-dot-rectangle', '0', { value: 0, parenthesized: false }),
      comp('dot-rectangle', 'dot-rectangle', '1', { value: 1, parenthesized: false }),
    ],
    printedText:
      'Libyan infantry and parachute infantry divisions. Note that the Gruppo Malletti may assign a thrid regi-/ment.',
    notes: [
      'Two unit boxes print side by side in the unit cell (both (5) XX crossed-rectangle); the label "Libyan" applies to both.',
      'Composition quantities of symbols 1–2 not legible at print resolution — null, needs-human.',
      'Sic transcribed verbatim: "thrid" and the line-break hyphenation "regi-/ment".',
    ],
  }),
  row({
    rowId: '19.32-row-06',
    order: 6,
    units: [XX_ARMOR('(3)', { value: 3, parenthesized: true })],
    unitLabel: [],
    composition: [
      comp('armor-rectangle', 'armor-rectangle', '', null, { marks: [UNREAD] }),
      comp('armor-rectangle', 'armor-rectangle', '', null, { marks: [UNREAD] }),
      comp('armor-rectangle', 'armor-rectangle', '', null, { marks: [UNREAD] }),
      comp('armor-rectangle', 'armor-rectangle', '', null, { marks: [UNREAD] }),
      comp('armor-rectangle', 'armor-rectangle', '', null, { marks: [UNREAD] }),
    ],
    printedText:
      "Tank regiment. Historically, this consisted of four battalions of 'Light\" tanks and cne battalion of \"\"Medium' tanks.",
    notes: [
      'All five composition quantity digits not legible at print resolution — null, needs-human.',
      'Sic transcribed verbatim: the mismatched quotes around Light/Medium ("\'Light\"" / "\"\"Medium\'") and "cne" (for "one").',
    ],
  }),
  row({
    rowId: '19.32-row-07',
    order: 7,
    units: [XX_ARMOR('(2)', { value: 2, parenthesized: true })],
    unitLabel: [],
    composition: [
      comp('armor-rectangle', 'armor-rectangle', '', null, { marks: [UNREAD] }),
      comp('armor-rectangle', 'armor-rectangle', '', null, { marks: [UNREAD] }),
      comp('armor-rectangle', 'armor-rectangle', '', null, { marks: [UNREAD] }),
    ],
    printedText: 'Tank regiment.',
    notes: [
      'Unit quantity OCR reads "(2）0" with a full-width parenthesis; visually "(2)" — recorded as printed "(2)".',
      'Composition quantity digits not legible at print resolution — null, needs-human.',
    ],
  }),
  row({
    rowId: '19.32-row-08',
    order: 8,
    units: [
      symbol({
        symbolId: 'XX-barred-rectangle',
        glyph: 'barred-rectangle',
        echelonMark: 'XX',
        printedQuantity: '(2)',
        quantity: { value: 2, parenthesized: true },
      }),
    ],
    unitLabel: [],
    composition: [
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD], label: 'Brs' }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD], label: 'Brs' }),
      comp('crossed-rectangle', 'crossed-rectangle', '1', { value: 1, parenthesized: false }, { label: 'Brs' }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD], label: 'Brs', orBefore: true }),
    ],
    printedText: 'Bersaglieri infantry regiment.',
    notes: [
      'Unit cell prints the barred-rectangle glyph (see source notes for the inner-stroke ambiguity).',
      'Every composition box carries the printed label "Brs" below it; symbol 4 prints "or" before it.',
      'Composition quantities of symbols 1, 2 and 4 not legible at print resolution — null, needs-human.',
    ],
  }),
  row({
    rowId: '19.32-row-09',
    order: 9,
    units: [XX_CROSSED('2', { value: 2, parenthesized: false })],
    unitLabel: [],
    composition: [
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
    ],
    inlineSymbols: [
      comp('infantry-regiment-inline', 'crossed-rectangle', '(2)', { value: 2, parenthesized: true }),
      comp('motorized-infantry-regiment-inline', 'crossed-rectangle', '(2)', { value: 2, parenthesized: true }),
      comp('parachute-infantry-regiment-inline', 'crossed-rectangle', '(2)', { value: 2, parenthesized: true }),
      comp('territonal-regiments-inline', 'crossed-rectangle', '2', { value: 2, parenthesized: false }),
    ],
    printedText:
      'Infantry regiment. Any of the following: Infantry Regiment (2){@1} motorized infantry regiment (2){@2} parachute infantry regiment (2){@3} Note that the 54th Territonal and 4th of the 10th Army regiments 2{@4} are comprised ofa single counter,notfour.',
    notes: [
      'Inline glyphs {@1}–{@4} print inside the "=" text in reading order (all crossed-rectangle); quantities (2), (2), (2) parenthesized and bare 2 as printed.',
      'Composition quantity digits not legible at print resolution — null, needs-human.',
      'Sic transcribed verbatim: "Territonal", "ofa", "notfour".',
    ],
  }),
  row({
    rowId: '19.32-row-10',
    order: 10,
    units: [
      symbol({
        symbolId: 'XX-slashed-rectangle',
        glyph: 'slashed-rectangle',
        echelonMark: 'XX',
        printedQuantity: '(2)',
        quantity: { value: 2, parenthesized: true },
        marks: ['1 above the box'],
      }),
    ],
    unitLabel: [],
    composition: [
      comp('slashed-rectangle', 'slashed-rectangle', '1', { value: 1, parenthesized: false }),
      comp('slashed-rectangle', 'slashed-rectangle', '', null, { marks: [UNREAD] }),
      comp('slashed-rectangle', 'slashed-rectangle', '', null, { marks: [UNREAD] }),
    ],
    printedText: 'Cavalry regiment.',
    notes: [
      'The leading "1" of the printed "1 = Cavalry regiment." line is the quantity digit above the first composition box, so printedText starts at "Cavalry regiment." The unit box also prints a "1" above it, recorded in marks.',
      'Composition quantities of symbols 2–3 not legible at print resolution — null, needs-human.',
    ],
  }),
  row({
    rowId: '19.32-row-11',
    order: 11,
    units: [
      XX_CROSSED('(2)', { value: 2, parenthesized: true }, { label: 'Sahara' }),
    ],
    unitLabel: ['Sahara'],
    composition: [
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('dot-rectangle', 'dot-rectangle', '', null, { marks: [UNREAD] }),
    ],
    printedText: 'Specifically the Saharan detachment, an infantry regi-/ment.',
    notes: [
      'The quantity token line above the composition prints "1  1or  11   0 1" (sic spacing); per-box assignment is ambiguous — tokens recorded verbatim here, quantity null for all six composition symbols, flagged needs-human.',
      'Sic transcribed verbatim: line-break hyphenation "regi-/ment".',
    ],
  }),
  row({
    rowId: '19.32-row-12',
    order: 12,
    units: [
      symbol({
        symbolId: 'XX-car-rectangle',
        glyph: 'car-rectangle',
        echelonMark: 'XX',
        printedQuantity: '(2)',
        quantity: { value: 2, parenthesized: true },
        label: 'RECAM',
      }),
    ],
    unitLabel: ['RECAM'],
    composition: [
      comp('car-rectangle', 'car-rectangle', '', null, {
        marks: ['OCR reads "10" above the box; visually ambiguous between "1" and "10" at print resolution — needs-human'],
      }),
      comp('crossed-rectangle', 'crossed-rectangle', '', null, { marks: [UNREAD] }),
      comp('dot-rectangle', 'dot-rectangle', '', null, { marks: [UNREAD] }),
      comp('rectangle-topbar-two-strokes', 'rectangle-topbar-two-strokes', '', null, {
        marks: [UNREAD, 'shape-only glyph; semantics unassigned — needs-human'],
      }),
    ],
    printedText:
      'Specifically the Reggruppamento Esplorante del Corps Di Manovra. Note that this unit is not an armored regiment for the purposes of armored division assignment.',
    notes: [
      'Composition symbol 1 quantity OCR "10" vs "1" ambiguous — null, needs-human; symbols 2–4 quantity digits not legible — null, needs-human.',
      'Label "RECAM" printed with the unit cell, verbatim.',
    ],
  }),
];

export const ITALIAN_FORMATION_LEGEND_LEFT_COLUMN: readonly ItalianFormationLegendEntry[] = [
  legendEntry({
    entryId: '19.32-left-01',
    column: 'left',
    order: 1,
    symbol: symbol({
      symbolId: 'tank-battalion',
      glyph: 'armor-rectangle',
      printedQuantity: '1',
      quantity: { value: 1, parenthesized: false },
    }),
    printedText: 'Tank battalion.',
    notes: [],
  }),
  legendEntry({
    entryId: '19.32-left-02',
    column: 'left',
    order: 2,
    symbol: symbol({
      symbolId: 'infantry-battalion',
      glyph: 'crossed-rectangle',
      printedQuantity: '1',
      quantity: { value: 1, parenthesized: false },
    }),
    inlineSymbols: [
      symbol({
        symbolId: 'leg-infantry-battalion',
        glyph: 'crossed-rectangle',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      }),
      symbol({
        symbolId: 'motorized-infantry-battalion',
        glyph: 'crossed-rectangle',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      }),
      symbol({
        symbolId: 'parachute-infantry-battalion',
        glyph: 'crossed-rectangle',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      }),
    ],
    printedText:
      "Infantry battalion. Any of the following: (Leg) infan-/try battalion 1{@1}, motorized infantry battalion 1{@2} [or] parachute infantry battalion 1{@3}. Note that an infantry regiment is normally comprised of infantry battalions of the same 'style'.",
    notes: [
      'All three inline glyphs print identically (1 crossed-rectangle); {@1}–{@3} are mapped in printed text reading order.',
      'Sic/verbatim: line-break hyphenation "infan-/try".',
    ],
  }),
  legendEntry({
    entryId: '19.32-left-03',
    column: 'left',
    order: 3,
    symbol: symbol({
      symbolId: 'bersaglieri-motorized-infantry-battalion',
      glyph: 'crossed-rectangle',
      printedQuantity: '',
      quantity: null,
      suffix: 'Brs',
    }),
    printedText: 'Bersaglieri motorized infantry battalion.',
    notes: ['Suffix "Brs" prints between the glyph and the "=".'],
  }),
  legendEntry({
    entryId: '19.32-left-04',
    column: 'left',
    order: 4,
    symbol: symbol({
      symbolId: 'bersaglieri-motorcycle-infantry-battalion',
      glyph: 'crossed-rectangle',
      printedQuantity: '',
      quantity: null,
      suffix: 'Brs',
    }),
    printedText: 'Bersaglieri motorcycle infantry battalion.',
    notes: ['Suffix "Brs" prints between the glyph and the "=".'],
  }),
  legendEntry({
    entryId: '19.32-left-05',
    column: 'left',
    order: 5,
    symbol: symbol({
      symbolId: 'machinegun-infantry-battalion',
      glyph: 'crossed-rectangle',
      printedQuantity: '0',
      quantity: { value: 0, parenthesized: false },
    }),
    printedText: 'Machinegun infantry battalion.',
    notes: [],
  }),
  legendEntry({
    entryId: '19.32-left-06',
    column: 'left',
    order: 6,
    symbol: symbol({
      symbolId: 'motorized-machinegun-infantry-company',
      glyph: 'crossed-rectangle',
      printedQuantity: '0',
      quantity: { value: 0, parenthesized: false },
    }),
    printedText: 'Motorized machinegun infantry company.',
    notes: [],
  }),
  legendEntry({
    entryId: '19.32-left-07',
    column: 'left',
    order: 7,
    symbol: symbol({
      symbolId: 'anti-tank-battalion',
      glyph: 'triangle-dot-rectangle',
      printedQuantity: '0',
      quantity: { value: 0, parenthesized: false },
    }),
    inlineSymbols: [
      symbol({
        symbolId: 'anti-tank-battalion-inline',
        glyph: 'triangle-dot-rectangle',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      }),
      symbol({
        symbolId: 'anti-tank-companies-inline',
        glyph: 'triangle-dot-rectangle',
        printedQuantity: '0',
        quantity: { value: 0, parenthesized: false },
      }),
    ],
    printedText:
      'Anti-tank battalion. Either an anti-tank battalion 1{@1}, or up to three anti-tank comapnies {@2}.',
    notes: ['Sic transcribed verbatim: "comapnies".'],
  }),
  legendEntry({
    entryId: '19.32-left-08',
    column: 'left',
    order: 8,
    symbol: symbol({
      symbolId: 'anti-tank-company',
      glyph: 'triangle-dot-rectangle',
      printedQuantity: '',
      quantity: null,
    }),
    printedText: 'Anti-tank company.',
    notes: ['No quantity digit prints with this symbol.'],
  }),
];

export const ITALIAN_FORMATION_LEGEND_RIGHT_COLUMN: readonly ItalianFormationLegendEntry[] = [
  legendEntry({
    entryId: '19.32-right-01',
    column: 'right',
    order: 1,
    symbol: symbol({
      symbolId: 'anti-tank-unit',
      glyph: 'barred-rectangle',
      printedQuantity: '',
      quantity: null,
    }),
    printedText: 'Anti-tank unit. Either an anti-tank battalion or an anti-tank company.',
    notes: ['Barred-rectangle glyph; inner-stroke ambiguity flagged in source notes (needs-human).'],
  }),
  legendEntry({
    entryId: '19.32-right-02',
    column: 'right',
    order: 2,
    symbol: symbol({
      symbolId: 'artillery-regiment',
      glyph: 'dot-rectangle',
      printedQuantity: '',
      quantity: null,
    }),
    inlineSymbols: [
      symbol({
        symbolId: 'artillery-regiment-inline',
        glyph: 'dot-rectangle',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      }),
      symbol({
        symbolId: 'artillery-battalions-inline',
        glyph: 'dot-rectangle',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      }),
      symbol({
        symbolId: 'parachute-artillery-regiment-inline',
        glyph: 'dot-rectangle',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      }),
    ],
    printedText:
      'Artillery regiment. Either an artillery regiment 1{@1}, up to three artillery battalions 1{@2}, or a parachute artillery regiment 1{@3}.',
    notes: ['{@1}–{@3} mapped in printed text reading order; all three inline glyphs print identically (1 dot-rectangle).'],
  }),
  legendEntry({
    entryId: '19.32-right-03',
    column: 'right',
    order: 3,
    symbol: symbol({
      symbolId: 'artillery-battalion',
      glyph: 'dot-rectangle',
      printedQuantity: '',
      quantity: null,
    }),
    inlineSymbols: [
      symbol({
        symbolId: 'sp-artillery-battalions-inline',
        glyph: 'unread-rectangle',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      }),
    ],
    printedText:
      'Artillery battalion. Armored divisions may assign SP artillery battalions 1{@1}.',
    notes: [
      'Inline glyph B83: rectangle whose inner mark could not be resolved at print resolution — recorded as glyph "unread-rectangle", flagged needs-human; {@1} placed after "battalions" per the glyph\'s printed position.',
    ],
  }),
  legendEntry({
    entryId: '19.32-right-04',
    column: 'right',
    order: 4,
    symbol: symbol({
      symbolId: 'anti-aircraft-unit',
      glyph: 'barred-rectangle',
      printedQuantity: '',
      quantity: null,
    }),
    printedText: 'Anti-aircraft unit. Any anti-aircraft unit.',
    notes: ['Barred-rectangle glyph; inner-stroke ambiguity flagged in source notes (needs-human).'],
  }),
  legendEntry({
    entryId: '19.32-right-05',
    column: 'right',
    order: 5,
    symbol: symbol({
      symbolId: 'cavalry-battalion',
      glyph: 'slashed-rectangle',
      printedQuantity: '',
      quantity: null,
    }),
    inlineSymbols: [
      symbol({
        symbolId: 'cavalry-battalion-inline',
        glyph: 'slashed-rectangle',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      }),
      symbol({
        symbolId: 'camel-cavalry-battalion-inline',
        glyph: 'slashed-rectangle',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      }),
    ],
    printedText: 'Cavalry battalion. Either a cavalry battalion 1{@1} or a camel cavalry battalion 1{@2}.',
    notes: [],
  }),
  legendEntry({
    entryId: '19.32-right-06',
    column: 'right',
    order: 6,
    symbol: symbol({
      symbolId: 'armored-car-regiment',
      glyph: 'car-rectangle',
      printedQuantity: '',
      quantity: null,
    }),
    printedText: 'Armored car regiment.',
    notes: [],
  }),
  legendEntry({
    entryId: '19.32-right-07',
    column: 'right',
    order: 7,
    symbol: symbol({
      symbolId: 'armored-car-battalion',
      glyph: 'car-rectangle',
      printedQuantity: '',
      quantity: null,
    }),
    printedText: 'Armored car battalion.',
    notes: [],
  }),
  legendEntry({
    entryId: '19.32-right-08',
    column: 'right',
    order: 8,
    symbol: symbol({
      symbolId: 'bersaglieri-motorcycle-reconnaissance-company',
      glyph: 'slashed-rectangle',
      printedQuantity: '',
      quantity: null,
    }),
    printedText: '(Bersaglieri) motoricyc recconnsaissance company.',
    notes: ['Sic transcribed verbatim: "motoricyc recconnsaissance".'],
  }),
  legendEntry({
    entryId: '19.32-right-09',
    column: 'right',
    order: 9,
    symbol: symbol({
      symbolId: 'engineer-battalion',
      glyph: 'm-rectangle',
      printedQuantity: '',
      quantity: null,
    }),
    printedText: 'Engineer battalion.',
    notes: [],
  }),
];

export const ITALIAN_FORMATION_LEGEND: readonly ItalianFormationLegendEntry[] = [
  ...ITALIAN_FORMATION_LEGEND_LEFT_COLUMN,
  ...ITALIAN_FORMATION_LEGEND_RIGHT_COLUMN,
];

export function getItalianFormationRows(): readonly ItalianFormationRow[] {
  return ITALIAN_FORMATION_ROWS;
}

export function getItalianFormationRow(rowId: string): ItalianFormationRow {
  const found = ITALIAN_FORMATION_ROWS.find((r) => r.rowId === rowId);
  if (!found) {
    throw new TypeError(`unknown or not yet transcribed chart 19.32 formation row: ${rowId}`);
  }
  return found;
}

export function getItalianFormationSymbol(symbolId: string): ItalianFormationSymbol {
  for (const r of ITALIAN_FORMATION_ROWS) {
    for (const s of [...r.units, ...r.composition, ...r.inlineSymbols]) {
      if (s.symbolId === symbolId) return s;
    }
  }
  for (const e of ITALIAN_FORMATION_LEGEND) {
    if (e.symbol.symbolId === symbolId) return e.symbol;
    for (const s of e.inlineSymbols) {
      if (s.symbolId === symbolId) return s;
    }
  }
  throw new TypeError(`unknown or not yet transcribed chart 19.32 symbol: ${symbolId}`);
}

export function getItalianFormationLegendLeftColumn(): readonly ItalianFormationLegendEntry[] {
  return ITALIAN_FORMATION_LEGEND_LEFT_COLUMN;
}

export function getItalianFormationLegendRightColumn(): readonly ItalianFormationLegendEntry[] {
  return ITALIAN_FORMATION_LEGEND_RIGHT_COLUMN;
}

export function getItalianFormationLegend(): readonly ItalianFormationLegendEntry[] {
  return ITALIAN_FORMATION_LEGEND;
}

export function getItalianFormationLegendEntry(entryId: string): ItalianFormationLegendEntry {
  const found = ITALIAN_FORMATION_LEGEND.find((e) => e.entryId === entryId);
  if (!found) {
    throw new TypeError(`unknown or not yet transcribed chart 19.32 legend entry: ${entryId}`);
  }
  return found;
}

const QUANTITY_RE = /^[·'.]+/;

function checkSymbolQuantity(symbols: readonly ItalianFormationSymbol[], errors: string[], context: string): void {
  for (const s of symbols) {
    if (s.quantity === null) {
      if (s.printedQuantity !== '') {
        errors.push(`${context}: symbol ${s.symbolId} has quantity null but printedQuantity ${JSON.stringify(s.printedQuantity)}`);
      }
    } else {
      const printed = s.printedQuantity.replace(QUANTITY_RE, '');
      const expected = s.quantity.parenthesized ? `(${s.quantity.value})` : `${s.quantity.value}`;
      if (printed !== expected) {
        errors.push(`${context}: symbol ${s.symbolId} printedQuantity ${JSON.stringify(s.printedQuantity)} does not match quantity ${expected}`);
      }
    }
  }
}

function checkPlaceholders(text: string, inlineSymbols: readonly ItalianFormationSymbol[], errors: string[], context: string): void {
  const placeholders = [...text.matchAll(/\{@(\d+)\}/g)].map((m) => Number(m[1]));
  const expected = inlineSymbols.map((_, i) => i + 1);
  if (placeholders.length !== expected.length || !placeholders.every((p, i) => p === expected[i])) {
    errors.push(`${context}: {@n} placeholders ${JSON.stringify(placeholders)} do not biject with inlineSymbols ${JSON.stringify(expected)}`);
  }
}

export function validateItalianFormationRowsData(): string[] {
  const errors: string[] = [];
  const rowIds = new Set<string>();
  const orders = new Set<number>();
  ITALIAN_FORMATION_ROWS.forEach((r, i) => {
    const context = `row ${i + 1} (${r.rowId})`;
    if (rowIds.has(r.rowId)) errors.push(`${context}: duplicate rowId`);
    rowIds.add(r.rowId);
    if (orders.has(r.order)) errors.push(`${context}: duplicate order`);
    orders.add(r.order);
    if (r.chart !== '19.32') errors.push(`${context}: chart is ${r.chart}`);
    if (r.source.sourceId !== 'S6.6' || r.source.pdfPage !== 31) {
      errors.push(`${context}: source is ${r.source.sourceId} p${r.source.pdfPage}`);
    }
    if (!r.source.reference.includes('19.32') || !r.source.reference.includes(`row ${r.order} of 12`)) {
      errors.push(`${context}: bad source reference ${r.source.reference}`);
    }
    if (r.duplicateSource.sourceId !== 'S1' || r.duplicateSource.pdfPage !== 174) {
      errors.push(`${context}: duplicateSource is ${r.duplicateSource.sourceId} p${r.duplicateSource.pdfPage}`);
    }
    if (r.units.length < 1) errors.push(`${context}: no unit symbol`);
    if (r.composition.length < 1) errors.push(`${context}: empty composition`);
    checkSymbolQuantity([...r.units, ...r.composition, ...r.inlineSymbols], errors, context);
    checkPlaceholders(r.printedText, r.inlineSymbols, errors, context);
  });
  return errors;
}

export function validateItalianFormationLegendData(): string[] {
  const errors: string[] = [];
  const symbolIds = new Set<string>();
  for (const column of [ITALIAN_FORMATION_LEGEND_LEFT_COLUMN, ITALIAN_FORMATION_LEGEND_RIGHT_COLUMN] as const) {
    const entryIds = new Set<string>();
    const orders = new Set<number>();
    const total = column.length;
    column.forEach((e, i) => {
      const context = `${e.column} legend entry ${i + 1} (${e.entryId})`;
      if (entryIds.has(e.entryId)) errors.push(`${context}: duplicate entryId`);
      entryIds.add(e.entryId);
      if (orders.has(e.order)) errors.push(`${context}: duplicate order`);
      orders.add(e.order);
      if (e.chart !== '19.32') errors.push(`${context}: chart is ${e.chart}`);
      if (e.column !== (column === ITALIAN_FORMATION_LEGEND_LEFT_COLUMN ? 'left' : 'right')) {
        errors.push(`${context}: column is ${e.column}`);
      }
      if (e.source.sourceId !== 'S6.6' || e.source.pdfPage !== 31) {
        errors.push(`${context}: source is ${e.source.sourceId} p${e.source.pdfPage}`);
      }
      if (!e.source.reference.includes(`${e.column} legend column`)) {
        errors.push(`${context}: bad source reference ${e.source.reference}`);
      }
      if (e.duplicateSource.sourceId !== 'S1' || e.duplicateSource.pdfPage !== 174) {
        errors.push(`${context}: duplicateSource is ${e.duplicateSource.sourceId} p${e.duplicateSource.pdfPage}`);
      }
      for (const s of [e.symbol, ...e.inlineSymbols]) {
        if (symbolIds.has(s.symbolId)) errors.push(`${context}: duplicate symbolId ${s.symbolId}`);
        symbolIds.add(s.symbolId);
      }
      checkSymbolQuantity([e.symbol, ...e.inlineSymbols], errors, context);
      checkPlaceholders(e.printedText, e.inlineSymbols, errors, context);
      if (e.source.reference.includes(`entry ${e.order} of ${total}`) === false) {
        errors.push(`${context}: source reference missing "entry ${e.order} of ${total}"`);
      }
    });
  }
  return errors;
}

export interface ItalianFormationSourceNote {
  text: string;
  source: SourceReference;
}

export const ITALIAN_FORMATION_ORGANIZATION_SOURCE_NOTES: readonly ItalianFormationSourceNote[] = [
  {
    text: 'Bounded scope: chart 19.32 only — 12 main-table formation rows and 17 legend entries (8 left + 9 right). Neighboring charts 19.31/19.33 are transcribed in their own modules. The chart header itself prints "FORMATI0N" (sic) and the composition column header carries the chart\'s own spelling quirk; both preserved as printed.',
    source: CHART,
  },
  {
    text: 'Verified duplicate: S1 PDF 174 renders chart 19.32 identically to S6.6 PDF 31 — same rows, glyphs, quantities and typos, line for line. Every row and legend entry therefore also carries a duplicateSource reference to S1 PDF 174.',
    source: DUPLICATE,
  },
  {
    text: 'Glyph vocabulary (shape-only names): armor-rectangle (rect + rounded track), crossed-rectangle (white rect + ink X), barred-rectangle (rect + top/bottom bars + inner diagonal strokes), dot-rectangle (rect + center dot), triangle-dot-rectangle (rect + triangle + center dot), slashed-rectangle (rect + single diagonal), car-rectangle (rect + car silhouette over wheel dots), m-rectangle (rect + blocky "m"), rectangle-topbar-two-strokes (rect + top inner bar + two hanging strokes), unread-rectangle (inner mark not resolvable at print resolution).',
    source: CHART,
  },
  {
    text: 'needs-human: the five barred-rectangle boxes (row 1 composition gap, row 3 symbol 3, row 8 unit cell, right legend entries 1 and 4) show inner diagonal strokes whose exact form (ink X vs triangle+dot) is ambiguous at 300 DPI; a single glyph name is used for all five pending human review.',
    source: CHART,
  },
  {
    text: 'needs-human: unread/ambiguous quantities — row 3 composition symbol 2; row 3 symbols 3–8; row 4 symbols 3–6 and 8; row 5 symbols 1–2; row 6 all five composition symbols; row 7 all three; row 8 symbols 1, 2, 4; row 9 all three; row 10 symbols 2–3; row 11 all six (raw token line "1  1or  11   0 1" recorded in the row note, per-box assignment ambiguous); row 12 symbol 1 (OCR "10" possibly "1") and symbols 2–4. All recorded with quantity null, never guessed.',
    source: CHART,
  },
  {
    text: 'needs-human: rectangle-topbar-two-strokes (row 3 symbol 8, row 4 symbol 6, row 12 symbol 4) is shape-only; its semantics are unassigned. Legend right entry 3 inline glyph is recorded as unread-rectangle for the same reason.',
    source: CHART,
  },
  {
    text: 'Verbatim-text policy: printedText preserves sic spellings exactly as printed — "thrid", "comapnies", "motoricyc recconnsaissance", "Territonal", "ofa", "notfour", "cne", mismatched quotes around Light/Medium, and line-break hyphenations ("regi-/ment", "infan-/try"). Row 7 unit quantity OCR "(2）0" (full-width parenthesis) recorded as printed "(2)".',
    source: CHART,
  },
  {
    text: 'Inline-glyph mapping: row 9 {@1}–{@4} and legend entries left-02, left-07, right-02, right-03, right-05 use {@n} placeholders bijective with their inlineSymbols in printed reading order; where inline glyphs print identically (left-02, right-02) the mapping follows the printed text order.',
    source: CHART,
  },
  {
    text: 'Rule context only (not transcribed): S1 PDF 29 and S6.1 PDF 29, cases 19.3/19.32, govern formation organization; this module transcribes chart data, not the rule text.',
    source: ITALIAN_FORMATION_ORGANIZATION_SOURCES.ruleContext,
  },
];
