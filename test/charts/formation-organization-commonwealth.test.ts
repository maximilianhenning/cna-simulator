import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COMMONWEALTH_FORMATION_LEGEND,
  COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN,
  COMMONWEALTH_FORMATION_LEGEND_RIGHT_COLUMN,
  COMMONWEALTH_FORMATION_MAIN_TABLE_ROWS,
  COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES,
  COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES,
  getCommonwealthFormationCompositionSymbol,
  getCommonwealthFormationLegend,
  getCommonwealthFormationLegendEntry,
  getCommonwealthFormationLegendLeftColumn,
  getCommonwealthFormationLegendRightColumn,
  getCommonwealthFormationMainTableRow,
  getCommonwealthFormationMainTableRows,
  validateCommonwealthFormationLegendData,
  validateCommonwealthFormationMainTableData,
} from '../../src/scenario/charts/formation-organization-commonwealth.js';

test('chart 19.31 left legend column: all nine entries present, in printed top-to-bottom order (S6.5 PDF 24)', () => {
  const entries = getCommonwealthFormationLegendLeftColumn();
  assert.equal(entries.length, 9);
  assert.equal(COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN.length, 9);
  assert.deepEqual(
    entries.map(e => e.entryId),
    [
      '19.31-left-01',
      '19.31-left-02',
      '19.31-left-03',
      '19.31-left-04',
      '19.31-left-05',
      '19.31-left-06',
      '19.31-left-07',
      '19.31-left-08',
      '19.31-left-09',
    ],
  );
  assert.deepEqual(
    entries.map(e => e.order),
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  for (const e of entries) {
    assert.equal(e.chart, '19.31');
    assert.equal(e.column, 'left');
    assert.equal(e.source.sourceId, 'S6.5');
    assert.equal(e.source.pdfPage, 24);
    assert.match(e.source.reference, /19\.31/);
    assert.match(e.source.reference, new RegExp(`entry ${e.order} of 9`));
  }
});

test('chart 19.31 left legend column: entry 1 armored division — glyph, echelon mark, quantity, printed text (sic preserved)', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-left-01');
  assert.deepEqual(e.symbol, {
    symbolId: 'armored-division',
    glyph: 'armor-rectangle',
    echelonMark: 'XX',
    printedQuantity: '(5)',
    quantity: { value: 5, parenthesized: true },
  });
  assert.deepEqual(e.inlineSymbols, []);
  assert.equal(
    e.printedText,
    'Armored division, Organizatino Type, I, II, III, or IV, depending upon the time period.',
  );
  assert.ok(e.notes.some(note => note.includes('Organizatino')));
  assert.ok(e.notes.some(note => note.includes('depen-/ding')));
});

test('chart 19.31 left legend column: entry 2 armored brigade', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-left-02');
  assert.deepEqual(e.symbol, {
    symbolId: 'armored-brigade',
    glyph: 'armor-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
  });
  assert.deepEqual(e.inlineSymbols, []);
  assert.equal(
    e.printedText,
    'Armored brigade, Organization Type I, II, or III depending upon the time period.',
  );
});

test('chart 19.31 left legend column: entry 3 tank battalion — unparenthesized quantity 1', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-left-03');
  assert.deepEqual(e.symbol, {
    symbolId: 'tank-battalion',
    glyph: 'armor-rectangle',
    echelonMark: 'II',
    printedQuantity: '1',
    quantity: { value: 1, parenthesized: false },
  });
  assert.deepEqual(e.inlineSymbols, []);
  assert.equal(e.printedText, 'Tank battalion.');
});

test('chart 19.31 left legend column: entry 4 infantry division — same glyph as entry 1, distinct symbolId (never merged)', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-left-04');
  assert.deepEqual(e.symbol, {
    symbolId: 'infantry-division',
    glyph: 'armor-rectangle',
    echelonMark: 'XX',
    printedQuantity: '(5)',
    quantity: { value: 5, parenthesized: true },
  });
  assert.deepEqual(e.inlineSymbols, []);
  assert.equal(e.printedText, 'Infantry division.');
  const armored = getCommonwealthFormationLegendEntry('19.31-left-01');
  assert.equal(e.symbol.glyph, armored.symbol.glyph);
  assert.notEqual(e.symbol.symbolId, armored.symbol.symbolId);
  assert.equal(getCommonwealthFormationCompositionSymbol('infantry-division').symbolId, 'infantry-division');
  assert.equal(getCommonwealthFormationCompositionSymbol('armored-division').symbolId, 'armored-division');
});

test('chart 19.31 left legend column: entry 5 Support Group — only filled crossed-rectangle glyph in the left column', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-left-05');
  assert.deepEqual(e.symbol, {
    symbolId: 'support-group',
    glyph: 'crossed-rectangle-filled',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
  });
  assert.deepEqual(e.inlineSymbols, []);
  assert.equal(
    e.printedText,
    'Support Group, Organization Type I, II, or III depending upon the time period. Technically, the formation\'s name was changed to Motor Brigade Group after Game-Turn 70. However, the counter symbol has been retained so as to avoid confusion with the “other” Commonwealth Motor Brigade Group, which was simply a motorized infantry brigade.',
  );
  assert.ok(e.printedText.includes('“other”'));
  assert.ok(e.notes.some(note => note.includes('filled') || note.includes('hatched')));
  const filledGlyphs = getCommonwealthFormationLegendLeftColumn().filter(
    candidate => candidate.symbol.glyph === 'crossed-rectangle-filled',
  );
  assert.deepEqual(filledGlyphs.map(f => f.entryId), ['19.31-left-05']);
});

