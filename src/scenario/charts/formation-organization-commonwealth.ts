import type { SourceReference } from '../campaign.js';

export const FORMATION_ORGANIZATION_COMMONWEALTH_SOURCES = {
  chart: { sourceId: 'S6.5', pdfPage: 24, reference: 'chart 19.31 Commonwealth Formation Organization Chart, left legend column' },
  ruleContext: [
    { sourceId: 'S1', pdfPage: 29, reference: 'cases 19.3/19.31' },
    { sourceId: 'S6.1', pdfPage: 29, reference: 'cases 19.3/19.31' },
  ],
} as const satisfies { chart: SourceReference; ruleContext: readonly SourceReference[] };

export type FormationGlyphInner =
  | 'hollow-capsule'
  | 'crossed-box'
  | 'crossed-box-with-two-midline-dots';

export type FormationEchelonMark = 'X' | 'XX' | 'II';

export interface FormationGlyph {
  frame: 'rectangle';
  inner: FormationGlyphInner;
  echelonMark: FormationEchelonMark | null;
}

export interface FormationInlineSymbol {
  order: number;
  printedQuantity: string;
  glyph: FormationGlyph;
  suffix: string | null;
  observation?: string;
}

export interface FormationLegendEntry {
  semanticId: string;
  columnPosition: number;
  printedQuantity: string;
  glyph: FormationGlyph;
  suffix: string | null;
  printedText: string;
  inlineSymbols: readonly FormationInlineSymbol[];
  source: SourceReference;
}

export interface FormationLegendSourceNote {
  text: string;
  source: SourceReference;
}

const chartSource: SourceReference = FORMATION_ORGANIZATION_COMMONWEALTH_SOURCES.chart;

export const FORMATION_LEGEND_ENTRIES: readonly FormationLegendEntry[] = [
  {
    semanticId: 'armored-division',
    columnPosition: 1,
    printedQuantity: '(5)',
    glyph: { frame: 'rectangle', inner: 'hollow-capsule', echelonMark: 'XX' },
    suffix: null,
    printedText: '= Armored division, Organizatino Type, I, II, III, or IV, depending upon the time period.',
    inlineSymbols: [],
    source: chartSource,
  },
  {
    semanticId: 'armored-brigade',
    columnPosition: 2,
    printedQuantity: '(2)',
    glyph: { frame: 'rectangle', inner: 'hollow-capsule', echelonMark: 'X' },
    suffix: null,
    printedText: '= Armored brigade, Organization Type I, II, or III depending upon the time period.',
    inlineSymbols: [],
    source: chartSource,
  },
  {
    semanticId: 'tank-battalion',
    columnPosition: 3,
    printedQuantity: '1',
    glyph: { frame: 'rectangle', inner: 'hollow-capsule', echelonMark: 'II' },
    suffix: null,
    printedText: '= Tank battalion.',
    inlineSymbols: [],
    source: chartSource,
  },
  {
    semanticId: 'infantry-division',
    columnPosition: 4,
    printedQuantity: '(5)',
    glyph: { frame: 'rectangle', inner: 'hollow-capsule', echelonMark: 'XX' },
    suffix: null,
    printedText: '= Infantry division.',
    inlineSymbols: [],
    source: chartSource,
  },
  {
    semanticId: 'support-group',
    columnPosition: 5,
    printedQuantity: '(2)',
    glyph: { frame: 'rectangle', inner: 'crossed-box-with-two-midline-dots', echelonMark: 'X' },
    suffix: null,
    printedText: '= Support Group, Organization Type I, II, or III depending upon the time period. Technically, the formation’s name was changed to Motor Brigade Group after Game-Turn 70. However, the counter symbol has been retained so as to avoid confusion with the “other” Commonwealth Motor Brigade Group, which was simply a motorized infantry brigade.',
    inlineSymbols: [],
    source: chartSource,
  },
  {
    semanticId: 'infantry-brigade-battle-group',
    columnPosition: 6,
    printedQuantity: '(3)',
    glyph: { frame: 'rectangle', inner: 'crossed-box', echelonMark: 'X' },
    suffix: null,
    printedText: '= Infantry brigade (effectively a battle group): the 18th Australian, 1st Free French, and Polish brigades.',
    inlineSymbols: [],
    source: chartSource,
  },
  {
    semanticId: 'indian-motor-brigade-group',
    columnPosition: 7,
    printedQuantity: '(2)',
    glyph: { frame: 'rectangle', inner: 'crossed-box', echelonMark: 'X' },
    suffix: null,
    printedText: '= Infantry brigade (also (2 [inline-1]the 3rd Indian Motor Brigade Group or 161st Indian Motor Brigade Group).',
    inlineSymbols: [
      {
        order: 1,
        printedQuantity: '(2',
        glyph: { frame: 'rectangle', inner: 'crossed-box', echelonMark: 'X' },
        suffix: null,
        observation: 'Printed as "(2" immediately before the inline glyph with no closing parenthesis between the quantity and the glyph; the inline glyph is printed adjacent to the following word "the" with no intervening space. The parenthesis opened by "(also" is closed only once, at "Group)."; preserved as printed.',
      },
    ],
    source: chartSource,
  },
  {
    semanticId: 'allied-infantry-brigade',
    columnPosition: 8,
    printedQuantity: '(2)',
    glyph: { frame: 'rectangle', inner: 'crossed-box', echelonMark: 'X' },
    suffix: 'A',
    printedText: '= Allied infantry brigade: 2nd Free French or 1st Greek brigades.',
    inlineSymbols: [],
    source: chartSource,
  },
  {
    semanticId: 'infantry-battalion',
    columnPosition: 9,
    printedQuantity: '1',
    glyph: { frame: 'rectangle', inner: 'crossed-box', echelonMark: 'II' },
    suffix: null,
    printedText: '= Infantry battalion (also 1 [inline-1] motorized infantry battalion, or 1[inline-2]:Marine infantry battalion, or 1 [inline-3] Commando infantry battalion.',
    inlineSymbols: [
      {
        order: 1,
        printedQuantity: '1',
        glyph: { frame: 'rectangle', inner: 'crossed-box', echelonMark: null },
        suffix: null,
        observation: 'Motorized inline symbol. Two small vertical strokes are printed above the frame and two small ring marks appear at the lower interior corners of the crossed box; both are miniature and only partially legible in the scan, so their identities are recorded as observed here without interpretation rather than guessed.',
      },
      {
        order: 2,
        printedQuantity: '1',
        glyph: { frame: 'rectangle', inner: 'crossed-box', echelonMark: null },
        suffix: null,
        observation: 'Marine inline symbol, printed as "1" immediately adjacent to the glyph and the glyph immediately adjacent to ":Marine" with no space after the colon. A single small stroke with a minor crossbar is printed above the frame and additional small marks appear inside the crossed box; both are miniature and only partially legible in the scan, so their identities are recorded as observed here without interpretation rather than guessed.',
      },
      {
        order: 3,
        printedQuantity: '1',
        glyph: { frame: 'rectangle', inner: 'crossed-box', echelonMark: 'II' },
        suffix: null,
        observation: 'Commando inline symbol. The quantity "1" is printed at a lowered (subscript) position to the left of the glyph, and "II" is printed above the frame.',
      },
    ],
    source: chartSource,
  },
];

