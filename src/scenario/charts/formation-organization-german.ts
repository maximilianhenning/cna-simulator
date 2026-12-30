import type { SourceReference } from '../campaign.js';

/**
 * Chart 19.33 "GERMAN FORMATION ORGANIZATION CHART" — formation rows only.
 *
 * Bounded batch (issue #6): only the eleven formation rows of the main table
 * are transcribed here, top to bottom. The page-bottom legend/key (composition
 * symbol meanings), the named-formation exceptions, and any composition
 * symbols outside the formation rows are OUT OF SCOPE for this batch and are
 * left to a follow-up issue. Consequently the symbolIds below are shape- and
 * echelon-based (glyph + printed echelon mark), not legend-semantic.
 *
 * Primary source for every row: S6.6 PDF 32. Verified duplicate printing:
 * S1 PDF 175 (rendered page images of S6.6 PDF 32 and S1 PDF 175 compared
 * visually; chart 19.33 is identical in both printings, row by row).
 * Rule context for later integration (not transcribed here): S1 PDF 29 and
 * S6.1 PDF 29, cases 19.3/19.33.
 */

export const GERMAN_FORMATION_ORGANIZATION_SOURCES = {
  chart: {
    sourceId: 'S6.6',
    pdfPage: 32,
    reference: 'chart 19.33 German Formation Organization Chart, main-table formation rows (eleven rows, transcribed top to bottom)',
  },
  duplicate: {
    sourceId: 'S1',
    pdfPage: 175,
    reference: 'chart 19.33 German Formation Organization Chart, duplicate printing (visually identical to S6.6 PDF 32)',
  },
  ruleContext: {
    sourceId: 'S1',
    pdfPage: 29,
    reference: 'case 19.3 Formation Organization / chart 19.33 (rule context for later integration; not transcribed in this batch)',
  },
  ruleContextDuplicate: {
    sourceId: 'S6.1',
    pdfPage: 29,
    reference: 'case 19.33 (duplicate printing of the rule text; rule context for later integration only)',
  },
} as const satisfies Record<string, SourceReference>;

/**
 * Visual glyph of a printed counter symbol, described by its printed shape
 * only. The page-bottom legend that assigns meanings to these glyphs is out
 * of scope for this batch, so no semantic names are attached here.
 *
 * - `armor-rectangle`: rectangle containing the rounded-rectangle "track" glyph.
 * - `crossed-rectangle`: white-interior rectangle with an ink X.
 * - `crossed-rectangle-arched-top`: crossed rectangle whose top edge prints
 *   as an arch/hatched cap.
 * - `triangle-dot`: triangle with a central dot.
 * - `dot`: bare dot (no surrounding box).
 * - `filled-triangle`: solid/filled triangle.
 * - `triangle`: open (unfilled) triangle.
 * - `slashed-rectangle`: rectangle with a diagonal slash.
 * - `m-rectangle`: rectangle containing the letter "m".
 */
export type GermanFormationGlyph =
  | 'armor-rectangle'
  | 'crossed-rectangle'
  | 'crossed-rectangle-arched-top'
  | 'triangle-dot'
  | 'dot'
  | 'filled-triangle'
  | 'triangle'
  | 'slashed-rectangle'
  | 'm-rectangle';

/**
 * Echelon mark printed above the symbol box, exactly as printed:
 * `XX` division, `X` brigade, `III` regiment, `II` two plain bars (battalion).
 */
export type GermanFormationEchelonMark = 'XX' | 'X' | 'III' | 'II';

export interface PrintedQuantity {
  value: number;
  parenthesized: boolean;
}

/**
 * Serializable representation of one printed symbol (counter glyph plus its
 * quantity and echelon mark). `quantity` is null only where the page prints
 * no quantity digit at all (row 1, composition symbol 3: a bare tick mark);
 * that case is recorded as printed and flagged in the source notes.
 */
export interface GermanFormationSymbol {
  /** Shape+echelon-based identity, unique per distinct printed symbol, e.g. 'XX-armor-rectangle'. */
  symbolId: string;
  glyph: GermanFormationGlyph;
  echelonMark: GermanFormationEchelonMark;
  /** Quantity exactly as printed ('(5)', '(2)', '1', '0', …); '' where no digit prints. */
  printedQuantity: string;
  quantity: PrintedQuantity | null;
  /** Stray printed marks adjacent to the quantity (tick/dot), recorded as printed. */
  marks: readonly string[];
  /** Optional label printed with an inline composition symbol (row 3 prints "15" below the inline (3) X glyph). */
  label?: string | undefined;
}

