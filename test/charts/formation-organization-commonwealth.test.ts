import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COMMONWEALTH_FORMATION_LEGEND_LEFT_COLUMN,
  COMMONWEALTH_FORMATION_ORGANIZATION_SOURCE_NOTES,
  COMMONWEALTH_FORMATION_ORGANIZATION_SOURCES,
  getCommonwealthFormationCompositionSymbol,
  getCommonwealthFormationLegendEntry,
  getCommonwealthFormationLegendLeftColumn,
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
  assert.throws(() => getCommonwealthFormationLegendEntry('19.31-right-01'), TypeError);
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
