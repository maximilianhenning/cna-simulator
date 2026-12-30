import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GERMAN_FORMATION_ORGANIZATION_SOURCE_NOTES,
  GERMAN_FORMATION_ORGANIZATION_SOURCES,
  GERMAN_FORMATION_ROWS,
  getGermanFormationRow,
  getGermanFormationRows,
  getGermanFormationSymbol,
  validateGermanFormationRowsData,
} from '../../src/scenario/charts/formation-organization-german.js';

test('chart 19.33: all eleven formation rows present, in printed top-to-bottom order (S6.6 PDF 32, duplicate S1 PDF 175)', () => {
  const rows = getGermanFormationRows();
  assert.equal(rows.length, 11);
  assert.equal(GERMAN_FORMATION_ROWS.length, 11);
  assert.deepEqual(
    rows.map(r => r.rowId),
    [
      '19.33-row-01',
      '19.33-row-02',
      '19.33-row-03',
      '19.33-row-04',
      '19.33-row-05',
      '19.33-row-06',
      '19.33-row-07',
      '19.33-row-08',
      '19.33-row-09',
      '19.33-row-10',
      '19.33-row-11',
    ],
  );
  assert.deepEqual(
    rows.map(r => r.order),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  );
  for (const r of rows) {
    assert.equal(r.chart, '19.33');
    assert.equal(r.source.sourceId, 'S6.6');
    assert.equal(r.source.pdfPage, 32);
    assert.match(r.source.reference, /19\.33/);
    assert.match(r.source.reference, new RegExp(`row ${r.order} of 11`));
    assert.equal(r.duplicateSource.sourceId, 'S1');
    assert.equal(r.duplicateSource.pdfPage, 175);
    assert.match(r.duplicateSource.reference, /19\.33/);
  }
});

test('chart 19.33 row 1 — 5 Le (5th Light Panzer Division): unit XX armor-rectangle (5), ten composition symbols, tick with no quantity digit preserved as printed', () => {
  const r = getGermanFormationRow('19.33-row-01');
  assert.deepEqual(r.unit, {
    symbolId: 'XX-armor-rectangle',
    glyph: 'armor-rectangle',
    echelonMark: 'XX',
    printedQuantity: '(5)',
    quantity: { value: 5, parenthesized: true },
    marks: [],
  });
  assert.deepEqual(r.unitLabel, ['5 Le']);
  assert.equal(r.composition.length, 10);
  assert.deepEqual(
    r.composition.map(s => [s.symbolId, s.printedQuantity]),
    [
      ['III-armor-rectangle', '(2)'],
      ['II-crossed-rectangle', '1'],
      ['II-crossed-rectangle', ''],
      ['II-crossed-rectangle-arched-top', '1'],
      ['II-triangle-dot', '1'],
      ['dot', '1'],
      ['II-filled-triangle', '1'],
      ['II-triangle', '1'],
      ['II-slashed-rectangle', '1'],
      ['II-m-rectangle', '1'],
    ],
  );
  const tick = r.composition[2];
  assert.ok(tick);
  assert.equal(tick.quantity, null);
  assert.deepEqual(tick.marks, ["'"]);
  assert.equal(
    r.printedText,
    '5th Light Panzer Division (becomes the 21st Panzer Division.)',
  );
  assert.ok(r.notes.some(note => note.includes('tick mark')));
});

test('chart 19.33 row 2 — 21st Panzer Division: unit (5) XX armor, ten composition symbols', () => {
  const r = getGermanFormationRow('19.33-row-02');
  assert.deepEqual(r.unitLabel, ['21']);
  assert.equal(r.unit.symbolId, 'XX-armor-rectangle');
  assert.deepEqual(r.unit.quantity, { value: 5, parenthesized: true });
  assert.deepEqual(
    r.composition.map(s => [s.symbolId, s.printedQuantity]),
    [
      ['III-armor-rectangle', '(2)'],
      ['III-crossed-rectangle', '(2)'],
      ['II-crossed-rectangle-arched-top', '1'],
      ['II-triangle-dot', '1'],
      ['dot', '1'],
      ['dot', '1'],
      ['II-filled-triangle', '1'],
      ['II-triangle', '1'],
      ['II-slashed-rectangle', '1'],
      ['II-m-rectangle', '1'],
    ],
  );
  assert.equal(r.printedText, '21st Panzer Division.');
});