test('chart 19.31 left legend column: entry 6 infantry brigade (battle group) — quantity (3)', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-left-06');
  assert.deepEqual(e.symbol, {
    symbolId: 'infantry-brigade-battle-group',
    glyph: 'crossed-rectangle',
    echelonMark: 'X',
    printedQuantity: '(3)',
    quantity: { value: 3, parenthesized: true },
  });
  assert.deepEqual(e.inlineSymbols, []);
  assert.equal(
    e.printedText,
    'Infantry brigade (effectively a battle group): the 18th Australian, 1st Free French, and Polish brigades.',
  );
});

test('chart 19.31 left legend column: entry 7 infantry brigade with one inline symbol in printed order', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-left-07');
  assert.deepEqual(e.symbol, {
    symbolId: 'infantry-brigade-indian-motor',
    glyph: 'crossed-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
  });
  assert.equal(e.inlineSymbols.length, 1);
  const inline = e.inlineSymbols.map(s => s)[0];
  assert.ok(inline);
  assert.deepEqual(inline, {
    symbolId: 'indian-motor-brigade-group',
    glyph: 'crossed-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
  });
  assert.equal(
    e.printedText,
    'Infantry brigade (also{@1} the 3rd Indian Motor Brigade Group or 161st Indian Motor Brigade Group).',
  );
  assert.equal(getCommonwealthFormationCompositionSymbol('indian-motor-brigade-group').glyph, 'crossed-rectangle');
});

test('chart 19.31 left legend column: entry 8 Allied infantry brigade — suffix A between glyph and = sign', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-left-08');
  assert.deepEqual(e.symbol, {
    symbolId: 'allied-infantry-brigade',
    glyph: 'crossed-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
    suffix: 'A',
  });
  assert.deepEqual(e.inlineSymbols, []);
  assert.equal(e.printedText, 'Allied infantry brigade: 2nd Free French or 1st Greek brigades.');
  assert.ok(e.notes.some(note => note.includes('suffix "A"')));
});

test('chart 19.31 left legend column: entry 9 infantry battalion with three inline symbols in printed order', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-left-09');
  assert.deepEqual(e.symbol, {
    symbolId: 'infantry-battalion',
    glyph: 'crossed-rectangle',
    echelonMark: 'II',
    printedQuantity: '1',
    quantity: { value: 1, parenthesized: false },
  });
  assert.deepEqual(
    e.inlineSymbols.map(s => s.symbolId),
    ['motorized-infantry-battalion', 'marine-infantry-battalion', 'commando-infantry-battalion'],
  );
  assert.deepEqual(
    e.inlineSymbols.map(s => [s.glyph, s.echelonMark, s.printedQuantity]),
    [
      ['crossed-rectangle', 'II', '1'],
      ['crossed-rectangle', 'I', '1'],
      ['crossed-rectangle', 'II', '1'],
    ],
  );
  assert.equal(
    e.printedText,
    'Infantry battalion (also {@1} motorized infantry battalion, or {@2}:Marine infantry battalion, or {@3} Commando infantry battalion.',
  );
  assert.ok(e.printedText.includes('{@2}:Marine'));
  const marine = getCommonwealthFormationCompositionSymbol('marine-infantry-battalion');
  assert.equal(marine.echelonMark, 'I');
  assert.ok(e.notes.some(note => note.includes('single vertical bar')));
  assert.equal(getCommonwealthFormationCompositionSymbol('motorized-infantry-battalion').echelonMark, 'II');
  assert.equal(getCommonwealthFormationCompositionSymbol('commando-infantry-battalion').echelonMark, 'II');
});

test('chart 19.31 left legend column: semantic symbolIds are unique across primary and inline symbols', () => {
  const all = getCommonwealthFormationLegendLeftColumn().flatMap(e => [e.symbol, ...e.inlineSymbols]);
  const ids = all.map(s => s.symbolId);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 13);
});

test('chart 19.31 left legend column: getters throw TypeError for unknown or not-yet-transcribed ids', () => {
  assert.throws(() => getCommonwealthFormationLegendEntry('19.31-left-10'), TypeError);
  assert.throws(() => getCommonwealthFormationLegendEntry('19.31-right-10'), TypeError);
  assert.throws(() => getCommonwealthFormationCompositionSymbol('not-a-symbol'), TypeError);
});

test('chart 19.31 left legend column: data validator reports no issues', () => {
  assert.deepEqual(validateCommonwealthFormationLegendData(), []);
});

test('chart 19.31: sources and rule context recorded (S6.5 PDF 24 chart; S1 PDF 29 and S6.1 PDF 29 case 19.3/19.31)', () => {
  assert.equal(COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.chart.sourceId, 'S6.5');
  assert.equal(COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.chart.pdfPage, 24);
  assert.match(COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.chart.reference, /19\.31/);
  assert.equal(COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.ruleContext.sourceId, 'S1');
  assert.equal(COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.ruleContext.pdfPage, 29);
  assert.equal(COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.ruleContextDuplicate.sourceId, 'S6.1');
  assert.equal(COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.ruleContextDuplicate.pdfPage, 29);
});

test('chart 19.31: source notes record scope, glyph/semantic separation, transcription conventions, and duplicate-check handoff', () => {
  const texts = COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES.map(n => n.text);
  assert.ok(texts.some(t => t.includes('LEFT column') && t.includes('right-column') && t.includes('duplicate')));
  assert.ok(texts.some(t => t.includes('armor-rectangle') && t.includes('never merged')));
  assert.ok(texts.some(t => t.includes('Organizatino') && t.includes('“other”')));
  assert.ok(texts.some(t => t.includes('S1 PDF 29') && t.includes('S6.1 PDF 29')));
  for (const note of COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES) {
    assert.ok(note.source.sourceId.length > 0);
    assert.ok(note.source.pdfPage > 0);
  }
});