/**
 * One formation row of the chart's main table. `printedText` is the verbatim
 * text printed after the '=' sign ('' where the row prints no '=' text).
 */
export interface GermanFormationRow {
  rowId: string;
  chart: '19.33';
  /** 1-based position in the main table, top to bottom. */
  order: number;
  /** Left "Unit Type" cell symbol. */
  unit: GermanFormationSymbol;
  /** Name lines printed with the unit cell (e.g. "5 Le", "Ramcke", "361 Af"/"90 Le"). */
  unitLabel: readonly string[];
  /** Right "Composition" cell symbols, in printed left-to-right order. */
  composition: readonly GermanFormationSymbol[];
  printedText: string;
  notes: readonly string[];
  source: SourceReference;
  duplicateSource: SourceReference;
}

export interface GermanFormationSourceNote {
  text: string;
  source: SourceReference;
}

interface SymbolInput {
  symbolId: string;
  glyph: GermanFormationGlyph;
  echelonMark: GermanFormationEchelonMark;
  printedQuantity: string;
  quantity: PrintedQuantity | null;
  marks?: string[] | undefined;
  label?: string | undefined;
}

interface RowInput {
  rowId: string;
  order: number;
  unit: SymbolInput;
  unitLabel?: string[] | undefined;
  composition: SymbolInput[];
  printedText?: string | undefined;
  notes?: string[] | undefined;
}

function symbol(input: SymbolInput): GermanFormationSymbol {
  return { ...input, marks: input.marks ?? [] };
}

function row(input: RowInput): GermanFormationRow {
  const chartRef = GERMAN_FORMATION_ORGANIZATION_SOURCES.chart;
  const dupRef = GERMAN_FORMATION_ORGANIZATION_SOURCES.duplicate;
  return {
    rowId: input.rowId,
    chart: '19.33',
    order: input.order,
    unit: symbol(input.unit),
    unitLabel: input.unitLabel ?? [],
    composition: input.composition.map(symbol),
    printedText: input.printedText ?? '',
    notes: input.notes ?? [],
    source: {
      sourceId: chartRef.sourceId,
      pdfPage: chartRef.pdfPage,
      reference: `chart 19.33 German Formation Organization Chart, formation row ${input.order} of 11 (${input.rowId})`,
    },
    duplicateSource: {
      sourceId: dupRef.sourceId,
      pdfPage: dupRef.pdfPage,
      reference: `chart 19.33 German Formation Organization Chart, duplicate printing, formation row ${input.order} of 11 (${input.rowId})`,
    },
  };
}

// Shorthand builders for the repeated printed symbols.
const XX_ARMOR = (qty: string, value: number, parenthesized: boolean): SymbolInput => ({
  symbolId: 'XX-armor-rectangle', glyph: 'armor-rectangle', echelonMark: 'XX',
  printedQuantity: qty, quantity: { value, parenthesized },
});
const XX_CROSSED = (qty: string, value: number, parenthesized: boolean): SymbolInput => ({
  symbolId: 'XX-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'XX',
  printedQuantity: qty, quantity: { value, parenthesized },
});
const III_ARMOR = (qty: string, value: number, parenthesized: boolean): SymbolInput => ({
  symbolId: 'III-armor-rectangle', glyph: 'armor-rectangle', echelonMark: 'III',
  printedQuantity: qty, quantity: { value, parenthesized },
});
const III_CROSSED = (qty: string, value: number, parenthesized: boolean, marks?: string[]): SymbolInput => ({
  symbolId: 'III-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'III',
  printedQuantity: qty, quantity: { value, parenthesized }, marks,
});
const II_CROSSED = (qty: string, value: number, parenthesized: boolean, marks?: string[]): SymbolInput => ({
  symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II',
  printedQuantity: qty, quantity: { value, parenthesized }, marks,
});
const X_CROSSED = (qty: string, value: number, parenthesized: boolean, label?: string): SymbolInput => ({
  symbolId: 'X-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'X',
  printedQuantity: qty, quantity: { value, parenthesized }, label,
});
const II_ARCHED = (): SymbolInput => ({
  symbolId: 'II-crossed-rectangle-arched-top', glyph: 'crossed-rectangle-arched-top', echelonMark: 'II',
  printedQuantity: '1', quantity: { value: 1, parenthesized: false },
});
const II_TRI_DOT = (): SymbolInput => ({
  symbolId: 'II-triangle-dot', glyph: 'triangle-dot', echelonMark: 'II',
  printedQuantity: '1', quantity: { value: 1, parenthesized: false },
});
const DOT = (qty: string, value: number, parenthesized: boolean): SymbolInput => ({
  symbolId: 'dot', glyph: 'dot', echelonMark: 'II',
  printedQuantity: qty, quantity: { value, parenthesized },
});
const II_FILLED_TRI = (): SymbolInput => ({
  symbolId: 'II-filled-triangle', glyph: 'filled-triangle', echelonMark: 'II',
  printedQuantity: '1', quantity: { value: 1, parenthesized: false },
});
const II_TRI = (): SymbolInput => ({
  symbolId: 'II-triangle', glyph: 'triangle', echelonMark: 'II',
  printedQuantity: '1', quantity: { value: 1, parenthesized: false },
});
const II_SLASHED = (): SymbolInput => ({
  symbolId: 'II-slashed-rectangle', glyph: 'slashed-rectangle', echelonMark: 'II',
  printedQuantity: '1', quantity: { value: 1, parenthesized: false },
});
const II_M = (qty: string, value: number, parenthesized: boolean): SymbolInput => ({
  symbolId: 'II-m-rectangle', glyph: 'm-rectangle', echelonMark: 'II',
  printedQuantity: qty, quantity: { value, parenthesized },
});

