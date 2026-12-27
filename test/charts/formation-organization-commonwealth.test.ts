import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FORMATION_LEGEND_ENTRIES,
  FORMATION_LEGEND_SOURCE_NOTES,
  FORMATION_ORGANIZATION_COMMONWEALTH_SOURCES,
  getFormationLegendEntry,
} from '../../src/scenario/charts/formation-organization-commonwealth.js';

const expectedEntries = [
  {
    semanticId: 'armored-division',
    columnPosition: 1,
    printedQuantity: '(5)',
    glyph: { frame: 'rectangle', inner: 'hollow-capsule', echelonMark: 'XX' },
    suffix: null,
    printedText: '= Armored division, Organizatino Type, I, II, III, or IV, depending upon the time period.',
    inlineSymbols: [],
  },
  {
    semanticId: 'armored-brigade',
    columnPosition: 2,
    printedQuantity: '(2)',
    glyph: { frame: 'rectangle', inner: 'hollow-capsule', echelonMark: 'X' },
    suffix: null,
    printedText: '= Armored brigade, Organization Type I, II, or III depending upon the time period.',
    inlineSymbols: [],
  },
  {
    semanticId: 'tank-battalion',
    columnPosition: 3,
    printedQuantity: '1',
    glyph: { frame: 'rectangle', inner: 'hollow-capsule', echelonMark: 'II' },
    suffix: null,
    printedText: '= Tank battalion.',
    inlineSymbols: [],
  },
  {
    semanticId: 'infantry-division',
    columnPosition: 4,
    printedQuantity: '(5)',
    glyph: { frame: 'rectangle', inner: 'hollow-capsule', echelonMark: 'XX' },
    suffix: null,
    printedText: '= Infantry division.',
    inlineSymbols: [],
  },
  {
    semanticId: 'support-group',
    columnPosition: 5,
    printedQuantity: '(2)',
    glyph: { frame: 'rectangle', inner: 'crossed-box-with-two-midline-dots', echelonMark: 'X' },
    suffix: null,
    printedText: '= Support Group, Organization Type I, II, or III depending upon the time period. Technically, the formation’s name was changed to Motor Brigade Group after Game-Turn 70. However, the counter symbol has been retained so as to avoid confusion with the “other” Commonwealth Motor Brigade Group, which was simply a motorized infantry brigade.',
    inlineSymbols: [],
  },
  {
    semanticId: 'infantry-brigade-battle-group',
    columnPosition: 6,
    printedQuantity: '(3)',
    glyph: { frame: 'rectangle', inner: 'crossed-box', echelonMark: 'X' },
    suffix: null,
    printedText: '= Infantry brigade (effectively a battle group): the 18th Australian, 1st Free French, and Polish brigades.',
    inlineSymbols: [],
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
  },
  {
    semanticId: 'allied-infantry-brigade',
    columnPosition: 8,
    printedQuantity: '(2)',
    glyph: { frame: 'rectangle', inner: 'crossed-box', echelonMark: 'X' },
    suffix: 'A',
    printedText: '= Allied infantry brigade: 2nd Free French or 1st Greek brigades.',
    inlineSymbols: [],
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
  },
] as const;

test('chart 19.31 sources and rule context are exact', () => {
  assert.deepEqual(FORMATION_ORGANIZATION_COMMONWEALTH_SOURCES.chart, {
    sourceId: 'S6.5',
    pdfPage: 24,
    reference: 'chart 19.31 Commonwealth Formation Organization Chart, left legend column',
  });
  assert.deepEqual(FORMATION_ORGANIZATION_COMMONWEALTH_SOURCES.ruleContext, [
    { sourceId: 'S1', pdfPage: 29, reference: 'cases 19.3/19.31' },
    { sourceId: 'S6.1', pdfPage: 29, reference: 'cases 19.3/19.31' },
  ]);
});

test('chart 19.31 left-column entries match the bounded transcription', () => {
  assert.deepEqual(
    FORMATION_LEGEND_ENTRIES.map(entry => ({
      semanticId: entry.semanticId,
      columnPosition: entry.columnPosition,
      printedQuantity: entry.printedQuantity,
      glyph: entry.glyph,
      suffix: entry.suffix,
      printedText: entry.printedText,
      inlineSymbols: entry.inlineSymbols,
    })),
    expectedEntries,
  );
  for (const entry of FORMATION_LEGEND_ENTRIES) {
    assert.equal(entry.source, FORMATION_ORGANIZATION_COMMONWEALTH_SOURCES.chart);
  }
});

test('chart 19.31 bounded scope is complete: nine left-column entries plus the schema', () => {
  assert.equal(FORMATION_LEGEND_ENTRIES.length, 9);
  assert.deepEqual(
    FORMATION_LEGEND_ENTRIES.map(entry => entry.semanticId),
    [
      'armored-division',
      'armored-brigade',
      'tank-battalion',
      'infantry-division',
      'support-group',
      'infantry-brigade-battle-group',
      'indian-motor-brigade-group',
      'allied-infantry-brigade',
      'infantry-battalion',
    ],
  );
});

test('chart 19.31 column positions are contiguous from 1 (boundary)', () => {
  assert.deepEqual(
    FORMATION_LEGEND_ENTRIES.map(entry => entry.columnPosition),
    expectedEntries.map((_, index) => index + 1),
  );
});

test('chart 19.31 source notes are source-linked', () => {
  assert.ok(FORMATION_LEGEND_SOURCE_NOTES.length > 0);
  for (const note of FORMATION_LEGEND_SOURCE_NOTES) {
    assert.equal(note.source, FORMATION_ORGANIZATION_COMMONWEALTH_SOURCES.chart);
  }
});

test('chart 19.31 inline-symbol ordering matches the printed text tokens (boundary)', () => {
  for (const entry of FORMATION_LEGEND_ENTRIES) {
    assert.deepEqual(
      entry.inlineSymbols.map(symbol => symbol.order),
      entry.inlineSymbols.map((_, index) => index + 1),
    );
    let searchFrom = 0;
    for (const symbol of entry.inlineSymbols) {
      const token = `[inline-${symbol.order}]`;
      const at = entry.printedText.indexOf(token, searchFrom);
      assert.ok(at >= searchFrom, `${entry.semanticId} prints ${token} in order`);
      searchFrom = at + token.length;
    }
  }
});

test('chart 19.31 semantic identity stays separate from glyph shape', () => {
  const armored = getFormationLegendEntry('armored-division');
  const infantry = getFormationLegendEntry('infantry-division');
  assert.notEqual(armored.semanticId, infantry.semanticId);
  assert.deepEqual(armored.glyph, infantry.glyph);
});

test('chart 19.31 lookup returns printed entries and rejects unknown ids', () => {
  assert.equal(getFormationLegendEntry('armored-division').printedQuantity, '(5)');
  assert.equal(getFormationLegendEntry('armored-brigade').printedQuantity, '(2)');
  assert.throws(() => getFormationLegendEntry('not a printed entry'), /Unknown formation legend entry/);
});