test('chart 19.31 right legend column: all nine entries present, in printed top-to-bottom order (S6.5 PDF 24, issue #76)', () => {
  const entries = getCommonwealthFormationLegendRightColumn();
  assert.equal(entries.length, 9);
  assert.equal(COMMONWEALTH_FORMATION_LEGEND_RIGHT_COLUMN.length, 9);
  assert.deepEqual(
    entries.map(e => e.entryId),
    [
      '19.31-right-01',
      '19.31-right-02',
      '19.31-right-03',
      '19.31-right-04',
      '19.31-right-05',
      '19.31-right-06',
      '19.31-right-07',
      '19.31-right-08',
      '19.31-right-09',
    ],
  );
  assert.deepEqual(
    entries.map(e => e.order),
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  for (const e of entries) {
    assert.equal(e.chart, '19.31');
    assert.equal(e.column, 'right');
    assert.equal(e.source.sourceId, 'S6.5');
    assert.equal(e.source.pdfPage, 24);
    assert.match(e.source.reference, /19\.31/);
    assert.match(e.source.reference, /right legend column/);
    assert.match(e.source.reference, new RegExp(`entry ${e.order} of 9`));
  }
});

test('chart 19.31 right legend column: entry 1 artillery unit — dot-rectangle lead without echelon mark, three inline symbols', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-right-01');
  assert.deepEqual(e.symbol, {
    symbolId: 'artillery-unit',
    glyph: 'dot-rectangle',
    printedQuantity: '1',
    quantity: { value: 1, parenthesized: false },
  });
  assert.equal(e.symbol.echelonMark, undefined);
  assert.deepEqual(
    e.inlineSymbols.map(s => [s.symbolId, s.glyph, s.echelonMark, s.printedQuantity]),
    [
      ['artillery-regiment', 'dot-rectangle', 'III', '1'],
      ['artillery-battalion', 'dot-rectangle', 'II', '1'],
      ['self-propelled-artillery-regiment', 'oval-dot-rectangle', 'III', '1'],
    ],
  );
  assert.equal(
    e.printedText,
    'Artillery unit: Any of the following: Artillery regiment {@1}, artillery battalion {@2} or self-propelled artillery regiment {@3}.',
  );
  assert.equal(getCommonwealthFormationCompositionSymbol('self-propelled-artillery-regiment').glyph, 'oval-dot-rectangle');
  assert.equal(getCommonwealthFormationCompositionSymbol('artillery-regiment').echelonMark, 'III');
  assert.equal(getCommonwealthFormationCompositionSymbol('artillery-battalion').echelonMark, 'II');
});

test('chart 19.31 right legend column: entry 2 anti-tank regiment — inline {@1} repeats the lead print exactly', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-right-02');
  assert.deepEqual(e.symbol, {
    symbolId: 'anti-tank-regiment',
    glyph: 'triangle-dot-rectangle',
    echelonMark: 'III',
    printedQuantity: '1',
    quantity: { value: 1, parenthesized: false },
  });
  assert.deepEqual(
    e.inlineSymbols.map(s => [s.symbolId, s.glyph, s.echelonMark, s.printedQuantity]),
    [
      ['anti-tank-regiment-inline', 'triangle-dot-rectangle', 'III', '1'],
      ['anti-tank-anti-aircraft-regiment', 'triangle-dot-rectangle', 'III', '1'],
      ['tank-destroyer', 'arch-rectangle', 'II', '1'],
    ],
  );
  assert.equal(
    e.printedText,
    'Anti-tank regiment. Any of the following: Anti-tank regiment {@1}, anti-tank/anti-aircraft regiment {@2}, or tank destroyer {@3}.',
  );
  const inline = getCommonwealthFormationCompositionSymbol('anti-tank-regiment-inline');
  assert.deepEqual(
    { glyph: inline.glyph, echelonMark: inline.echelonMark, printedQuantity: inline.printedQuantity },
    { glyph: e.symbol.glyph, echelonMark: e.symbol.echelonMark, printedQuantity: e.symbol.printedQuantity },
  );
  assert.notEqual(inline.symbolId, e.symbol.symbolId);
  assert.equal(getCommonwealthFormationCompositionSymbol('tank-destroyer').glyph, 'arch-rectangle');
});

test('chart 19.31 right legend column: entry 3 anti-tank unit — lead without quantity/mark, sic grammar, inline quantity 0', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-right-03');
  assert.deepEqual(e.symbol, {
    symbolId: 'anti-tank-unit',
    glyph: 'triangle-dot-rectangle',
  });
  assert.equal(e.symbol.echelonMark, undefined);
  assert.equal(e.symbol.printedQuantity, undefined);
  assert.equal(e.symbol.quantity, undefined);
  assert.deepEqual(e.inlineSymbols, [
    {
      symbolId: 'anti-tank-company',
      glyph: 'triangle-dot-rectangle',
      echelonMark: 'III',
      printedQuantity: '0',
      quantity: { value: 0, parenthesized: false },
    },
  ]);
  assert.equal(e.printedText, 'Anti-tank unit. Any of the immediately preceding or an anti-tank company {@1}.');
  assert.ok(e.notes.some(note => note.includes('sic')));
  assert.equal(getCommonwealthFormationCompositionSymbol('anti-tank-company').printedQuantity, '0');
});