export const GERMAN_FORMATION_ROWS: readonly GermanFormationRow[] = [
  row({
    rowId: '19.33-row-01',
    order: 1,
    unit: XX_ARMOR('(5)', 5, true),
    unitLabel: ['5 Le'],
    composition: [
      III_ARMOR('(2)', 2, true),
      II_CROSSED('1', 1, false),
      {
        symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II',
        printedQuantity: '', quantity: null, marks: ["'"],
      },
      II_ARCHED(),
      II_TRI_DOT(),
      DOT('1', 1, false),
      II_FILLED_TRI(),
      II_TRI(),
      II_SLASHED(),
      II_M('1', 1, false),
    ],
    printedText: '5th Light Panzer Division (becomes the 21st Panzer Division.)',
    notes: [
      'Composition symbol 3 prints a tick mark (\') with NO quantity digit, identical in both printings (S6.6 PDF 32 and S1 PDF 175); transcribed as printed with quantity null — flagged for needs-human review, not guessed.',
    ],
  }),
  row({
    rowId: '19.33-row-02',
    order: 2,
    unit: XX_ARMOR('(5)', 5, true),
    unitLabel: ['21'],
    composition: [
      III_ARMOR('(2)', 2, true),
      III_CROSSED('(2)', 2, true),
      II_ARCHED(),
      II_TRI_DOT(),
      DOT('1', 1, false),
      DOT('1', 1, false),
      II_FILLED_TRI(),
      II_TRI(),
      II_SLASHED(),
      II_M('1', 1, false),
    ],
    printedText: '21st Panzer Division.',
  }),
  row({
    rowId: '19.33-row-03',
    order: 3,
    unit: XX_ARMOR('(5)', 5, true),
    unitLabel: ['15'],
    composition: [
      III_ARMOR('(2)', 2, true),
      X_CROSSED('(3)', 3, true, '15'),
      II_ARCHED(),
      DOT('(2)', 2, true),
      II_SLASHED(),
      II_M('1', 1, false),
    ],
    printedText: '15th Panzer Division',
    notes: [
      'The inline (3) X crossed-rectangle composition symbol prints the label "15" below it (the 15th Infantry Brigade inline); recorded in the symbol label field as printed.',
    ],
  }),
  row({
    rowId: '19.33-row-04',
    order: 4,
    unit: XX_CROSSED('(5)', 5, true),
    unitLabel: ['90 Le'],
    composition: [
      III_CROSSED('(2)', 2, true),
      III_CROSSED('(2)', 2, true, ['·']),
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
      II_TRI_DOT(),
      DOT('1', 1, false),
      II_SLASHED(),
      II_M('1', 1, false),
    ],
    printedText: '90th Leichte Afrika Division.',
    notes: [
      'A small dot (·) prints below-left of the second composition symbol\'s "(2)" in both printings; recorded as a printed mark, not interpreted.',
    ],
  }),
  row({
    rowId: '19.33-row-05',
    order: 5,
    unit: XX_CROSSED('(5)', 5, true),
    unitLabel: ['164 Le'],
    composition: [
      III_CROSSED('(2)', 2, true),
      III_CROSSED('(2)', 2, true),
      III_CROSSED('(2)', 2, true),
      II_TRI_DOT(),
      DOT('(2)', 2, true),
      II_TRI(),
      II_SLASHED(),
      II_M('1', 1, false),
    ],
    printedText: '164th Leichte Afrika Division.',
  }),
  row({
    rowId: '19.33-row-06',
    order: 6,
    unit: {
      symbolId: 'II-armor-rectangle', glyph: 'armor-rectangle', echelonMark: 'II',
      printedQuantity: '(2)', quantity: { value: 2, parenthesized: true },
    },
    composition: [
      {
        symbolId: 'II-armor-rectangle', glyph: 'armor-rectangle', echelonMark: 'II',
        printedQuantity: '1', quantity: { value: 1, parenthesized: false },
      },
      {
        symbolId: 'II-armor-rectangle', glyph: 'armor-rectangle', echelonMark: 'II',
        printedQuantity: '1', quantity: { value: 1, parenthesized: false },
      },
    ],
    printedText: 'Armored Regiment.',
  }),
  row({
    rowId: '19.33-row-07',
    order: 7,
    unit: X_CROSSED('(3)', 3, true),
    unitLabel: ['15'],
    composition: [
      III_CROSSED('(2)', 2, true),
      III_CROSSED('(2)', 2, true),
      III_CROSSED('(2)', 2, true),
    ],
    printedText: '15th Infantry Brigade. The brigade may never contain more than six battalions of infantry.',
  }),
  row({
    rowId: '19.33-row-08',
    order: 8,
    unit: X_CROSSED('(3)', 3, true),
    unitLabel: ['Ramcke'],
    composition: [
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
    ],
    printedText: 'Ramcke Brigade.',
  }),
  row({
    rowId: '19.33-row-09',
    order: 9,
    unit: III_CROSSED('(2)', 2, true),
    composition: [
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
    ],
    printedText:
      'Infantry Regiment. The 28th Sonderverband and 361st Afrika regiments may be freely substituted for any \'normal\' infantry regiment. No Battle Group may be assigned to a division.',
    notes: [
      'Quotes around \'normal\' preserved as printed.',
    ],
  }),
  row({
    rowId: '19.33-row-10',
    order: 10,
    unit: III_CROSSED('(2)', 2, true),
    unitLabel: ['288 Son'],
    composition: [
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
      II_M('0', 0, false),
    ],
    printedText: '',
    notes: [
      'No "=" text is printed on this row; the unit label "288 Son" prints below the unit symbol.',
      'The last composition symbol prints quantity "0" (unparenthesized) exactly as printed.',
    ],
  }),
  row({
    rowId: '19.33-row-11',
    order: 11,
    unit: {
      symbolId: 'III-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'III',
      printedQuantity: '·2', quantity: { value: 2, parenthesized: false }, marks: ['·'],
    },
    unitLabel: ['361 Af', '90 Le'],
    composition: [
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
      II_CROSSED('1', 1, false),
      DOT('1', 1, false),
    ],
    printedText: '',
    notes: [
      'No "=" text is printed on this row; the unit label prints "361 Af" with "90 Le" on the line below.',
      'The unit quantity prints as a dot followed by "2" (·2) in both printings (S6.6 PDF 32 and S1 PDF 175); possibly a degraded parenthesis. Transcribed as printed (printedQuantity "·2", quantity value 2 unparenthesized either way) — flagged for needs-human review, not guessed.',
    ],
  }),
];

