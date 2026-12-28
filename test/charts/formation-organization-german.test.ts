import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findGermanFormationRows,
  GERMAN_FORMATION_ORGANIZATION_LEGEND,
  GERMAN_FORMATION_ORGANIZATION_ROWS,
  GERMAN_FORMATION_ORGANIZATION_SOURCES,
  GERMAN_FORMATION_ORGANIZATION_SOURCE_NOTES,
  getGermanFormationLegendEntry,
  getGermanFormationRow,
  validateGermanFormationOrganizationData,
} from '../../src/scenario/charts/formation-organization-german.js';

const expectedRows = [
  {
    formation: '5th Light Panzer Division (becomes the 21st Panzer Division.)',
    note: null,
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
  },
  {
    formation: '21st Panzer Division.',
    note: null,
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
  },
  {
    formation: '15th Panzer Division',
    note: null,
    headquarters: { quantity: 5, parenthesized: true, echelon: 'xx', branch: 'armor', printedMark: 'oval', label: '15' },
    components: [
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'armor', printedMark: 'oval' },
      { quantity: 3, parenthesized: true, echelon: 'X', branch: 'infantry', printedMark: 'X in square', label: '15' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'tank-destroyer', printedMark: 'filled/dark mountain' },
      { quantity: 2, parenthesized: true, echelon: null, branch: 'artillery-hq-or-three-artillery-units', printedMark: 'dot in square' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armored-reconnaissance', printedMark: 'slash' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'engineer', printedMark: 'm' },
    ],
  },
  {
    formation: '90th Leichte Afrika Division.',
    note: null,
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
  },
  {
    formation: '164th Leichte Afrika Division.',
    note: null,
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
  },
  {
    formation: 'Armored Regiment.',
    note: null,
    headquarters: { quantity: 2, parenthesized: true, echelon: 'III', branch: 'armor', printedMark: 'oval in square' },
    components: [
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armor', printedMark: 'oval' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armor', printedMark: 'oval' },
    ],
  },
  {
    formation: '15th Infantry Brigade.',
    note: 'The brigade may never contain more than six battalions of infantry.',
    headquarters: { quantity: 3, parenthesized: true, echelon: 'X', branch: 'infantry', printedMark: 'X in square', label: '15' },
    components: [
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
      { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X' },
    ],
  },
  {
    formation: 'Ramcke Brigade.',
    note: null,
    headquarters: { quantity: 3, parenthesized: true, echelon: 'X', branch: 'infantry', printedMark: 'X in square', label: 'Ramcke' },
    components: [
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
    ],
  },
  {
    formation: 'Infantry Regiment.',
    note: 'The 28th Sonderverband and 361st Afrika regiments may be freely substituted for any \'normal\' infantry regiment. No Battle Group may be assigned to a division.',
    headquarters: { quantity: 2, parenthesized: true, echelon: 'III', branch: 'infantry', printedMark: 'X in square' },
    components: [
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
    ],
  },
  {
    formation: '288 Son',
    note: null,
    headquarters: { quantity: 2, parenthesized: true, echelon: 'X', branch: 'infantry', printedMark: 'X in square', label: '288 Son' },
    components: [
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'triangle' },
      { quantity: 0, parenthesized: false, echelon: null, branch: 'engineer', printedMark: 'm' },
    ],
  },
  {
    formation: '361 Af / 90 Le',
    note: null,
    headquarters: { quantity: 2, parenthesized: true, echelon: 'X', branch: 'infantry', printedMark: 'X in square', label: '361 Af / 90 Le' },
    components: [
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
      { quantity: 1, parenthesized: false, echelon: 'II', branch: 'infantry', printedMark: 'X' },
      { quantity: 1, parenthesized: false, echelon: null, branch: 'artillery-hq-or-three-artillery-units', printedMark: 'dot in square' },
    ],
  },
] as const;