test('chart 19.31 right legend column: entry 4 light anti-aircraft unit — plain triangle (no dot) glyph', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-right-04');
  assert.deepEqual(e.symbol, {
    symbolId: 'light-anti-aircraft-unit',
    glyph: 'triangle-rectangle',
  });
  assert.deepEqual(
    e.inlineSymbols.map(s => [s.symbolId, s.glyph, s.echelonMark, s.printedQuantity]),
    [
      ['light-anti-aircraft-regiment', 'triangle-rectangle', 'III', '1'],
      ['light-anti-aircraft-battalion', 'triangle-rectangle', 'II', '1'],
    ],
  );
  assert.equal(
    e.printedText,
    'Light anti-aircraft unit. Either a light anti-aircraft regiment {@1}, or a light anti-aircraft battalion {@2}.',
  );
  assert.notEqual(e.symbol.glyph, getCommonwealthFormationLegendEntry('19.31-right-03').symbol.glyph);
  assert.ok(e.notes.some(note => note.includes('NO dot')));
});

test('chart 19.31 right legend column: entry 5 machinegun infantry battalion — white-interior crossed-rectangle, not filled', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-right-05');
  assert.deepEqual(e.symbol, {
    symbolId: 'machinegun-infantry-battalion',
    glyph: 'crossed-rectangle',
    echelonMark: 'II',
    printedQuantity: '1',
    quantity: { value: 1, parenthesized: false },
  });
  assert.deepEqual(e.inlineSymbols, []);
  assert.equal(e.printedText, 'Machinegun infantry battalion.');
  assert.ok(e.notes.some(note => note.includes('NOT the filled')));
});

test('chart 19.31 right legend column: entry 6 armored car unit — car-rectangle lead without echelon mark', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-right-06');
  assert.deepEqual(e.symbol, {
    symbolId: 'armored-car-unit',
    glyph: 'car-rectangle',
    printedQuantity: '1',
    quantity: { value: 1, parenthesized: false },
  });
  assert.equal(e.symbol.echelonMark, undefined);
  assert.deepEqual(
    e.inlineSymbols.map(s => [s.symbolId, s.glyph, s.echelonMark, s.printedQuantity]),
    [
      ['armored-car-regiment', 'car-rectangle', 'III', '1'],
      ['armored-car-battalion', 'car-rectangle', 'II', '1'],
    ],
  );
  assert.equal(e.printedText, 'Armored car unit. Either an armored car regiment {@1} or an armored car battalion {@2}.');
});

test('chart 19.31 right legend column: entry 7 armored reconnaissance unit — tilted oval distinct from SP artillery oval-dot', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-right-07');
  assert.deepEqual(e.symbol, {
    symbolId: 'armored-reconnaissance-unit',
    glyph: 'oval-diagonal-rectangle',
    printedQuantity: '1',
    quantity: { value: 1, parenthesized: false },
  });
  assert.equal(e.symbol.echelonMark, undefined);
  assert.deepEqual(
    e.inlineSymbols.map(s => [s.symbolId, s.glyph, s.echelonMark, s.printedQuantity]),
    [
      ['armored-reconnaissance-regiment', 'oval-diagonal-rectangle', 'III', '1'],
      ['armored-reconnaissance-battalion', 'oval-diagonal-rectangle', 'II', '1'],
    ],
  );
  assert.equal(
    e.printedText,
    'Armored reconnaissance unit. Either an armored reconnaissance regiment {@1} or an armored reconnaissance battalion {@2}.',
  );
  assert.notEqual(
    e.symbol.glyph,
    getCommonwealthFormationCompositionSymbol('self-propelled-artillery-regiment').glyph,
  );
});

test('chart 19.31 right legend column: entry 8 engineer battalion — inline 2/1 Australian Pioneer Battalion prints no quantity', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-right-08');
  assert.deepEqual(e.symbol, {
    symbolId: 'engineer-battalion',
    glyph: 'm-rectangle',
    echelonMark: 'II',
    printedQuantity: '1',
    quantity: { value: 1, parenthesized: false },
  });
  assert.deepEqual(e.inlineSymbols, [
    {
      symbolId: '2-1-australian-pioneer-battalion',
      glyph: 'm-rectangle',
      echelonMark: 'II',
    },
  ]);
  assert.equal(e.inlineSymbols[0]?.printedQuantity, undefined);
  assert.equal(e.inlineSymbols[0]?.quantity, undefined);
  assert.equal(
    e.printedText,
    'Engineer battalion. Either the 2/1 Australian Pioneer Battalion {@1} or a tank battalion comprised solely of Scorpion tanks.',
  );
  assert.ok(e.notes.some(note => note.includes('NO quantity digit')));
  assert.equal(getCommonwealthFormationCompositionSymbol('2-1-australian-pioneer-battalion').echelonMark, 'II');
});

test('chart 19.31 right legend column: entry 9 generic Unit — empty rectangle without quantity/mark', () => {
  const e = getCommonwealthFormationLegendEntry('19.31-right-09');
  assert.deepEqual(e.symbol, {
    symbolId: 'unit',
    glyph: 'empty-rectangle',
  });
  assert.deepEqual(e.inlineSymbols, []);
  assert.equal(
    e.printedText,
    'Unit. Any unit, other than a tank battalion, whose counter bears a stacking point value of one or zero.',
  );
});

