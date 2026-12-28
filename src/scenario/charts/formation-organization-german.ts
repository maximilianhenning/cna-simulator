import type { SourceReference } from '../campaign.js';

export const GERMAN_FORMATION_ORGANIZATION_SOURCES = {
  chart: { sourceId: 'S6.6', pdfPage: 32, reference: 'chart 19.33 German Formation Organization Chart (Unit Type and Composition columns)' },
  duplicateChart: { sourceId: 'S1', pdfPage: 175, reference: 'chart 19.33 German Formation Organization Chart (duplicate printing)' },
  ruleContext: [
    { sourceId: 'S1', pdfPage: 29, reference: 'cases 19.3/19.33' },
    { sourceId: 'S6.1', pdfPage: 29, reference: 'cases 19.3/19.33' },
  ],
} as const satisfies { chart: SourceReference; duplicateChart: SourceReference; ruleContext: readonly SourceReference[] };

/** Echelon mark exactly as printed above a symbol: 'xx', 'X', 'III', 'II', or 'I'. Null where no echelon bars were visually detected. */
export type GermanFormationEchelonMark = 'xx' | 'X' | 'III' | 'II' | 'I' | null;

/** Branch-of-service key derived from the chart 19.33 legend entries. */
export type GermanFormationBranch =
  | 'armor'
  | 'infantry'
  | 'heavy-weapons-parachute-infantry'
  | 'artillery'
  | 'artillery-hq-or-three-artillery-units'
  | 'anti-tank'
  | 'tank-destroyer'
  | 'heavy-anti-aircraft'
  | 'light-anti-aircraft'
  | 'armored-reconnaissance'
  | 'engineer';

export interface GermanFormationSymbol {
  /** Quantity numeral printed with the symbol (5, 3, 2, 1, 0). */
  quantity: number;
  /** True where the quantity is printed parenthesized, e.g. '(5)'; false where printed bare, e.g. '1'. */
  parenthesized: boolean;
  echelon: GermanFormationEchelonMark;
  branch: GermanFormationBranch;
  /** Verbatim visual description of the printed branch glyph, preserved as read from the page image. */
  printedMark: string;
  /** Numeral or word printed with the symbol, e.g. '5 Le', '21', '15', 'Ramcke', '288 Son'. */
  label?: string;
}

export interface GermanFormationRow {
  /** Left-column 'Unit Type' text, verbatim, including the printed trailing period. */
  formation: string;
  /** Verbatim exception/limitation note printed with the row; null when the row prints none. */
  note: string | null;
  /** First composition symbol of the row (the HQ-equivalent symbol for every row). */
  headquarters: GermanFormationSymbol;
  /** Remaining composition symbols, in printed left-to-right order. */
  components: readonly GermanFormationSymbol[];
  source: SourceReference;
  duplicateSource: SourceReference;
}

export interface GermanFormationLegendEntry {
  /** Printed legend position, top to bottom, 1–12. */
  order: number;
  symbol: GermanFormationSymbol;
  /** Verbatim legend text. */
  text: string;
  /** Additional symbol printed inline within the legend text line, if any. */
  alternativeSymbol?: GermanFormationSymbol;
  source: SourceReference;
  duplicateSource: SourceReference;
}

export interface GermanFormationOrganizationSourceNote {
  text: string;
  source: SourceReference;
}

const chartSource: SourceReference = GERMAN_FORMATION_ORGANIZATION_SOURCES.chart;
const duplicateSource: SourceReference = GERMAN_FORMATION_ORGANIZATION_SOURCES.duplicateChart;

interface SymbolInput {
  quantity: number;
  parenthesized: boolean;
  echelon: GermanFormationEchelonMark;
  branch: GermanFormationBranch;
  printedMark: string;
  label?: string;
}

function symbol(input: SymbolInput): GermanFormationSymbol {
  return { ...input };
}

interface RowInput {
  formation: string;
  note?: string | null;
  headquarters: SymbolInput;
  components: readonly SymbolInput[];
}

function row(input: RowInput): GermanFormationRow {
  return {
    formation: input.formation,
    note: input.note ?? null,
    headquarters: symbol(input.headquarters),
    components: input.components.map(symbol),
    source: chartSource,
    duplicateSource,
  };
}