test('chart 19.33 row 3 — 15th Panzer Division: inline (3) X crossed symbol carries printed label "15"; no full stop as printed', () => {
  const r = getGermanFormationRow('19.33-row-03');
  assert.deepEqual(r.unitLabel, ['15']);
  assert.deepEqual(
    r.composition.map(s => [s.symbolId, s.printedQuantity, s.label ?? null]),
    [
      ['III-armor-rectangle', '(2)', null],
      ['X-crossed-rectangle', '(3)', '15'],
      ['II-crossed-rectangle-arched-top', '1', null],
      ['dot', '(2)', null],
      ['II-slashed-rectangle', '1', null],
      ['II-m-rectangle', '1', null],
    ],
  );
  assert.equal(r.printedText, '15th Panzer Division');
});

test('chart 19.33 row 4 — 90th Leichte Afrika Division: unit (5) XX crossed; dot mark below-left of second (2) preserved', () => {
  const r = getGermanFormationRow('19.33-row-04');
  assert.equal(r.unit.symbolId, 'XX-crossed-rectangle');
  assert.deepEqual(r.unitLabel, ['90 Le']);
  assert.equal(r.composition.length, 8);
  assert.deepEqual(
    r.composition.map(s => [s.symbolId, s.printedQuantity, [...s.marks]]),
    [
      ['III-crossed-rectangle', '(2)', []],
      ['III-crossed-rectangle', '(2)', ['·']],
      ['II-crossed-rectangle', '1', []],
      ['II-crossed-rectangle', '1', []],
      ['II-triangle-dot', '1', []],
      ['dot', '1', []],
      ['II-slashed-rectangle', '1', []],
      ['II-m-rectangle', '1', []],
    ],
  );
  assert.equal(r.printedText, '90th Leichte Afrika Division.');
});

test('chart 19.33 row 5 — 164th Leichte Afrika Division: unit (5) XX crossed, three (2) III crossed composition symbols', () => {
  const r = getGermanFormationRow('19.33-row-05');
  assert.equal(r.unit.symbolId, 'XX-crossed-rectangle');
  assert.deepEqual(r.unitLabel, ['164 Le']);
  assert.deepEqual(
    r.composition.map(s => [s.symbolId, s.printedQuantity]),
    [
      ['III-crossed-rectangle', '(2)'],
      ['III-crossed-rectangle', '(2)'],
      ['III-crossed-rectangle', '(2)'],
      ['II-triangle-dot', '1'],
      ['dot', '(2)'],
      ['II-triangle', '1'],
      ['II-slashed-rectangle', '1'],
      ['II-m-rectangle', '1'],
    ],
  );
  assert.equal(r.printedText, '164th Leichte Afrika Division.');
});

test('chart 19.33 row 6 — Armored Regiment: unit (2) II armor-rectangle, composition two 1 II armor-rectangles', () => {
  const r = getGermanFormationRow('19.33-row-06');
  assert.deepEqual(r.unit, {
    symbolId: 'II-armor-rectangle',
    glyph: 'armor-rectangle',
    echelonMark: 'II',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
    marks: [],
  });
  assert.deepEqual(r.unitLabel, []);
  assert.deepEqual(
    r.composition.map(s => [s.symbolId, s.printedQuantity, s.echelonMark]),
    [
      ['II-armor-rectangle', '1', 'II'],
      ['II-armor-rectangle', '1', 'II'],
    ],
  );
  assert.equal(r.printedText, 'Armored Regiment.');
});

