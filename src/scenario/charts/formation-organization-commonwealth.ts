import type { SourceReference } from '../campaign.js';

/**
 * Chart 19.31 "Commonwealth Formation Organization Chart" — LEFT legend column.
 *
 * Bounded first batch (issue #4): only the nine legend/key entries printed in
 * the left column of the chart are transcribed here, top to bottom. The
 * main-table formation rows and the right-column legend entries are out of
 * scope for this batch and are left to later issues. No duplicate printing of
 * this page was assigned to this batch; the duplicate-check handoff is
 * recorded in COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES.
 *
 * Primary source for every entry: S6.5 PDF 24. Rule context for later
 * integration (not transcribed here): S1 PDF 29 and S6.1 PDF 29, cases
 * 19.3/19.31.
 */

export const COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES = {
  chart: {
    sourceId: 'S6.5',
    pdfPage: 24,
    reference: 'chart 19.31 Commonwealth Formation Organization Chart, left legend column (nine key entries, transcribed top to bottom)',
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
 */
export type CompositionSymbolGlyph = 'armor-rectangle' | 'crossed-rectangle' | 'crossed-rectangle-filled';

/**
 * Echelon/stacking mark printed above the symbol box, exactly as printed:
 * `XX` division, `X` brigade, `II` two plain bars (battalion), `I` a single
 * vertical bar (printed only above the Marine infantry battalion inline
 * glyph of entry 9; recorded as printed, not interpreted).
 */
export type EchelonMark = 'XX' | 'X' | 'II' | 'I';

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
  echelonMark: EchelonMark;
  /** Quantity exactly as printed ('(5)', '(2)', '1', …). */
  printedQuantity: string;
  quantity: PrintedQuantity;
  /** Optional suffix printed between the glyph and the '=' sign (entry 8 prints 'A'). */
  suffix?: string;
}

/**
 * One legend/key entry of the chart's left column. `printedText` is the
 * verbatim text printed after the '=' sign; inline symbol glyphs are
 * represented by `{@n}` placeholders referring to inlineSymbols[n - 1] in
 * printed left-to-right (reading) order, and the inline symbols' printed
 * quantities are carried on the inline symbol objects, not repeated in
 * printedText.
 */
export interface CommonwealthFormationLegendEntry {
  entryId: string;
  chart: '19.31';
  column: 'left';
  /** 1-based position in the left column, top to bottom. */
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
  echelonMark: EchelonMark;
  printedQuantity: string;
  quantity: PrintedQuantity;
  suffix?: string;
}

interface EntryInput {
  entryId: string;
  order: number;
  symbol: SymbolInput;
  inlineSymbols?: SymbolInput[];
  printedText: string;
  notes?: string[];
}

function entry(input: EntryInput): CommonwealthFormationLegendEntry {
  return {
    entryId: input.entryId,
    chart: '19.31',
    column: 'left',
    order: input.order,
    symbol: { ...input.symbol },
    inlineSymbols: (input.inlineSymbols ?? []).map(symbol => ({ ...symbol })),
    printedText: input.printedText,
    notes: input.notes ?? [],
    source: {
      sourceId: 'S6.5',
      pdfPage: 24,
      reference: `chart 19.31 Commonwealth Formation Organization Chart, left legend column, entry ${input.order} of 9 (${input.symbol.symbolId})`,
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

export function getCommonwealthFormationLegendLeftColumn(): readonly CommonwealthFormationLegendEntry[] {
  return COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN;
}

export function getCommonwealthFormationLegendEntry(entryId: string): CommonwealthFormationLegendEntry {
  const found = COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN.find(candidate => candidate.entryId === entryId);
  if (!found) {
    throw new TypeError(`unknown or not yet transcribed chart 19.31 left-column legend entry ${entryId}`);
  }
  return found;
}

export function getCommonwealthFormationCompositionSymbol(symbolId: string): CompositionSymbol {
  for (const entry of COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN) {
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
  const orders = new Set<number>();
  COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN.forEach((entry, index) => {
    const label = entry.entryId || `index ${index}`;
    if (entryIds.has(entry.entryId)) {
      issues.push(`duplicate chart 19.31 left-column entryId ${entry.entryId}`);
    }
    entryIds.add(entry.entryId);
    if (orders.has(entry.order)) {
      issues.push(`duplicate chart 19.31 left-column order ${entry.order}`);
    }
    orders.add(entry.order);
    if (entry.chart !== '19.31' || entry.column !== 'left') {
      issues.push(`${label}: entry must be chart 19.31, column left`);
    }
    if (entry.source.sourceId !== 'S6.5' || entry.source.pdfPage !== 24) {
      issues.push(`${label}: missing S6.5 PDF 24 source reference`);
    }
    const symbols = [entry.symbol, ...entry.inlineSymbols];
    for (const symbol of symbols) {
      if (symbolIds.has(symbol.symbolId)) {
        issues.push(`duplicate chart 19.31 composition symbolId ${symbol.symbolId}`);
      }
      symbolIds.add(symbol.symbolId);
      const expectedPrinted = symbol.quantity.parenthesized ? `(${symbol.quantity.value})` : `${symbol.quantity.value}`;
      if (symbol.printedQuantity !== expectedPrinted) {
        issues.push(`${label}/${symbol.symbolId}: printedQuantity ${symbol.printedQuantity} inconsistent with quantity ${expectedPrinted}`);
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
  return issues;
}

export const COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES: readonly CommonwealthFormationLegendSourceNote[] = [
  {
    text: 'Bounded scope: only the nine legend/key entries of the LEFT column of chart 19.31 are transcribed here (entryIds 19.31-left-01 … 19.31-left-09, top to bottom). The main-table formation rows and the right-column legend entries are out of scope for this batch. No duplicate printing of this page was assigned to this batch; the duplicate check against other S6 printings is handed off to a later batch.',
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
];