export const FORMATION_LEGEND_SOURCE_NOTES: readonly FormationLegendSourceNote[] = [
  {
    text: 'Left-column legend entries transcribed from S6.5 PDF page 24, chart [19.31] Commonwealth Formation Organization Chart, lower-left legend column; rule context S1 PDF 29 and S6.1 PDF 29, cases 19.3/19.31, cited from the assignment for later integration and not visually re-verified in this batch. The main table, the right legend column, and all other charts on the page are out of scope.',
    source: chartSource,
  },
  {
    text: 'printedText preserves printed spelling, punctuation, and spacing; line-break hyphenations are joined (left-01 prints "depen-ding" across a line break). Inline symbols cannot be encoded as text and are represented by the documented token "[inline-N]", where N is the 1-based order in inlineSymbols; semantic identity (semanticId) is kept separate from glyph shape (glyph) so similar-looking glyphs with distinct printed meanings are not merged.',
    source: chartSource,
  },
  {
    text: 'Left-01 prints the typo "Organizatino" (for "Organization") and a comma after "Type"; both preserved as printed. Left-02 prints "Organization" without the typo and without a comma after "Type". The echelon marks are printed as small diagonal crosses ("X", "XX") or small vertical bars ("II") above the rectangular frame.',
    source: chartSource,
  },
  {
    text: 'The printed left-04 (Infantry division) glyph appears identical to left-01 (Armored division) in this printing at every zoom level checked: quantity "(5)", "XX" echelon mark, rectangular frame, hollow-capsule inner symbol. The main table on the same page instead distinguishes armored-division rows (capsule inner symbol) from the infantry-division row (crossed-box inner symbol). Both legend entries are transcribed with distinct semantic IDs and the identical recorded glyph shape; the discrepancy is escalated to the coordinator in the PR body and issue comment rather than silently resolved, and a duplicate-printing cross-check against S1 (cnab5) is recorded as a handoff.',
    source: chartSource,
  },
  {
    text: 'Left-05 (Support Group) prints a rectangular frame with a corner-to-corner diagonal cross plus two small ring/dot marks on the horizontal midline (recorded as crossed-box-with-two-midline-dots), distinct from the plain crossed-box glyphs of left-06 through left-09. Its text prints a curly apostrophe in "formation’s", curly double quotes around "other", and the hyphenated form "Game-Turn 70"; all preserved as printed.',
    source: chartSource,
  },
  {
    text: 'Left-08 (Allied infantry brigade) is the only left-column entry printed with a suffix: a large capital "A" immediately to the right of the glyph frame, before the "=" sign; recorded in suffix and preserved as printed.',
    source: chartSource,
  },
  {
    text: 'Left-09 (Infantry battalion) prints three inline symbols in order — motorized, marine, and commando infantry battalions — recorded in inlineSymbols with their printed quantities, glyphs, and ordering. The marine inline symbol is printed as "1[glyph]:Marine" with no space after the colon, and the entry ends "battalion." with no closing parenthesis for the parenthesis opened by "(also"; both preserved as printed. The miniature marks above the motorized and marine inline glyphs are only partially legible in the scan and are documented in each inline symbol\'s observation without interpretation; resolving their identities is escalated to the coordinator rather than guessed.',
    source: chartSource,
  },
];

export function getFormationLegendEntry(semanticId: string): FormationLegendEntry {
  const entry = FORMATION_LEGEND_ENTRIES.find(candidate => candidate.semanticId === semanticId);
  if (!entry) throw new Error(`Unknown formation legend entry: ${semanticId}`);
  return entry;
}