test('chart 19.31 consolidated dictionary: 18 entries (left then right), 36 unique symbolIds, every symbol resolvable', () => {
  const all = getCommonwealthFormationLegend();
  assert.equal(all.length, 18);
  assert.equal(COMMONWEALTH_FORMATION_LEGEND.length, 18);
  assert.deepEqual(
    all.map(e => e.entryId),
    [
      ...getCommonwealthFormationLegendLeftColumn().map(e => e.entryId),
      ...getCommonwealthFormationLegendRightColumn().map(e => e.entryId),
    ],
  );
  assert.equal(all.filter(e => e.column === 'left').length, 9);
  assert.equal(all.filter(e => e.column === 'right').length, 9);
  const symbols = all.flatMap(e => [e.symbol, ...e.inlineSymbols]);
  const ids = symbols.map(s => s.symbolId);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 36);
  // Acceptance: every symbol used by later row batches has an explicit representation.
  for (const symbolId of ids) {
    assert.equal(getCommonwealthFormationCompositionSymbol(symbolId).symbolId, symbolId);
  }
  for (const entry of all) {
    assert.equal(getCommonwealthFormationLegendEntry(entry.entryId).entryId, entry.entryId);
  }
});

test('chart 19.31 consolidated dictionary: data validator reports no issues across both columns', () => {
  assert.deepEqual(validateCommonwealthFormationLegendData(), []);
});

test('chart 19.31: source notes record right-column glyph vocabulary and absent mark/quantity convention (issue #76)', () => {
  const texts = COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES.map(n => n.text);
  assert.ok(texts.some(t => t.includes('dot-rectangle') && t.includes('empty-rectangle') && t.includes('never merged')));
  assert.ok(texts.some(t => t.includes('right column') && t.includes('undefined')));
  assert.ok(texts.some(t => t.includes('anti-tank-regiment-inline') && t.includes('sic')));
});

/* ------------------------------------------------------------------------- */
/* Issue #77: chart 19.31 main-table formation rows 1-5 of 14 (S6.5 PDF 24)  */
/* ------------------------------------------------------------------------- */

type RowSymbolView = {
  symbolId: string;
  glyph: string;
  echelonMark?: string;
  printedQuantity?: string;
  rightMark?: string;
  orBefore?: boolean;
};

const projectSymbol = (s: RowSymbolView) =>
  [s.symbolId, s.glyph, s.echelonMark ?? null, s.printedQuantity ?? null, s.rightMark ?? null, s.orBefore ?? false] as const;

test('chart 19.31 main table (issues #77/#78/#79): rows 1-14 of 14 present in top-to-bottom order with per-row S6.5 PDF 24 sources', () => {
  const rows = getCommonwealthFormationMainTableRows();
  assert.equal(rows.length, 14);
  assert.equal(COMMONWEALTH_FORMATION_MAIN_TABLE_ROWS.length, 14);
  assert.deepEqual(
    rows.map(r => r.rowId),
    ['19.31-row-01', '19.31-row-02', '19.31-row-03', '19.31-row-04', '19.31-row-05', '19.31-row-06', '19.31-row-07', '19.31-row-08', '19.31-row-09', '19.31-row-10', '19.31-row-11', '19.31-row-12', '19.31-row-13', '19.31-row-14'],
  );
  assert.deepEqual(rows.map(r => r.order), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  for (const r of rows) {
    assert.equal(r.chart, '19.31');
    assert.equal(r.source.sourceId, 'S6.5');
    assert.equal(r.source.pdfPage, 24);
    assert.match(r.source.reference, /main table/);
    assert.ok(r.source.reference.includes(`formation row ${r.order} of 14 (${r.rowId})`));
    assert.ok(r.composition.length > 0);
  }
  assert.equal(COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable.sourceId, 'S6.5');
  assert.equal(COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES.mainTable.pdfPage, 24);
});

test('chart 19.31 main table row 1 (issue #77): unit I (GT 1...18), three (2)-symbols each with right mark "I"', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-01');
  assert.equal(r.order, 1);
  assert.deepEqual(r.unit, {
    symbolId: 'XX-armor-rectangle',
    glyph: 'armor-rectangle',
    echelonMark: 'XX',
    printedQuantity: '(5)',
    quantity: { value: 5, parenthesized: true },
    organizationType: 'I',
    gameTurnRange: '(GT 1...18)',
  });
  assert.equal(r.composition.length, 3);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['armored-brigade', 'armor-rectangle', 'X', '(2)', 'I', false],
    ['armored-brigade', 'armor-rectangle', 'X', '(2)', 'I', false],
    ['support-group', 'crossed-rectangle-filled', 'X', '(2)', 'I', false],
  ]);
});

test('chart 19.31 main table row 2 (issue #77): unit II (GT 19...70), "or" before car AND tilted oval', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-02');
  assert.equal(r.order, 2);
  assert.deepEqual(r.unit, {
    symbolId: 'XX-armor-rectangle',
    glyph: 'armor-rectangle',
    echelonMark: 'XX',
    printedQuantity: '(5)',
    quantity: { value: 5, parenthesized: true },
    organizationType: 'II',
    gameTurnRange: '(GT 19...70)',
  });
  assert.equal(r.composition.length, 5);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['armored-brigade', 'armor-rectangle', 'X', '(2)', 'II', false],
    ['armored-brigade', 'armor-rectangle', 'X', '(2)', 'II', false],
    ['support-group', 'crossed-rectangle-filled', 'X', '(2)', 'II', false],
    ['armored-car-unit', 'car-rectangle', null, '1', null, true],
    ['armored-reconnaissance-unit', 'oval-diagonal-rectangle', null, '1', null, true],
  ]);
});

