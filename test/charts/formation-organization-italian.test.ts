import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ITALIAN_FORMATION_ORGANIZATION_SOURCES,
  ITALIAN_FORMATION_ORGANIZATION_SOURCE_NOTES,
  ITALIAN_FORMATION_ROWS,
  ITALIAN_FORMATION_LEGEND,
  ITALIAN_FORMATION_LEGEND_LEFT_COLUMN,
  ITALIAN_FORMATION_LEGEND_RIGHT_COLUMN,
  getItalianFormationRow,
  getItalianFormationRows,
  getItalianFormationSymbol,
  getItalianFormationLegend,
  getItalianFormationLegendEntry,
  getItalianFormationLegendLeftColumn,
  getItalianFormationLegendRightColumn,
  validateItalianFormationRowsData,
  validateItalianFormationLegendData,
} from '../../src/scenario/charts/formation-organization-italian.js';

test('italian chart 19.32: 12 formation rows present with per-row sources', () => {
  const rows = getItalianFormationRows();
  assert.equal(rows.length, 12);
  assert.deepEqual(
    rows.map((r) => r.rowId),
    [
      '19.32-row-01',
      '19.32-row-02',
      '19.32-row-03',
      '19.32-row-04',
      '19.32-row-05',
      '19.32-row-06',
      '19.32-row-07',
      '19.32-row-08',
      '19.32-row-09',
      '19.32-row-10',
      '19.32-row-11',
      '19.32-row-12',
    ],
  );
  assert.deepEqual(
    rows.map((r) => r.order),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  );
  for (const r of rows) {
    assert.equal(r.chart, '19.32');
    assert.equal(r.source.sourceId, 'S6.6');
    assert.equal(r.source.pdfPage, 31);
    assert.match(r.source.reference, /19\.32/);
    assert.match(r.source.reference, new RegExp(`row ${r.order} of 12`));
    assert.equal(r.duplicateSource.sourceId, 'S1');
    assert.equal(r.duplicateSource.pdfPage, 174);
    assert.match(r.duplicateSource.reference, /duplicate printing/);
  }
});

test('italian chart 19.32: unit projections for all rows', () => {
  assert.deepEqual(
    ITALIAN_FORMATION_ROWS.map((r) => [
      r.rowId,
      r.units.map((u) => [u.symbolId, u.glyph, u.echelonMark ?? null, u.printedQuantity]),
      r.unitLabel,
      r.composition.length,
    ]),
    [
      ['19.32-row-01', [['XX-armor-rectangle', 'armor-rectangle', 'XX', '(5)']], [], 5],
      ['19.32-row-02', [['XX-armor-rectangle', 'armor-rectangle', 'XX', '(5)']], ['(Game-Turn 1..26)'], 2],
      ['19.32-row-03', [['XX-crossed-rectangle', 'crossed-rectangle', 'XX', '(5)']], [], 8],
      ['19.32-row-04', [['XX-crossed-rectangle', 'crossed-rectangle', 'XX', '(5)']], [], 8],
      ['19.32-row-05', [
        ['XX-crossed-rectangle', 'crossed-rectangle', 'XX', '(5)'],
        ['XX-crossed-rectangle', 'crossed-rectangle', 'XX', '(5)'],
      ], ['Libyan'], 4],
      ['19.32-row-06', [['XX-armor-rectangle', 'armor-rectangle', 'XX', '(3)']], [], 5],
      ['19.32-row-07', [['XX-armor-rectangle', 'armor-rectangle', 'XX', '(2)']], [], 3],
      ['19.32-row-08', [['XX-barred-rectangle', 'barred-rectangle', 'XX', '(2)']], [], 4],
      ['19.32-row-09', [['XX-crossed-rectangle', 'crossed-rectangle', 'XX', '2']], [], 3],
      ['19.32-row-10', [['XX-slashed-rectangle', 'slashed-rectangle', 'XX', '(2)']], [], 3],
      ['19.32-row-11', [['XX-crossed-rectangle', 'crossed-rectangle', 'XX', '(2)']], ['Sahara'], 6],
      ['19.32-row-12', [['XX-car-rectangle', 'car-rectangle', 'XX', '(2)']], ['RECAM'], 4],
    ],
  );
});