export function getGermanFormationRows(): readonly GermanFormationRow[] {
  return GERMAN_FORMATION_ROWS;
}

export function getGermanFormationRow(rowId: string): GermanFormationRow {
  const found = GERMAN_FORMATION_ROWS.find(candidate => candidate.rowId === rowId);
  if (!found) {
    throw new TypeError(`unknown or not yet transcribed chart 19.33 formation row ${rowId}`);
  }
  return found;
}

export function getGermanFormationSymbol(symbolId: string): GermanFormationSymbol {
  for (const rowEntry of GERMAN_FORMATION_ROWS) {
    if (rowEntry.unit.symbolId === symbolId) {
      return rowEntry.unit;
    }
    for (const comp of rowEntry.composition) {
      if (comp.symbolId === symbolId) {
        return comp;
      }
    }
  }
  throw new TypeError(`unknown or not yet transcribed chart 19.33 formation symbol ${symbolId}`);
}

export function validateGermanFormationRowsData(): string[] {
  const issues: string[] = [];
  const rowIds = new Set<string>();
  const orders = new Set<number>();
  GERMAN_FORMATION_ROWS.forEach((rowEntry, index) => {
    const label = rowEntry.rowId || `index ${index}`;
    if (rowIds.has(rowEntry.rowId)) {
      issues.push(`duplicate chart 19.33 rowId ${rowEntry.rowId}`);
    }
    rowIds.add(rowEntry.rowId);
    if (orders.has(rowEntry.order)) {
      issues.push(`duplicate chart 19.33 row order ${rowEntry.order}`);
    }
    orders.add(rowEntry.order);
    if (rowEntry.chart !== '19.33') {
      issues.push(`${label}: row must be chart 19.33`);
    }
    if (rowEntry.source.sourceId !== 'S6.6' || rowEntry.source.pdfPage !== 32) {
      issues.push(`${label}: missing S6.6 PDF 32 primary source reference`);
    }
    if (rowEntry.duplicateSource.sourceId !== 'S1' || rowEntry.duplicateSource.pdfPage !== 175) {
      issues.push(`${label}: missing S1 PDF 175 duplicate source reference`);
    }
    if (rowEntry.composition.length === 0) {
      issues.push(`${label}: composition must list at least one symbol`);
    }
    const symbols = [rowEntry.unit, ...rowEntry.composition];
    for (const sym of symbols) {
      if (sym.quantity === null) {
        if (sym.printedQuantity !== '') {
          issues.push(`${label}/${sym.symbolId}: null quantity but printedQuantity "${sym.printedQuantity}"`);
        }
      } else {
        const expectedPrinted = sym.quantity.parenthesized ? `(${sym.quantity.value})` : `${sym.quantity.value}`;
        const core = sym.printedQuantity.replace(/^[·'.]+/, '');
        if (core !== expectedPrinted) {
          issues.push(`${label}/${sym.symbolId}: printedQuantity "${sym.printedQuantity}" inconsistent with quantity ${expectedPrinted}`);
        }
      }
    }
  });
  return issues;
}

export const GERMAN_FORMATION_ORGANIZATION_SOURCE_NOTES: readonly GermanFormationSourceNote[] = [
  {
    text: 'Bounded scope: only the eleven formation rows of the main table of chart 19.33 are transcribed here (rowIds 19.33-row-01 … 19.33-row-11, top to bottom). The page-bottom legend/key assigning meanings to the composition glyphs, the named-formation exceptions, and all other page content are out of scope for this batch and left to a follow-up issue; symbolIds are therefore shape- and echelon-based, not legend-semantic. The two column headers print "Unit Type" and "Compositon" (sic; = "Composition").',
    source: GERMAN_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'Duplicate printing verified: S6.6 PDF 32 and S1 PDF 175 were both rendered and compared visually; chart 19.33 is identical in both printings, and every row was cross-checked against both (per-row duplicate source references S1 PDF 175 are carried on each row). No ambiguities requiring needs-human escalation were found beyond the two printed quirks recorded below, which are preserved as printed.',
    source: GERMAN_FORMATION_ORGANIZATION_SOURCES.duplicate,
  },
  {
    text: 'Glyph vocabulary (visually verified against the page image): armor-rectangle = rectangle with rounded-rectangle "track" glyph; crossed-rectangle = white-interior rectangle with ink X; crossed-rectangle-arched-top = crossed rectangle with arch/hatched top cap; triangle-dot = triangle with central dot; dot = bare dot; filled-triangle = solid triangle; triangle = open triangle; slashed-rectangle = rectangle with diagonal slash; m-rectangle = rectangle containing "m". Echelon marks as printed: XX, X, III, II.',
    source: GERMAN_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'Printed quirk 1 (flagged for needs-human, transcribed as printed, not guessed): row 19.33-row-01 (5 Le), composition symbol 3 prints a tick mark (\') with NO quantity digit, identical in both printings; quantity is recorded as null with printedQuantity "" and the tick preserved in marks.',
    source: GERMAN_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'Printed quirk 2 (flagged for needs-human, transcribed as printed, not guessed): row 19.33-row-11 (361 Af / 90 Le) unit quantity prints as a dot followed by "2" (·2) in both printings — possibly a degraded parenthesis; recorded as printedQuantity "·2" with quantity { value: 2, parenthesized: false }, which holds under either reading. Row 19.33-row-04 carries a small dot (·) below-left of its second "(2)" composition quantity in both printings; recorded as a printed mark.',
    source: GERMAN_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'printedText transcribes the wording after the "=" sign verbatim, including the missing full stop on "15th Panzer Division" (row 19.33-row-03) and the quotes around \'normal\' (row 19.33-row-09); rows 19.33-row-10 and 19.33-row-11 print no "=" text (printedText ""). Word spacing normalized to single spaces.',
    source: GERMAN_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'Rule context for later integration (not transcribed here): case 19.3 / chart 19.33 Formation Organization, S1 PDF 29 and duplicate printing S6.1 PDF 29.',
    source: GERMAN_FORMATION_ORGANIZATION_SOURCES.ruleContext,
  },
];
