import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COMMONWEALTH_TANK_GUN_CHARACTERISTICS,
  COMMONWEALTH_TANK_GUN_SOURCES,
  COMMONWEALTH_TANK_GUN_SOURCE_NOTES,
  findCommonwealthTankGunsBySection,
  getCommonwealthTankGunCharacteristics,
  validateCommonwealthTankGunData,
  type CommonwealthTankGunCharacteristics,
} from '../../src/scenario/charts/tank-gun-characteristics-commonwealth.js';

type Rating = { value: number; parenthesized: boolean } | null;

interface ExpectedRow {
  type: string;
  section: string;
  printedCpa: string;
  cpa: number;
  antiAir: Rating;
  barrage: Rating;
  antiArmor: Rating;
  vulnerability: Rating;
  armorProtection: Rating;
  closeAssaultOffensive: Rating;
  closeAssaultDefensive: Rating;
  printedCloseAssault: string;
  fuelRate: number;
  printedBar: string;
}

const NA: Rating = null;
const r = (value: number, parenthesized = false): Rating => ({ value, parenthesized });

const expectedRows: readonly ExpectedRow[] = [
  { type: 'A9 Cruiser', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(1), barrage: NA, antiArmor: r(3), vulnerability: NA, armorProtection: NA, closeAssaultOffensive: r(3), closeAssaultDefensive: r(3), printedCloseAssault: '3/3', fuelRate: 2, printedBar: '1R' },
  { type: 'A10 Cruiser', section: 'Tank Weapon Systems', printedCpa: '15', cpa: 15, antiAir: r(1), barrage: NA, antiArmor: r(3), vulnerability: NA, armorProtection: r(2), closeAssaultOffensive: r(3), closeAssaultDefensive: r(3), printedCloseAssault: '3/3', fuelRate: 2, printedBar: '1R' },
  { type: 'A13 Cruiser', section: 'Tank Weapon Systems', printedCpa: '30', cpa: 30, antiAir: r(0), barrage: NA, antiArmor: r(3), vulnerability: NA, armorProtection: r(2), closeAssaultOffensive: r(2), closeAssaultDefensive: r(3), printedCloseAssault: '2/3', fuelRate: 2, printedBar: '1R' },
  { type: 'Churchill II', section: 'Tank Weapon Systems', printedCpa: '15', cpa: 15, antiAir: r(1), barrage: NA, antiArmor: r(6), vulnerability: NA, armorProtection: r(7), closeAssaultOffensive: r(5), closeAssaultDefensive: r(6), printedCloseAssault: '5/6', fuelRate: 7, printedBar: '0' },
  { type: 'Crusader Mk.I', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(1), barrage: NA, antiArmor: r(3), vulnerability: NA, armorProtection: r(3), closeAssaultOffensive: r(3), closeAssaultDefensive: r(4), printedCloseAssault: '3/4', fuelRate: 3, printedBar: '1R' },
  { type: 'Crusader Mk.II', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(1), barrage: NA, antiArmor: r(3), vulnerability: NA, armorProtection: r(4), closeAssaultOffensive: r(4), closeAssaultDefensive: r(4), printedCloseAssault: '4/4', fuelRate: 3, printedBar: '1R' },
  { type: 'Crusader Mk.III', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(1), barrage: NA, antiArmor: r(6), vulnerability: NA, armorProtection: r(4), closeAssaultOffensive: r(4), closeAssaultDefensive: r(5), printedCloseAssault: '4/5', fuelRate: 3, printedBar: '1R' },
  { type: 'Grant M3*', section: 'Tank Weapon Systems', printedCpa: '20', cpa: 20, antiAir: r(1), barrage: NA, antiArmor: r(7), vulnerability: NA, armorProtection: r(4), closeAssaultOffensive: r(6), closeAssaultDefensive: r(5), printedCloseAssault: '6/5', fuelRate: 7, printedBar: '0' },
  { type: 'Mark VI Light', section: 'Tank Weapon Systems', printedCpa: '35', cpa: 35, antiAir: r(1), barrage: NA, antiArmor: r(0), vulnerability: NA, armorProtection: r(1), closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedCloseAssault: '2/2', fuelRate: 1, printedBar: '0' },
  { type: 'Matilda Mk.II', section: 'Tank Weapon Systems', printedCpa: '15', cpa: 15, antiAir: r(0), barrage: NA, antiArmor: r(3), vulnerability: NA, armorProtection: r(6), closeAssaultOffensive: r(3), closeAssaultDefensive: r(4), printedCloseAssault: '3/4', fuelRate: 3, printedBar: '1R' },
  { type: 'Sherman*', section: 'Tank Weapon Systems', printedCpa: '20', cpa: 20, antiAir: r(1), barrage: NA, antiArmor: r(6), vulnerability: NA, armorProtection: r(6), closeAssaultOffensive: r(5), closeAssaultDefensive: r(5), printedCloseAssault: '5/5', fuelRate: 6, printedBar: '0' },
  { type: 'Stuart M3*', section: 'Tank Weapon Systems', printedCpa: '35', cpa: 35, antiAir: r(1), barrage: NA, antiArmor: r(4), vulnerability: NA, armorProtection: r(3), closeAssaultOffensive: r(4), closeAssaultDefensive: r(4), printedCloseAssault: '4/4', fuelRate: 4, printedBar: '0' },
  { type: 'Valentine Mk.II', section: 'Tank Weapon Systems', printedCpa: '15', cpa: 15, antiAir: r(0), barrage: NA, antiArmor: r(3), vulnerability: NA, armorProtection: r(5), closeAssaultOffensive: r(3), closeAssaultDefensive: r(4), printedCloseAssault: '3/4', fuelRate: 3, printedBar: '0' },
  { type: 'Scorpion†', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(0), barrage: NA, antiArmor: r(0), vulnerability: NA, armorProtection: r(7), closeAssaultOffensive: r(0), closeAssaultDefensive: r(2, true), printedCloseAssault: '0/(2)', fuelRate: 3, printedBar: '1L' },
  { type: '18-pounder Gun', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(7), antiArmor: r(2, true), vulnerability: r(4), armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(1), printedCloseAssault: '0/1', fuelRate: 1, printedBar: '–' },
  { type: '18/25-pounder Gun', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(8), antiArmor: r(2), vulnerability: r(5), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedBar: '–' },
  { type: '25-pounder Gun', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(8), antiArmor: r(5), vulnerability: r(6), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedBar: '–' },
  { type: '4.5″ Gun', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(11), antiArmor: r(1), vulnerability: r(9), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedBar: '–' },
  { type: '5.5″ Gun/Howitzer', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(15), antiArmor: r(1), vulnerability: r(7), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedBar: '–' },
  { type: '60-pounder Gun', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(12), antiArmor: r(1), vulnerability: r(7), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedBar: '–' },
  { type: 'SP 25-pounder Gun‡', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(8), antiArmor: r(4), vulnerability: r(3), armorProtection: r(5), closeAssaultOffensive: r(2), closeAssaultDefensive: r(1), printedCloseAssault: '2/1', fuelRate: 3, printedBar: '2R' },
  { type: '3.7″ Howitzer', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(7), antiArmor: r(0), vulnerability: r(3), armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(0), printedCloseAssault: '0/0', fuelRate: 1, printedBar: '–' },
  { type: '4.5″ Howitzer', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(9), antiArmor: r(0), vulnerability: r(3), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedBar: '–' },
  { type: '6″ Howitzer', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(15), antiArmor: r(1), vulnerability: r(5), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedBar: '–' },
  { type: '155mm Howitzer', section: 'Artillery', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(15), antiArmor: r(1), vulnerability: r(6), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedBar: '–' },
  { type: '105mm SP Howitzer‡', section: 'Artillery', printedCpa: '20', cpa: 20, antiAir: r(1), barrage: r(9), antiArmor: r(2), vulnerability: r(4), armorProtection: r(4), closeAssaultOffensive: r(2), closeAssaultDefensive: r(3), printedCloseAssault: '2/3', fuelRate: 3, printedBar: '0' },
];