test('italian chart 19.32: composition projections for all rows', () => {
  assert.deepEqual(
    ITALIAN_FORMATION_ROWS.map((r) =>
      r.composition.map((s) => [s.symbolId, s.glyph, s.printedQuantity, s.orBefore ?? false, s.label ?? null]),
    ),
    [
      // row 1
      [
        ['armor-rectangle', 'armor-rectangle', '(2)', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '(2)', false, null],
        ['barred-rectangle', 'barred-rectangle', '(1)', false, null],
        ['triangle-dot-rectangle', 'triangle-dot-rectangle', '1', false, null],
        ['dot-rectangle', 'dot-rectangle', '1', false, null],
      ],
      // row 2
      [
        ['armor-rectangle', 'armor-rectangle', '(3)', false, null],
        ['armor-rectangle', 'armor-rectangle', '(3)', false, null],
      ],
      // row 3
      [
        ['crossed-rectangle', 'crossed-rectangle', '(2)', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['barred-rectangle', 'barred-rectangle', '', false, null],
        ['triangle-dot-rectangle', 'triangle-dot-rectangle', '', false, null],
        ['dot-rectangle', 'dot-rectangle', '', false, null],
        ['triangle-dot-rectangle', 'triangle-dot-rectangle', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['rectangle-topbar-two-strokes', 'rectangle-topbar-two-strokes', '', false, null],
      ],
      // row 4
      [
        ['crossed-rectangle', 'crossed-rectangle', '(2)', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '(2)', false, null],
        ['triangle-dot-rectangle', 'triangle-dot-rectangle', '', false, null],
        ['dot-rectangle', 'dot-rectangle', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['rectangle-topbar-two-strokes', 'rectangle-topbar-two-strokes', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '1', false, 'Brs'],
        ['slashed-rectangle', 'slashed-rectangle', '', true, 'Brs.'],
      ],
      // row 5
      [
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['triangle-dot-rectangle', 'triangle-dot-rectangle', '0', false, null],
        ['dot-rectangle', 'dot-rectangle', '1', false, null],
      ],
      // row 6
      [
        ['armor-rectangle', 'armor-rectangle', '', false, null],
        ['armor-rectangle', 'armor-rectangle', '', false, null],
        ['armor-rectangle', 'armor-rectangle', '', false, null],
        ['armor-rectangle', 'armor-rectangle', '', false, null],
        ['armor-rectangle', 'armor-rectangle', '', false, null],
      ],
      // row 7
      [
        ['armor-rectangle', 'armor-rectangle', '', false, null],
        ['armor-rectangle', 'armor-rectangle', '', false, null],
        ['armor-rectangle', 'armor-rectangle', '', false, null],
      ],
      // row 8
      [
        ['crossed-rectangle', 'crossed-rectangle', '', false, 'Brs'],
        ['crossed-rectangle', 'crossed-rectangle', '', false, 'Brs'],
        ['crossed-rectangle', 'crossed-rectangle', '1', false, 'Brs'],
        ['crossed-rectangle', 'crossed-rectangle', '', true, 'Brs'],
      ],
      // row 9
      [
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
      ],
      // row 10
      [
        ['slashed-rectangle', 'slashed-rectangle', '1', false, null],
        ['slashed-rectangle', 'slashed-rectangle', '', false, null],
        ['slashed-rectangle', 'slashed-rectangle', '', false, null],
      ],
      // row 11
      [
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['dot-rectangle', 'dot-rectangle', '', false, null],
      ],
      // row 12
      [
        ['car-rectangle', 'car-rectangle', '', false, null],
        ['crossed-rectangle', 'crossed-rectangle', '', false, null],
        ['dot-rectangle', 'dot-rectangle', '', false, null],
        ['rectangle-topbar-two-strokes', 'rectangle-topbar-two-strokes', '', false, null],
      ],
    ],
  );
});

test('italian chart 19.32: printedText for all rows (verbatim, sic preserved)', () => {
  assert.deepEqual(
    Object.fromEntries(ITALIAN_FORMATION_ROWS.map((r) => [r.rowId, r.printedText])),
    {
      '19.32-row-01': 'Armored division.',
      '19.32-row-02': 'Tank Group. In CNA, specifically the Libyan Tank Command.',
      '19.32-row-03': 'Motorized infantry division.',
      '19.32-row-04': 'Semi-motorized infantry division.',
      '19.32-row-05':
        'Libyan infantry and parachute infantry divisions. Note that the Gruppo Malletti may assign a thrid regi-/ment.',
      '19.32-row-06':
        "Tank regiment. Historically, this consisted of four battalions of 'Light\" tanks and cne battalion of \"\"Medium' tanks.",
      '19.32-row-07': 'Tank regiment.',
      '19.32-row-08': 'Bersaglieri infantry regiment.',
      '19.32-row-09':
        'Infantry regiment. Any of the following: Infantry Regiment (2){@1} motorized infantry regiment (2){@2} parachute infantry regiment (2){@3} Note that the 54th Territonal and 4th of the 10th Army regiments 2{@4} are comprised ofa single counter,notfour.',
      '19.32-row-10': 'Cavalry regiment.',
      '19.32-row-11': 'Specifically the Saharan detachment, an infantry regi-/ment.',
      '19.32-row-12':
        'Specifically the Reggruppamento Esplorante del Corps Di Manovra. Note that this unit is not an armored regiment for the purposes of armored division assignment.',
    },
  );
});

test('italian chart 19.32: row 1 golden detail', () => {
  const r = getItalianFormationRow('19.32-row-01');
  assert.deepEqual(r.units, [
    {
      symbolId: 'XX-armor-rectangle',
      glyph: 'armor-rectangle',
      echelonMark: 'XX',
      printedQuantity: '(5)',
      quantity: { value: 5, parenthesized: true },
      marks: [],
    },
  ]);
  assert.deepEqual(
    r.composition.map((s) => [s.symbolId, s.printedQuantity, s.quantity]),
    [
      ['armor-rectangle', '(2)', { value: 2, parenthesized: true }],
      ['crossed-rectangle', '(2)', { value: 2, parenthesized: true }],
      ['barred-rectangle', '(1)', { value: 1, parenthesized: true }],
      ['triangle-dot-rectangle', '1', { value: 1, parenthesized: false }],
      ['dot-rectangle', '1', { value: 1, parenthesized: false }],
    ],
  );
  assert.equal(r.printedText, 'Armored division.');
});

test('italian chart 19.32: row 5 has two unit boxes labeled Libyan', () => {
  const r = getItalianFormationRow('19.32-row-05');
  assert.equal(r.units.length, 2);
  assert.ok(r.units.every((u) => u.symbolId === 'XX-crossed-rectangle' && u.printedQuantity === '(5)'));
  assert.deepEqual(r.unitLabel, ['Libyan']);
  assert.match(r.printedText, /thrid regi-\/ment/);
});

test('italian chart 19.32: row 9 inline symbols and placeholders', () => {
  const r = getItalianFormationRow('19.32-row-09');
  assert.deepEqual(
    r.inlineSymbols.map((s) => [s.symbolId, s.glyph, s.printedQuantity, s.quantity]),
    [
      ['infantry-regiment-inline', 'crossed-rectangle', '(2)', { value: 2, parenthesized: true }],
      ['motorized-infantry-regiment-inline', 'crossed-rectangle', '(2)', { value: 2, parenthesized: true }],
      ['parachute-infantry-regiment-inline', 'crossed-rectangle', '(2)', { value: 2, parenthesized: true }],
      ['territonal-regiments-inline', 'crossed-rectangle', '2', { value: 2, parenthesized: false }],
    ],
  );
  for (const n of [1, 2, 3, 4]) {
    assert.ok(r.printedText.includes(`{@${n}}`));
  }
  assert.match(r.printedText, /Territonal/);
  assert.match(r.printedText, /ofa single counter,notfour/);
});

test('italian chart 19.32: row 11 raw quantity token line recorded, needs-human', () => {
  const r = getItalianFormationRow('19.32-row-11');
  assert.ok(r.notes.some((n) => n.includes('1  1or  11   0 1')));
  assert.ok(r.notes.some((n) => n.includes('needs-human')));
  assert.ok(r.composition.every((s) => s.quantity === null && s.printedQuantity === ''));
});

test('italian chart 19.32: row 12 quantity ambiguity flagged needs-human', () => {
  const r = getItalianFormationRow('19.32-row-12');
  const c0 = r.composition[0];
  assert.ok(c0);
  assert.ok(c0.marks.some((m) => m.includes('"10"') && m.includes('needs-human')));
  assert.equal(c0.quantity, null);
  assert.deepEqual(r.unitLabel, ['RECAM']);
});

test('italian chart 19.32: legend columns present with per-entry sources', () => {
  const left = getItalianFormationLegendLeftColumn();
  const right = getItalianFormationLegendRightColumn();
  const legend = getItalianFormationLegend();
  assert.equal(left.length, 8);
  assert.equal(right.length, 9);
  assert.equal(legend.length, 17);
  assert.deepEqual(
    left.map((e) => e.entryId),
    [
      '19.32-left-01',
      '19.32-left-02',
      '19.32-left-03',
      '19.32-left-04',
      '19.32-left-05',
      '19.32-left-06',
      '19.32-left-07',
      '19.32-left-08',
    ],
  );
  assert.deepEqual(
    right.map((e) => e.entryId),
    [
      '19.32-right-01',
      '19.32-right-02',
      '19.32-right-03',
      '19.32-right-04',
      '19.32-right-05',
      '19.32-right-06',
      '19.32-right-07',
      '19.32-right-08',
      '19.32-right-09',
    ],
  );
  assert.deepEqual(
    left.map((e) => e.order),
    [1, 2, 3, 4, 5, 6, 7, 8],
  );
  assert.deepEqual(
    right.map((e) => e.order),
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  for (const e of legend) {
    assert.equal(e.chart, '19.32');
    assert.ok(e.column === 'left' || e.column === 'right');
    assert.equal(e.source.sourceId, 'S6.6');
    assert.equal(e.source.pdfPage, 31);
    assert.match(e.source.reference, /19\.32/);
    assert.match(e.source.reference, /legend column/);
    assert.equal(e.duplicateSource.sourceId, 'S1');
    assert.equal(e.duplicateSource.pdfPage, 174);
  }
  assert.ok(left.every((e) => e.column === 'left'));
  assert.ok(right.every((e) => e.column === 'right'));
});

test('italian chart 19.32: legend symbol projections for all 17 entries', () => {
  assert.deepEqual(
    ITALIAN_FORMATION_LEGEND.map((e) => [
      e.entryId,
      e.symbol.symbolId,
      e.symbol.glyph,
      e.symbol.printedQuantity,
      e.symbol.suffix ?? null,
    ]),
    [
      ['19.32-left-01', 'tank-battalion', 'armor-rectangle', '1', null],
      ['19.32-left-02', 'infantry-battalion', 'crossed-rectangle', '1', null],
      ['19.32-left-03', 'bersaglieri-motorized-infantry-battalion', 'crossed-rectangle', '', 'Brs'],
      ['19.32-left-04', 'bersaglieri-motorcycle-infantry-battalion', 'crossed-rectangle', '', 'Brs'],
      ['19.32-left-05', 'machinegun-infantry-battalion', 'crossed-rectangle', '0', null],
      ['19.32-left-06', 'motorized-machinegun-infantry-company', 'crossed-rectangle', '0', null],
      ['19.32-left-07', 'anti-tank-battalion', 'triangle-dot-rectangle', '0', null],
      ['19.32-left-08', 'anti-tank-company', 'triangle-dot-rectangle', '', null],
      ['19.32-right-01', 'anti-tank-unit', 'barred-rectangle', '', null],
      ['19.32-right-02', 'artillery-regiment', 'dot-rectangle', '', null],
      ['19.32-right-03', 'artillery-battalion', 'dot-rectangle', '', null],
      ['19.32-right-04', 'anti-aircraft-unit', 'barred-rectangle', '', null],
      ['19.32-right-05', 'cavalry-battalion', 'slashed-rectangle', '', null],
      ['19.32-right-06', 'armored-car-regiment', 'car-rectangle', '', null],
      ['19.32-right-07', 'armored-car-battalion', 'car-rectangle', '', null],
      ['19.32-right-08', 'bersaglieri-motorcycle-reconnaissance-company', 'slashed-rectangle', '', null],
      ['19.32-right-09', 'engineer-battalion', 'm-rectangle', '', null],
    ],
  );
});

test('italian chart 19.32: legend printedText for all 17 entries (verbatim, sic preserved)', () => {
  assert.deepEqual(
    Object.fromEntries(ITALIAN_FORMATION_LEGEND.map((e) => [e.entryId, e.printedText])),
    {
      '19.32-left-01': 'Tank battalion.',
      '19.32-left-02':
        "Infantry battalion. Any of the following: (Leg) infan-/try battalion 1{@1}, motorized infantry battalion 1{@2} [or] parachute infantry battalion 1{@3}. Note that an infantry regiment is normally comprised of infantry battalions of the same 'style'.",
      '19.32-left-03': 'Bersaglieri motorized infantry battalion.',
      '19.32-left-04': 'Bersaglieri motorcycle infantry battalion.',
      '19.32-left-05': 'Machinegun infantry battalion.',
      '19.32-left-06': 'Motorized machinegun infantry company.',
      '19.32-left-07':
        'Anti-tank battalion. Either an anti-tank battalion 1{@1}, or up to three anti-tank comapnies {@2}.',
      '19.32-left-08': 'Anti-tank company.',
      '19.32-right-01': 'Anti-tank unit. Either an anti-tank battalion or an anti-tank company.',
      '19.32-right-02':
        'Artillery regiment. Either an artillery regiment 1{@1}, up to three artillery battalions 1{@2}, or a parachute artillery regiment 1{@3}.',
      '19.32-right-03':
        'Artillery battalion. Armored divisions may assign SP artillery battalions 1{@1}.',
      '19.32-right-04': 'Anti-aircraft unit. Any anti-aircraft unit.',
      '19.32-right-05': 'Cavalry battalion. Either a cavalry battalion 1{@1} or a camel cavalry battalion 1{@2}.',
      '19.32-right-06': 'Armored car regiment.',
      '19.32-right-07': 'Armored car battalion.',
      '19.32-right-08': '(Bersaglieri) motoricyc recconnsaissance company.',
      '19.32-right-09': 'Engineer battalion.',
    },
  );
});

test('italian chart 19.32: legend inline symbol projections', () => {
  const byId = Object.fromEntries(ITALIAN_FORMATION_LEGEND.map((e) => [e.entryId, e]));
  const entry = (id: string) => {
    const e = byId[id];
    assert.ok(e);
    return e;
  };
  assert.deepEqual(
    entry('19.32-left-02').inlineSymbols.map((s) => [s.symbolId, s.glyph, s.printedQuantity]),
    [
      ['leg-infantry-battalion', 'crossed-rectangle', '1'],
      ['motorized-infantry-battalion', 'crossed-rectangle', '1'],
      ['parachute-infantry-battalion', 'crossed-rectangle', '1'],
    ],
  );
  assert.deepEqual(
    entry('19.32-left-07').inlineSymbols.map((s) => [s.symbolId, s.glyph, s.printedQuantity]),
    [
      ['anti-tank-battalion-inline', 'triangle-dot-rectangle', '1'],
      ['anti-tank-companies-inline', 'triangle-dot-rectangle', '0'],
    ],
  );
  assert.deepEqual(
    entry('19.32-right-02').inlineSymbols.map((s) => [s.symbolId, s.glyph, s.printedQuantity]),
    [
      ['artillery-regiment-inline', 'dot-rectangle', '1'],
      ['artillery-battalions-inline', 'dot-rectangle', '1'],
      ['parachute-artillery-regiment-inline', 'dot-rectangle', '1'],
    ],
  );
  assert.deepEqual(
    entry('19.32-right-03').inlineSymbols.map((s) => [s.symbolId, s.glyph, s.printedQuantity]),
    [['sp-artillery-battalions-inline', 'unread-rectangle', '1']],
  );
  assert.deepEqual(
    entry('19.32-right-05').inlineSymbols.map((s) => [s.symbolId, s.glyph, s.printedQuantity]),
    [
      ['cavalry-battalion-inline', 'slashed-rectangle', '1'],
      ['camel-cavalry-battalion-inline', 'slashed-rectangle', '1'],
    ],
  );
  // entries without inline glyphs
  for (const id of ['19.32-left-01', '19.32-left-03', '19.32-left-08', '19.32-right-09']) {
    assert.deepEqual(entry(id).inlineSymbols, []);
  }
});

test('italian chart 19.32: both validators pass', () => {
  assert.deepEqual(validateItalianFormationRowsData(), []);
  assert.deepEqual(validateItalianFormationLegendData(), []);
});

test('italian chart 19.32: getters resolve and throw TypeError on unknown ids', () => {
  assert.equal(getItalianFormationRow('19.32-row-12').order, 12);
  assert.throws(() => getItalianFormationRow('19.32-row-13'), {
    name: 'TypeError',
    message: /unknown or not yet transcribed chart 19\.32 formation row: 19\.32-row-13/,
  });
  assert.equal(getItalianFormationSymbol('XX-armor-rectangle').glyph, 'armor-rectangle');
  assert.equal(getItalianFormationSymbol('tank-battalion').printedQuantity, '1');
  assert.equal(getItalianFormationSymbol('sp-artillery-battalions-inline').glyph, 'unread-rectangle');
  assert.throws(() => getItalianFormationSymbol('no-such-symbol'), {
    name: 'TypeError',
    message: /unknown or not yet transcribed chart 19\.32 symbol: no-such-symbol/,
  });
  assert.equal(getItalianFormationLegendEntry('19.32-right-09').symbol.symbolId, 'engineer-battalion');
  assert.throws(() => getItalianFormationLegendEntry('19.32-left-09'), {
    name: 'TypeError',
    message: /unknown or not yet transcribed chart 19\.32 legend entry: 19\.32-left-09/,
  });
});

test('italian chart 19.32: sources are source-linked', () => {
  assert.deepEqual(ITALIAN_FORMATION_ORGANIZATION_SOURCES.chart, {
    sourceId: 'S6.6',
    pdfPage: 31,
    reference:
      'chart 19.32 Italian Formation Organization Chart, main-table formation rows (12 rows) and legend columns (17 entries), transcribed top to bottom',
  });
  assert.deepEqual(ITALIAN_FORMATION_ORGANIZATION_SOURCES.duplicate, {
    sourceId: 'S1',
    pdfPage: 174,
    reference:
      'chart 19.32 Italian Formation Organization Chart, duplicate printing on S1 PDF 174; visually verified identical to S6.6 PDF 31 (same rows, glyphs, quantities and typos)',
  });
  assert.deepEqual(ITALIAN_FORMATION_ORGANIZATION_SOURCES.ruleContext, {
    sourceId: 'S1',
    pdfPage: 29,
    reference: 'case 19.3 Formation Organization, chart 19.32 reference (rule context only; not transcribed)',
  });
  assert.deepEqual(ITALIAN_FORMATION_ORGANIZATION_SOURCES.ruleContextDuplicate, {
    sourceId: 'S6.1',
    pdfPage: 29,
    reference: 'case 19.32 rule text, duplicate printing (rule context only; not transcribed)',
  });
  assert.match(ITALIAN_FORMATION_ORGANIZATION_SOURCES.chart.reference, /19\.32/);
  assert.match(ITALIAN_FORMATION_ORGANIZATION_SOURCES.duplicate.reference, /19\.32/);
});

test('italian chart 19.32: source notes document scope, duplicate, needs-human items', () => {
  const notes = ITALIAN_FORMATION_ORGANIZATION_SOURCE_NOTES;
  assert.equal(notes.length, 9);
  for (const n of notes) {
    assert.ok(['S6.6', 'S1', 'S6.1'].includes(n.source.sourceId));
  }
  assert.ok(notes.some((n) => n.text.includes('chart 19.32 only')));
  assert.ok(notes.some((n) => n.text.includes('identically to S6.6 PDF 31')));
  assert.ok(notes.some((n) => n.text.includes('needs-human') && n.text.includes('barred-rectangle')));
  assert.ok(notes.some((n) => n.text.includes('needs-human') && n.text.includes('"10"')));
  assert.ok(notes.some((n) => n.text.includes('sic')));
  assert.ok(notes.some((n) => n.text.includes('Rule context only')));
  assert.ok(notes.some((n) => n.text.includes('unread-rectangle')));
});
