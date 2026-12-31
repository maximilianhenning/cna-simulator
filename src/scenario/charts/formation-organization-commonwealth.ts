import type { SourceReference } from '../campaign.js';

/**
 * Chart 19.31 "Commonwealth Formation Organization Chart" — legend columns
 * and main-table formation rows 1–14 (issues #77, #78, and #79).
 *
 * Bounded batches: issue #4 transcribed the nine legend/key entries printed in
 * the LEFT column; issue #76 transcribed the nine legend/key entries printed in
 * the RIGHT column and consolidated both columns into one 18-entry dictionary
 * (`COMMONWEALTH_FORMATION_LEGEND`). Each column is transcribed top to
 * bottom. Issue #77 transcribed the main-table formation rows 1–5 of 14,
 * issue #78 the rows 6–10, and issue #79 the rows 11–14 — counted top to
 * bottom — into `COMMONWEALTH_FORMATION_MAIN_TABLE_ROWS`, completing the
 * 14-row main table together with the whole-chart validation (14 formation
 * rows + 18 legend entries). No duplicate printing of this page
 * was assigned to these batches; the duplicate-check handoff is recorded in
 * COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES.
 *
 * Primary source for every entry: S6.5 PDF 24. Rule context for later
 * integration (not transcribed here): S1 PDF 29 and S6.1 PDF 29, cases
 * 19.3/19.31.
 */

export const COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES = {
  chart: {
    sourceId: 'S6.5',
    pdfPage: 24,
    reference: 'chart 19.31 Commonwealth Formation Organization Chart, left and right legend columns (nine key entries each, transcribed top to bottom per column)',
  },
  mainTable: {
    sourceId: 'S6.5',
    pdfPage: 24,
    reference: 'chart 19.31 Commonwealth Formation Organization Chart, main table, formation rows 1–14 of 14 (counted top to bottom; issues #77/#78/#79)',
  },
  ruleContext: {
    sourceId: 'S1',
    pdfPage: 29,
    reference: 'case 19.3 Formation Organization (rule context for later integration; not transcribed in this batch)',
  },
  ruleContextDuplicate: {
    sourceId: 'S6.1',
    pdfPage: 29,
    reference: 'case 19.31 (duplicate printing of the rule text; rule context for later integration only)',
  },
} as const satisfies Record<string, SourceReference>;

/**
 * Visual glyph of a composition symbol, described by its printed shape only.
 * Glyph shape is deliberately kept separate from semantic identity: the
 * armor-rectangle glyph is shared by the armored division and the infantry
 * division entries, which carry distinct symbolIds and are never merged.
 *
 * - `armor-rectangle`: rectangle containing the rounded-rectangle "track" glyph.
 * - `crossed-rectangle`: white-interior rectangle with an ink X.
 * - `crossed-rectangle-filled`: hatched/filled rectangle with white-X
 *   channels (only the Support Group entry in the left column prints this).
 * - `dot-rectangle`: rectangle containing a centered dot (right column,
 *   artillery unit / regiment / battalion).
 * - `oval-dot-rectangle`: rectangle containing a horizontal oval with a
 *   small center dot (right column, self-propelled artillery regiment).
 * - `triangle-dot-rectangle`: rectangle containing a triangle with a centered
 *   dot (right column, anti-tank regiment / unit / company).
 * - `triangle-rectangle`: rectangle containing a plain triangle, no dot
 *   (right column, light anti-aircraft unit / regiment / battalion).
 * - `arch-rectangle`: rectangle containing an arch/dome glyph (right column,
 *   tank destroyer).
 * - `car-rectangle`: rectangle containing a car silhouette (rounded body
 *   over two wheel dots) (right column, armored car unit / regiment /
 *   battalion).
 * - `oval-diagonal-rectangle`: rectangle containing a diagonally tilted
 *   oval (right column, armored reconnaissance unit / regiment / battalion).
 * - `m-rectangle`: rectangle containing the "m" engineer glyph (right
 *   column, engineer battalion and 2/1 Australian Pioneer Battalion).
 * - `empty-rectangle`: plain empty rectangle (right column, generic "Unit").
 */
export type CompositionSymbolGlyph =
  | 'armor-rectangle'
  | 'crossed-rectangle'
  | 'crossed-rectangle-filled'
  | 'dot-rectangle'
  | 'oval-dot-rectangle'
  | 'triangle-dot-rectangle'
  | 'triangle-rectangle'
  | 'arch-rectangle'
  | 'car-rectangle'
  | 'oval-diagonal-rectangle'
  | 'm-rectangle'
  | 'empty-rectangle';

/**
 * Echelon/stacking mark printed above the symbol box, exactly as printed:
 * `XX` division, `X` brigade, `III` three plain bars (regiment; right-column
 * entries), `II` two plain bars (battalion), `I` a single vertical bar
 * (printed only above the Marine infantry battalion inline glyph of left
 * entry 9; recorded as printed, not interpreted). Several right-column
 * lead symbols print no echelon mark at all; for those, `echelonMark` is
 * absent (undefined), not a placeholder value.
 */
export type EchelonMark = 'XX' | 'X' | 'III' | 'II' | 'I';

export interface PrintedQuantity {
  value: number;
  parenthesized: boolean;
}

/**
 * Serializable representation of one printed composition symbol (the counter
 * glyph plus its quantity, echelon mark, and optional suffix).
 */
export interface CompositionSymbol {
  /** Semantic identity, unique per printed meaning (e.g. 'armored-division' vs 'infantry-division'). */
  symbolId: string;
  glyph: CompositionSymbolGlyph;
  /** Echelon mark printed above the box; absent when the chart prints none. */
  echelonMark?: EchelonMark;
  /** Quantity exactly as printed ('(5)', '(2)', '1', '0', …); absent when the chart prints no quantity digit. */
  printedQuantity?: string;
  quantity?: PrintedQuantity;
  /** Optional suffix printed between the glyph and the '=' sign (left entry 8 prints 'A'). */
  suffix?: string;
}

/**
 * One legend/key entry of one of the chart's two legend columns. `printedText`
 * is the verbatim text printed after the '=' sign; inline symbol glyphs are
 * represented by `{@n}` placeholders referring to inlineSymbols[n - 1] in
 * printed left-to-right (reading) order, and the inline symbols' printed
 * quantities are carried on the inline symbol objects, not repeated in
 * printedText.
 */
export interface CommonwealthFormationLegendEntry {
  entryId: string;
  chart: '19.31';
  column: 'left' | 'right';
  /** 1-based position within its legend column, top to bottom. */
  order: number;
  /** Primary symbol of the entry. */
  symbol: CompositionSymbol;
  /** Inline symbols printed inside the entry text, in printed order. */
  inlineSymbols: readonly CompositionSymbol[];
  printedText: string;
  notes: readonly string[];
  source: SourceReference;
}

export interface CommonwealthFormationLegendSourceNote {
  text: string;
  source: SourceReference;
}

interface SymbolInput {
  symbolId: string;
  glyph: CompositionSymbolGlyph;
  echelonMark?: EchelonMark;
  printedQuantity?: string;
  quantity?: PrintedQuantity;
  suffix?: string;
}

interface EntryInput {
  entryId: string;
  /** Defaults to 'left' so the issue-#4 left-column entries stay unchanged. */
  column?: 'left' | 'right';
  order: number;
  symbol: SymbolInput;
  inlineSymbols?: SymbolInput[];
  printedText: string;
  notes?: string[];
}

function entry(input: EntryInput): CommonwealthFormationLegendEntry {
  const column = input.column ?? 'left';
  return {
    entryId: input.entryId,
    chart: '19.31',
    column,
    order: input.order,
    symbol: { ...input.symbol },
    inlineSymbols: (input.inlineSymbols ?? []).map(symbol => ({ ...symbol })),
    printedText: input.printedText,
    notes: input.notes ?? [],
    source: {
      sourceId: 'S6.5',
      pdfPage: 24,
      reference: `chart 19.31 Commonwealth Formation Organization Chart, ${column} legend column, entry ${input.order} of 9 (${input.symbol.symbolId})`,
    },
  };
}