const project = (row: CommonwealthTankGunCharacteristics): ExpectedRow => ({
  type: row.type,
  section: row.section,
  printedCpa: row.printedCpa,
  cpa: row.cpa,
  antiAir: row.antiAir,
  barrage: row.barrage,
  antiArmor: row.antiArmor,
  vulnerability: row.vulnerability,
  armorProtection: row.armorProtection,
  closeAssaultOffensive: row.closeAssaultOffensive,
  closeAssaultDefensive: row.closeAssaultDefensive,
  printedCloseAssault: row.printedCloseAssault,
  fuelRate: row.fuelRate,
  printedBar: row.printedBar,
});

test('chart 4.47 sources are exact', () => {
  assert.deepEqual(COMMONWEALTH_TANK_GUN_SOURCES.chart, {
    sourceId: 'S1',
    pdfPage: 179,
    reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, upper page region, Tank Weapon Systems and Artillery rows',
  });
  assert.deepEqual(COMMONWEALTH_TANK_GUN_SOURCES.duplicateChart, {
    sourceId: 'S6.5',
    pdfPage: 27,
    reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, Tank Weapon Systems and Artillery rows (duplicate printing)',
  });
  assert.deepEqual(COMMONWEALTH_TANK_GUN_SOURCES.secondDuplicateChart, {
    sourceId: 'S6.6',
    pdfPage: 36,
    reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, Tank Weapon Systems and Artillery rows (duplicate printing; 150-DPI render pixel-identical to S1 PDF 179, md5 dff70794996537a65a0cdaec2778114e)',
  });
});

