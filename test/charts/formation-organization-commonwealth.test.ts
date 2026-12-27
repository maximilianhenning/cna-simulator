import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FORMATION_LEGEND_ENTRIES,
  FORMATION_LEGEND_SOURCE_NOTES,
  FORMATION_ORGANIZATION_COMMONWEALTH_SOURCES,
  getFormationLegendEntry,
} from '../../src/scenario/charts/formation-organization-commonwealth.js';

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

test('chart 19.31 left-01 armored-division entry matches the bounded transcription', () => {
  assert.equal(FORMATION_LEGEND_ENTRIES.length, 1);
  const entry = FORMATION_LEGEND_ENTRIES[0];
  assert.ok(entry);
  assert.deepEqual(
    {
      semanticId: entry.semanticId,
      columnPosition: entry.columnPosition,
      printedQuantity: entry.printedQuantity,
      glyph: entry.glyph,
      suffix: entry.suffix,
      printedText: entry.printedText,
      inlineSymbols: entry.inlineSymbols,
    },
    {
      semanticId: 'armored-division',
      columnPosition: 1,
      printedQuantity: '(5)',
      glyph: { frame: 'rectangle', inner: 'hollow-capsule', echelonMark: 'XX' },
      suffix: null,
      printedText: '= Armored division, Organizatino Type, I, II, III, or IV, depending upon the time period.',
      inlineSymbols: [],
    },
  );
  assert.equal(entry.source, FORMATION_ORGANIZATION_COMMONWEALTH_SOURCES.chart);
});

test('chart 19.31 source notes are source-linked', () => {
  assert.ok(FORMATION_LEGEND_SOURCE_NOTES.length > 0);
  for (const note of FORMATION_LEGEND_SOURCE_NOTES) {
    assert.equal(note.source, FORMATION_ORGANIZATION_COMMONWEALTH_SOURCES.chart);
  }
});

test('chart 19.31 lookup returns the printed entry and rejects unknown ids', () => {
  assert.equal(getFormationLegendEntry('armored-division').printedQuantity, '(5)');
  assert.throws(() => getFormationLegendEntry('not a printed entry'), /Unknown formation legend entry/);
});
