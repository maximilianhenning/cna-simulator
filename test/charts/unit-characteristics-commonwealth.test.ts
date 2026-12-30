import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COMMONWEALTH_CHARACTERISTICS_SOURCES,
  COMMONWEALTH_CHARACTERISTICS_SOURCE_NOTES,
  COMMONWEALTH_UNIT_CHARACTERISTICS,
  findCommonwealthCharacteristicsByGroup,
  getCommonwealthUnitCharacteristics,
  validateCommonwealthCharacteristicsData,
  type CommonwealthUnitCharacteristics,
} from '../../src/scenario/charts/unit-characteristics-commonwealth.js';

type Rating = { value: number; parenthesized: boolean } | null;

interface ExpectedRow {
  idCode: string;
  unitType: string;
  printedCpa: string;
  cpa: number;
  antiArmor: Rating;
  vulnerability: Rating;
  armorProtection: Rating;
  closeAssaultOffensive: Rating;
  closeAssaultDefensive: Rating;
  printedMaximumToe: string;
  maximumToe: Rating;
  corroboratingPrintedMaximumToe?: string;
  assignedToeNote: string | null;
}

const NA: Rating = null;
const r = (value: number, parenthesized = false): Rating => ({ value, parenthesized });

const expectedRows: readonly ExpectedRow[] = [
  { idCode: 'a', unitType: 'Headquarters', printedCpa: '30', cpa: 30, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '–', maximumToe: NA, assignedToeNote: null },
  { idCode: 'b', unitType: 'Headquarters', printedCpa: '30*', cpa: 30, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '(1)', maximumToe: r(1, true), assignedToeNote: 'may assign one tank TOE Strength Point' },
  { idCode: 'c', unitType: 'Headquarters', printedCpa: '30', cpa: 30, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '3', maximumToe: r(3), assignedToeNote: 'may assign up to three artillery TOE Strength Points' },
  { idCode: 'd', unitType: 'Headquarters', printedCpa: '20*', cpa: 20, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '(1)', maximumToe: r(1, true), assignedToeNote: 'may assign one tank TOE Strength Point' },
  { idCode: 'e', unitType: 'Headquarters', printedCpa: '20', cpa: 20, antiArmor: r(1), vulnerability: r(1), armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(1), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
  { idCode: 'f', unitType: 'Headquarters', printedCpa: '20', cpa: 20, antiArmor: r(2), vulnerability: r(1), armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(1), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
  { idCode: 'g', unitType: 'Tank Bn-Equivalent', printedCpa: '25', cpa: 25, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '10**', maximumToe: r(10), corroboratingPrintedMaximumToe: '10†', assignedToeNote: 'may assign up to ten tank TOE Strength Points' },
  { idCode: 'h', unitType: 'Infantry Bn-Equivalents', printedCpa: '15', cpa: 15, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '5', maximumToe: r(5), assignedToeNote: null },
  { idCode: 'j', unitType: 'Infantry Bn-Equivalents', printedCpa: '15', cpa: 15, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '4', maximumToe: r(4), assignedToeNote: null },
  { idCode: 'k', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '7', maximumToe: r(7), assignedToeNote: null },
  { idCode: 'l', unitType: 'Infantry Bn-Equivalents', printedCpa: '10+', cpa: 10, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: null },
  { idCode: 'm', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: null },
  { idCode: 'n', unitType: 'Infantry Bn-Equivalents', printedCpa: '10+', cpa: 10, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(2), printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: null },
  { idCode: 'p', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(2), printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: null },
  { idCode: 'q', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: null },
  { idCode: 'r', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, antiArmor: r(1), vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(2), printedMaximumToe: '5', maximumToe: r(5), assignedToeNote: null },
  { idCode: 's', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(2), printedMaximumToe: '5', maximumToe: r(5), assignedToeNote: null },
  { idCode: 't', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '3', maximumToe: r(3), assignedToeNote: null },
  { idCode: 'u', unitType: 'Infantry Bn-Equivalents', printedCpa: '8', cpa: 8, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(4), closeAssaultDefensive: r(6), printedMaximumToe: '3', maximumToe: r(3), assignedToeNote: null },
  { idCode: 'v', unitType: 'Infantry Company-Equivalents', printedCpa: '10+', cpa: 10, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
  { idCode: 'w', unitType: 'Infantry Company-Equivalents', printedCpa: '8', cpa: 8, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(4), closeAssaultDefensive: r(6), printedMaximumToe: '2', maximumToe: r(2), assignedToeNote: null },
  { idCode: 'x', unitType: 'Artillery Battalion-Equivalents', printedCpa: '20', cpa: 20, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: 'may assign up to six artillery TOE Strength Points' },
  { idCode: 'y', unitType: 'Artillery Battalion-Equivalents', printedCpa: '20', cpa: 20, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '4', maximumToe: r(4), assignedToeNote: 'may assign up to four artillery TOE Strength Points' },
  { idCode: 'z', unitType: 'Anti-tank Battalion-Equivalents', printedCpa: '15', cpa: 15, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '11', maximumToe: r(11), assignedToeNote: 'may assign up to eight anti-tank TOE Strength Points and three artillery TOE Strength Points' },
  { idCode: 'aa', unitType: 'Anti-tank Battalion-Equivalents', printedCpa: '15', cpa: 15, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '8', maximumToe: r(8), assignedToeNote: 'may assign up to eight anti-tank TOE Strength Points' },
  { idCode: 'bb', unitType: 'Anti-tank Battalion-Equivalents', printedCpa: '15', cpa: 15, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: 'may assign up to four anti-tank TOE Strength Points and two Light Anti-Aircraft TOE Strength Points' },
  { idCode: 'cc', unitType: 'Anti-tank Company-Equivalents', printedCpa: '15', cpa: 15, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '4', maximumToe: r(4), assignedToeNote: 'may assign up to four anti-tank TOE Strength Points' },
  { idCode: 'dd', unitType: 'Anti-tank Company-Equivalents', printedCpa: '15', cpa: 15, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '2', maximumToe: r(2), assignedToeNote: 'may assign up to two anti-tank TOE Strength Points' },
  { idCode: 'ee', unitType: 'Light Anti-air', printedCpa: '15', cpa: 15, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: 'may assign up to six Light AA TOE Strength Points' },
  { idCode: 'ff', unitType: 'Light Anti-air', printedCpa: '15', cpa: 15, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '4', maximumToe: r(4), assignedToeNote: 'may assign up to four Light AA TOE Strength Point s' },
  { idCode: 'gg', unitType: 'Heavy Anti-air Battalion-Eq', printedCpa: '15', cpa: 15, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '2', maximumToe: r(2), assignedToeNote: 'may assign up to two Heavy AA TOE Strength Points' },
  { idCode: 'hh', unitType: 'Reconnaissance Battalion-Eq', printedCpa: '45', cpa: 45, antiArmor: r(1), vulnerability: NA, armorProtection: r(2), closeAssaultOffensive: r(3), closeAssaultDefensive: r(3), printedMaximumToe: '8', maximumToe: r(8), assignedToeNote: null },
  { idCode: 'jj', unitType: 'Reconnaissance Battalion-Eq', printedCpa: '45', cpa: 45, antiArmor: NA, vulnerability: NA, armorProtection: r(2), closeAssaultOffensive: r(3), closeAssaultDefensive: r(3), printedMaximumToe: '8', maximumToe: r(8), assignedToeNote: null },
  { idCode: 'kk', unitType: 'Reconnaissance Battalion-Eq', printedCpa: '45', cpa: 45, antiArmor: NA, vulnerability: NA, armorProtection: r(2), closeAssaultOffensive: r(2), closeAssaultDefensive: r(3), printedMaximumToe: '8', maximumToe: r(8), assignedToeNote: null },
  { idCode: 'll', unitType: 'Reconnaissance Battalion-Eq', printedCpa: '45', cpa: 45, antiArmor: NA, vulnerability: NA, armorProtection: r(1), closeAssaultOffensive: r(2), closeAssaultDefensive: r(3), printedMaximumToe: '8', maximumToe: r(8), assignedToeNote: null },
];

const project = (row: CommonwealthUnitCharacteristics): ExpectedRow => ({
  idCode: row.idCode,
  unitType: row.unitType,
  printedCpa: row.printedCpa,
  cpa: row.cpa,
  antiArmor: row.antiArmor,
  vulnerability: row.vulnerability,
  armorProtection: row.armorProtection,
  closeAssaultOffensive: row.closeAssaultOffensive,
  closeAssaultDefensive: row.closeAssaultDefensive,
  printedMaximumToe: row.printedMaximumToe,
  maximumToe: row.maximumToe,
  ...(row.corroboratingPrintedMaximumToe !== undefined ? { corroboratingPrintedMaximumToe: row.corroboratingPrintedMaximumToe } : {}),
  assignedToeNote: row.assignedToeNote,
});

test('chart 4.46a sources are exact', () => {
  assert.deepEqual(COMMONWEALTH_CHARACTERISTICS_SOURCES.chart, {
    sourceId: 'S1',
    pdfPage: 167,
    reference: 'chart 4.46a Commonwealth Unit Characteristics Chart, first page, rows a–bb',
  });
  assert.deepEqual(COMMONWEALTH_CHARACTERISTICS_SOURCES.duplicateChart, {
    sourceId: 'S6.5',
    pdfPage: 22,
    reference: 'chart 4.46a Commonwealth Unit Characteristics Chart, first page, rows a–bb (duplicate printing)',
  });
  assert.deepEqual(COMMONWEALTH_CHARACTERISTICS_SOURCES.continuationChart, {
    sourceId: 'S1',
    pdfPage: 168,
    reference: 'chart 4.46a Commonwealth Unit Characteristics Chart, continuation page, rows cc–ll',
  });
  assert.deepEqual(COMMONWEALTH_CHARACTERISTICS_SOURCES.duplicateContinuationChart, {
    sourceId: 'S6.5',
    pdfPage: 23,
    reference: 'chart 4.46a Commonwealth Unit Characteristics Chart, continuation page, rows cc–ll (duplicate printing)',
  });
  assert.deepEqual(COMMONWEALTH_CHARACTERISTICS_SOURCES.key, {
    sourceId: 'S1',
    pdfPage: 168,
    reference: 'chart 4.46a continuation page (S1 PDF 168) chart Key defining footnote markers — Key itself remains out of scope for this transcription',
  });
});

test('chart 4.46a rows a–ll match the bounded transcription', () => {
  assert.equal(COMMONWEALTH_UNIT_CHARACTERISTICS.length, 35);
  assert.deepEqual(COMMONWEALTH_UNIT_CHARACTERISTICS.map(project), expectedRows);
});

test('chart 4.46a anti-air and barrage columns print only dashes; armor protection is dashed on rows a–gg only', () => {
  for (const row of COMMONWEALTH_UNIT_CHARACTERISTICS) {
    assert.equal(row.antiAir, null, `${row.idCode} antiAir`);
    assert.equal(row.barrage, null, `${row.idCode} barrage`);
    if (['hh', 'jj', 'kk', 'll'].includes(row.idCode)) {
      assert.notEqual(row.armorProtection, null, `${row.idCode} armorProtection`);
    } else {
      assert.equal(row.armorProtection, null, `${row.idCode} armorProtection`);
    }
  }
});

test('every chart 4.46a row carries its page-matched S1/S6.5 references', () => {
  for (const row of COMMONWEALTH_UNIT_CHARACTERISTICS) {
    const continuation = ['cc', 'dd', 'ee', 'ff', 'gg', 'hh', 'jj', 'kk', 'll'].includes(row.idCode);
    const sourcePage = continuation ? 168 : 167;
    const corroboratingPage = continuation ? 23 : 22;
    assert.equal(row.source.sourceId, 'S1');
    assert.equal(row.source.pdfPage, sourcePage, `${row.idCode} source page`);
    assert.ok(row.source.reference.includes(`row ${row.idCode}`), `${row.idCode} source reference`);
    assert.equal(row.corroboratingSource.sourceId, 'S6.5');
    assert.equal(row.corroboratingSource.pdfPage, corroboratingPage, `${row.idCode} corroborating page`);
    assert.ok(row.corroboratingSource.reference.includes(`row ${row.idCode}`), `${row.idCode} corroborating reference`);
  }
});

test('chart 4.46a unit-group counts are complete', () => {
  assert.equal(findCommonwealthCharacteristicsByGroup('Headquarters').length, 6);
  assert.equal(findCommonwealthCharacteristicsByGroup('Tank Bn-Equivalent').length, 1);
  assert.equal(findCommonwealthCharacteristicsByGroup('Infantry Bn-Equivalents').length, 12);
  assert.equal(findCommonwealthCharacteristicsByGroup('Infantry Company-Equivalents').length, 2);
  assert.equal(findCommonwealthCharacteristicsByGroup('Artillery Battalion-Equivalents').length, 2);
  assert.equal(findCommonwealthCharacteristicsByGroup('Anti-tank Battalion-Equivalents').length, 3);
  assert.equal(findCommonwealthCharacteristicsByGroup('Anti-tank Company-Equivalents').length, 2);
  assert.equal(findCommonwealthCharacteristicsByGroup('Light Anti-air').length, 2);
  assert.equal(findCommonwealthCharacteristicsByGroup('Heavy Anti-air Battalion-Eq').length, 1);
  assert.equal(findCommonwealthCharacteristicsByGroup('Reconnaissance Battalion-Eq').length, 4);
  assert.deepEqual(
    findCommonwealthCharacteristicsByGroup('Headquarters').map(entry => entry.idCode),
    ['a', 'b', 'c', 'd', 'e', 'f'],
  );
  assert.deepEqual(
    findCommonwealthCharacteristicsByGroup('Reconnaissance Battalion-Eq').map(entry => entry.idCode),
    ['hh', 'jj', 'kk', 'll'],
  );
});

test('chart 4.46a lookup returns printed rows and rejects unknown ID codes', () => {
  assert.equal(getCommonwealthUnitCharacteristics('g').printedMaximumToe, '10**');
  assert.equal(getCommonwealthUnitCharacteristics('g').corroboratingPrintedMaximumToe, '10†');
  assert.equal(getCommonwealthUnitCharacteristics('bb').assignedToeNote, 'may assign up to four anti-tank TOE Strength Points and two Light Anti-Aircraft TOE Strength Points');
  assert.equal(getCommonwealthUnitCharacteristics('cc').source.pdfPage, 168);
  assert.equal(getCommonwealthUnitCharacteristics('cc').corroboratingSource.pdfPage, 23);
  assert.equal(getCommonwealthUnitCharacteristics('ff').assignedToeNote, 'may assign up to four Light AA TOE Strength Point s');
  assert.deepEqual(getCommonwealthUnitCharacteristics('hh').armorProtection, { value: 2, parenthesized: false });
  assert.throws(() => getCommonwealthUnitCharacteristics('i'), /unknown or not yet transcribed/);
  assert.throws(() => getCommonwealthUnitCharacteristics('mm'), /unknown or not yet transcribed/);
});

test('chart 4.46a data validation reports no issues', () => {
  assert.deepEqual(validateCommonwealthCharacteristicsData(), []);
});

test('chart 4.46a source notes are source-linked and complete', () => {
  assert.equal(COMMONWEALTH_CHARACTERISTICS_SOURCE_NOTES.length, 9);
  for (const note of COMMONWEALTH_CHARACTERISTICS_SOURCE_NOTES) {
    assert.ok(note.text.length > 0);
    assert.ok(['S1', 'S6.5'].includes(note.source.sourceId));
  }
  const texts = COMMONWEALTH_CHARACTERISTICS_SOURCE_NOTES.map(note => note.text);
  assert.ok(texts.some(text => text.includes('26 rows') && text.includes('S1 PDF 167') && text.includes('S6.5 PDF 22')));
  assert.ok(texts.some(text => text.includes("'10**'") && text.includes("'10†'")));
  assert.ok(texts.some(text => text.includes("'30*'") && text.includes("'20*'") && text.includes("'10+'")));
  assert.ok(texts.some(text => text.includes("'(1)'")));
  assert.ok(texts.some(text => text.includes('rows b, c, d, g, x, y, z, aa, bb')));
  assert.ok(texts.some(text => text.includes('Rows cc–ll') && text.includes('S1 PDF 168') && text.includes('S6.5 PDF 23') && text.includes('mm–uu')));
  assert.ok(texts.some(text => text.includes('Light Anti-air Bn-Eq') && text.includes('Maximum TOE')));
  assert.ok(texts.some(text => text.includes('note line') && text.includes("'4', '2', '6', '4', '2'")));
  assert.ok(texts.some(text => text.includes('Point s') && text.includes('600 DPI') && text.includes('print artifacts')));
});
