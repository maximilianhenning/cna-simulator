import type { SourceReference } from '../campaign.js';

/**
 * Chart 19.31 "Commonwealth Formation Organization Chart" — legend columns.
 *
 * Bounded batches: issue #4 transcribed the nine legend/key entries printed in
 * the LEFT column; issue #76 transcribed the nine legend/key entries printed in
 * the RIGHT column and consolidated both columns into one 18-entry dictionary
 * (`COMMONWEALTH_FORMATION_LEGEND`). Each column is transcribed top to
 * bottom. The main-table formation rows are out of scope for these batches and
 * are left to later issues. No duplicate printing of this page was assigned to
 * these batches; the duplicate-check handoff is recorded in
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
];