const expectedLegend = [
  {
    order: 1,
    symbol: { quantity: 2, parenthesized: true, echelon: 'III', branch: 'artillery-hq-or-three-artillery-units', printedMark: 'dot in square' },
    text: 'Either any artillery headquarters, except the ArKo, and all its units; or any three artillery units whose counters possess one Stacking Point indicators.',
  },
  {
    order: 2,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armor', printedMark: 'oval' },
    text: 'Tank battalion.',
  },
  {
    order: 3,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'tank-destroyer', printedMark: 'mountain' },
    text: 'Tank destroyer battalion, or anti-tank battalion',
    alternativeSymbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'triangle' },
  },
  {
    order: 4,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'anti-tank', printedMark: 'outline triangle' },
    text: 'Anti-tank battalion.',
  },
  {
    order: 5,
    symbol: { quantity: 1, parenthesized: false, echelon: 'III', branch: 'infantry', printedMark: 'X' },
    text: 'Any infantry-type battalion except a heavy weapons parachute infantry battalion.',
  },
  {
    order: 6,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-weapons-parachute-infantry', printedMark: 'dark X' },
    text: 'Heavy weapons parachute infantry battalion.',
  },
  {
    order: 7,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'artillery', printedMark: 'dot' },
    text: 'Any artillery unit whose counter possesses a one Stacking Point indicator.',
  },
  {
    order: 8,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'armored-reconnaissance', printedMark: 'slash' },
    text: 'Armored Reconnaissance battalion.',
  },
  {
    order: 9,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'heavy-anti-aircraft', printedMark: 'filled triangle' },
    text: 'Heavy Anti-aircraft unit.',
  },
  {
    order: 10,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'light-anti-aircraft', printedMark: 'outline triangle' },
    text: 'Light anti-aircraft unit.',
  },
  {
    order: 11,
    symbol: { quantity: 1, parenthesized: false, echelon: 'II', branch: 'engineer', printedMark: 'm' },
    text: 'Engineer battalion.',
  },
  {
    order: 12,
    symbol: { quantity: 0, parenthesized: false, echelon: 'I', branch: 'engineer', printedMark: 'm' },
    text: 'Engineer company.',
  },
] as const;

const expectedSourceNoteTexts = [
  'All 11 formation rows and all 12 legend entries transcribed from S6.6 PDF page 32, chart [19.33] German Formation Organization Chart (columns \'Unit Type\' and \'Composition\'), visually verified against the page image rendered at 300 DPI; duplicate printing S1 PDF page 175 cross-checked (11 formation rows and 12 legend entries agree in count and labels); rule context S1 PDF page 29 and S6.1 PDF page 29, cases 19.3/19.33. Neighboring charts and text on the same pages are out of scope for this transcription.',
  'Row 1 (5th Light Panzer Division): a stray 8x7 pixel ink dot at approximately (605, 271) between the 2nd and 3rd composition symbols was judged a scan artifact and is not transcribed.',
  'Row 1 component 1 prints a combined dot/oval-in-square glyph; classified under branch \'artillery\' (dot component) with printedMark \'dot/oval-square\' preserved as read.',
  'Ramcke Brigade components: the dark-X glyph was confirmed by ink-density comparison (component fill 0.480-0.529 vs legend dark-X 0.516 vs plain-X 0.478 on the same render).',
  '21st Panzer Division last component: visual reading is \'m\' (engineer); an alternate dot (artillery) reading was considered during verification. The visual reading is kept; both readings are recorded here.',
  '288 Son last component: visual reading is quantity \'0\' with an \'m\' glyph; an alternate reading favored a dot glyph. The visual reading is kept; both readings are recorded here.',
  '288 Son headquarters echelon: visual reading \'X\'; a programmatic bar count suggested \'III\'. Unresolved; recorded as \'X\' with both readings noted here.',
  '361 Af / 90 Le headquarters echelon: no echelon bars were detected programmatically; visual reading \'X\' recorded.',
  'Legend entries 4 (Anti-tank battalion) and 10 (Light anti-aircraft unit) both read as outline-triangle glyphs; printedMark is preserved on each entry. Consequently, non-filled triangle components in the formation rows match both legend entries; they are recorded with branch \'anti-tank\' (legend entry 4) and their printedMark (\'triangle\' or \'outline triangle\') preserved exactly as read.',
  'Legend entry 1 vs legend entry 7: the dot-in-square glyph of entry 1 differs from the plain dot of entry 7 and carries echelon III vs II; both preserved as printed.',
  'Legend entry 3 prints an additional inline anti-tank triangle symbol within its text line; preserved as alternativeSymbol on legend entry 3.',
  'Echelon is null where no echelon bars were visually detected above a symbol (row 1 component 6; 21st Panzer Division components 5-6; 15th Panzer Division component 4; 90th Leichte Afrika Division component 6; 164th Leichte Afrika Division component 5; 288 Son component 5; 361 Af / 90 Le component 3).',
  '15th Panzer Division prints without a trailing period; all other formation names print a trailing period. Row 3 component 1 oval glyph was read with some uncertainty; printedMark \'oval\' kept.',
  'Rows \'288 Son\' and \'361 Af / 90 Le\' print their identifying labels below the headquarters symbol; recorded as both the formation name and the headquarters label.',
  'Legend texts are transcribed verbatim as read, including the printed phrasing \'whose counters possess one Stacking Point indicators\' (entry 1) and \'whose counter possesses a one Stacking Point indicator\' (entry 7); no grammar was normalized.',
] as const;

