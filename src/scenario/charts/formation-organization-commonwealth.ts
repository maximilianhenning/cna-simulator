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
];

export function getFormationLegendEntry(semanticId: string): FormationLegendEntry {
  const entry = FORMATION_LEGEND_ENTRIES.find(candidate => candidate.semanticId === semanticId);
  if (!entry) throw new Error(`Unknown formation legend entry: ${semanticId}`);
  return entry;
}