export const COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN: readonly CommonwealthFormationLegendEntry[] = [
  entry({
    entryId: '19.31-left-01',
    order: 1,
    symbol: {
      symbolId: 'armored-division',
      glyph: 'armor-rectangle',
      echelonMark: 'XX',
      printedQuantity: '(5)',
      quantity: { value: 5, parenthesized: true },
    },
    printedText: 'Armored division, Organizatino Type, I, II, III, or IV, depending upon the time period.',
    notes: [
      'Printed with the misspelling "Organizatino" (sic); preserved as printed.',
      'The hyphenated line break "depen-/ding" is joined to "depending".',
    ],
  }),
  entry({
    entryId: '19.31-left-02',
    order: 2,
    symbol: {
      symbolId: 'armored-brigade',
      glyph: 'armor-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: { value: 2, parenthesized: true },
    },
    printedText: 'Armored brigade, Organization Type I, II, or III depending upon the time period.',
  }),
  entry({
    entryId: '19.31-left-03',
    order: 3,
    symbol: {
      symbolId: 'tank-battalion',
      glyph: 'armor-rectangle',
      echelonMark: 'II',
      printedQuantity: '1',
      quantity: { value: 1, parenthesized: false },
    },
    printedText: 'Tank battalion.',
  }),
  entry({
    entryId: '19.31-left-04',
    order: 4,
    symbol: {
      symbolId: 'infantry-division',
      glyph: 'armor-rectangle',
      echelonMark: 'XX',
      printedQuantity: '(5)',
      quantity: { value: 5, parenthesized: true },
    },
    printedText: 'Infantry division.',
    notes: [
      'Shares the armor-rectangle glyph with entry 1 (armored division) but is a distinct printed symbol; the semantic symbolIds are kept separate and the two are never merged.',
    ],
  }),
  entry({
    entryId: '19.31-left-05',
    order: 5,
    symbol: {
      symbolId: 'support-group',
      glyph: 'crossed-rectangle-filled',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: { value: 2, parenthesized: true },
    },
    printedText:
      'Support Group, Organization Type I, II, or III depending upon the time period. Technically, the formation\'s name was changed to Motor Brigade Group after Game-Turn 70. However, the counter symbol has been retained so as to avoid confusion with the “other” Commonwealth Motor Brigade Group, which was simply a motorized infantry brigade.',
    notes: [
      'The only left-column entry whose crossed-rectangle glyph is filled/hatched (white-X channels).',
      'The quotes around “other” print as curly quotes; preserved as printed.',
    ],
  }),
  entry({
    entryId: '19.31-left-06',
    order: 6,
    symbol: {
      symbolId: 'infantry-brigade-battle-group',
      glyph: 'crossed-rectangle',
      echelonMark: 'X',
      printedQuantity: '(3)',
      quantity: { value: 3, parenthesized: true },
    },
    printedText: 'Infantry brigade (effectively a battle group): the 18th Australian, 1st Free French, and Polish brigades.',
  }),
  entry({
    entryId: '19.31-left-07',
    order: 7,
    symbol: {
      symbolId: 'infantry-brigade-indian-motor',
      glyph: 'crossed-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: { value: 2, parenthesized: true },
    },
    inlineSymbols: [
      {
        symbolId: 'indian-motor-brigade-group',
        glyph: 'crossed-rectangle',
        echelonMark: 'X',
        printedQuantity: '(2)',
        quantity: { value: 2, parenthesized: true },
      },
    ],
    printedText: 'Infantry brigade (also{@1} the 3rd Indian Motor Brigade Group or 161st Indian Motor Brigade Group).',
    notes: [
      'The inline quantity "(2)" prints tight against "also(" — printed "(also(2" followed directly by the inline glyph; the {@1} placeholder marks the glyph position.',
      'The inline symbol is the 3rd Indian Motor Brigade Group / 161st Indian Motor Brigade Group variant of the infantry brigade symbol.',
    ],
  }),
  entry({
    entryId: '19.31-left-08',
    order: 8,
    symbol: {
      symbolId: 'allied-infantry-brigade',
      glyph: 'crossed-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: { value: 2, parenthesized: true },
      suffix: 'A',
    },
    printedText: 'Allied infantry brigade: 2nd Free French or 1st Greek brigades.',
    notes: [
      'The suffix "A" prints between the glyph and the "=" sign: "(2) [glyph] A = Allied infantry brigade: …".',
    ],
  }),
  entry({
    entryId: '19.31-left-09',
    order: 9,
    symbol: {
      symbolId: 'infantry-battalion',
      glyph: 'crossed-rectangle',
      echelonMark: 'II',
      printedQuantity: '1',
      quantity: { value: 1, parenthesized: false },
    },
    inlineSymbols: [
      {
        symbolId: 'motorized-infantry-battalion',
        glyph: 'crossed-rectangle',
        echelonMark: 'II',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
      {
        symbolId: 'marine-infantry-battalion',
        glyph: 'crossed-rectangle',
        echelonMark: 'I',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
      {
        symbolId: 'commando-infantry-battalion',
        glyph: 'crossed-rectangle',
        echelonMark: 'II',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
    ],
    printedText:
      'Infantry battalion (also {@1} motorized infantry battalion, or {@2}:Marine infantry battalion, or {@3} Commando infantry battalion.',
    notes: [
      'The inline quantities "1" print inside the text line, tight against the surrounding words (printed "(also1", "or1"); the {@n} placeholders mark the glyph positions.',
      'The colon after the Marine inline glyph prints tight: "{@2}:Marine".',
      'The Marine inline glyph ({@2}) carries a single vertical bar above the box, recorded as echelonMark "I" exactly as printed; the other battalion-level symbols print two bars ("II"). Flagged for later integration — no conflicting evidence was found, so no needs-human escalation.',
    ],
  }),
];

/**
 * Issue #76 batch: the nine legend/key entries printed in the RIGHT column of
 * chart 19.31 (S6.5 PDF 24), transcribed top to bottom. Same conventions as
 * the left column; additionally, several right-column lead symbols print no
 * echelon mark and/or no quantity digit — for those, `echelonMark`,
 * `printedQuantity`, and `quantity` are absent (undefined), not placeholders.
 */
export const COMMONWEALTH_FORMATION_LEGEND_RIGHT_COLUMN: readonly CommonwealthFormationLegendEntry[] = [
  entry({
    entryId: '19.31-right-01',
    column: 'right',
    order: 1,
    symbol: {
      symbolId: 'artillery-unit',
      glyph: 'dot-rectangle',
      printedQuantity: '1',
      quantity: { value: 1, parenthesized: false },
    },
    inlineSymbols: [
      {
        symbolId: 'artillery-regiment',
        glyph: 'dot-rectangle',
        echelonMark: 'III',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
      {
        symbolId: 'artillery-battalion',
        glyph: 'dot-rectangle',
        echelonMark: 'II',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
      {
        symbolId: 'self-propelled-artillery-regiment',
        glyph: 'oval-dot-rectangle',
        echelonMark: 'III',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
    ],
    printedText:
      'Artillery unit: Any of the following: Artillery regiment {@1}, artillery battalion {@2} or self-propelled artillery regiment {@3}.',
    notes: [
      'The lead symbol prints quantity "1" with NO echelon mark above the dot-rectangle box.',
      'The self-propelled artillery regiment inline glyph is a horizontal oval with a center dot (oval-dot-rectangle), visually distinct from the diagonally tilted oval of the armored reconnaissance entries (entry 7).',
    ],
  }),
  entry({
    entryId: '19.31-right-02',
    column: 'right',
    order: 2,
    symbol: {
      symbolId: 'anti-tank-regiment',
      glyph: 'triangle-dot-rectangle',
      echelonMark: 'III',
      printedQuantity: '1',
      quantity: { value: 1, parenthesized: false },
    },
    inlineSymbols: [
      {
        symbolId: 'anti-tank-regiment-inline',
        glyph: 'triangle-dot-rectangle',
        echelonMark: 'III',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
      {
        symbolId: 'anti-tank-anti-aircraft-regiment',
        glyph: 'triangle-dot-rectangle',
        echelonMark: 'III',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
      {
        symbolId: 'tank-destroyer',
        glyph: 'arch-rectangle',
        echelonMark: 'II',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
    ],
    printedText:
      'Anti-tank regiment. Any of the following: Anti-tank regiment {@1}, anti-tank/anti-aircraft regiment {@2}, or tank destroyer {@3}.',
    notes: [
      'The first inline glyph ({@1}) prints exactly the same symbol as the lead — "1" over "III" over a triangle-dot-rectangle; it is recorded with its own symbolId rather than merged, as printed.',
      'The tank destroyer inline glyph is an arch/dome shape inside the rectangle (arch-rectangle).',
    ],
  }),
  entry({
    entryId: '19.31-right-03',
    column: 'right',
    order: 3,
    symbol: {
      symbolId: 'anti-tank-unit',
      glyph: 'triangle-dot-rectangle',
    },
    inlineSymbols: [
      {
        symbolId: 'anti-tank-company',
        glyph: 'triangle-dot-rectangle',
        echelonMark: 'III',
        printedQuantity: '0',
        quantity: { value: 0, parenthesized: false },
      },
    ],
    printedText: 'Anti-tank unit. Any of the immediately preceding or an anti-tank company {@1}.',
    notes: [
      'The printed grammar "Any of the immediately preceding or an anti-tank company" is transcribed verbatim (sic).',
      'The lead symbol prints NO quantity digit and NO echelon mark.',
      'The inline anti-tank company prints quantity "0" over "III" over the same triangle-dot-rectangle glyph.',
    ],
  }),
  entry({
    entryId: '19.31-right-04',
    column: 'right',
    order: 4,
    symbol: {
      symbolId: 'light-anti-aircraft-unit',
      glyph: 'triangle-rectangle',
    },
    inlineSymbols: [
      {
        symbolId: 'light-anti-aircraft-regiment',
        glyph: 'triangle-rectangle',
        echelonMark: 'III',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
      {
        symbolId: 'light-anti-aircraft-battalion',
        glyph: 'triangle-rectangle',
        echelonMark: 'II',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
    ],
    printedText:
      'Light anti-aircraft unit. Either a light anti-aircraft regiment {@1}, or a light anti-aircraft battalion {@2}.',
    notes: [
      'The lead and inline glyphs are a plain triangle with NO dot (triangle-rectangle), visually distinct from the triangle-WITH-dot glyph of entry 3 (triangle-dot-rectangle).',
      'The lead symbol prints NO quantity digit and NO echelon mark.',
    ],
  }),
  entry({
    entryId: '19.31-right-05',
    column: 'right',
    order: 5,
    symbol: {
      symbolId: 'machinegun-infantry-battalion',
      glyph: 'crossed-rectangle',
      echelonMark: 'II',
      printedQuantity: '1',
      quantity: { value: 1, parenthesized: false },
    },
    printedText: 'Machinegun infantry battalion.',
    notes: [
      'The glyph is the white-interior rectangle with an ink X (crossed-rectangle, bold print), NOT the filled/hatched crossed-rectangle-filled variant used by the left-column Support Group entry.',
    ],
  }),
  entry({
    entryId: '19.31-right-06',
    column: 'right',
    order: 6,
    symbol: {
      symbolId: 'armored-car-unit',
      glyph: 'car-rectangle',
      printedQuantity: '1',
      quantity: { value: 1, parenthesized: false },
    },
    inlineSymbols: [
      {
        symbolId: 'armored-car-regiment',
        glyph: 'car-rectangle',
        echelonMark: 'III',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
      {
        symbolId: 'armored-car-battalion',
        glyph: 'car-rectangle',
        echelonMark: 'II',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
    ],
    printedText: 'Armored car unit. Either an armored car regiment {@1} or an armored car battalion {@2}.',
    notes: [
      'The lead symbol prints quantity "1" with NO echelon mark.',
      'The glyph is a car silhouette (rounded body over two wheel dots) inside the rectangle (car-rectangle).',
    ],
  }),
  entry({
    entryId: '19.31-right-07',
    column: 'right',
    order: 7,
    symbol: {
      symbolId: 'armored-reconnaissance-unit',
      glyph: 'oval-diagonal-rectangle',
      printedQuantity: '1',
      quantity: { value: 1, parenthesized: false },
    },
    inlineSymbols: [
      {
        symbolId: 'armored-reconnaissance-regiment',
        glyph: 'oval-diagonal-rectangle',
        echelonMark: 'III',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
      {
        symbolId: 'armored-reconnaissance-battalion',
        glyph: 'oval-diagonal-rectangle',
        echelonMark: 'II',
        printedQuantity: '1',
        quantity: { value: 1, parenthesized: false },
      },
    ],
    printedText:
      'Armored reconnaissance unit. Either an armored reconnaissance regiment {@1} or an armored reconnaissance battalion {@2}.',
    notes: [
      'The lead symbol prints quantity "1" with NO echelon mark.',
      'The inline glyph is a diagonally tilted oval inside the rectangle (oval-diagonal-rectangle), visually distinct from the horizontal oval with center dot of the self-propelled artillery regiment (entry 1).',
    ],
  }),
  entry({
    entryId: '19.31-right-08',
    column: 'right',
    order: 8,
    symbol: {
      symbolId: 'engineer-battalion',
      glyph: 'm-rectangle',
      echelonMark: 'II',
      printedQuantity: '1',
      quantity: { value: 1, parenthesized: false },
    },
    inlineSymbols: [
      {
        symbolId: '2-1-australian-pioneer-battalion',
        glyph: 'm-rectangle',
        echelonMark: 'II',
      },
    ],
    printedText:
      'Engineer battalion. Either the 2/1 Australian Pioneer Battalion {@1} or a tank battalion comprised solely of Scorpion tanks.',
    notes: [
      'The inline 2/1 Australian Pioneer Battalion symbol prints with NO quantity digit (as printed); printedQuantity/quantity are absent.',
      'The second clause ("a tank battalion comprised solely of Scorpion tanks") prints no symbol glyph.',
    ],
  }),
  entry({
    entryId: '19.31-right-09',
    column: 'right',
    order: 9,
    symbol: {
      symbolId: 'unit',
      glyph: 'empty-rectangle',
    },
    printedText:
      'Unit. Any unit, other than a tank battalion, whose counter bears a stacking point value of one or zero.',
    notes: [
      'The lead symbol is a plain empty rectangle printing NO quantity digit and NO echelon mark.',
    ],
  }),
];

/**
 * Consolidated 18-entry legend dictionary of chart 19.31: all nine left-column
 * entries (issue #4) followed by all nine right-column entries (issue #76).
 */
export const COMMONWEALTH_FORMATION_LEGEND: readonly CommonwealthFormationLegendEntry[] = [
  ...COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN,
  ...COMMONWEALTH_FORMATION_LEGEND_RIGHT_COLUMN,
];

export function getCommonwealthFormationLegendLeftColumn(): readonly CommonwealthFormationLegendEntry[] {
  return COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN;
}

export function getCommonwealthFormationLegendRightColumn(): readonly CommonwealthFormationLegendEntry[] {
  return COMMONWEALTH_FORMATION_LEGEND_RIGHT_COLUMN;
}

/** All 18 legend entries: left column (issue #4) then right column (issue #76). */
export function getCommonwealthFormationLegend(): readonly CommonwealthFormationLegendEntry[] {
  return COMMONWEALTH_FORMATION_LEGEND;
}

export function getCommonwealthFormationLegendEntry(entryId: string): CommonwealthFormationLegendEntry {
  const found = COMMONWEALTH_FORMATION_LEGEND.find(candidate => candidate.entryId === entryId);
  if (!found) {
    throw new TypeError(`unknown or not yet transcribed chart 19.31 legend entry ${entryId}`);
  }
  return found;
}

export function getCommonwealthFormationCompositionSymbol(symbolId: string): CompositionSymbol {
  for (const entry of COMMONWEALTH_FORMATION_LEGEND) {
    if (entry.symbol.symbolId === symbolId) {
      return entry.symbol;
    }
    for (const inline of entry.inlineSymbols) {
      if (inline.symbolId === symbolId) {
        return inline;
      }
    }
  }
  throw new TypeError(`unknown or not yet transcribed chart 19.31 composition symbol ${symbolId}`);
}

export function validateCommonwealthFormationLegendData(): string[] {
  const issues: string[] = [];
  const entryIds = new Set<string>();
  const symbolIds = new Set<string>();
  const columns: ReadonlyArray<readonly CommonwealthFormationLegendEntry[]> = [
    COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN,
    COMMONWEALTH_FORMATION_LEGEND_RIGHT_COLUMN,
  ];
  for (const columnEntries of columns) {
    const column = columnEntries[0]?.column;
    const orders = new Set<number>();
    columnEntries.forEach((entry, index) => {
      const label = entry.entryId || `index ${index}`;
      if (entryIds.has(entry.entryId)) {
        issues.push(`duplicate chart 19.31 entryId ${entry.entryId}`);
      }
      entryIds.add(entry.entryId);
      if (orders.has(entry.order)) {
        issues.push(`duplicate chart 19.31 ${column}-column order ${entry.order}`);
      }
      orders.add(entry.order);
      if (entry.chart !== '19.31' || entry.column !== column) {
        issues.push(`${label}: entry must be chart 19.31, column ${column}`);
      }
      if (entry.source.sourceId !== 'S6.5' || entry.source.pdfPage !== 24) {
        issues.push(`${label}: missing S6.5 PDF 24 source reference`);
      }
      if (!entry.source.reference.includes(`${column} legend column`)) {
        issues.push(`${label}: source reference must name the ${column} legend column`);
      }
      const symbols = [entry.symbol, ...entry.inlineSymbols];
      for (const symbol of symbols) {
        if (symbolIds.has(symbol.symbolId)) {
          issues.push(`duplicate chart 19.31 composition symbolId ${symbol.symbolId}`);
        }
        symbolIds.add(symbol.symbolId);
        if (symbol.quantity !== undefined) {
          const expectedPrinted = symbol.quantity.parenthesized ? `(${symbol.quantity.value})` : `${symbol.quantity.value}`;
          if (symbol.printedQuantity !== expectedPrinted) {
            issues.push(`${label}/${symbol.symbolId}: printedQuantity ${symbol.printedQuantity} inconsistent with quantity ${expectedPrinted}`);
          }
        } else if (symbol.printedQuantity !== undefined) {
          issues.push(`${label}/${symbol.symbolId}: printedQuantity present without quantity`);
        }
      }
      const placeholderMatches = [...entry.printedText.matchAll(/\{@(\d+)\}/g)].map(match => Number(match[1]));
      for (const n of placeholderMatches) {
        if (n < 1 || n > entry.inlineSymbols.length) {
          issues.push(`${label}: printedText placeholder {@${n}} has no matching inline symbol`);
        }
      }
      if (entry.inlineSymbols.length > 0 && placeholderMatches.length !== entry.inlineSymbols.length) {
        issues.push(`${label}: printedText must reference every inline symbol exactly once via {@n} placeholders`);
      }
      if (entry.inlineSymbols.length === 0 && placeholderMatches.length > 0) {
        issues.push(`${label}: printedText has {@n} placeholders but no inline symbols`);
      }
    });
  }
  return issues;
}

export const COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES: readonly CommonwealthFormationLegendSourceNote[] = [
  {
    text: 'Bounded scope: only the legend/key entries of the two legend columns of chart 19.31 are transcribed here — the nine entries of the LEFT column (entryIds 19.31-left-01 … 19.31-left-09, issue #4) and the nine entries of the right-column (entryIds 19.31-right-01 … 19.31-right-09, issue #76), each column top to bottom. The main-table formation rows are out of scope for these batches and are left to later issues. No duplicate printing of this page was assigned to these batches; the duplicate check against other S6 printings is handed off to a later batch.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'Glyph vocabulary (visually verified against the page image): armor-rectangle = rectangle containing the rounded-rectangle "track" glyph; crossed-rectangle = white-interior rectangle with an ink X; crossed-rectangle-filled = hatched/filled rectangle with white-X channels (only the Support Group entry prints the filled variant in the left column). Semantic symbolId is kept separate from glyph shape: the armored division (entry 1) and infantry division (entry 4) share the armor-rectangle glyph but are distinct printed symbols and are never merged.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'printedText transcribes the wording after the "=" sign verbatim (including the printed misspelling "Organizatino" in entry 1 and the curly quotes around “other” in entry 5). Inline symbol glyphs are represented by {@n} placeholders in printed left-to-right reading order; the inline symbols’ printed quantities are carried on the inline symbol objects. Word spacing is normalized to single spaces; several printed words are set tight (e.g. "Type,I" after a comma, "(also(2" before an inline glyph, "{@2}:Marine" after the Marine glyph in entry 9) and hyphenated line breaks are joined — the tight-spacing cases are recorded in per-entry notes.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'Rule context for later integration (not transcribed here): case 19.3 / 19.31 Formation Organization, S1 PDF 29 and duplicate printing S6.1 PDF 29.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.ruleContext,
  },
  {
    text: 'Right-column glyph vocabulary (issue #76, visually verified against S6.5 PDF 24): dot-rectangle (artillery), oval-dot-rectangle = horizontal oval with center dot (self-propelled artillery regiment, entry 1), triangle-dot-rectangle (anti-tank, entries 2-3), triangle-rectangle = plain triangle WITHOUT dot (light anti-aircraft, entry 4), arch-rectangle = arch/dome glyph (tank destroyer, entry 2), car-rectangle = car silhouette over two wheel dots (armored car, entry 6), oval-diagonal-rectangle = diagonally tilted oval (armored reconnaissance, entry 7), m-rectangle = "m" engineer glyph (entry 8), empty-rectangle (generic Unit, entry 9). The crossed-rectangle glyph is reused by the machinegun infantry battalion (entry 5) as the white-interior/ink-X variant, NOT the filled variant. The horizontal oval-dot (entry 1) and the tilted oval (entry 7) are distinct printed glyphs and are never merged; likewise triangle-dot (entry 3) vs plain triangle (entry 4).',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'Absent mark/quantity convention (right column, issue #76): the lead symbols of entries 1, 3, 4, 6, 7, and 9 print no echelon mark, and the lead symbols of entries 3, 4, and 9 also print no quantity digit; the inline 2/1 Australian Pioneer Battalion symbol of entry 8 prints no quantity digit either. For all of these, echelonMark / printedQuantity / quantity are absent (undefined) on the symbol object — an absent print, not a placeholder value. Regiment-level right-column inline symbols print "III" and battalion-level ones "II", recorded exactly as printed.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'Right-column wording transcribed verbatim (issue #76): entry 2 inline "Anti-tank regiment {@1}" repeats the lead symbol print exactly as printed (recorded with its own symbolId anti-tank-regiment-inline, not merged); entry 3 keeps the printed grammar "Any of the immediately preceding or an anti-tank company" (sic); entry 8\'s second clause "a tank battalion comprised solely of Scorpion tanks" prints no symbol glyph.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.chart,
  },
  {
    text: 'Bounded scope (issues #77, #78, and #79): main-table formation rows 1-14 of 14 are transcribed in COMMONWEALTH_FORMATION_MAIN_TABLE_ROWS, counted top to bottom, each with its own per-row source (S6.5 PDF 24, "main table, formation row N of 14"). Issue #79 completed rows 11-14 and the whole-chart validation (14 formation rows + 18 legend entries); the legend batches (#4/#76) are unchanged. No duplicate printing of this page was assigned to these batches.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Row unit cells (issue #77, visually verified against S6.5 PDF 24): rows 1-4 print "(5) [XX armor-rectangle]" followed by the organization-type letter and a parenthesized game-turn range - "I (GT 1...18)", "II (GT 19...70)", "III (GT 71...91)", "IV (GT 92+)". The range separator prints as three dot glyphs "..." and is recorded verbatim; row 4\'s range is the open-ended "92+" with no separator dots. Row 5 prints "(5) [XX crossed-rectangle]" with NO organization-type letter and NO game-turn range text - organizationType/gameTurnRange are absent (undefined), not placeholders.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Right-of-box marks (issue #77): in rows 1-3 the row organization letter ("I"/"II"/"III") prints to the RIGHT of each "(2)" composition box (recorded as rightMark). Row 4 composition symbol 1 prints "II" to the right of its box although the row unit organization is "IV" - transcribed exactly as printed, not corrected. No other row-4 composition box and no row-5 symbol prints a right mark; the "1"-quantity symbols (dot, triangles, crossed-rectangle, m, car, tilted oval) print their echelon mark ABOVE the box only, or none at all.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: '"or" alternatives (issue #77): the word "or" prints between composition symbols - row 2 between symbols 3/4 AND 4/5, row 4 between symbols 10/11, row 5 between symbols 11/12. Printed order is preserved exactly via orBefore on the symbol that follows each printed "or"; no symbols were inferred, merged, or regrouped.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Row symbolId mapping convention (issue #77): a row symbol reuses the legend dictionary symbolId when the dictionary uniquely defines its exact print (armored-brigade, support-group, artillery-unit, anti-tank-regiment, light-anti-aircraft-regiment, light-anti-aircraft-unit, engineer-battalion, armored-car-unit, armored-reconnaissance-unit). Where several dictionary entries share the same glyph+mark+quantity print (XX armor-rectangle (5) = armored-division vs infantry-division; X crossed-rectangle (2) = infantry-brigade-indian-motor vs allied-infantry-brigade; II crossed-rectangle 1 = infantry-battalion vs machinegun-infantry-battalion) or no dictionary entry exists (the row 5 unit XX crossed-rectangle (5)), a row-local shape-based symbolId is used (XX-armor-rectangle, X-crossed-rectangle, II-crossed-rectangle, XX-crossed-rectangle); identically printed symbols are never merged. validateCommonwealthFormationMainTableData cross-checks every dictionary-referenced row symbol against getCommonwealthFormationCompositionSymbol.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Absent quantity (issue #77): row 5 composition symbol 8 (plain triangle-rectangle) prints NO quantity digit - printedQuantity/quantity are absent (undefined), the same absent-print convention as the right-column lead symbols of issue #76.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Unidentified tiny marks (issue #77): a small ink blob prints to the right of the row 3 unit box, and two tiny dot specks print beside the row 4 unit cell; at page resolution they are not identifiable as any chart 19.31 symbol and are recorded here as source notes only - NOT transcribed as row data, and not escalated because no conflicting reading of any transcribed cell depends on them.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Row unit cells, rows 6-10 (issue #78, visually verified against S6.5 PDF 24): rows 6-8 reuse the dictionary armored-brigade print "(2) [X armor-rectangle]" as the unit symbol (rows 1-5 print "(5) [XX ...]" units, so the (2) X armor-rectangle print is dictionary-unique here), followed by organization-type letters "I" (row 6, "I (GT 1...18)"), "II" (row 7, printed "II(GT 19...70; 92+)" with NO space after the letter), and "III" (row 8, "III (GT 71...91)"). Rows 9-10 print "(2) [X crossed-rectangle]" as the unit symbol - that print is ambiguous in the dictionary (infantry-brigade-indian-motor vs allied-infantry-brigade) - so a row-local symbolId X-crossed-rectangle is used, with organization-type letters "I (GT 1...18)" (row 9) and "II(GT 19...70)" (row 10, again printed with NO space after the letter).',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Game-turn ranges, rows 6-10 (issue #78): recorded verbatim including spacing - rows 6, 8, and 9 print the range after a space ("I (GT 1...18)", "III (GT 71...91)"), while rows 7 and 10 print the range immediately after the organization letter with no space ("II(GT 19...70; 92+)", "II(GT 19...70)"). Row 7 is the only row whose range contains two sub-ranges joined by "; " ("(GT 19...70; 92+)"). The three-dot separator "..." prints as in rows 1-4.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Row composition symbols, rows 6-10 (issue #78): rows 6-8 each open their composition with three tank-battalion symbols (armor-rectangle, "II", quantity 1 - the dictionary-unique left-03 print), exactly as in earlier rows. The "II" crossed-rectangle 1 print used in rows 7-10 is ambiguous in the dictionary (infantry-battalion vs machinegun-infantry-battalion), so the row-local symbolId II-crossed-rectangle is reused. Rows 8-10 also use artillery-unit (dot-rectangle, no echelon mark, quantity 1) and rows 9-10 anti-tank-regiment (triangle-dot-rectangle, "III", quantity 1); rows 9 additionally uses armored-car-unit (car-rectangle, no mark, quantity 1) and armored-reconnaissance-unit (tilted-oval-rectangle, no mark, quantity 1). No composition symbol in rows 6-10 prints a right-of-box mark.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: '"or" alternative, row 9 (issue #78): the word "or" prints between composition symbols 5 and 6 of row 9 (between armored-car-unit and armored-reconnaissance-unit), recorded via orBefore on armored-reconnaissance-unit, preserving printed symbol order exactly. No other row 6-10 prints "or".',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Row unit cells, rows 11-14 (issue #79, visually verified against S6.5 PDF 24): row 11 prints "(2) [X crossed-rectangle]" followed by "III (GT 71...91)" (space between the letter and the range, as in row 8); the "(2) X crossed-rectangle" print is ambiguous in the dictionary (infantry-brigade-indian-motor vs allied-infantry-brigade), so the row-local symbolId X-crossed-rectangle is used, as in rows 9-10. Rows 12-14 print NO organization-type letter and NO game-turn range: row 12 prints "(3) [X crossed-rectangle]" - the dictionary-unique infantry-brigade-battle-group print (left entry 06) - row 13 prints "(2) [X crossed-rectangle]" (row-local X-crossed-rectangle again), and row 14 prints "(2) [X crossed-rectangle] A" with the suffix "A" printed after the box; the row-unit interface has no suffix field, so the dictionary-unique allied-infantry-brigade symbolId (left entry 08, the only crossed-rectangle X (2) entry carrying suffix "A") is used and the printed "A" is recorded in the row notes.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Row 12 composition, 10 symbols left to right (issue #79): symbols 1-3 are "1 [II crossed-rectangle]" (row-local II-crossed-rectangle), symbol 4 is "1 [dot-rectangle]" (artillery-unit), symbol 5 is a bare triangle-dot-rectangle with NO quantity digit and NO echelon mark (the dictionary right-03 lead print anti-tank-unit), symbol 6 is "1 [triangle-rectangle] III" (light-anti-aircraft-regiment), symbol 7 is a bare crossed-rectangle with NO quantity and NO echelon mark, symbol 8 is a bare car-rectangle with NO quantity, symbol 9 is "1 [oval-diagonal-rectangle]" (armored-reconnaissance-unit), and symbol 10 is a bare empty-rectangle with NO quantity (the dictionary right-09 lead print "unit"). The word "or" prints before composition symbols 7 and 9 only (orBefore). No composition symbol in row 12 prints a right-of-box mark.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Row-local symbolIds for unmarked, unquantified prints (issue #79): row 12 composition symbols 7 (crossed-rectangle, no mark, no quantity) and 8 (car-rectangle, no mark, no quantity) match NO dictionary entry - every dictionary crossed-rectangle entry prints an echelon mark and/or a quantity, and the only car-rectangle entry (armored-car-unit) prints quantity "1". They therefore carry row-local shape-based symbolIds none-crossed-rectangle and none-car-rectangle, and ROW_LOCAL_SYMBOL_ID now also accepts the "none-" prefix; the echelon prefixes XX/X/III/II/I are used only when that mark actually prints above the box, so no echelon mark is invented for an unmarked print.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Rows 11, 13, and 14 compositions (issue #79): row 11 has 4 symbols - three "1 [II crossed-rectangle]" then one "1 [dot-rectangle]" (artillery-unit); row 13 has 3 symbols - three "1 [II crossed-rectangle]"; row 14 has 6 symbols - three "1 [II crossed-rectangle]", one "1 [dot-rectangle]", then the word "or" (orBefore on symbol 5) before a bare triangle-dot-rectangle with NO quantity and NO echelon mark (anti-tank-unit) and a bare empty-rectangle with NO quantity (unit). Symbols 5-6 of row 14 print NO quantity digit and NO echelon mark. No symbol in rows 11, 13, or 14 prints a right-of-box mark, and rows 11-13 print no "or".',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
  {
    text: 'Whole-chart validation (issue #79): the chart 19.31 transcription is COMPLETE - 14 main-table formation rows (orders 1-14 contiguous, rowIds 19.31-row-01 ... 19.31-row-14) plus 18 legend entries (nine left-column + nine right-column, 19.31-left-01...09 and 19.31-right-01...09). validateCommonwealthFormationMainTableData() and validateCommonwealthFormationLegendData() return no issues, and every main-table symbol (unit and composition) resolves either in the legend dictionary (glyph/echelonMark/printedQuantity cross-checked against getCommonwealthFormationCompositionSymbol) or as a row-local shape-based symbolId - no unresolved ambiguity remains. This records transcription completion only; mechanics integration of chart 19.31 (S1 PDF 29 / S6.1 PDF 29 rule context) is out of scope for this batch.',
    source: COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable,
  },
];

/* ========================================================================== */
/* Issues #77/#78/#79 batches: main-table formation rows 1-14 of 14, counted  */
/* top to bottom (issue #79 completed rows 11-14 and the whole-chart          */
/* validation). Primary source for every row: S6.5 PDF 24, chart 19.31       */
/* main table.                                                                */
/* ========================================================================== */

/**
 * One symbol as printed inside a main-table formation row of chart 19.31
 * (either the unit-cell symbol or one of the composition symbols).
 *
 * `symbolId` reuses the legend dictionary symbolId when the dictionary
 * uniquely defines the exact printed glyph + echelon mark + quantity (e.g.
 * 'armored-brigade'); where several dictionary entries share the same print
 * or no dictionary entry exists at all, a row-local shape-based symbolId is
 * used instead (e.g. 'XX-armor-rectangle') and identically printed symbols
 * are never merged. The glyph vocabulary is still the dictionary's
 * `CompositionSymbolGlyph` union. See
 * COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES (issue #77 notes).
 */
export interface CommonwealthFormationRowSymbol {
  symbolId: string;
  glyph: CompositionSymbolGlyph;
  /** Echelon mark printed above the box; absent when the row prints none. */
  echelonMark?: EchelonMark;
  /**
   * Quantity exactly as printed ('(5)', '(2)', '1'); absent when the row
   * prints no quantity digit (row 5 composition symbol 8).
   */
  printedQuantity?: string;
  quantity?: PrintedQuantity;
  /** Mark printed to the RIGHT of the box ('I'/'II'/'III' in rows 1-4); absent when none prints. */
  rightMark?: string;
  /** True when the word "or" is printed immediately before this symbol (printed order preserved). */
  orBefore?: boolean;
}

/**
 * The unit-cell symbol of a main-table row, plus the row's printed unit-cell
 * text (organization-type letter and game-turn range, recorded verbatim).
 */
export interface CommonwealthFormationRowUnit extends CommonwealthFormationRowSymbol {
  /** Organization-type letter printed after the unit box ('I'..'IV'); absent when none prints (row 5). */
  organizationType?: string;
  /** Game-turn range exactly as printed, e.g. '(GT 1...18)', '(GT 92+)'; absent when none prints (row 5). */
  gameTurnRange?: string;
}

/** One main-table formation row of chart 19.31, transcribed left to right / top to bottom. */
export interface CommonwealthFormationRow {
  rowId: string;
  chart: '19.31';
  order: number;
  unit: CommonwealthFormationRowUnit;
  /**
   * Composition symbols in printed left-to-right order; each printed "or"
   * separator is recorded via `orBefore` on the symbol that follows it.
   */
  composition: readonly CommonwealthFormationRowSymbol[];
  notes: readonly string[];
  source: SourceReference;
}

interface MainTableRowSymbolInput {
  symbolId: string;
  glyph: CompositionSymbolGlyph;
  echelonMark?: EchelonMark;
  printedQuantity?: string;
  quantity?: PrintedQuantity;
  rightMark?: string;
  orBefore?: boolean;
}

/**
 * Builds a row symbol, adding each optional key only when defined so that
 * absent prints stay absent (undefined) on the emitted object — the same
 * absent-print convention as the legend builders (exactOptionalPropertyTypes).
 */
function mainTableSymbol(input: MainTableRowSymbolInput): CommonwealthFormationRowSymbol {
  const symbol: CommonwealthFormationRowSymbol = {
    symbolId: input.symbolId,
    glyph: input.glyph,
  };
  if (input.echelonMark !== undefined) {
    symbol.echelonMark = input.echelonMark;
  }
  if (input.printedQuantity !== undefined) {
    symbol.printedQuantity = input.printedQuantity;
  }
  if (input.quantity !== undefined) {
    symbol.quantity = input.quantity;
  }
  if (input.rightMark !== undefined) {
    symbol.rightMark = input.rightMark;
  }
  if (input.orBefore !== undefined) {
    symbol.orBefore = input.orBefore;
  }
  return symbol;
}

interface MainTableRowUnitInput extends MainTableRowSymbolInput {
  organizationType?: string;
  gameTurnRange?: string;
}

function mainTableUnit(input: MainTableRowUnitInput): CommonwealthFormationRowUnit {
  const unit = mainTableSymbol(input) as CommonwealthFormationRowUnit;
  if (input.organizationType !== undefined) {
    unit.organizationType = input.organizationType;
  }
  if (input.gameTurnRange !== undefined) {
    unit.gameTurnRange = input.gameTurnRange;
  }
  return unit;
}

interface MainTableRowInput {
  rowId: string;
  order: number;
  unit: MainTableRowUnitInput;
  composition: readonly MainTableRowSymbolInput[];
  notes?: readonly string[];
}

function mainTableRow(input: MainTableRowInput): CommonwealthFormationRow {
  return {
    rowId: input.rowId,
    chart: '19.31',
    order: input.order,
    unit: mainTableUnit(input.unit),
    composition: input.composition.map((symbolInput) => mainTableSymbol(symbolInput)),
    notes: input.notes ?? [],
    source: {
      sourceId: 'S6.5',
      pdfPage: 24,
      reference: `chart 19.31 Commonwealth Formation Organization Chart, main table, formation row ${input.order} of 14 (${input.rowId})`,
    },
  };
}

const QUANTITY_TWO: PrintedQuantity = { value: 2, parenthesized: true };
const QUANTITY_FIVE: PrintedQuantity = { value: 5, parenthesized: true };
const QUANTITY_ONE: PrintedQuantity = { value: 1, parenthesized: false };

/**
 * Main-table formation rows 1-14 of 14 of chart 19.31, counted top to bottom
 * (issue #77: rows 1-5; issue #78: rows 6-10; issue #79: rows 11-14 and the
 * whole-chart validation; S6.5 PDF 24). The full 14-row main table is
 * transcribed.
 */
export const COMMONWEALTH_FORMATION_MAIN_TABLE_ROWS: readonly CommonwealthFormationRow[] = [
  mainTableRow({
    rowId: '19.31-row-01',
    order: 1,
    unit: {
      symbolId: 'XX-armor-rectangle',
      glyph: 'armor-rectangle',
      echelonMark: 'XX',
      printedQuantity: '(5)',
      quantity: QUANTITY_FIVE,
      organizationType: 'I',
      gameTurnRange: '(GT 1...18)',
    },
    composition: [
      { symbolId: 'armored-brigade', glyph: 'armor-rectangle', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO, rightMark: 'I' },
      { symbolId: 'armored-brigade', glyph: 'armor-rectangle', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO, rightMark: 'I' },
      { symbolId: 'support-group', glyph: 'crossed-rectangle-filled', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO, rightMark: 'I' },
    ],
    notes: [
      'Unit cell prints "(5) [XX armor-rectangle]" followed by "I (GT 1...18)"; the organization letter "I" also prints to the right of each "(2)" composition box (rightMark).',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-02',
    order: 2,
    unit: {
      symbolId: 'XX-armor-rectangle',
      glyph: 'armor-rectangle',
      echelonMark: 'XX',
      printedQuantity: '(5)',
      quantity: QUANTITY_FIVE,
      organizationType: 'II',
      gameTurnRange: '(GT 19...70)',
    },
    composition: [
      { symbolId: 'armored-brigade', glyph: 'armor-rectangle', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO, rightMark: 'II' },
      { symbolId: 'armored-brigade', glyph: 'armor-rectangle', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO, rightMark: 'II' },
      { symbolId: 'support-group', glyph: 'crossed-rectangle-filled', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO, rightMark: 'II' },
      { symbolId: 'armored-car-unit', glyph: 'car-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE, orBefore: true },
      { symbolId: 'armored-reconnaissance-unit', glyph: 'oval-diagonal-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE, orBefore: true },
    ],
    notes: [
      'The word "or" prints between composition symbols 3/4 and 4/5 (orBefore on symbols 4 and 5); the car and tilted-oval symbols print no right mark.',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-03',
    order: 3,
    unit: {
      symbolId: 'XX-armor-rectangle',
      glyph: 'armor-rectangle',
      echelonMark: 'XX',
      printedQuantity: '(5)',
      quantity: QUANTITY_FIVE,
      organizationType: 'III',
      gameTurnRange: '(GT 71...91)',
    },
    composition: [
      { symbolId: 'armored-brigade', glyph: 'armor-rectangle', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO, rightMark: 'III' },
      { symbolId: 'support-group', glyph: 'crossed-rectangle-filled', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO, rightMark: 'III' },
      { symbolId: 'armored-car-unit', glyph: 'car-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
    ],
    notes: [
      'The car symbol (composition symbol 3) prints no echelon mark, no right mark, and no "or" separator.',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-04',
    order: 4,
    unit: {
      symbolId: 'XX-armor-rectangle',
      glyph: 'armor-rectangle',
      echelonMark: 'XX',
      printedQuantity: '(5)',
      quantity: QUANTITY_FIVE,
      organizationType: 'IV',
      gameTurnRange: '(GT 92+)',
    },
    composition: [
      { symbolId: 'armored-brigade', glyph: 'armor-rectangle', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO, rightMark: 'II' },
      { symbolId: 'X-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'anti-tank-regiment', glyph: 'triangle-dot-rectangle', echelonMark: 'III', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'light-anti-aircraft-regiment', glyph: 'triangle-rectangle', echelonMark: 'III', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'engineer-battalion', glyph: 'm-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'armored-car-unit', glyph: 'car-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'armored-reconnaissance-unit', glyph: 'oval-diagonal-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE, orBefore: true },
    ],
    notes: [
      'Unit cell prints "IV (GT 92+)" - the open-ended range "92+" prints with no separator dots.',
      'Composition symbol 1 prints "II" to the right of its box (rows 1-3 print the row organization letter there; this row\'s unit organization is IV) - transcribed exactly as printed.',
      'The word "or" prints between composition symbols 10 and 11 (orBefore on symbol 11).',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-05',
    order: 5,
    unit: {
      symbolId: 'XX-crossed-rectangle',
      glyph: 'crossed-rectangle',
      echelonMark: 'XX',
      printedQuantity: '(5)',
      quantity: QUANTITY_FIVE,
    },
    composition: [
      { symbolId: 'X-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO },
      { symbolId: 'X-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO },
      { symbolId: 'X-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'X', printedQuantity: '(2)', quantity: QUANTITY_TWO },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'anti-tank-regiment', glyph: 'triangle-dot-rectangle', echelonMark: 'III', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'light-anti-aircraft-unit', glyph: 'triangle-rectangle' },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'engineer-battalion', glyph: 'm-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'armored-car-unit', glyph: 'car-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'armored-reconnaissance-unit', glyph: 'oval-diagonal-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE, orBefore: true },
    ],
    notes: [
      'Unit cell prints "(5) [XX crossed-rectangle]" with NO organization-type letter and NO game-turn range text (organizationType/gameTurnRange absent).',
      'Composition symbol 8 (plain triangle) prints NO quantity digit - printedQuantity/quantity absent (undefined), not a placeholder.',
      'The word "or" prints between composition symbols 11 and 12 (orBefore on symbol 12).',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-06',
    order: 6,
    unit: {
      symbolId: 'armored-brigade',
      glyph: 'armor-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: QUANTITY_TWO,
      organizationType: 'I',
      gameTurnRange: '(GT 1...18)',
    },
    composition: [
      { symbolId: 'tank-battalion', glyph: 'armor-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'tank-battalion', glyph: 'armor-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'tank-battalion', glyph: 'armor-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
    ],
    notes: [
      'Unit cell prints "(2) [X armor-rectangle]" followed by "I (GT 1...18)" (space between letter and range); the unit symbol reuses the dictionary armored-brigade print.',
      'No composition symbol prints a right-of-box mark.',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-07',
    order: 7,
    unit: {
      symbolId: 'armored-brigade',
      glyph: 'armor-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: QUANTITY_TWO,
      organizationType: 'II',
      gameTurnRange: '(GT 19...70; 92+)',
    },
    composition: [
      { symbolId: 'tank-battalion', glyph: 'armor-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'tank-battalion', glyph: 'armor-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'tank-battalion', glyph: 'armor-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
    ],
    notes: [
      'Unit cell prints "(2) [X armor-rectangle]" followed by "II(GT 19...70; 92+)" - NO space between the organization letter "II" and the range, and the range joins two sub-ranges with "; "; recorded verbatim.',
      'No composition symbol prints a right-of-box mark; the trailing "II" crossed-rectangle 1 print is ambiguous in the dictionary, so the row-local symbolId II-crossed-rectangle is used.',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-08',
    order: 8,
    unit: {
      symbolId: 'armored-brigade',
      glyph: 'armor-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: QUANTITY_TWO,
      organizationType: 'III',
      gameTurnRange: '(GT 71...91)',
    },
    composition: [
      { symbolId: 'tank-battalion', glyph: 'armor-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'tank-battalion', glyph: 'armor-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'tank-battalion', glyph: 'armor-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
    ],
    notes: [
      'Unit cell prints "(2) [X armor-rectangle]" followed by "III (GT 71...91)" (space between letter and range).',
      'No composition symbol prints a right-of-box mark.',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-09',
    order: 9,
    unit: {
      symbolId: 'X-crossed-rectangle',
      glyph: 'crossed-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: QUANTITY_TWO,
      organizationType: 'I',
      gameTurnRange: '(GT 1...18)',
    },
    composition: [
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'anti-tank-regiment', glyph: 'triangle-dot-rectangle', echelonMark: 'III', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'armored-car-unit', glyph: 'car-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'armored-reconnaissance-unit', glyph: 'oval-diagonal-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE, orBefore: true },
    ],
    notes: [
      'Unit cell prints "(2) [X crossed-rectangle]" followed by "I (GT 1...18)"; the (2) X crossed-rectangle print is ambiguous in the dictionary, so the row-local symbolId X-crossed-rectangle is used.',
      'The word "or" prints between composition symbols 5 and 6 (orBefore on symbol 6).',
      'No composition symbol prints a right-of-box mark.',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-10',
    order: 10,
    unit: {
      symbolId: 'X-crossed-rectangle',
      glyph: 'crossed-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: QUANTITY_TWO,
      organizationType: 'II',
      gameTurnRange: '(GT 19...70)',
    },
    composition: [
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'anti-tank-regiment', glyph: 'triangle-dot-rectangle', echelonMark: 'III', printedQuantity: '1', quantity: QUANTITY_ONE },
    ],
    notes: [
      'Unit cell prints "(2) [X crossed-rectangle]" followed by "II(GT 19...70)" - NO space between the organization letter "II" and the range; recorded verbatim.',
      'No composition symbol prints a right-of-box mark and no "or" separator prints in this row.',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-11',
    order: 11,
    unit: {
      symbolId: 'X-crossed-rectangle',
      glyph: 'crossed-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: QUANTITY_TWO,
      organizationType: 'III',
      gameTurnRange: '(GT 71...91)',
    },
    composition: [
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
    ],
    notes: [
      'Unit cell prints "(2) [X crossed-rectangle]" followed by "III (GT 71...91)" (space between the letter and the range, as in row 8); the (2) X crossed-rectangle print is ambiguous in the dictionary, so the row-local symbolId X-crossed-rectangle is used, as in rows 9-10.',
      'No composition symbol prints a right-of-box mark and no "or" separator prints in this row.',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-12',
    order: 12,
    unit: {
      symbolId: 'infantry-brigade-battle-group',
      glyph: 'crossed-rectangle',
      echelonMark: 'X',
      printedQuantity: '(3)',
      quantity: { value: 3, parenthesized: true },
    },
    composition: [
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'anti-tank-unit', glyph: 'triangle-dot-rectangle' },
      { symbolId: 'light-anti-aircraft-regiment', glyph: 'triangle-rectangle', echelonMark: 'III', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'none-crossed-rectangle', glyph: 'crossed-rectangle', orBefore: true },
      { symbolId: 'none-car-rectangle', glyph: 'car-rectangle' },
      { symbolId: 'armored-reconnaissance-unit', glyph: 'oval-diagonal-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE, orBefore: true },
      { symbolId: 'unit', glyph: 'empty-rectangle' },
    ],
    notes: [
      'Unit cell prints "(3) [X crossed-rectangle]" with NO organization-type letter and NO game-turn range text; the (3) X crossed-rectangle print is dictionary-unique (infantry-brigade-battle-group, left entry 06).',
      'Composition symbols 5, 7, 8, and 10 print NO quantity digit and NO echelon mark - printedQuantity/quantity/echelonMark absent (undefined), not placeholders. Symbols 5 and 10 match the dictionary right-column lead prints anti-tank-unit (right-03) and unit (right-09); symbols 7 and 8 match no dictionary entry (all dictionary crossed-rectangle entries print a mark and/or quantity; the only car-rectangle entry armored-car-unit prints quantity "1"), so they carry the row-local symbolIds none-crossed-rectangle and none-car-rectangle.',
      'The word "or" prints before composition symbols 7 and 9 only (orBefore on symbols 7 and 9); printed symbol order is preserved exactly.',
      'No composition symbol prints a right-of-box mark.',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-13',
    order: 13,
    unit: {
      symbolId: 'X-crossed-rectangle',
      glyph: 'crossed-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: QUANTITY_TWO,
    },
    composition: [
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
    ],
    notes: [
      'Unit cell prints "(2) [X crossed-rectangle]" with NO organization-type letter and NO game-turn range text (organizationType/gameTurnRange absent, as in row 5); the (2) X crossed-rectangle print is ambiguous in the dictionary, so the row-local symbolId X-crossed-rectangle is used, as in rows 9-11.',
      'No composition symbol prints a right-of-box mark and no "or" separator prints in this row.',
    ],
  }),
  mainTableRow({
    rowId: '19.31-row-14',
    order: 14,
    unit: {
      symbolId: 'allied-infantry-brigade',
      glyph: 'crossed-rectangle',
      echelonMark: 'X',
      printedQuantity: '(2)',
      quantity: QUANTITY_TWO,
    },
    composition: [
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'II-crossed-rectangle', glyph: 'crossed-rectangle', echelonMark: 'II', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'artillery-unit', glyph: 'dot-rectangle', printedQuantity: '1', quantity: QUANTITY_ONE },
      { symbolId: 'anti-tank-unit', glyph: 'triangle-dot-rectangle', orBefore: true },
      { symbolId: 'unit', glyph: 'empty-rectangle' },
    ],
    notes: [
      'Unit cell prints "(2) [X crossed-rectangle] A" - the suffix "A" prints after the box - with NO organization-type letter and NO game-turn range text. The row-unit interface has no suffix field, so the dictionary-unique allied-infantry-brigade symbolId (left entry 08, the only crossed-rectangle X (2) entry carrying suffix "A") is used and the printed "A" is recorded here.',
      'Composition symbols 5 and 6 print NO quantity digit and NO echelon mark - printedQuantity/quantity/echelonMark absent (undefined). Symbol 5 is the dictionary right-03 lead print anti-tank-unit and symbol 6 the dictionary right-09 lead print unit.',
      'The word "or" prints before composition symbol 5 only (orBefore on symbol 5); no right-of-box mark prints in this row.',
    ],
  }),
];

export function getCommonwealthFormationMainTableRows(): readonly CommonwealthFormationRow[] {
  return COMMONWEALTH_FORMATION_MAIN_TABLE_ROWS;
}

export function getCommonwealthFormationMainTableRow(rowId: string): CommonwealthFormationRow {
  const found = COMMONWEALTH_FORMATION_MAIN_TABLE_ROWS.find((row) => row.rowId === rowId);
  if (!found) {
    throw new TypeError(`unknown or not yet transcribed chart 19.31 main-table formation row: ${rowId}`);
  }
  return found;
}

const MAIN_TABLE_GLYPHS: readonly CompositionSymbolGlyph[] = [
  'armor-rectangle',
  'crossed-rectangle',
  'crossed-rectangle-filled',
  'dot-rectangle',
  'oval-dot-rectangle',
  'triangle-dot-rectangle',
  'triangle-rectangle',
  'arch-rectangle',
  'car-rectangle',
  'oval-diagonal-rectangle',
  'm-rectangle',
  'empty-rectangle',
];

/**
 * Row-local shape-based symbolIds: `{echelonMark}-{glyph}` when an echelon
 * mark prints above the box (XX-armor-rectangle, X-crossed-rectangle,
 * II-crossed-rectangle, …), or `none-{glyph}` when the row prints NO echelon
 * mark at all (issue #79: none-crossed-rectangle, none-car-rectangle in row
 * 12) — the echelon prefix is only used when that mark actually prints, so
 * no echelon mark is invented for an unmarked print.
 */
const ROW_LOCAL_SYMBOL_ID = /^(XX|X|III|II|I|none)-[a-z]/;

/**
 * Structural validation for the chart 19.31 main-table rows (issues #77/#78/
 * #79 — all 14 rows transcribed): unique rowIds, contiguous orders from 1,
 * chart tag, per-row S6.5 PDF 24 main-table source, non-empty composition,
 * printedQuantity / quantity consistency, known glyphs, and a cross-check of
 * every dictionary-referenced symbolId against the legend dictionary (glyph,
 * echelonMark, printedQuantity must match); symbolIds that do not resolve in
 * the dictionary must be row-local shape-based ids.
 */
export function validateCommonwealthFormationMainTableData(): string[] {
  const issues: string[] = [];
  const rowIds = new Set<string>();
  const orders = new Set<number>();
  COMMONWEALTH_FORMATION_MAIN_TABLE_ROWS.forEach((row, index) => {
    const label = row.rowId || `index ${index}`;
    if (rowIds.has(row.rowId)) {
      issues.push(`duplicate chart 19.31 main-table rowId ${row.rowId}`);
    }
    rowIds.add(row.rowId);
    if (orders.has(row.order)) {
      issues.push(`duplicate chart 19.31 main-table row order ${row.order}`);
    }
    orders.add(row.order);
    if (row.order !== index + 1) {
      issues.push(`${label}: order ${row.order} must be contiguous from 1 (expected ${index + 1})`);
    }
    if (row.chart !== '19.31') {
      issues.push(`${label}: row must be tagged chart 19.31`);
    }
    if (row.source.sourceId !== 'S6.5' || row.source.pdfPage !== 24) {
      issues.push(`${label}: source must be S6.5 PDF 24`);
    }
    if (!row.source.reference.includes('main table') || !row.source.reference.includes(`formation row ${row.order} of 14`)) {
      issues.push(`${label}: source reference must name the main table and formation row ${row.order} of 14`);
    }
    if (row.composition.length === 0) {
      issues.push(`${label}: composition must not be empty`);
    }
    for (const symbol of [row.unit, ...row.composition]) {
      if (!MAIN_TABLE_GLYPHS.includes(symbol.glyph)) {
        issues.push(`${label}/${symbol.symbolId}: unknown glyph ${symbol.glyph}`);
      }
      if (symbol.quantity !== undefined) {
        const expectedPrinted = symbol.quantity.parenthesized ? `(${symbol.quantity.value})` : `${symbol.quantity.value}`;
        if (symbol.printedQuantity !== expectedPrinted) {
          issues.push(`${label}/${symbol.symbolId}: printedQuantity ${String(symbol.printedQuantity)} inconsistent with quantity ${expectedPrinted}`);
        }
      } else if (symbol.printedQuantity !== undefined) {
        issues.push(`${label}/${symbol.symbolId}: printedQuantity present without quantity`);
      }
      let dictionarySymbol: CompositionSymbol | undefined;
      try {
        dictionarySymbol = getCommonwealthFormationCompositionSymbol(symbol.symbolId);
      } catch {
        dictionarySymbol = undefined;
      }
      if (dictionarySymbol !== undefined) {
        if (dictionarySymbol.glyph !== symbol.glyph) {
          issues.push(`${label}/${symbol.symbolId}: glyph ${symbol.glyph} does not match legend dictionary glyph ${dictionarySymbol.glyph}`);
        }
        if ((dictionarySymbol.echelonMark ?? null) !== (symbol.echelonMark ?? null)) {
          issues.push(`${label}/${symbol.symbolId}: echelonMark ${String(symbol.echelonMark)} does not match legend dictionary ${String(dictionarySymbol.echelonMark)}`);
        }
        if ((dictionarySymbol.printedQuantity ?? null) !== (symbol.printedQuantity ?? null)) {
          issues.push(`${label}/${symbol.symbolId}: printedQuantity ${String(symbol.printedQuantity)} does not match legend dictionary ${String(dictionarySymbol.printedQuantity)}`);
        }
      } else if (!ROW_LOCAL_SYMBOL_ID.test(symbol.symbolId)) {
        issues.push(`${label}: symbolId ${symbol.symbolId} resolves neither in the legend dictionary nor as a row-local shape-based id`);
      }
    }
  });
  return issues;
}