test('chart 19.31 main table row 3 (issue #77): unit III (GT 71...91), bare car as third composition symbol', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-03');
  assert.equal(r.order, 3);
  assert.deepEqual(r.unit, {
    symbolId: 'XX-armor-rectangle',
    glyph: 'armor-rectangle',
    echelonMark: 'XX',
    printedQuantity: '(5)',
    quantity: { value: 5, parenthesized: true },
    organizationType: 'III',
    gameTurnRange: '(GT 71...91)',
  });
  assert.equal(r.composition.length, 3);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['armored-brigade', 'armor-rectangle', 'X', '(2)', 'III', false],
    ['support-group', 'crossed-rectangle-filled', 'X', '(2)', 'III', false],
    ['armored-car-unit', 'car-rectangle', null, '1', null, false],
  ]);
});

test('chart 19.31 main table row 4 (issue #77): unit IV (GT 92+) open range, 11 composition symbols, right mark "II" on symbol 1 as printed, "or" before symbol 11', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-04');
  assert.equal(r.order, 4);
  assert.deepEqual(r.unit, {
    symbolId: 'XX-armor-rectangle',
    glyph: 'armor-rectangle',
    echelonMark: 'XX',
    printedQuantity: '(5)',
    quantity: { value: 5, parenthesized: true },
    organizationType: 'IV',
    gameTurnRange: '(GT 92+)',
  });
  assert.equal(r.composition.length, 11);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['armored-brigade', 'armor-rectangle', 'X', '(2)', 'II', false],
    ['X-crossed-rectangle', 'crossed-rectangle', 'X', '(2)', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
    ['anti-tank-regiment', 'triangle-dot-rectangle', 'III', '1', null, false],
    ['light-anti-aircraft-regiment', 'triangle-rectangle', 'III', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['engineer-battalion', 'm-rectangle', 'II', '1', null, false],
    ['armored-car-unit', 'car-rectangle', null, '1', null, false],
    ['armored-reconnaissance-unit', 'oval-diagonal-rectangle', null, '1', null, true],
  ]);
});

test('chart 19.31 main table row 5 (issue #77): unit (5) XX crossed-rectangle with NO org letter / GT range, 12 composition symbols, symbol 8 without quantity, "or" before symbol 12', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-05');
  assert.equal(r.order, 5);
  assert.deepEqual(r.unit, {
    symbolId: 'XX-crossed-rectangle',
    glyph: 'crossed-rectangle',
    echelonMark: 'XX',
    printedQuantity: '(5)',
    quantity: { value: 5, parenthesized: true },
  });
  assert.equal(r.unit.organizationType, undefined);
  assert.equal(r.unit.gameTurnRange, undefined);
  assert.equal(r.composition.length, 12);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['X-crossed-rectangle', 'crossed-rectangle', 'X', '(2)', null, false],
    ['X-crossed-rectangle', 'crossed-rectangle', 'X', '(2)', null, false],
    ['X-crossed-rectangle', 'crossed-rectangle', 'X', '(2)', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
    ['anti-tank-regiment', 'triangle-dot-rectangle', 'III', '1', null, false],
    ['light-anti-aircraft-unit', 'triangle-rectangle', null, null, null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['engineer-battalion', 'm-rectangle', 'II', '1', null, false],
    ['armored-car-unit', 'car-rectangle', null, '1', null, false],
    ['armored-reconnaissance-unit', 'oval-diagonal-rectangle', null, '1', null, true],
  ]);
  const c8 = r.composition[7];
  assert.ok(c8 !== undefined);
  assert.equal(c8.printedQuantity, undefined);
  assert.equal(c8.quantity, undefined);
});

test('chart 19.31 main table row 6 (issue #78): unit (2) X armor-rectangle I (GT 1...18), three tank-battalion symbols, no right marks', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-06');
  assert.equal(r.order, 6);
  assert.deepEqual(r.unit, {
    symbolId: 'armored-brigade',
    glyph: 'armor-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
    organizationType: 'I',
    gameTurnRange: '(GT 1...18)',
  });
  assert.equal(r.composition.length, 3);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['tank-battalion', 'armor-rectangle', 'II', '1', null, false],
    ['tank-battalion', 'armor-rectangle', 'II', '1', null, false],
    ['tank-battalion', 'armor-rectangle', 'II', '1', null, false],
  ]);
});

test('chart 19.31 main table row 7 (issue #78): unit II(GT 19...70; 92+) printed with NO space and "; " inside the range, three tank-battalions then II crossed-rectangle', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-07');
  assert.equal(r.order, 7);
  assert.deepEqual(r.unit, {
    symbolId: 'armored-brigade',
    glyph: 'armor-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
    organizationType: 'II',
    gameTurnRange: '(GT 19...70; 92+)',
  });
  assert.equal(r.composition.length, 4);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['tank-battalion', 'armor-rectangle', 'II', '1', null, false],
    ['tank-battalion', 'armor-rectangle', 'II', '1', null, false],
    ['tank-battalion', 'armor-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
  ]);
});

test('chart 19.31 main table row 8 (issue #78): unit III (GT 71...91), three tank-battalions, II crossed-rectangle, artillery-unit', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-08');
  assert.equal(r.order, 8);
  assert.deepEqual(r.unit, {
    symbolId: 'armored-brigade',
    glyph: 'armor-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
    organizationType: 'III',
    gameTurnRange: '(GT 71...91)',
  });
  assert.equal(r.composition.length, 5);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['tank-battalion', 'armor-rectangle', 'II', '1', null, false],
    ['tank-battalion', 'armor-rectangle', 'II', '1', null, false],
    ['tank-battalion', 'armor-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
  ]);
});