export const GERMAN_FORMATION_ORGANIZATION_ROWS: readonly GermanFormationRow[] = [
  row({
    formation: '5th Light Panzer Division (becomes the 21st Panzer Division.)',
    headquarters: { quantity: 5, parenthesized: true, echelon: 'xx', branch: 'armor', printedMark: 'oval in square', label: '5 Le' },
    components: [
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'artillery', printedMark: 'dot/oval-square' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'tank-destroyer', printedMark: 'mountain' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'outline triangle' },
      { quantity: 1, parenthesized: false, echelon: null, branch: 'artillery-hq-or-three-artillery-units', printedMark: 'dot in square' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-anti-aircraft', printedMark: 'filled triangle' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'outline triangle' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armored-reconnaissance', printedMark: 'slash' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'engineer', printedMark: 'm' },
    ],
  }),
  row({
    formation: '21st Panzer Division.',
    headquarters: { quantity: 5, parenthesized: true, echelon: 'xx', branch: 'armor', printedMark: 'oval', label: '21' },
    components: [
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'armor', printedMark: 'oval' },
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'tank-destroyer', printedMark: 'mountain' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'triangle' },
      { quantity: 1, parenthesized: false, echelon: null, branch: 'artillery', printedMark: 'dot' },
      { quantity: 1, parenthesized: false, echelon: null, branch: 'artillery', printedMark: 'dot' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-anti-aircraft', printedMark: 'filled triangle' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'outline triangle' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armored-reconnaissance', printedMark: 'slash' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'engineer', printedMark: 'm' },
    ],
  }),
  row({
    formation: '15th Panzer Division',
    headquarters: { quantity: 5, parenthesized: true, echelon: 'xx', branch: 'armor', printedMark: 'oval', label: '15' },
    components: [
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'armor', printedMark: 'oval' },
      { quantity: 3, parenthesized: true, echelon: 'X', branch: 'infantry', printedMark: 'X in square', label: '15' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'tank-destroyer', printedMark: 'filled/dark mountain' },
      { quantity: 2, parenthesized: true, echelon: null, branch: 'artillery-hq-or-three-artillery-units', printedMark: 'dot in square' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armored-reconnaissance', printedMark: 'slash' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'engineer', printedMark: 'm' },
    ],
  }),
  row({
    formation: '90th Leichte Afrika Division.',
    headquarters: { quantity: 5, parenthesized: true, echelon: 'xx', branch: 'infantry', printedMark: 'X in square', label: '90 Le' },
    components: [
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'triangle' },
      { quantity: 1, parenthesized: false, echelon: null, branch: 'artillery-hq-or-three-artillery-units', printedMark: 'dot in square' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armored-reconnaissance', printedMark: 'slash' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'engineer', printedMark: 'm' },
    ],
  }),
  row({
    formation: '164th Leichte Afrika Division.',
    headquarters: { quantity: 5, parenthesized: true, echelon: 'xx', branch: 'infantry', printedMark: 'X in square', label: '164 Le' },
    components: [
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'tank-destroyer', printedMark: 'mountain' },
      { quantity: 2, parenthesized: true, echelon: null, branch: 'artillery', printedMark: 'dot' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'triangle' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armored-reconnaissance', printedMark: 'slash' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'engineer', printedMark: 'm' },
    ],
  }),
  row({
    formation: 'Armored Regiment.',
    headquarters: { quantity: 2, parenthesized: true, echelon: 'III', branch: 'armor', printedMark: 'oval in square' },
    components: [
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armor', printedMark: 'oval' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armor', printedMark: 'oval' },
    ],
  }),
  row({
    formation: '15th Infantry Brigade.',
    note: 'The brigade may never contain more than six battalions of infantry.',
    headquarters: { quantity: 3, parenthesized: true, echelon: 'X', branch: 'infantry', printedMark: 'X in square', label: '15' },
    components: [
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
    ],
  }),
  row({
    formation: 'Ramcke Brigade.',
    headquarters: { quantity: 3, parenthesized: true, echelon: 'X', branch: 'infantry', printedMark: 'X in square', label: 'Ramcke' },
    components: [
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
    ],
  }),
  row({
    formation: 'Infantry Regiment.',
    note: 'The 28th Sonderverband and 361st Afrika regiments may be freely substituted for any \'normal\' infantry regiment. No Battle Group may be assigned to a division.',
    headquarters: { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X in square' },
    components: [
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
    ],
  }),
  row({
    formation: '288 Son',
    headquarters: { quantity: 2, parenthesized: true, echelon: 'X', branch: 'infantry', printedMark: 'X in square', label: '288 Son' },
    components: [
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'triangle' },
      { quantity: 0, parenthesized: false, echelon: null, branch: 'engineer', printedMark: 'm' },
    ],
  }),
  row({
    formation: '361 Af / 90 Le',
    headquarters: { quantity: 2, parenthesized: true, echelon: 'X', branch: 'infantry', printedMark: 'X in square', label: '361 Af / 90 Le' },
    components: [
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: null, branch: 'artillery-hq-or-three-artillery-units', printedMark: 'dot in square' },
    ],
  }),
];

