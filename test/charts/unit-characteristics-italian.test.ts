import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ITALIAN_CHARACTERISTICS_CHART_CONTINUATION_SOURCE_NOTES,
  ITALIAN_CHARACTERISTICS_CHART_KEY,
  ITALIAN_CHARACTERISTICS_CHART_SOURCE_NOTES,
  ITALIAN_CHARACTERISTICS_CHART_SOURCES,
  ITALIAN_CHART_SUPPORT_UNIT_CHARACTERISTICS,
  ITALIAN_CHART_UNIT_CHARACTERISTICS,
  findItalianChartCharacteristicsByGroup,
  getItalianChartSupportUnitCharacteristics,
  getItalianChartUnitCharacteristics,
  validateItalianChartCharacteristicsData,
  type ItalianChartUnitCharacteristics,
} from '../../src/scenario/charts/unit-characteristics-italian.js';
import {
  ITALIAN_CHARACTERISTICS_SOURCES,
  ITALIAN_UNIT_CHARACTERISTICS,
} from '../../src/scenario/italian-characteristics.js';

type Rating = { value: number; parenthesized: boolean } | null;

interface ExpectedRow {
  idCode: string;
  unitType: string;
  printedCpa: string;
  cpa: number;
  antiAir: Rating;
  barrage: Rating;
  antiArmor: Rating;
  vulnerability: Rating;
  armorProtection: Rating;
  closeAssaultOffensive: Rating;
  closeAssaultDefensive: Rating;
  printedMaximumToe: string;
  maximumToe: Rating;
  assignedToeNote: string | null;
}

const NA: Rating = null;
const r = (value: number, parenthesized = false): Rating => ({ value, parenthesized });