test('chart 19.33 row 7 — 15th Infantry Brigade: unit (3) X crossed, three (2) III crossed, six-battalion rule text verbatim', () => {
  const r = getGermanFormationRow('19.33-row-07');
  assert.deepEqual(r.unitLabel, ['15']);
  assert.equal(r.unit.symbolId, 'X-crossed-rectangle');
  assert.deepEqual(r.unit.quantity, { value: 3, parenthesized: true });
  assert.deepEqual(
    r.composition.map(s => [s.symbolId, s.printedQuantity]),
    [
      ['III-crossed-rectangle', '(2)'],
      ['III-crossed-rectangle', '(2)'],
      ['III-crossed-rectangle', '(2)'],
    ],
  );
  assert.equal(
    r.printedText,
    '15th Infantry Brigade. The brigade may never contain more than six battalions of infantry.',
  );
});

test('chart 19.33 row 8 — Ramcke Brigade: unit (3) X crossed labeled "Ramcke", five 1 II crossed composition symbols', () => {
  const r = getGermanFormationRow('19.33-row-08');
  assert.deepEqual(r.unitLabel, ['Ramcke']);
  assert.deepEqual(
    r.composition.map(s => [s.symbolId, s.printedQuantity]),
    [
      ['II-crossed-rectangle', '1'],
      ['II-crossed-rectangle', '1'],
      ['II-crossed-rectangle', '1'],
      ['II-crossed-rectangle', '1'],
      ['II-crossed-rectangle', '1'],
    ],
  );
  assert.equal(r.printedText, 'Ramcke Brigade.');
});

test('chart 19.33 row 9 — Infantry Regiment: substitution sentence verbatim with quotes around \'normal\'', () => {
  const r = getGermanFormationRow('19.33-row-09');
  assert.equal(r.unit.symbolId, 'III-crossed-rectangle');
  assert.deepEqual(r.unit.quantity, { value: 2, parenthesized: true });
  assert.equal(r.composition.length, 3);
  assert.ok(r.composition.every(s => s.symbolId === 'II-crossed-rectangle' && s.printedQuantity === '1'));
  assert.equal(
    r.printedText,
    "Infantry Regiment. The 28th Sonderverband and 361st Afrika regiments may be freely substituted for any 'normal' infantry regiment. No Battle Group may be assigned to a division.",
  );
});

test('chart 19.33 row 10 — 288 Son: four 1 II crossed plus a 0-quantity m-rectangle as printed; no "=" text', () => {
  const r = getGermanFormationRow('19.33-row-10');
  assert.deepEqual(r.unitLabel, ['288 Son']);
  assert.deepEqual(
    r.composition.map(s => [s.symbolId, s.printedQuantity, s.quantity]),
    [
      ['II-crossed-rectangle', '1', { value: 1, parenthesized: false }],
      ['II-crossed-rectangle', '1', { value: 1, parenthesized: false }],
      ['II-crossed-rectangle', '1', { value: 1, parenthesized: false }],
      ['II-crossed-rectangle', '1', { value: 1, parenthesized: false }],
      ['II-m-rectangle', '0', { value: 0, parenthesized: false }],
    ],
  );
  assert.equal(r.printedText, '');
});

test('chart 19.33 row 11 — 361 Af / 90 Le: unit quantity prints "·2" (dot + 2) preserved as printed, flagged needs-human; no "=" text', () => {
  const r = getGermanFormationRow('19.33-row-11');
  assert.deepEqual(r.unit, {
    symbolId: 'III-crossed-rectangle',
    glyph: 'crossed-rectangle',
    echelonMark: 'III',
    printedQuantity: '·2',
    quantity: { value: 2, parenthesized: false },
    marks: ['·'],
  });
  assert.deepEqual(r.unitLabel, ['361 Af', '90 Le']);
  assert.deepEqual(
    r.composition.map(s => [s.symbolId, s.printedQuantity]),
    [
      ['II-crossed-rectangle', '1'],
      ['II-crossed-rectangle', '1'],
      ['II-crossed-rectangle', '1'],
      ['dot', '1'],
    ],
  );
  assert.equal(r.printedText, '');
  assert.ok(r.notes.some(note => note.includes('·2')));
});