test('chart 4.47 tank and artillery rows match the bounded transcription', () => {
  assert.equal(COMMONWEALTH_TANK_GUN_CHARACTERISTICS.length, 26);
  assert.deepEqual(COMMONWEALTH_TANK_GUN_CHARACTERISTICS.map(project), expectedRows);
});

test('every chart 4.47 row carries its S1/179 + S6.5/27 references naming the row', () => {
  for (const row of COMMONWEALTH_TANK_GUN_CHARACTERISTICS) {
    assert.equal(row.source.sourceId, 'S1');
    assert.equal(row.source.pdfPage, 179, `${row.type} source page`);
    assert.ok(row.source.reference.includes(`row "${row.type}"`), `${row.type} source reference`);
    assert.equal(row.corroboratingSource.sourceId, 'S6.5');
    assert.equal(row.corroboratingSource.pdfPage, 27, `${row.type} corroborating page`);
    assert.ok(row.corroboratingSource.reference.includes(`row "${row.type}"`), `${row.type} corroborating reference`);
  }
});

test('chart 4.47 section counts and order are complete', () => {
  const tanks = findCommonwealthTankGunsBySection('Tank Weapon Systems');
  const artillery = findCommonwealthTankGunsBySection('Artillery');
  assert.equal(tanks.length, 14);
  assert.equal(artillery.length, 12);
  assert.deepEqual(tanks.map(entry => entry.type), [
    'A9 Cruiser', 'A10 Cruiser', 'A13 Cruiser', 'Churchill II', 'Crusader Mk.I', 'Crusader Mk.II', 'Crusader Mk.III',
    'Grant M3*', 'Mark VI Light', 'Matilda Mk.II', 'Sherman*', 'Stuart M3*', 'Valentine Mk.II', 'Scorpion†',
  ]);
  assert.deepEqual(artillery.map(entry => entry.type), [
    '18-pounder Gun', '18/25-pounder Gun', '25-pounder Gun', '4.5″ Gun', '5.5″ Gun/Howitzer', '60-pounder Gun',
    'SP 25-pounder Gun‡', '3.7″ Howitzer', '4.5″ Howitzer', '6″ Howitzer', '155mm Howitzer', '105mm SP Howitzer‡',
  ]);
});