const expectedRows: readonly ExpectedRow[] = [
  { idCode: 'a', unitType: 'Headquarters', printedCpa: '45', cpa: 45, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '(1)', maximumToe: r(1, true), assignedToeNote: 'may assign one reconnaissance TOE Strength Point' },
  { idCode: 'b', unitType: 'Headquarters', printedCpa: '30', cpa: 30, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(1, true), printedMaximumToe: '(1)', maximumToe: r(1, true), assignedToeNote: null },
  { idCode: 'c', unitType: 'Headquarters', printedCpa: '30*', cpa: 30, antiAir: NA, barrage: NA, antiArmor: r(1, true), vulnerability: NA, armorProtection: r(1, true), closeAssaultOffensive: r(3, true), closeAssaultDefensive: r(2, true), printedMaximumToe: '(1)', maximumToe: r(1, true), assignedToeNote: null },
  { idCode: 'd', unitType: 'Headquarters', printedCpa: '30*', cpa: 30, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '(1)', maximumToe: r(1, true), assignedToeNote: 'may assign one tank TOE Strength Point' },
  { idCode: 'e', unitType: 'Headquarters', printedCpa: '30*', cpa: 30, antiAir: r(1), barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(1, true), printedMaximumToe: '4', maximumToe: r(4), assignedToeNote: null },
  { idCode: 'f', unitType: 'Headquarters', printedCpa: '20', cpa: 20, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(1, true), printedMaximumToe: '(1)', maximumToe: r(1, true), assignedToeNote: null },
  { idCode: 'g', unitType: 'Headquarters', printedCpa: '20', cpa: 20, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: 'may assign one artillery TOE Strength Point' },
  { idCode: 'h', unitType: 'Headquarters', printedCpa: '20*', cpa: 20, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: 'may assign one artillery TOE Strength Point' },
  { idCode: 'j', unitType: 'Headquarters', printedCpa: '20*', cpa: 20, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '2', maximumToe: r(2), assignedToeNote: 'may assign up to two artillery TOE Strength Points' },
  { idCode: 'k', unitType: 'Tank Bn-Eq', printedCpa: '30', cpa: 30, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '9', maximumToe: r(9), assignedToeNote: 'may assign up to nine tank TOE Strength Points' },
  { idCode: 'l', unitType: 'Tank Bn-Eq', printedCpa: '30', cpa: 30, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '7', maximumToe: r(7), assignedToeNote: 'may assign up to seven tank TOE Strength Points' },
  { idCode: 'm', unitType: 'Infantry Bde-Eq', printedCpa: '10', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '10', maximumToe: r(10), assignedToeNote: null },
  { idCode: 'n', unitType: 'Infantry Bn-Eq', printedCpa: '25', cpa: 25, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(4), closeAssaultDefensive: r(3), printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: null },
  { idCode: 'p', unitType: 'Infantry Bn-Eq', printedCpa: '15', cpa: 15, antiAir: r(2), barrage: r(2), antiArmor: r(5), vulnerability: r(1), armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(3), printedMaximumToe: '4', maximumToe: r(4), assignedToeNote: null },
  { idCode: 'q', unitType: 'Infantry Bn-Eq', printedCpa: '15', cpa: 15, antiAir: r(1), barrage: r(6), antiArmor: r(4), vulnerability: r(4), armorProtection: NA, closeAssaultOffensive: r(3), closeAssaultDefensive: r(3), printedMaximumToe: '3', maximumToe: r(3), assignedToeNote: null },
  { idCode: 'r', unitType: 'Infantry Bn-Eq', printedCpa: '15', cpa: 15, antiAir: r(1), barrage: r(6), antiArmor: r(4), vulnerability: r(4), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(2), printedMaximumToe: '3', maximumToe: r(3), assignedToeNote: null },
  { idCode: 's', unitType: 'Infantry Bn-Eq', printedCpa: '10', cpa: 10, antiAir: NA, barrage: NA, antiArmor: r(2), vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(3), closeAssaultDefensive: r(3), printedMaximumToe: '7', maximumToe: r(7), assignedToeNote: null },
  { idCode: 't', unitType: 'Infantry Bn-Eq', printedCpa: '10+', cpa: 10, antiAir: NA, barrage: NA, antiArmor: r(1), vulnerability: NA, armorProtection: r(1), closeAssaultOffensive: r(3), closeAssaultDefensive: r(2), printedMaximumToe: '7', maximumToe: r(7), assignedToeNote: null },
  { idCode: 'u', unitType: 'Infantry Bn-Eq', printedCpa: '10', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '7', maximumToe: r(7), assignedToeNote: null },
  { idCode: 'v', unitType: 'Infantry Bn-Eq', printedCpa: '10', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: null },
  { idCode: 'w', unitType: 'Infantry Bn-Eq', printedCpa: '10+', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '5', maximumToe: r(5), assignedToeNote: null },
  { idCode: 'x', unitType: 'Infantry Bn-Eq', printedCpa: '10', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '5', maximumToe: r(5), assignedToeNote: null },
  { idCode: 'y', unitType: 'Infantry Bn-Eq', printedCpa: '8', cpa: 8, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(4), closeAssaultDefensive: r(6), printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: null },
  { idCode: 'z', unitType: 'Infantry Bn-Eq', printedCpa: '8', cpa: 8, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(7), printedMaximumToe: '5', maximumToe: r(5), assignedToeNote: null },
  { idCode: 'aa', unitType: 'Infantry Bn-Eq', printedCpa: '8', cpa: 8, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(3), printedMaximumToe: '3', maximumToe: r(3), assignedToeNote: null },
  { idCode: 'bb', unitType: 'Infantry Bn-Eq', printedCpa: '8', cpa: 8, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(5), closeAssaultDefensive: r(7), printedMaximumToe: '2', maximumToe: r(2), assignedToeNote: null },
  { idCode: 'cc', unitType: 'Infantry Coy-Eq', printedCpa: '25', cpa: 25, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(5), closeAssaultDefensive: r(7), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
  { idCode: 'dd', unitType: 'Infantry Coy-Eq', printedCpa: '15', cpa: 15, antiAir: r(1), barrage: r(5), antiArmor: r(1), vulnerability: r(2), armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
  { idCode: 'ee', unitType: 'Infantry Coy-Eq', printedCpa: '15', cpa: 15, antiAir: r(1), barrage: NA, antiArmor: r(4), vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
  { idCode: 'ff', unitType: 'Infantry Coy-Eq', printedCpa: '15', cpa: 15, antiAir: r(2), barrage: NA, antiArmor: r(5), vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
  { idCode: 'gg', unitType: 'Infantry Coy-Eq', printedCpa: '10', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
  { idCode: 'hh', unitType: 'Infantry Coy-Eq', printedCpa: '8+', cpa: 8, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(5), closeAssaultDefensive: r(7), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
];

// Continuation page (S1 PDF 170; duplicate S6.6 PDF 27): rows jj–bbb, no row oo printed.
const expectedSupportRows: readonly ExpectedRow[] = [
  { idCode: 'jj', unitType: 'Artillery Bn-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '12', maximumToe: r(12), assignedToeNote: 'may assign up to twelve artillery TOE Strength Points' },
  { idCode: 'kk', unitType: 'Artillery Bn-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '9 +3', maximumToe: r(9), assignedToeNote: 'may assign up to nine artillery TOE Strength Points & up to three Heavy AA or up to three Light AA TOE Strength Points' },
  { idCode: 'll', unitType: 'Artillery Bn-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '9', maximumToe: r(9), assignedToeNote: 'may assign up to nine artillery TOE Strength Points' },
  { idCode: 'mm', unitType: 'Artillery Bn-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '4', maximumToe: r(4), assignedToeNote: 'may assign up to four artillery TOE Strength Points' },
  { idCode: 'nn', unitType: 'Artillery Coy-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: 'may assign one artillery TOE Strength Point' },
  { idCode: 'pp', unitType: 'Artillery Coy-Eq', printedCpa: '0', cpa: 0, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '8AA', maximumToe: r(8), assignedToeNote: 'the emplaced guns and may assign up to eight anti-air TOE Strength Points' },
  { idCode: 'qq', unitType: 'Anti-tank Bn-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: 'may assign up to six anti-tank TOE Strength Points' },
  { idCode: 'rr', unitType: 'Anti-tank Coy-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '2', maximumToe: r(2), assignedToeNote: 'may assign up to two anti-tank TOE Strength Points' },
  { idCode: 'ss', unitType: 'Anti-air Bn-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '8', maximumToe: r(8), assignedToeNote: 'may assign up to eight Light anti-air TOE Strength Points' },
  { idCode: 'tt', unitType: 'Anti-air Bn-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: 'may assign up to six anti-air TOE Strength Points' },
  { idCode: 'uu', unitType: 'Anti-air Coy-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '3', maximumToe: r(3), assignedToeNote: 'may assign up to three anti-air TOE Strength Points' },
  { idCode: 'vv', unitType: 'Recce Bn-Eq', printedCpa: '45', cpa: 45, antiAir: NA, barrage: NA, antiArmor: r(1), vulnerability: NA, armorProtection: r(1), closeAssaultOffensive: r(3), closeAssaultDefensive: r(2), printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: null },
  { idCode: 'ww', unitType: 'Recce Bn-Eq', printedCpa: '45', cpa: 45, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: r(1), closeAssaultOffensive: r(3), closeAssaultDefensive: r(2), printedMaximumToe: '6', maximumToe: r(6), assignedToeNote: null },
  { idCode: 'xx', unitType: 'Recce Bn-Eq', printedCpa: '35', cpa: 35, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(2), printedMaximumToe: '3', maximumToe: r(3), assignedToeNote: null },
  { idCode: 'yy', unitType: 'Recce Bn-Eq', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '5', maximumToe: r(5), assignedToeNote: null },
  { idCode: 'zz', unitType: 'Recce Bn-Eq', printedCpa: '10', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '5', maximumToe: r(5), assignedToeNote: null },
  { idCode: 'aaa', unitType: 'Reconnaissance Company-Eq', printedCpa: '25', cpa: 25, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(4), closeAssaultDefensive: r(3), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
  { idCode: 'bbb', unitType: 'Engineer Battalion-Eq', printedCpa: '25', cpa: 25, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(1, true), printedMaximumToe: '(1)', maximumToe: r(1, true), assignedToeNote: null },
];

const project = (row: ItalianChartUnitCharacteristics): ExpectedRow => ({
  idCode: row.idCode,
  unitType: row.unitType,
  printedCpa: row.printedCpa,
  cpa: row.cpa,
  antiAir: row.antiAir,
  barrage: row.barrage,
  antiArmor: row.antiArmor,
  vulnerability: row.vulnerability,
  armorProtection: row.armorProtection,
  closeAssaultOffensive: row.closeAssaultOffensive,
  closeAssaultDefensive: row.closeAssaultDefensive,
  printedMaximumToe: row.printedMaximumToe,
  maximumToe: row.maximumToe,
  assignedToeNote: row.assignedToeNote,
});

test('chart 4.46b sources are exact', () => {
  assert.deepEqual(ITALIAN_CHARACTERISTICS_CHART_SOURCES.chart, {
    sourceId: 'S1',
    pdfPage: 169,
    reference: 'chart 4.46b Italian Unit Characteristics Chart, first page, rows a–hh',
  });
  assert.deepEqual(ITALIAN_CHARACTERISTICS_CHART_SOURCES.duplicateChart, {
    sourceId: 'S6.6',
    pdfPage: 26,
    reference: 'chart 4.46b Italian Unit Characteristics Chart, first page, rows a–hh (duplicate printing)',
  });
  assert.deepEqual(ITALIAN_CHARACTERISTICS_CHART_SOURCES.continuationKey, {
    sourceId: 'S1',
    pdfPage: 170,
    reference: 'chart 4.46b Italian Unit Characteristics Chart continuation page, rows jj–bbb, and Key defining footnote markers',
  });
  assert.deepEqual(ITALIAN_CHARACTERISTICS_CHART_SOURCES.duplicateContinuationKey, {
    sourceId: 'S6.6',
    pdfPage: 27,
    reference: 'chart 4.46b Italian Unit Characteristics Chart continuation page, rows jj–bbb, and Key (duplicate printing)',
  });
});

test('chart 4.46b rows a–hh match the bounded transcription', () => {
  assert.equal(ITALIAN_CHART_UNIT_CHARACTERISTICS.length, 32);
  assert.deepEqual(ITALIAN_CHART_UNIT_CHARACTERISTICS.map(project), expectedRows);
});

test('chart 4.46b continuation rows jj–bbb match the bounded transcription', () => {
  assert.equal(ITALIAN_CHART_SUPPORT_UNIT_CHARACTERISTICS.length, 18);
  assert.deepEqual(ITALIAN_CHART_SUPPORT_UNIT_CHARACTERISTICS.map(project), expectedSupportRows);
});

test('every chart 4.46b row carries S1 PDF 169 and S6.6 PDF 26 references', () => {
  for (const row of ITALIAN_CHART_UNIT_CHARACTERISTICS) {
    assert.equal(row.source.sourceId, 'S1');
    assert.equal(row.source.pdfPage, 169);
    assert.ok(row.source.reference.includes(`row ${row.idCode}`), `${row.idCode} source reference`);
    assert.equal(row.corroboratingSource.sourceId, 'S6.6');
    assert.equal(row.corroboratingSource.pdfPage, 26);
    assert.ok(row.corroboratingSource.reference.includes(`row ${row.idCode}`), `${row.idCode} corroborating reference`);
  }
});

test('every chart 4.46b continuation row carries S1 PDF 170 and S6.6 PDF 27 references', () => {
  for (const row of ITALIAN_CHART_SUPPORT_UNIT_CHARACTERISTICS) {
    assert.equal(row.source.sourceId, 'S1');
    assert.equal(row.source.pdfPage, 170);
    assert.ok(row.source.reference.includes(`row ${row.idCode}`), `${row.idCode} source reference`);
    assert.equal(row.corroboratingSource.sourceId, 'S6.6');
    assert.equal(row.corroboratingSource.pdfPage, 27);
    assert.ok(row.corroboratingSource.reference.includes(`row ${row.idCode}`), `${row.idCode} corroborating reference`);
  }
});

test('chart 4.46b unit-group counts are complete', () => {
  assert.equal(findItalianChartCharacteristicsByGroup('Headquarters').length, 9);
  assert.equal(findItalianChartCharacteristicsByGroup('Tank Bn-Eq').length, 2);
  assert.equal(findItalianChartCharacteristicsByGroup('Infantry Bde-Eq').length, 1);
  assert.equal(findItalianChartCharacteristicsByGroup('Infantry Bn-Eq').length, 14);
  assert.equal(findItalianChartCharacteristicsByGroup('Infantry Coy-Eq').length, 6);
  assert.equal(findItalianChartCharacteristicsByGroup('Artillery Bn-Eq').length, 4);
  assert.equal(findItalianChartCharacteristicsByGroup('Artillery Coy-Eq').length, 2);
  assert.equal(findItalianChartCharacteristicsByGroup('Anti-tank Bn-Eq').length, 1);
  assert.equal(findItalianChartCharacteristicsByGroup('Anti-tank Coy-Eq').length, 1);
  assert.equal(findItalianChartCharacteristicsByGroup('Anti-air Bn-Eq').length, 2);
  assert.equal(findItalianChartCharacteristicsByGroup('Anti-air Coy-Eq').length, 1);
  assert.equal(findItalianChartCharacteristicsByGroup('Recce Bn-Eq').length, 5);
  assert.equal(findItalianChartCharacteristicsByGroup('Reconnaissance Company-Eq').length, 1);
  assert.equal(findItalianChartCharacteristicsByGroup('Engineer Battalion-Eq').length, 1);
  assert.deepEqual(
    findItalianChartCharacteristicsByGroup('Headquarters').map(entry => entry.idCode),
    ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'j'],
  );
  assert.deepEqual(
    findItalianChartCharacteristicsByGroup('Recce Bn-Eq').map(entry => entry.idCode),
    ['vv', 'ww', 'xx', 'yy', 'zz'],
  );
});

test('chart 4.46b lookup returns printed rows and rejects unknown ID codes', () => {
  assert.equal(getItalianChartUnitCharacteristics('a').assignedToeNote, 'may assign one reconnaissance TOE Strength Point');
  assert.equal(getItalianChartUnitCharacteristics('k').printedMaximumToe, '9');
  assert.equal(getItalianChartUnitCharacteristics('hh').printedCpa, '8+');
  assert.equal(getItalianChartUnitCharacteristics('jj').printedMaximumToe, '12');
  assert.equal(getItalianChartUnitCharacteristics('pp').cpa, 0);
  assert.equal(getItalianChartUnitCharacteristics('pp').printedCpa, '0');
  assert.deepEqual(getItalianChartUnitCharacteristics('vv').antiArmor, r(1));
  assert.deepEqual(getItalianChartUnitCharacteristics('vv').armorProtection, r(1));
  assert.equal(getItalianChartUnitCharacteristics('aaa').unitType, 'Reconnaissance Company-Eq');
  assert.deepEqual(getItalianChartUnitCharacteristics('bbb').closeAssaultDefensive, r(1, true));
  assert.deepEqual(getItalianChartUnitCharacteristics('bbb').maximumToe, r(1, true));
  assert.equal(getItalianChartSupportUnitCharacteristics('uu').assignedToeNote, 'may assign up to three anti-air TOE Strength Points');
  assert.throws(() => getItalianChartUnitCharacteristics('i'), /unknown or not yet transcribed/);
  assert.throws(() => getItalianChartUnitCharacteristics('o'), /unknown or not yet transcribed/);
  assert.throws(() => getItalianChartUnitCharacteristics('oo'), /unknown or not yet transcribed/);
  assert.throws(() => getItalianChartSupportUnitCharacteristics('a'), /unknown or not yet transcribed/);
});

test('chart 4.46b data validation reports no issues', () => {
  assert.deepEqual(validateItalianChartCharacteristicsData(), []);
});

test('chart 4.46b source notes are source-linked and complete', () => {
  assert.equal(ITALIAN_CHARACTERISTICS_CHART_SOURCE_NOTES.length, 5);
  for (const note of ITALIAN_CHARACTERISTICS_CHART_SOURCE_NOTES) {
    assert.ok(note.text.length > 0);
    assert.ok(['S1', 'S6.6'].includes(note.source.sourceId));
  }
  const texts = ITALIAN_CHARACTERISTICS_CHART_SOURCE_NOTES.map(note => note.text);
  assert.ok(texts.some(text => text.includes('32 rows') && text.includes('S1 PDF 169') && text.includes('S6.6 PDF 26') && text.includes('668d2b20fe9fb7541358edc6c6f5b8c2')));
  assert.ok(texts.some(text => text.includes("'30*'") && text.includes("'20*'") && text.includes("'10+'") && text.includes("'8+'")));
  assert.ok(texts.some(text => text.includes('a, d, g, h, j, k, l') && text.includes("'(1)'")));
  assert.ok(texts.some(text => text.includes('rows b, u, and bb') && text.includes('S1 PDF 136')));
});

test('chart 4.46b continuation source notes are source-linked and complete', () => {
  assert.equal(ITALIAN_CHARACTERISTICS_CHART_CONTINUATION_SOURCE_NOTES.length, 7);
  for (const note of ITALIAN_CHARACTERISTICS_CHART_CONTINUATION_SOURCE_NOTES) {
    assert.ok(note.text.length > 0);
    assert.equal(note.source.sourceId, 'S1');
    assert.equal(note.source.pdfPage, 170);
  }
  const texts = ITALIAN_CHARACTERISTICS_CHART_CONTINUATION_SOURCE_NOTES.map(note => note.text);
  assert.ok(texts.some(text => text.includes('18 continuation rows') && text.includes('jj') && text.includes('bbb') && text.includes('no row oo') && text.includes('S1 PDF 170') && text.includes('S6.6 PDF 27') && text.includes('0b02748b09e06eda257681fae260a0d4')));
  assert.ok(texts.some(text => text.includes('scan') && text.includes('black bar') && text.includes('non-data')));
  assert.ok(texts.some(text => text.includes('– = Not applicable') && text.includes('dash')));
  assert.ok(texts.some(text => text.includes('"9 +3"') && text.includes('"8AA"') && text.includes('note-line')));
  assert.ok(texts.some(text => text.includes('only row') && text.includes('CPA 0') && text.includes('"0"') && text.includes('pp') && text.includes('mid-sentence')));
  assert.ok(texts.some(text => text.includes('1/75') && text.includes('and Armor Protection Rating') && text.includes('flagged') && text.includes('human review')));
  assert.ok(texts.some(text => text.includes('aaa') && text.includes('bbb') && text.includes('S1 PDF 136')));
});

test('chart 4.46b continuation Key is transcribed verbatim with per-entry sources', () => {
  assert.equal(ITALIAN_CHARACTERISTICS_CHART_KEY.length, 10);
  assert.deepEqual(
    ITALIAN_CHARACTERISTICS_CHART_KEY.map(entry => entry.marker),
    ['column headings', '–', '( )', '*', '+', 'Note 1', 'Note 2', 'Note 3', 'Note 4', 'Note 5'],
  );
  for (const entry of ITALIAN_CHARACTERISTICS_CHART_KEY) {
    assert.ok(entry.text.length > 0);
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 170);
    assert.ok(entry.source.reference.includes(`Key entry ${entry.marker}`));
    assert.equal(entry.corroboratingSource.sourceId, 'S6.6');
    assert.equal(entry.corroboratingSource.pdfPage, 27);
  }
  const byMarker = (marker: string): string => {
    const entry = ITALIAN_CHARACTERISTICS_CHART_KEY.find(candidate => candidate.marker === marker);
    assert.ok(entry, `Key entry ${marker}`);
    return entry.text;
  };
  const headings = byMarker('column headings');
  assert.ok(headings.includes('CPA = Capability Point Allowance'));
  assert.ok(headings.includes('Close Assault Off/Def = The respective Offensive and Defensive Close Assault Ratings'));
  assert.ok(headings.includes('Maximum TOE = The maximum number of TOE Strength Points'));
  assert.ok(byMarker('–').startsWith('– = Not applicable'));
  assert.ok(byMarker('( )').includes('possess Ammo') && byMarker('( )').includes('replacement points'));
  assert.ok(byMarker('*').includes('retains this Capability Point Allowance'));
  assert.ok(byMarker('+').includes('entirely motorize'));
  assert.ok(byMarker('Note 1').includes("1/39 Game-Turn 'ww'") && byMarker('Note 1').includes('Case 20.5'));
  assert.ok(byMarker('Note 2').includes('1/75 Game-Turn') && byMarker('Note 2').includes('Case 19.8'));
  assert.ok(byMarker('Note 3').includes("Autoblinda 41's") && byMarker('Note 3').includes("Autoblinda 40's") && byMarker('Note 3').includes('BAR of 1 Left'));
  assert.ok(byMarker('Note 4').includes('75/46 anti-aircraft guns'));
  assert.ok(byMarker('Note 5').includes("''t'' ID Code units only possess and Armor Protection Rating") && byMarker('Note 5').includes('Case 14.88'));
});

test('issues #40/#41 reconciliation: all five legacy italian-characteristics rows derive from chart 4.46b unchanged', () => {
  assert.equal(ITALIAN_UNIT_CHARACTERISTICS.length, 5);
  assert.deepEqual(ITALIAN_UNIT_CHARACTERISTICS.map(entry => entry.idCode), ['b', 'u', 'bb', 'aaa', 'bbb']);
  type ChartSource = (typeof ITALIAN_CHARACTERISTICS_SOURCES)[keyof typeof ITALIAN_CHARACTERISTICS_SOURCES];
  const expectedSource = new Map<string, ChartSource>([
    ['b', ITALIAN_CHARACTERISTICS_SOURCES.headquartersAndInfantry],
    ['u', ITALIAN_CHARACTERISTICS_SOURCES.headquartersAndInfantry],
    ['bb', ITALIAN_CHARACTERISTICS_SOURCES.headquartersAndInfantry],
    ['aaa', ITALIAN_CHARACTERISTICS_SOURCES.supportUnits],
    ['bbb', ITALIAN_CHARACTERISTICS_SOURCES.supportUnits],
  ]);
  const expectedPdfPage = new Map<string, number>([['b', 169], ['u', 169], ['bb', 169], ['aaa', 170], ['bbb', 170]]);
  for (const idCode of ['b', 'u', 'bb', 'aaa', 'bbb'] as const) {
    const legacy = ITALIAN_UNIT_CHARACTERISTICS.find(entry => entry.idCode === idCode);
    const chartRow = getItalianChartUnitCharacteristics(idCode);
    assert.ok(legacy);
    assert.equal(legacy.unitType, chartRow.unitType, `${idCode} unitType`);
    assert.equal(legacy.cpa, chartRow.cpa, `${idCode} cpa`);
    assert.equal(legacy.cpaQualifier, 'none', `${idCode} cpaQualifier`);
    assert.deepEqual(legacy.antiAir, chartRow.antiAir, `${idCode} antiAir`);
    assert.deepEqual(legacy.barrage, chartRow.barrage, `${idCode} barrage`);
    assert.deepEqual(legacy.antiArmor, chartRow.antiArmor, `${idCode} antiArmor`);
    assert.deepEqual(legacy.vulnerability, chartRow.vulnerability, `${idCode} vulnerability`);
    assert.deepEqual(legacy.armorProtection, chartRow.armorProtection, `${idCode} armorProtection`);
    assert.deepEqual(legacy.closeAssaultOffensive, chartRow.closeAssaultOffensive, `${idCode} closeAssaultOffensive`);
    assert.deepEqual(legacy.closeAssaultDefensive, chartRow.closeAssaultDefensive, `${idCode} closeAssaultDefensive`);
    assert.deepEqual(legacy.maximumToe, chartRow.maximumToe, `${idCode} maximumToe`);
    assert.deepEqual(legacy.source, expectedSource.get(idCode), `${idCode} source`);
    assert.deepEqual(legacy.corroboratingSource, ITALIAN_CHARACTERISTICS_SOURCES.duplicateChart, `${idCode} corroboratingSource`);
    assert.equal(legacy.source.pdfPage, expectedPdfPage.get(idCode), `${idCode} legacy source page`);
    assert.equal(legacy.corroboratingSource.pdfPage, 136, `${idCode} legacy corroborating page`);
  }
});