interface LegendInput {
  order: number;
  symbol: SymbolInput;
  text: string;
  alternativeSymbol?: SymbolInput;
}

function legendEntry(input: LegendInput): GermanFormationLegendEntry {
  const entry: GermanFormationLegendEntry = {
    order: input.order,
    symbol: symbol(input.symbol),
    text: input.text,
    source: chartSource,
    duplicateSource,
  };
  if (input.alternativeSymbol !== undefined) {
    entry.alternativeSymbol = symbol(input.alternativeSymbol);
  }
  return entry;
}

export const GERMAN_FORMATION_ORGANIZATION_LEGEND: readonly GermanFormationLegendEntry[] = [
  legendEntry({
    order: 1,
    symbol: { quantity: 2, parenthesized: true, echelon: 'III', branch: 'artillery-hq-or-three-artillery-units', printedMark: 'dot in square' },
    text: 'Either any artillery headquarters, except the ArKo, and all its units; or any three artillery units whose counters possess one Stacking Point indicators.',
  }),
  legendEntry({
    order: 2,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armor', printedMark: 'oval' },
    text: 'Tank battalion.',
  }),
  legendEntry({
    order: 3,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'tank-destroyer', printedMark: 'mountain' },
    text: 'Tank destroyer battalion, or anti-tank battalion',
    alternativeSymbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'triangle' },
  }),
  legendEntry({
    order: 4,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'outline triangle' },
    text: 'Anti-tank battalion.',
  }),
  legendEntry({
    order: 5,
    symbol: { quantity: 1, parenthesized: false, echelon: 'III', branch: 'infantry', printedMark: 'X' },
    text: 'Any infantry-type battalion except a heavy weapons parachute infantry battalion.',
  }),
  legendEntry({
    order: 6,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
    text: 'Heavy weapons parachute infantry battalion.',
  }),
  legendEntry({
    order: 7,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'artillery', printedMark: 'dot' },
    text: 'Any artillery unit whose counter possesses a one Stacking Point indicator.',
  }),
  legendEntry({
    order: 8,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armored-reconnaissance', printedMark: 'slash' },
    text: 'Armored Reconnaissance battalion.',
  }),
  legendEntry({
    order: 9,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-anti-aircraft', printedMark: 'filled triangle' },
    text: 'Heavy Anti-aircraft unit.',
  }),
  legendEntry({
    order: 10,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'light-anti-aircraft', printedMark: 'outline triangle' },
    text: 'Light anti-aircraft unit.',
  }),
  legendEntry({
    order: 11,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'engineer', printedMark: 'm' },
    text: 'Engineer battalion.',
  }),
  legendEntry({
    order: 12,
    symbol: { quantity: 0, parenthesized: false, echelon: 'I', branch: 'engineer', printedMark: 'm' },
    text: 'Engineer company.',
  }),
];