test('chart 4.47 tank rows print a dashed barrage column; artillery rows print a dashed anti-air column except the two SP rows', () => {
  for (const row of COMMONWEALTH_TANK_GUN_CHARACTERISTICS) {
    if (row.section === 'Tank Weapon Systems') {
      assert.equal(row.barrage, null, `${row.type} barrage`);
    } else if (row.type !== '105mm SP Howitzer‡') {
      assert.equal(row.antiAir, null, `${row.type} antiAir`);
    }
  }
  assert.deepEqual(getCommonwealthTankGunCharacteristics('105mm SP Howitzer‡').antiAir, { value: 1, parenthesized: false });
  assert.equal(getCommonwealthTankGunCharacteristics('SP 25-pounder Gun‡').antiAir, null);
});

test('chart 4.47 lookup returns printed rows and rejects unknown types', () => {
  assert.equal(getCommonwealthTankGunCharacteristics('Scorpion†').printedBar, '1L');
  assert.equal(getCommonwealthTankGunCharacteristics('Scorpion†').printedCloseAssault, '0/(2)');
  assert.deepEqual(getCommonwealthTankGunCharacteristics('Scorpion†').closeAssaultDefensive, { value: 2, parenthesized: true });
  assert.deepEqual(getCommonwealthTankGunCharacteristics('18-pounder Gun').antiArmor, { value: 2, parenthesized: true });
  assert.equal(getCommonwealthTankGunCharacteristics('SP 25-pounder Gun‡').printedBar, '2R');
  assert.equal(getCommonwealthTankGunCharacteristics('Sherman*').type, 'Sherman*');
  assert.equal(getCommonwealthTankGunCharacteristics('Grant M3*').fuelRate, 7);
  assert.equal(getCommonwealthTankGunCharacteristics('Churchill II').armorProtection?.value, 7);
  assert.equal(getCommonwealthTankGunCharacteristics('105mm SP Howitzer‡').cpa, 20);
  assert.throws(() => getCommonwealthTankGunCharacteristics('Churchill III'), /unknown or not yet transcribed/);
  assert.throws(() => getCommonwealthTankGunCharacteristics('2-pounder'), /unknown or not yet transcribed/);
  assert.throws(() => getCommonwealthTankGunCharacteristics('Matilda'), /unknown or not yet transcribed/);
});

test('chart 4.47 data validation reports no issues', () => {
  assert.deepEqual(validateCommonwealthTankGunData(), []);
});

test('chart 4.47 source notes are source-linked and complete', () => {
  assert.equal(COMMONWEALTH_TANK_GUN_SOURCE_NOTES.length, 7);
  for (const note of COMMONWEALTH_TANK_GUN_SOURCE_NOTES) {
    assert.ok(note.text.length > 0);
    assert.ok(['S1', 'S6.5', 'S6.6'].includes(note.source.sourceId));
  }
  const texts = COMMONWEALTH_TANK_GUN_SOURCE_NOTES.map(note => note.text);
  assert.ok(texts.some(text => text.includes('26 rows') && text.includes('S1 PDF 179') && text.includes('S6.5 PDF 27') && text.includes('Anti-tank') && text.includes('Anti-air')));
  assert.ok(texts.some(text => text.includes('S6.6 PDF 36') && text.includes('dff70794996537a65a0cdaec2778114e')));
  assert.ok(texts.some(text => text.includes('BAR*') && text.includes('Fuel Rate')));
  assert.ok(texts.some(text => text.includes("'Grant M3*'") && text.includes("'Scorpion†'") && text.includes("'SP 25-pounder Gun‡'")));
  assert.ok(texts.some(text => text.includes("'(2)'") && text.includes("'0/(2)'")));
  assert.ok(texts.some(text => text.includes("'1R'") && text.includes("'1L'") && text.includes("'2R'")));
  assert.ok(texts.some(text => text.includes('Churchill II') && text.includes('Crusader Mk.III') && text.includes('Matilda Mk.II')));
});
