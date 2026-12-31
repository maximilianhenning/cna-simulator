import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COMMONWEALTH_FORMATION_LEGEND,
  COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN,
  COMMONWEALTH_FORMATION_LEGEND_RIGHT_COLUMN,
  COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES,
  COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES,
  getCommonwealthFormationCompositionSymbol,
  getCommonwealthFormationLegend,
  getCommonwealthFormationLegendEntry,
  getCommonwealthFormationLegendLeftColumn,
  getCommonwealthFormationLegendRightColumn,
  validateCommonwealthFormationLegendData,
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
