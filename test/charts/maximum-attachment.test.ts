import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findMaximumAttachmentRows,
  getMaximumAttachmentRow,
  MAXIMUM_ATTACHMENT_DEFINITIONS,
  MAXIMUM_ATTACHMENT_MODIFICATIONS,
  MAXIMUM_ATTACHMENT_ROWS,
  MAXIMUM_ATTACHMENT_SOURCES,
  MAXIMUM_ATTACHMENT_SOURCE_NOTES,
} from '../../src/scenario/charts/maximum-attachment.js';

const expectedRows = [
  { side: 'allied', unitType: 'Armor Division (GT-1-67)', printedMaximum: '2 units. 1 Infantry; no Tank.' },
  { side: 'allied', unitType: 'Armor Division (GT 68+ )', printedMaximum: '3 units. 1 Infantry and/or 1 Tank.' },
  { side: 'allied', unitType: 'Infantry Division', printedMaximum: '2 units. 1 Infantry; no Tank.' },
  { side: 'allied', unitType: 'Tank Brigade (GT 1-67)', printedMaximum: '2 units. 1 Infantry; no Tank.' },
  { side: 'allied', unitType: 'Tank Brigade (GT 68+)', printedMaximum: '1 unit. No Tank.' },
  { side: 'allied', unitType: 'other Brigade', printedMaximum: '1 unit.' },
  { side: 'allied', unitType: 'any Battalion', printedMaximum: '1 Company.' },
  { side: 'allied', unitType: 'Matruh Garrison (GT 1-12)', printedMaximum: '6 units no tank, 1 gun class' },
  { side: 'allied', unitType: 'Selby Force (GT 13 +)', printedMaximum: '5 units no tank, no recce, 3 infantry' },
  { side: 'german', unitType: 'Armor Division', printedMaximum: '1 Brigade and 1 unit or 4 units. No Tank.' },
  { side: 'german', unitType: 'Infantry Division', printedMaximum: '1 Brigade or 3 units. No Tank.' },
  { side: 'german', unitType: 'Infantry or Armor Regiment', printedMaximum: '1 unit.' },
  { side: 'german', unitType: 'Battle Group', printedMaximum: '4 units.' },
  { side: 'german', unitType: 'Artillery Brigade HQ', printedMaximum: '1 Artillery unit.' },
  { side: 'german', unitType: 'any Battalion', printedMaximum: '1 Company.' },
  { side: 'italian', unitType: 'Armor Division/Tank Group', printedMaximum: '2 units.' },
  { side: 'italian', unitType: 'Infantry Division', printedMaximum: '2 units. 1 Infantry or 1 Tank.' },
  { side: 'italian', unitType: 'Brigade/Regiment', printedMaximum: '1 unit.' },
  { side: 'italian', unitType: 'Battle Group', printedMaximum: '3 units.' },
  { side: 'italian', unitType: 'any Battalion', printedMaximum: 'No units.' },
] as const;

const expectedDefinitions = [
  { term: 'Unit', definition: 'Refers to a counter which is at full strength, a Battalion—or Company-Equivalent.' },
  { term: 'Tank', definition: 'Specifically Bn-Eq units composed of tank TOE Strength Points.' },
  { term: 'Infantry', definition: 'All Infantry-type units with the exception of Machinegune and Heavy Weapons units (whether or not they are motorized).' },
] as const;

const expectedModifications = [
  { text: 'Any nation’s Division- and Brigade-equivalent units may attach two non-Shell company-Equivalent units at no cost to the maximum attachments. Note that three company-eq are equal to one Bn-eq unit and that the company-equivalents must comply with any restrictions as to the type of units which may be attached to that Division or Brigade.' },
] as const;

const expectedSourceNotes = [
  'All rows, definitions, and the modification note transcribed from S6.4 PDF page 6 (printed page 6), chart [19.5] Maximum Attachment Chart, left column; rule context S1 PDF 30 and S6.1 PDF 30, case 19.5. Chart [39.5] (right column) and [29.61] (bottom) on the same page are out of scope.',
  'The Infantry definition is printed with the spelling \'Machinegune\'; preserved as printed.',
  'The row labels \'Armor Division (GT-1-67)\', \'Armor Division (GT 68+ )\', and \'Selby Force (GT 13 +)\' preserve the printed GT punctuation and spacing.',
  'The Matruh Garrison and Selby Force maximum cells print no terminal period after the unit count (\'6 units\', \'5 units\'); preserved as printed.',
  'Line-break hyphenations in the definitions and modification note (\'Company-Equivalent\', \'com-ply\') joined per whitespace normalization; all other values verified against the page image.',
] as const;

test('chart 19.5 sources and rule context are exact', () => {
  assert.deepEqual(MAXIMUM_ATTACHMENT_SOURCES.chart, { sourceId: 'S6.4', pdfPage: 6, reference: 'chart 19.5 Maximum Attachment Chart' });
  assert.deepEqual(MAXIMUM_ATTACHMENT_SOURCES.ruleContext, [
    { sourceId: 'S1', pdfPage: 30, reference: 'case 19.5' },
    { sourceId: 'S6.1', pdfPage: 30, reference: 'case 19.5' },
  ]);
});

test('chart 19.5 rows match the bounded transcription', () => {
  assert.deepEqual(MAXIMUM_ATTACHMENT_ROWS.map(row => ({
    side: row.side,
    unitType: row.unitType,
    printedMaximum: row.printedMaximum,
  })), expectedRows);
  for (const row of MAXIMUM_ATTACHMENT_ROWS) {
    assert.equal(row.source, MAXIMUM_ATTACHMENT_SOURCES.chart);
  }
});

test('chart 19.5 side counts are complete', () => {
  assert.equal(findMaximumAttachmentRows('allied').length, 9);
  assert.equal(findMaximumAttachmentRows('german').length, 6);
  assert.equal(findMaximumAttachmentRows('italian').length, 5);
});

test('chart 19.5 definitions, modifications, and source notes are source-linked', () => {
  assert.deepEqual(MAXIMUM_ATTACHMENT_DEFINITIONS.map(entry => ({ term: entry.term, definition: entry.definition })), expectedDefinitions);
  assert.deepEqual(MAXIMUM_ATTACHMENT_MODIFICATIONS.map(entry => ({ text: entry.text })), expectedModifications);
  assert.deepEqual(MAXIMUM_ATTACHMENT_SOURCE_NOTES.map(entry => entry.text), expectedSourceNotes);
  for (const entry of [...MAXIMUM_ATTACHMENT_DEFINITIONS, ...MAXIMUM_ATTACHMENT_MODIFICATIONS, ...MAXIMUM_ATTACHMENT_SOURCE_NOTES]) {
    assert.equal(entry.source, MAXIMUM_ATTACHMENT_SOURCES.chart);
  }
});

test('chart 19.5 lookup returns printed rows and rejects unknown rows', () => {
  const first = expectedRows[0];
  assert.ok(first);
  assert.equal(getMaximumAttachmentRow(first.side, first.unitType).printedMaximum, first.printedMaximum);
  assert.throws(() => getMaximumAttachmentRow(first.side, 'not a printed row'), /Unknown maximum-attachment row/);
});