test('chart 19.33: validator reports no issues across the eleven formation rows', () => {
  assert.deepEqual(validateGermanFormationRowsData(), []);
});

test('chart 19.33: getGermanFormationRow throws TypeError on unknown rowId', () => {
  assert.throws(() => getGermanFormationRow('19.33-row-99'), TypeError);
  assert.throws(() => getGermanFormationRow('19.33-row-99'), /19\.33-row-99/);
});

test('chart 19.33: getGermanFormationSymbol resolves unit and composition symbols, throws on unknown', () => {
  assert.equal(getGermanFormationSymbol('XX-armor-rectangle').echelonMark, 'XX');
  assert.equal(getGermanFormationSymbol('II-m-rectangle').glyph, 'm-rectangle');
  assert.equal(getGermanFormationSymbol('dot').glyph, 'dot');
  assert.throws(() => getGermanFormationSymbol('XX-slashed-rectangle'), TypeError);
});

test('chart 19.33: source registry carries chart (S6.6 PDF 32), verified duplicate (S1 PDF 175), and rule context (S1 PDF 29, S6.1 PDF 29)', () => {
  assert.deepEqual(GERMAN_FORMATION_ORGANIZATION_SOURCES.chart, {
    sourceId: 'S6.6',
    pdfPage: 32,
    reference: 'chart 19.33 German Formation Organization Chart, main-table formation rows (eleven rows, transcribed top to bottom)',
  });
  assert.equal(GERMAN_FORMATION_ORGANIZATION_SOURCES.duplicate.sourceId, 'S1');
  assert.equal(GERMAN_FORMATION_ORGANIZATION_SOURCES.duplicate.pdfPage, 175);
  assert.equal(GERMAN_FORMATION_ORGANIZATION_SOURCES.ruleContext.sourceId, 'S1');
  assert.equal(GERMAN_FORMATION_ORGANIZATION_SOURCES.ruleContext.pdfPage, 29);
  assert.equal(GERMAN_FORMATION_ORGANIZATION_SOURCES.ruleContextDuplicate.sourceId, 'S6.1');
  assert.equal(GERMAN_FORMATION_ORGANIZATION_SOURCES.ruleContextDuplicate.pdfPage, 29);
  assert.match(GERMAN_FORMATION_ORGANIZATION_SOURCES.ruleContext.reference, /19\.3/);
  assert.match(GERMAN_FORMATION_ORGANIZATION_SOURCES.ruleContextDuplicate.reference, /19\.33/);
});

test('chart 19.33: source notes record scope boundary, duplicate verification, glyph vocabulary, and the two needs-human printed quirks', () => {
  const notes = GERMAN_FORMATION_ORGANIZATION_SOURCE_NOTES;
  assert.equal(notes.length, 7);
  for (const note of notes) {
    assert.ok(note.text.length > 0);
    assert.ok(['S6.6', 'S1', 'S6.1'].includes(note.source.sourceId));
  }
  assert.ok(notes.some(n => n.text.includes('follow-up issue') && n.text.includes('eleven formation rows')));
  assert.ok(notes.some(n => n.text.includes('S6.6 PDF 32 and S1 PDF 175') && n.text.includes('identical')));
  assert.ok(notes.some(n => n.text.includes('needs-human') && n.text.includes('tick mark')));
  assert.ok(notes.some(n => n.text.includes('needs-human') && n.text.includes('·2')));
  assert.ok(notes.some(n => n.text.includes('S1 PDF 29') && n.text.includes('S6.1 PDF 29')));
});