test('chart 19.31 main table row 9 (issue #78): unit (2) X crossed-rectangle I (GT 1...18), six composition symbols, "or" before symbol 6', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-09');
  assert.equal(r.order, 9);
  assert.deepEqual(r.unit, {
    symbolId: 'X-crossed-rectangle',
    glyph: 'crossed-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
    organizationType: 'I',
    gameTurnRange: '(GT 1...18)',
  });
  assert.equal(r.composition.length, 6);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
    ['anti-tank-regiment', 'triangle-dot-rectangle', 'III', '1', null, false],
    ['armored-car-unit', 'car-rectangle', null, '1', null, false],
    ['armored-reconnaissance-unit', 'oval-diagonal-rectangle', null, '1', null, true],
  ]);
});

test('chart 19.31 main table row 10 (issue #78): unit (2) X crossed-rectangle II(GT 19...70) printed with NO space, three composition symbols', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-10');
  assert.equal(r.order, 10);
  assert.deepEqual(r.unit, {
    symbolId: 'X-crossed-rectangle',
    glyph: 'crossed-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
    organizationType: 'II',
    gameTurnRange: '(GT 19...70)',
  });
  assert.equal(r.composition.length, 3);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
    ['anti-tank-regiment', 'triangle-dot-rectangle', 'III', '1', null, false],
  ]);
});

test('chart 19.31 main table row 11 (issue #79): unit (2) X crossed-rectangle III (GT 71...91), three II crossed-rectangles then artillery-unit', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-11');
  assert.equal(r.order, 11);
  assert.deepEqual(r.unit, {
    symbolId: 'X-crossed-rectangle',
    glyph: 'crossed-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
    organizationType: 'III',
    gameTurnRange: '(GT 71...91)',
  });
  assert.equal(r.composition.length, 4);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
  ]);
});

test('chart 19.31 main table row 12 (issue #79): unit (3) X crossed-rectangle battle group with NO org/GT, 10 composition symbols, "or" before symbols 7 and 9, symbols 5/7/8/10 without quantity or mark', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-12');
  assert.equal(r.order, 12);
  assert.deepEqual(r.unit, {
    symbolId: 'infantry-brigade-battle-group',
    glyph: 'crossed-rectangle',
    echelonMark: 'X',
    printedQuantity: '(3)',
    quantity: { value: 3, parenthesized: true },
  });
  assert.equal(r.unit.organizationType, undefined);
  assert.equal(r.unit.gameTurnRange, undefined);
  assert.equal(r.composition.length, 10);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
    ['anti-tank-unit', 'triangle-dot-rectangle', null, null, null, false],
    ['light-anti-aircraft-regiment', 'triangle-rectangle', 'III', '1', null, false],
    ['none-crossed-rectangle', 'crossed-rectangle', null, null, null, true],
    ['none-car-rectangle', 'car-rectangle', null, null, null, false],
    ['armored-reconnaissance-unit', 'oval-diagonal-rectangle', null, '1', null, true],
    ['unit', 'empty-rectangle', null, null, null, false],
  ]);
  for (const i of [4, 6, 7, 9]) {
    const s = r.composition[i];
    assert.ok(s !== undefined);
    assert.equal(s.printedQuantity, undefined);
    assert.equal(s.quantity, undefined);
    assert.equal(s.echelonMark, undefined);
  }
});

test('chart 19.31 main table row 13 (issue #79): unit (2) X crossed-rectangle with NO org/GT, three II crossed-rectangles', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-13');
  assert.equal(r.order, 13);
  assert.deepEqual(r.unit, {
    symbolId: 'X-crossed-rectangle',
    glyph: 'crossed-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
  });
  assert.equal(r.unit.organizationType, undefined);
  assert.equal(r.unit.gameTurnRange, undefined);
  assert.equal(r.composition.length, 3);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
  ]);
});

test('chart 19.31 main table row 14 (issue #79): unit (2) X crossed-rectangle printed with suffix "A" (dictionary allied-infantry-brigade), 6 composition symbols, "or" before symbol 5', () => {
  const r = getCommonwealthFormationMainTableRow('19.31-row-14');
  assert.equal(r.order, 14);
  assert.deepEqual(r.unit, {
    symbolId: 'allied-infantry-brigade',
    glyph: 'crossed-rectangle',
    echelonMark: 'X',
    printedQuantity: '(2)',
    quantity: { value: 2, parenthesized: true },
  });
  assert.equal(r.unit.organizationType, undefined);
  assert.equal(r.unit.gameTurnRange, undefined);
  assert.ok(r.notes.some(n => n.includes('"A"') && n.includes('suffix')));
  assert.equal(r.composition.length, 6);
  assert.deepEqual(r.composition.map(projectSymbol), [
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['II-crossed-rectangle', 'crossed-rectangle', 'II', '1', null, false],
    ['artillery-unit', 'dot-rectangle', null, '1', null, false],
    ['anti-tank-unit', 'triangle-dot-rectangle', null, null, null, true],
    ['unit', 'empty-rectangle', null, null, null, false],
  ]);
});