export const GERMAN_FORMATION_ORGANIZATION_SOURCE_NOTES: readonly GermanFormationOrganizationSourceNote[] = [
  { text: 'All 11 formation rows and all 12 legend entries transcribed from S6.6 PDF page 32, chart [19.33] German Formation Organization Chart (columns \'Unit Type\' and \'Composition\'), visually verified against the page image rendered at 300 DPI; duplicate printing S1 PDF page 175 cross-checked (11 formation rows and 12 legend entries agree in count and labels); rule context S1 PDF page 29 and S6.1 PDF page 29, cases 19.3/19.33. Neighboring charts and text on the same pages are out of scope for this transcription.', source: chartSource },
  { text: 'Row 1 (5th Light Panzer Division): a stray 8x7 pixel ink dot at approximately (605, 271) between the 2nd and 3rd composition symbols was judged a scan artifact and is not transcribed.', source: chartSource },
  { text: 'Row 1 component 1 prints a combined dot/oval-in-square glyph; classified under branch \'artillery\' (dot component) with printedMark \'dot/oval-square\' preserved as read.', source: chartSource },
  { text: 'Ramcke Brigade components: the dark-X glyph was confirmed by ink-density comparison (component fill 0.480-0.529 vs legend dark-X 0.516 vs plain-X 0.478 on the same render).', source: chartSource },
  { text: '21st Panzer Division last component: visual reading is \'m\' (engineer); an alternate dot (artillery) reading was considered during verification. The visual reading is kept; both readings are recorded here.', source: chartSource },
  { text: '288 Son last component: visual reading is quantity \'0\' with an \'m\' glyph; an alternate reading favored a dot glyph. The visual reading is kept; both readings are recorded here.', source: chartSource },
  { text: '288 Son headquarters echelon: visual reading \'X\'; a programmatic bar count suggested \'III\'. Unresolved; recorded as \'X\' with both readings noted here.', source: chartSource },
  { text: '361 Af / 90 Le headquarters echelon: no echelon bars were detected programmatically; visual reading \'X\' recorded.', source: chartSource },
  { text: 'Legend entries 4 (Anti-tank battalion) and 10 (Light anti-aircraft unit) both read as outline-triangle glyphs; printedMark is preserved on each entry. Consequently, non-filled triangle components in the formation rows match both legend entries; they are recorded with branch \'anti-tank\' (legend entry 4) and their printedMark (\'triangle\' or \'outline triangle\') preserved exactly as read.', source: chartSource },
  { text: 'Legend entry 1 vs legend entry 7: the dot-in-square glyph of entry 1 differs from the plain dot of entry 7 and carries echelon III vs II; both preserved as printed.', source: chartSource },
  { text: 'Legend entry 3 prints an additional inline anti-tank triangle symbol within its text line; preserved as alternativeSymbol on legend entry 3.', source: chartSource },
  { text: 'Echelon is null where no echelon bars were visually detected above a symbol (row 1 component 6; 21st Panzer Division components 5-6; 15th Panzer Division component 4; 90th Leichte Afrika Division component 6; 164th Leichte Afrika Division component 5; 288 Son component 5; 361 Af / 90 Le component 3).', source: chartSource },
  { text: '15th Panzer Division prints without a trailing period; all other formation names print a trailing period. Row 3 component 1 oval glyph was read with some uncertainty; printedMark \'oval\' kept.', source: chartSource },
  { text: 'Rows \'288 Son\' and \'361 Af / 90 Le\' print their identifying labels below the headquarters symbol; recorded as both the formation name and the headquarters label.', source: chartSource },
  { text: 'Legend texts are transcribed verbatim as read, including the printed phrasing \'whose counters possess one Stacking Point indicators\' (entry 1) and \'whose counter possesses a one Stacking Point indicator\' (entry 7); no grammar was normalized.', source: chartSource },
];

export function findGermanFormationRows(): readonly GermanFormationRow[] {
  return GERMAN_FORMATION_ORGANIZATION_ROWS;
}

export function getGermanFormationRow(formation: string): GermanFormationRow {
  const row = GERMAN_FORMATION_ORGANIZATION_ROWS.find(entry => entry.formation === formation);
  if (!row) throw new Error(`Unknown German formation-organization row: ${formation}`);
  return row;
}

export function getGermanFormationLegendEntry(order: number): GermanFormationLegendEntry {
  const entry = GERMAN_FORMATION_ORGANIZATION_LEGEND.find(candidate => candidate.order === order);
  if (!entry) throw new Error(`Unknown German formation-organization legend entry: ${order}`);
  return entry;
}

export function validateGermanFormationOrganizationData(): string[] {
  const issues: string[] = [];
  const names = new Set<string>();
  for (const row of GERMAN_FORMATION_ORGANIZATION_ROWS) {
    if (names.has(row.formation)) {
      issues.push(`duplicate German formation-organization row ${row.formation}`);
    }
    names.add(row.formation);
    if (row.source.sourceId !== 'S6.6' || row.source.pdfPage !== 32) {
      issues.push(`${row.formation}: missing S6.6 PDF 32 source reference`);
    }
    if (row.duplicateSource.sourceId !== 'S1' || row.duplicateSource.pdfPage !== 175) {
      issues.push(`${row.formation}: missing S1 PDF 175 duplicate source reference`);
    }
    if (row.components.length === 0) {
      issues.push(`${row.formation}: no composition symbols transcribed`);
    }
  }
  const orders = new Set<number>();
  for (const entry of GERMAN_FORMATION_ORGANIZATION_LEGEND) {
    if (orders.has(entry.order)) {
      issues.push(`duplicate German formation-organization legend order ${entry.order}`);
    }
    orders.add(entry.order);
    if (entry.source.sourceId !== 'S6.6' || entry.source.pdfPage !== 32) {
      issues.push(`legend ${entry.order}: missing S6.6 PDF 32 source reference`);
    }
    if (entry.duplicateSource.sourceId !== 'S1' || entry.duplicateSource.pdfPage !== 175) {
      issues.push(`legend ${entry.order}: missing S1 PDF 175 duplicate source reference`);
    }
  }
  for (let order = 1; order <= GERMAN_FORMATION_ORGANIZATION_LEGEND.length; order += 1) {
    if (!orders.has(order)) {
      issues.push(`missing German formation-organization legend entry ${order}`);
    }
  }
  return issues;
}
