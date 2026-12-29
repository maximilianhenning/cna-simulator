import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ITALIAN_CHARACTERISTICS_CHART_SOURCE_NOTES,
  ITALIAN_CHARACTERISTICS_CHART_SOURCES,
  ITALIAN_CHART_UNIT_CHARACTERISTICS,
  findItalianChartCharacteristicsByGroup,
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
    reference: 'chart 4.46b Italian Unit Characteristics Chart continuation page and Key defining footnote markers (out of scope for this transcription)',
  });
});

test('chart 4.46b rows a–hh match the bounded transcription', () => {
  assert.equal(ITALIAN_CHART_UNIT_CHARACTERISTICS.length, 32);
  assert.deepEqual(ITALIAN_CHART_UNIT_CHARACTERISTICS.map(project), expectedRows);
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

test('chart 4.46b unit-group counts are complete', () => {
  assert.equal(findItalianChartCharacteristicsByGroup('Headquarters').length, 9);
  assert.equal(findItalianChartCharacteristicsByGroup('Tank Bn-Eq').length, 2);
  assert.equal(findItalianChartCharacteristicsByGroup('Infantry Bde-Eq').length, 1);
  assert.equal(findItalianChartCharacteristicsByGroup('Infantry Bn-Eq').length, 14);
  assert.equal(findItalianChartCharacteristicsByGroup('Infantry Coy-Eq').length, 6);
  assert.deepEqual(
    findItalianChartCharacteristicsByGroup('Headquarters').map(entry => entry.idCode),
    ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'j'],
  );
});

test('chart 4.46b lookup returns printed rows and rejects unknown ID codes', () => {
  assert.equal(getItalianChartUnitCharacteristics('a').assignedToeNote, 'may assign one reconnaissance TOE Strength Point');
  assert.equal(getItalianChartUnitCharacteristics('k').printedMaximumToe, '9');
  assert.equal(getItalianChartUnitCharacteristics('hh').printedCpa, '8+');
  assert.throws(() => getItalianChartUnitCharacteristics('i'), /unknown or not yet transcribed/);
  assert.throws(() => getItalianChartUnitCharacteristics('o'), /unknown or not yet transcribed/);
  assert.throws(() => getItalianChartUnitCharacteristics('aaa'), /unknown or not yet transcribed/);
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

test('issue #40 reconciliation: legacy italian-characteristics rows b/u/bb derive from chart 4.46b unchanged', () => {
  assert.equal(ITALIAN_UNIT_CHARACTERISTICS.length, 5);
  assert.deepEqual(ITALIAN_UNIT_CHARACTERISTICS.map(entry => entry.idCode), ['b', 'u', 'bb', 'aaa', 'bbb']);
  for (const idCode of ['b', 'u', 'bb'] as const) {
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
    assert.deepEqual(legacy.source, ITALIAN_CHARACTERISTICS_SOURCES.headquartersAndInfantry, `${idCode} source`);
    assert.deepEqual(legacy.corroboratingSource, ITALIAN_CHARACTERISTICS_SOURCES.duplicateChart, `${idCode} corroboratingSource`);
    assert.equal(legacy.source.pdfPage, 169, `${idCode} legacy source page`);
    assert.equal(legacy.corroboratingSource.pdfPage, 136, `${idCode} legacy corroborating page`);
  }
});