test('chart 19.33 sources and rule context are exact', () => {
  assert.deepEqual(GERMAN_FORMATION_ORGANIZATION_SOURCES.chart, { sourceId: 'S6.6', pdfPage: 32, reference: 'chart 19.33 German Formation Organization Chart (Unit Type and Composition columns)' });
  assert.deepEqual(GERMAN_FORMATION_ORGANIZATION_SOURCES.duplicateChart, { sourceId: 'S1', pdfPage: 175, reference: 'chart 19.33 German Formation Organization Chart (duplicate printing)' });
  assert.deepEqual(GERMAN_FORMATION_ORGANIZATION_SOURCES.ruleContext, [
    { sourceId: 'S1', pdfPage: 29, reference: 'cases 19.3/19.33' },
    { sourceId: 'S6.1', pdfPage: 29, reference: 'cases 19.3/19.33' },
  ]);
});

test('chart 19.33 formation rows match the bounded transcription', () => {
  assert.deepEqual(GERMAN_FORMATION_ORGANIZATION_ROWS.map(row => ({
    formation: row.formation,
    note: row.note,
    headquarters: row.headquarters,
    components: row.components,
  })), expectedRows);
  for (const row of GERMAN_FORMATION_ORGANIZATION_ROWS) {
    assert.equal(row.source, GERMAN_FORMATION_ORGANIZATION_SOURCES.chart);
    assert.equal(row.duplicateSource, GERMAN_FORMATION_ORGANIZATION_SOURCES.duplicateChart);
  }
});

test('chart 19.33 row and component counts are complete', () => {
  assert.equal(findGermanFormationRows().length, 11);
  assert.deepEqual(
    GERMAN_FORMATION_ORGANIZATION_ROWS.map(row => row.components.length),
    [10, 10, 6, 8, 8, 2, 3, 5, 3, 5, 3],
  );
});

test('chart 19.33 legend entries and source notes are source-linked', () => {
  assert.deepEqual(GERMAN_FORMATION_ORGANIZATION_LEGEND.map(entry => ({
    order: entry.order,
    symbol: entry.symbol,
    text: entry.text,
    ...(entry.alternativeSymbol !== undefined ? { alternativeSymbol: entry.alternativeSymbol } : {}),
  })), expectedLegend);
  assert.equal(GERMAN_FORMATION_ORGANIZATION_LEGEND.length, 12);
  for (const entry of GERMAN_FORMATION_ORGANIZATION_LEGEND) {
    assert.equal(entry.source, GERMAN_FORMATION_ORGANIZATION_SOURCES.chart);
    assert.equal(entry.duplicateSource, GERMAN_FORMATION_ORGANIZATION_SOURCES.duplicateChart);
  }
  assert.deepEqual(GERMAN_FORMATION_ORGANIZATION_SOURCE_NOTES.map(entry => entry.text), expectedSourceNoteTexts);
  for (const entry of GERMAN_FORMATION_ORGANIZATION_SOURCE_NOTES) {
    assert.equal(entry.source, GERMAN_FORMATION_ORGANIZATION_SOURCES.chart);
  }
});

test('chart 19.33 lookup returns printed rows/legend entries and rejects unknown ones', () => {
  assert.equal(getGermanFormationRow('Ramcke Brigade.').headquarters.label, 'Ramcke');
  assert.equal(getGermanFormationRow('15th Infantry Brigade.').note, 'The brigade may never contain more than six battalions of infantry.');
  assert.throws(() => getGermanFormationRow('not a printed formation'), /Unknown German formation-organization row/);
  assert.equal(getGermanFormationLegendEntry(4).text, 'Anti-tank battalion.');
  assert.equal(getGermanFormationLegendEntry(12).symbol.quantity, 0);
  assert.throws(() => getGermanFormationLegendEntry(13), /Unknown German formation-organization legend entry/);
});

test('chart 19.33 data validation passes', () => {
  assert.deepEqual(validateGermanFormationOrganizationData(), []);
});
