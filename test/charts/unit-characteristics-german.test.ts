import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GERMAN_CHARACTERISTICS_SOURCES,
  GERMAN_CHARACTERISTICS_SOURCE_NOTES,
  GERMAN_UNIT_CHARACTERISTICS,
  findGermanCharacteristicsByGroup,
  getGermanUnitCharacteristics,
  validateGermanCharacteristicsData,
  type GermanUnitCharacteristics,
} from '../../src/scenario/charts/unit-characteristics-german.js';

type Rating = { value: number; parenthesized: boolean } | null;

interface ExpectedRow {
  idCode: string;
  printedIdCode: string;
  unitType: string;
  printedCpa: string;
  cpa: number;
  corroboratingPrintedCpa?: string;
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
  { idCode: 'a', printedIdCode: 'a', unitType: 'Headquarters', printedCpa: '60', cpa: 60, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '–', maximumToe: NA, assignedToeNote: null },
  { idCode: 'b', printedIdCode: 'b*', unitType: 'Headquarters', printedCpa: '30', cpa: 30, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '–', maximumToe: NA, assignedToeNote: null },
  { idCode: 'c', printedIdCode: 'c', unitType: 'Headquarters', printedCpa: '30†', cpa: 30, corroboratingPrintedCpa: '30 **', antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '(1)', maximumToe: r(1, true), assignedToeNote: 'may assign one tank TOE Strength Point' },
  { idCode: 'd', printedIdCode: 'd', unitType: 'Headquarters', printedCpa: '30†', cpa: 30, corroboratingPrintedCpa: '30 **', antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: 'may assign one artillery TOE Strength Point' },
  { idCode: 'e', printedIdCode: 'e*', unitType: 'Headquarters', printedCpa: '30', cpa: 30, antiAir: r(1), barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(1, true), printedMaximumToe: '3', maximumToe: r(3), assignedToeNote: null },
  { idCode: 'f', printedIdCode: 'f', unitType: 'Tank Bn-Equivalent', printedCpa: '25', cpa: 25, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedMaximumToe: '15', maximumToe: r(15), assignedToeNote: 'may assign up to fifteen tank TOE Strength Points' },
  { idCode: 'g', printedIdCode: 'g', unitType: 'Infantry Bn-Equivalents', printedCpa: '25', cpa: 25, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(3), closeAssaultDefensive: r(2), printedMaximumToe: '7', maximumToe: r(7), assignedToeNote: null },
  { idCode: 'h', printedIdCode: 'h', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(3), closeAssaultDefensive: r(5), printedMaximumToe: '7', maximumToe: r(7), assignedToeNote: 'may assign one paradroppable artillery TOE Strength Point' },
  { idCode: 'j', printedIdCode: 'j', unitType: 'Infantry Bn-Equivalents', printedCpa: '10+‡', cpa: 10, antiAir: NA, barrage: NA, antiArmor: r(1), vulnerability: NA, armorProtection: r(1), closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '7', maximumToe: r(7), assignedToeNote: null },
  { idCode: 'k', printedIdCode: 'k', unitType: 'Infantry Bn-Equivalents', printedCpa: '10+', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '7', maximumToe: r(7), assignedToeNote: null },
  { idCode: 'l', printedIdCode: 'l', unitType: 'Infantry Bn-Equivalents', printedCpa: '10', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(2), printedMaximumToe: '7', maximumToe: r(7), assignedToeNote: null },
  { idCode: 'm', printedIdCode: 'm', unitType: 'Infantry Bn-Equivalents', printedCpa: '10+', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '4', maximumToe: r(4), assignedToeNote: null },
  { idCode: 'n', printedIdCode: 'n', unitType: 'Infantry Bn-Equivalents', printedCpa: '8+', cpa: 8, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(4), closeAssaultDefensive: r(6), printedMaximumToe: '9', maximumToe: r(9), assignedToeNote: null },
  { idCode: 'p', printedIdCode: 'p', unitType: 'Infantry Bn-Equivalents', printedCpa: '8+', cpa: 8, antiAir: r(1), barrage: NA, antiArmor: r(1), vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(5), closeAssaultDefensive: r(7), printedMaximumToe: '4', maximumToe: r(4), assignedToeNote: null },
  { idCode: 'q', printedIdCode: 'q', unitType: 'Infantry Bn-Equivalents', printedCpa: '8+', cpa: 8, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(4), closeAssaultDefensive: r(6), printedMaximumToe: '4', maximumToe: r(4), assignedToeNote: null },
  { idCode: 'r', printedIdCode: 'r', unitType: 'Infantry Company-Equivalents', printedCpa: '25', cpa: 25, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
  { idCode: 's', printedIdCode: 's', unitType: 'Infantry Company-Equivalents', printedCpa: '10', cpa: 10, antiAir: NA, barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedMaximumToe: '2', maximumToe: r(2), assignedToeNote: null },
  { idCode: 't', printedIdCode: 't', unitType: 'Infantry Company-Equivalents', printedCpa: '8', cpa: 8, antiAir: r(1), barrage: NA, antiArmor: NA, vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(5), closeAssaultDefensive: r(7), printedMaximumToe: '1', maximumToe: r(1), assignedToeNote: null },
];

const project = (row: GermanUnitCharacteristics): ExpectedRow => ({
  idCode: row.idCode,
  printedIdCode: row.printedIdCode,
  unitType: row.unitType,
  printedCpa: row.printedCpa,
  cpa: row.cpa,
  ...(row.corroboratingPrintedCpa !== undefined ? { corroboratingPrintedCpa: row.corroboratingPrintedCpa } : {}),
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

test('chart 4.46c sources are exact', () => {
  assert.deepEqual(GERMAN_CHARACTERISTICS_SOURCES.chart, {
    sourceId: 'S1',
    pdfPage: 171,
    reference: 'chart 4.46c German Unit Characteristics Chart, upper page region, rows a–t (Headquarters, Tank Bn-Eq, Infantry Bn-Eq, Infantry Coy-Eq; the Artillery Bn-Eq block starting at row u is out of scope)',
  });
  assert.deepEqual(GERMAN_CHARACTERISTICS_SOURCES.duplicateChart, {
    sourceId: 'S6.6',
    pdfPage: 28,
    reference: 'chart 4.46c German Unit Characteristics Chart, upper page region, rows a–t (duplicate printing; rendered page image pixel-identical to S1 PDF 171)',
  });
  assert.deepEqual(GERMAN_CHARACTERISTICS_SOURCES.duplicatePrinting, {
    sourceId: 'S6.5',
    pdfPage: 26,
    reference: 'chart 4.46c German Unit Characteristics Chart, rows a–t (second duplicate printing)',
  });
  assert.deepEqual(GERMAN_CHARACTERISTICS_SOURCES.key, {
    sourceId: 'S1',
    pdfPage: 171,
    reference: 'chart 4.46c Key/footnote block at the bottom of the page defining CPA, Anti-Air, Barrage, Anti-Armor, Vulnerability, Armor Prtctn, Close Assault Off/Def, Maximum TOE and the *, **, ‡, + markers (out of scope for this transcription)',
  });
});

test('chart 4.46c rows a–t match the bounded transcription', () => {
  assert.equal(GERMAN_UNIT_CHARACTERISTICS.length, 18);
  assert.deepEqual(GERMAN_UNIT_CHARACTERISTICS.map(project), expectedRows);
});

test('chart 4.46c barrage and vulnerability columns print only dashes', () => {
  for (const row of GERMAN_UNIT_CHARACTERISTICS) {
    assert.equal(row.barrage, null, `${row.idCode} barrage`);
    assert.equal(row.vulnerability, null, `${row.idCode} vulnerability`);
  }
});

test('every chart 4.46c row carries S1 PDF 171, S6.6 PDF 28, and S6.5 PDF 26 references', () => {
  for (const row of GERMAN_UNIT_CHARACTERISTICS) {
    assert.equal(row.source.sourceId, 'S1');
    assert.equal(row.source.pdfPage, 171);
    assert.ok(row.source.reference.includes(`row ${row.idCode}`), `${row.idCode} source reference`);
    assert.equal(row.corroboratingSource.sourceId, 'S6.6');
    assert.equal(row.corroboratingSource.pdfPage, 28);
    assert.ok(row.corroboratingSource.reference.includes(`row ${row.idCode}`), `${row.idCode} corroborating S6.6 reference`);
    assert.equal(row.corroboratingSourceS65.sourceId, 'S6.5');
    assert.equal(row.corroboratingSourceS65.pdfPage, 26);
    assert.ok(row.corroboratingSourceS65.reference.includes(`row ${row.idCode}`), `${row.idCode} corroborating S6.5 reference`);
  }
});

test('chart 4.46c unit-group counts are complete', () => {
  assert.equal(findGermanCharacteristicsByGroup('Headquarters').length, 5);
  assert.equal(findGermanCharacteristicsByGroup('Tank Bn-Equivalent').length, 1);
  assert.equal(findGermanCharacteristicsByGroup('Infantry Bn-Equivalents').length, 9);
  assert.equal(findGermanCharacteristicsByGroup('Infantry Company-Equivalents').length, 3);
  assert.deepEqual(
    findGermanCharacteristicsByGroup('Headquarters').map(entry => entry.idCode),
    ['a', 'b', 'c', 'd', 'e'],
  );
  assert.deepEqual(
    findGermanCharacteristicsByGroup('Infantry Bn-Equivalents').map(entry => entry.idCode),
    ['g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'q'],
  );
});

test('chart 4.46c lookup returns printed rows and rejects unknown or out-of-scope ID codes', () => {
  assert.equal(getGermanUnitCharacteristics('j').printedCpa, '10+‡');
  assert.equal(getGermanUnitCharacteristics('c').corroboratingPrintedCpa, '30 **');
  assert.equal(getGermanUnitCharacteristics('b').printedIdCode, 'b*');
  assert.equal(getGermanUnitCharacteristics('e').printedIdCode, 'e*');
  assert.equal(getGermanUnitCharacteristics('f').assignedToeNote, 'may assign up to fifteen tank TOE Strength Points');
  assert.throws(() => getGermanUnitCharacteristics('i'), /unknown or not yet transcribed/);
  assert.throws(() => getGermanUnitCharacteristics('u'), /unknown or not yet transcribed/);
});

test('chart 4.46c data validation reports no issues', () => {
  assert.deepEqual(validateGermanCharacteristicsData(), []);
});

test('chart 4.46c source notes are source-linked and complete', () => {
  assert.equal(GERMAN_CHARACTERISTICS_SOURCE_NOTES.length, 5);
  for (const note of GERMAN_CHARACTERISTICS_SOURCE_NOTES) {
    assert.ok(note.text.length > 0);
    assert.ok(['S1', 'S6.6', 'S6.5'].includes(note.source.sourceId));
  }
  const texts = GERMAN_CHARACTERISTICS_SOURCE_NOTES.map(note => note.text);
  assert.ok(texts.some(text => text.includes('18 in-scope rows') && text.includes('S1 PDF 171') && text.includes('S6.6 PDF 28') && text.includes('S6.5 PDF 26')));
  assert.ok(texts.some(text => text.includes("'30†'") && text.includes("'30 **'")));
  assert.ok(texts.some(text => text.includes("'10+‡'") && text.includes("'b*'") && text.includes("'e*'")));
  assert.ok(texts.some(text => text.includes("'(1)'")));
  assert.ok(texts.some(text => text.includes('rows c, d, f, and h')));
});