test('chart 19.31 main table (issues #77/#78/#79): validator clean for main-table rows and legend; dictionary-referenced row symbols match the legend dictionary', () => {
  assert.deepEqual(validateCommonwealthFormationMainTableData(), []);
  assert.deepEqual(validateCommonwealthFormationLegendData(), []);
  for (const row of getCommonwealthFormationMainTableRows()) {
    for (const s of [row.unit, ...row.composition]) {
      let dict: ReturnType<typeof getCommonwealthFormationCompositionSymbol> | undefined;
      try {
        dict = getCommonwealthFormationCompositionSymbol(s.symbolId);
      } catch {
        dict = undefined;
      }
      if (dict !== undefined) {
        assert.equal(s.glyph, dict.glyph, `${row.rowId}/${s.symbolId} glyph`);
        assert.equal(s.echelonMark ?? null, dict.echelonMark ?? null, `${row.rowId}/${s.symbolId} echelonMark`);
        assert.equal(s.printedQuantity ?? null, dict.printedQuantity ?? null, `${row.rowId}/${s.symbolId} printedQuantity`);
      } else {
        assert.match(s.symbolId, /^(XX|X|III|II|I|none)-[a-z]/, `${row.rowId}/${s.symbolId} must be a row-local shape-based id`);
      }
    }
  }
});

test('chart 19.31 main table (issues #77/#78/#79): row getter resolves rows 1-14 and throws TypeError for row 15 and unknown ids', () => {
  assert.equal(getCommonwealthFormationMainTableRow('19.31-row-01').order, 1);
  assert.equal(getCommonwealthFormationMainTableRow('19.31-row-05').order, 5);
  assert.equal(getCommonwealthFormationMainTableRow('19.31-row-06').order, 6);
  assert.equal(getCommonwealthFormationMainTableRow('19.31-row-10').order, 10);
  assert.equal(getCommonwealthFormationMainTableRow('19.31-row-11').order, 11);
  assert.equal(getCommonwealthFormationMainTableRow('19.31-row-12').order, 12);
  assert.equal(getCommonwealthFormationMainTableRow('19.31-row-13').order, 13);
  assert.equal(getCommonwealthFormationMainTableRow('19.31-row-14').order, 14);
  assert.throws(() => getCommonwealthFormationMainTableRow('19.31-row-15'), TypeError);
  assert.throws(() => getCommonwealthFormationMainTableRow('nonsense'), TypeError);
});

test('chart 19.31 (issues #77/#78/#79): source notes record whole-chart completion, three-dot GT separator and 92+ open range, row 5 absent org/GT, right-mark and symbolId conventions, absent quantity, unidentified marks, rows 6-10 and rows 11-14 conventions', () => {
  const texts = COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES.map(n => n.text);
  assert.ok(texts.some(t => t.includes('rows 1-14 of 14') && t.includes('#79')));
  assert.ok(texts.some(t => t.includes('three dot glyphs') && t.includes('92+')));
  assert.ok(texts.some(t => t.includes('NO organization-type letter')));
  assert.ok(texts.some(t => t.includes('rightMark') && t.includes('as printed')));
  assert.ok(texts.some(t => t.includes('"or"') && t.includes('orBefore')));
  assert.ok(texts.some(t => t.includes('row-local shape-based symbolId')));
  assert.ok(texts.some(t => t.includes('NO quantity digit')));
  assert.ok(texts.some(t => t.includes('Unidentified tiny marks')));
  // issue #78 notes for rows 6-10
  assert.ok(texts.some(t => t.includes('rows 6-10') && t.includes('armored-brigade') && t.includes('X-crossed-rectangle')));
  assert.ok(texts.some(t => t.includes('(GT 19...70; 92+)') && t.includes('NO space')));
  assert.ok(texts.some(t => t.includes('tank-battalion') && t.includes('II-crossed-rectangle') && t.includes('right-of-box mark')));
  assert.ok(texts.some(t => t.includes('row 9') && t.includes('symbols 5 and 6')));
  // issue #79 notes for rows 11-14 and whole-chart validation
  assert.ok(texts.some(t => t.includes('rows 11-14') && t.includes('III (GT 71...91)') && t.includes('infantry-brigade-battle-group') && t.includes('allied-infantry-brigade')));
  assert.ok(texts.some(t => t.includes('Row 12 composition, 10 symbols') && t.includes('symbols 7 and 9')));
  assert.ok(texts.some(t => t.includes('none-crossed-rectangle') && t.includes('none-car-rectangle') && t.includes('none-')));
  assert.ok(texts.some(t => t.includes('Rows 11, 13, and 14 compositions') && t.includes('orBefore on symbol 5')));
  assert.ok(texts.some(t => t.includes('Whole-chart validation') && t.includes('14 main-table formation rows') && t.includes('18 legend entries') && t.includes('transcription') && t.includes('out of scope')));
});

test('chart 19.31 whole chart (issue #79): complete transcription validated - 14 main-table formation rows, 18 legend entries, validator clean, every symbol resolved', () => {
  const rows = getCommonwealthFormationMainTableRows();
  assert.equal(rows.length, 14);
  assert.equal(COMMONWEALTH_FORMATION_LEGEND.length, 18);
  assert.equal(COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN.length, 9);
  assert.equal(COMMONWEALTH_FORMATION_LEGEND_RIGHT_COLUMN.length, 9);
  assert.deepEqual(validateCommonwealthFormationMainTableData(), []);
  assert.deepEqual(validateCommonwealthFormationLegendData(), []);
  for (const row of rows) {
    for (const s of [row.unit, ...row.composition]) {
      let dict: ReturnType<typeof getCommonwealthFormationCompositionSymbol> | undefined;
      try {
        dict = getCommonwealthFormationCompositionSymbol(s.symbolId);
      } catch {
        dict = undefined;
      }
      if (dict === undefined) {
        assert.match(s.symbolId, /^(XX|X|III|II|I|none)-[a-z]/, `${row.rowId}/${s.symbolId} must resolve to the dictionary or a row-local shape-based id`);
      }
    }
  }
});
