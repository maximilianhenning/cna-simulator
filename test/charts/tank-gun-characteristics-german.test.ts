import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GERMAN_TANK_GUN_CHART_KEY,
  GERMAN_TANK_GUN_CHARACTERISTICS,
  GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS,
  GERMAN_TANK_GUN_FOOTNOTE_TEXT,
  GERMAN_TANK_GUN_SOURCES,
  GERMAN_TANK_GUN_SOURCE_NOTES,
  findGermanTankGunsBySection,
  getGermanTankGunCharacteristics,
  validateGermanTankGunData,
  type GermanTankGunCharacteristics,
} from '../../src/scenario/charts/tank-gun-characteristics-german.js';

type Rating = { value: number; parenthesized: boolean } | null;

interface ExpectedRow {
  type: string;
  section: string;
  printedCpa: string;
  cpa: number;
  antiAir: Rating;
  barrage: Rating;
  antiArmor: Rating;
  printedAntiArmor: string;
  vulnerability: Rating;
  armorProtection: Rating;
  printedArmorProtection: string;
  closeAssaultOffensive: Rating;
  closeAssaultDefensive: Rating;
  printedCloseAssault: string;
  fuelRate: number | null;
  printedFuelRate: string;
  printedBar: string;
}

const NA: Rating = null;
const r = (value: number, parenthesized = false): Rating => ({ value, parenthesized });

const expectedRows: readonly ExpectedRow[] = [
  { type: 'PZ I', section: 'Tank Weapon Systems', printedCpa: '24', cpa: 24, antiAir: r(1), barrage: NA, antiArmor: r(0), printedAntiArmor: '0', vulnerability: NA, armorProtection: r(1), printedArmorProtection: '1', closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedCloseAssault: '2/2', fuelRate: 2, printedFuelRate: '2', printedBar: '0' },
  { type: 'Pz II', section: 'Tank Weapon Systems', printedCpa: '35', cpa: 35, antiAir: r(0), barrage: NA, antiArmor: r(1), printedAntiArmor: '1', vulnerability: NA, armorProtection: r(2), printedArmorProtection: '2', closeAssaultOffensive: r(2), closeAssaultDefensive: r(3), printedCloseAssault: '2/3', fuelRate: 2, printedFuelRate: '2', printedBar: '0' },
  { type: 'Pz III E', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(1), barrage: NA, antiArmor: r(4), printedAntiArmor: '4', vulnerability: r(3), armorProtection: NA, printedArmorProtection: '4/4', closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedCloseAssault: '3', fuelRate: null, printedFuelRate: '4/4', printedBar: '3' },
  { type: 'Pz III H', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(1), barrage: NA, antiArmor: r(4), printedAntiArmor: '4', vulnerability: NA, armorProtection: r(4), printedArmorProtection: '4', closeAssaultOffensive: r(4), closeAssaultDefensive: r(4), printedCloseAssault: '4/4', fuelRate: 3, printedFuelRate: '3', printedBar: '0' },
  { type: 'Pz III J(Special)', section: 'Tank Weapon Systems', printedCpa: '26', cpa: 26, antiAir: r(1), barrage: NA, antiArmor: r(6), printedAntiArmor: '6', vulnerability: NA, armorProtection: r(4), printedArmorProtection: '4', closeAssaultOffensive: r(7), closeAssaultDefensive: r(5), printedCloseAssault: '7/5', fuelRate: 3, printedFuelRate: '3', printedBar: '0' },
  { type: 'Pz IV D', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(1), barrage: NA, antiArmor: r(6), printedAntiArmor: '6', vulnerability: NA, armorProtection: r(3), printedArmorProtection: '3', closeAssaultOffensive: r(5), closeAssaultDefensive: r(4), printedCloseAssault: '5/4', fuelRate: 4, printedFuelRate: '4', printedBar: '0' },
  { type: 'Pz IV E', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(1), barrage: NA, antiArmor: r(6), printedAntiArmor: '6', vulnerability: NA, armorProtection: r(3), printedArmorProtection: '3', closeAssaultOffensive: r(5), closeAssaultDefensive: r(5), printedCloseAssault: '5/5', fuelRate: 4, printedFuelRate: '4', printedBar: '0' },
  { type: 'Pz IV F₂ (Special)', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(1), barrage: NA, antiArmor: r(8), printedAntiArmor: '8', vulnerability: NA, armorProtection: r(4), printedArmorProtection: '4', closeAssaultOffensive: r(6), closeAssaultDefensive: r(5), printedCloseAssault: '6/5', fuelRate: 4, printedFuelRate: '4', printedBar: '0' },
  { type: '7.5 cm(IG18) Light Infantry Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(6), antiArmor: r(3), printedAntiArmor: '3**', vulnerability: r(2), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '10.5cm(K18) Medium Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(9), antiArmor: r(1), printedAntiArmor: '1', vulnerability: r(9), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '10.5cm(leFH18) Light Field Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(9), antiArmor: r(2), printedAntiArmor: '2', vulnerability: r(5), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '10.5cm SP K18 Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(9), antiArmor: r(2), printedAntiArmor: '2', vulnerability: r(4), armorProtection: r(2), printedArmorProtection: '2', closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedCloseAssault: '2/2', fuelRate: 2, printedFuelRate: '2', printedBar: '0' },
  { type: '149mm Vichy French', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(10), antiArmor: r(1), printedAntiArmor: '1', vulnerability: r(5), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(0), closeAssaultDefensive: r(1), printedCloseAssault: '0/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '15cm (sIG33) Medium Infantry Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(14), antiArmor: r(1), printedAntiArmor: '1', vulnerability: r(2), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '15cm(sFH18) Medium Field Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(15), antiArmor: r(1), printedAntiArmor: '1', vulnerability: r(7), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(0), closeAssaultDefensive: r(1), printedCloseAssault: '0/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '15cm(K18) Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(15), antiArmor: r(1), printedAntiArmor: '1', vulnerability: r(11), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '15cm SP Gun', section: 'Gun Weapon Systems', printedCpa: '25', cpa: 25, antiAir: NA, barrage: r(14), antiArmor: r(1), printedAntiArmor: '1', vulnerability: r(2), armorProtection: r(2), printedArmorProtection: '2', closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedCloseAssault: '2/2', fuelRate: 2, printedFuelRate: '2', printedBar: '0' },
  { type: '155mm (french) 1915 short', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(13), antiArmor: r(0), printedAntiArmor: '0', vulnerability: r(5), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '17cm (K18) Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(15), antiArmor: r(0), printedAntiArmor: '0', vulnerability: r(13), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '21cm (mrs18) Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(18), antiArmor: r(0), printedAntiArmor: '0', vulnerability: r(8), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '2.8cm s.Pz.B.41…', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: r(4), printedAntiArmor: '4', vulnerability: r(2), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '3.7cm Pak 35/36', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: r(2), printedAntiArmor: '2', vulnerability: r(1), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '5cm Pak 38', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: r(5), printedAntiArmor: '5', vulnerability: r(2), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1.5), closeAssaultDefensive: r(1), printedCloseAssault: '1½/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: '7.62cm Pak(R)***', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '–', cpa: 0, antiAir: NA, barrage: r(9), antiArmor: r(2), printedAntiArmor: '2', vulnerability: NA, armorProtection: NA, printedArmorProtection: '1/1', closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedCloseAssault: '1', fuelRate: null, printedFuelRate: '–', printedBar: '' },
  { type: 'Pzjg 1 (SP)****', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '30', cpa: 30, antiAir: NA, barrage: NA, antiArmor: r(4), printedAntiArmor: '4', vulnerability: r(2), armorProtection: r(1), printedArmorProtection: '1', closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedCloseAssault: '2/2', fuelRate: 1, printedFuelRate: '1', printedBar: '0' },
  { type: 'Marder III (SP)', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '–', cpa: 0, antiAir: NA, barrage: r(9), antiArmor: r(2), printedAntiArmor: '2', vulnerability: r(2), armorProtection: NA, printedArmorProtection: '2/2', closeAssaultOffensive: NA, closeAssaultDefensive: NA, printedCloseAssault: '2', fuelRate: null, printedFuelRate: '–', printedBar: '' },
  { type: 'Light (20mm & 37mm Flak)', section: 'Anti-Air (Gun) Weapon Systems', printedCpa: '15', cpa: 15, antiAir: r(1), barrage: NA, antiArmor: r(1, true), printedAntiArmor: '(1)', vulnerability: r(1, true), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(1, true), closeAssaultDefensive: r(1, true), printedCloseAssault: '(1)/(1)', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
  { type: 'Heavy (88mm Flak)', section: 'Anti-Air (Gun) Weapon Systems', printedCpa: '15', cpa: 15, antiAir: r(3), barrage: NA, antiArmor: r(13), printedAntiArmor: '13', vulnerability: r(2), armorProtection: NA, printedArmorProtection: '–', closeAssaultOffensive: r(2), closeAssaultDefensive: r(1), printedCloseAssault: '2/1', fuelRate: 1, printedFuelRate: '1', printedBar: '–' },
];

const project = (row: GermanTankGunCharacteristics): ExpectedRow => ({
  type: row.type,
  section: row.section,
  printedCpa: row.printedCpa,
  cpa: row.cpa,
  antiAir: row.antiAir,
  barrage: row.barrage,
  antiArmor: row.antiArmor,
  printedAntiArmor: row.printedAntiArmor,
  vulnerability: row.vulnerability,
  armorProtection: row.armorProtection,
  printedArmorProtection: row.printedArmorProtection,
  closeAssaultOffensive: row.closeAssaultOffensive,
  closeAssaultDefensive: row.closeAssaultDefensive,
  printedCloseAssault: row.printedCloseAssault,
  fuelRate: row.fuelRate,
  printedFuelRate: row.printedFuelRate,
  printedBar: row.printedBar,
});

test('chart 4.49 sources are exact', () => {
  assert.deepEqual(GERMAN_TANK_GUN_SOURCES.chart, {
    sourceId: 'S1',
    pdfPage: 173,
    reference: 'chart 4.49 German Tank and Gun Characteristics Chart, upper page region, Tank Weapon Systems and Gun Weapon Systems rows',
  });
  assert.deepEqual(GERMAN_TANK_GUN_SOURCES.duplicateChart, {
    sourceId: 'S6.6',
    pdfPage: 30,
    reference: 'chart 4.49 German Tank and Gun Characteristics Chart, Tank Weapon Systems and Gun Weapon Systems rows (duplicate printing; cross-checked row by row, full agreement)',
  });
  assert.deepEqual(GERMAN_TANK_GUN_SOURCES.secondDuplicateChart, {
    sourceId: 'S6.5',
    pdfPage: 29,
    reference: 'chart 4.49 German Tank and Gun Characteristics Chart, Tank Weapon Systems and Gun Weapon Systems rows and footnote paragraph (duplicate printing, page rotated 180; cross-checked row by row, full agreement)',
  });
  assert.deepEqual(GERMAN_TANK_GUN_SOURCES.lowerRegion, {
    sourceId: 'S1',
    pdfPage: 173,
    reference: 'chart 4.49 German Tank and Gun Characteristics Chart, lower bounded page region, Anti-Tank (Gun) Weapon Systems (6 rows) and Anti-Air (Gun) Weapon Systems (2 rows) sections plus the key/notes block',
  });
  assert.deepEqual(GERMAN_TANK_GUN_SOURCES.lowerRegionDuplicate, {
    sourceId: 'S6.6',
    pdfPage: 30,
    reference: 'chart 4.49 German Tank and Gun Characteristics Chart, lower bounded page region, Anti-Tank (Gun) and Anti-Air (Gun) Weapon Systems rows and key/notes block (duplicate printing; byte-identical to S1 PDF 173 over the lower-region clip at 300 DPI, XOR 0 across all 8 rows x 9 columns)',
  });
  assert.deepEqual(GERMAN_TANK_GUN_SOURCES.lowerRegionSecondDuplicate, {
    sourceId: 'S6.5',
    pdfPage: 29,
    reference: 'chart 4.49 German Tank and Gun Characteristics Chart, lower bounded page region (duplicate printing, page rotated 180; glyph-level comparison inconclusive due to scan noise, but no conflicting reading of any cell in any printing)',
  });
});

test('chart 4.49 tank, gun, anti-tank and anti-air rows match the bounded transcription', () => {
  assert.equal(GERMAN_TANK_GUN_CHARACTERISTICS.length, 28);
  assert.deepEqual(GERMAN_TANK_GUN_CHARACTERISTICS.map(project), expectedRows);
});

test('every chart 4.49 row carries its S1/173 + S6.6/30 references naming the row', () => {
  for (const row of GERMAN_TANK_GUN_CHARACTERISTICS) {
    assert.equal(row.source.sourceId, 'S1');
    assert.equal(row.source.pdfPage, 173, `${row.type} source page`);
    assert.ok(row.source.reference.includes(`row "${row.type}"`), `${row.type} source reference`);
    assert.equal(row.corroboratingSource.sourceId, 'S6.6');
    assert.equal(row.corroboratingSource.pdfPage, 30, `${row.type} corroborating page`);
    assert.ok(row.corroboratingSource.reference.includes(`row "${row.type}"`), `${row.type} corroborating reference`);
    if (row.section === 'Anti-Tank (Gun) Weapon Systems' || row.section === 'Anti-Air (Gun) Weapon Systems') {
      assert.ok(row.source.reference.includes('lower bounded page region'), `${row.type} lower-region reference`);
      assert.ok(row.corroboratingSource.reference.includes('lower bounded page region'), `${row.type} lower-region corroborating reference`);
    }
  }
});

test('chart 4.49 section counts and order are complete', () => {
  const tanks = findGermanTankGunsBySection('Tank Weapon Systems');
  const guns = findGermanTankGunsBySection('Gun Weapon Systems');
  const antiTank = findGermanTankGunsBySection('Anti-Tank (Gun) Weapon Systems');
  const antiAir = findGermanTankGunsBySection('Anti-Air (Gun) Weapon Systems');
  assert.equal(tanks.length, 8);
  assert.equal(guns.length, 12);
  assert.equal(antiTank.length, 6);
  assert.equal(antiAir.length, 2);
  assert.deepEqual(tanks.map(entry => entry.type), [
    'PZ I', 'Pz II', 'Pz III E', 'Pz III H', 'Pz III J(Special)', 'Pz IV D', 'Pz IV E', 'Pz IV F₂ (Special)',
  ]);
  assert.deepEqual(guns.map(entry => entry.type), [
    '7.5 cm(IG18) Light Infantry Gun', '10.5cm(K18) Medium Gun', '10.5cm(leFH18) Light Field Howitzer', '10.5cm SP K18 Gun',
    '149mm Vichy French', '15cm (sIG33) Medium Infantry Gun', '15cm(sFH18) Medium Field Howitzer', '15cm(K18) Gun',
    '15cm SP Gun', '155mm (french) 1915 short', '17cm (K18) Gun', '21cm (mrs18) Howitzer',
  ]);
  assert.deepEqual(antiTank.map(entry => entry.type), [
    '2.8cm s.Pz.B.41…', '3.7cm Pak 35/36', '5cm Pak 38', '7.62cm Pak(R)***', 'Pzjg 1 (SP)****', 'Marder III (SP)',
  ]);
  assert.deepEqual(antiAir.map(entry => entry.type), [
    'Light (20mm & 37mm Flak)', 'Heavy (88mm Flak)',
  ]);
});

test('chart 4.49 tank rows print a dashed barrage column; gun rows print a dashed anti-air column and no armor protection except the two SP guns; anti-tank rows print a dashed anti-air column; anti-air rows print a dashed barrage column; tank armor protection is null only on the Pz III E anomaly', () => {
  for (const row of GERMAN_TANK_GUN_CHARACTERISTICS) {
    if (row.section === 'Tank Weapon Systems') {
      assert.equal(row.barrage, null, `${row.type} barrage`);
      if (row.type !== 'Pz III E') {
        assert.equal(row.vulnerability, null, `${row.type} vulnerability`);
        assert.notEqual(row.armorProtection, null, `${row.type} armorProtection`);
      }
    } else if (row.section === 'Gun Weapon Systems') {
      assert.equal(row.antiAir, null, `${row.type} antiAir`);
      if (row.type !== '10.5cm SP K18 Gun' && row.type !== '15cm SP Gun') {
        assert.equal(row.armorProtection, null, `${row.type} armorProtection`);
        assert.equal(row.printedBar, '–', `${row.type} printedBar`);
      } else {
        assert.equal(row.printedBar, '0', `${row.type} printedBar`);
      }
    } else if (row.section === 'Anti-Tank (Gun) Weapon Systems') {
      assert.equal(row.antiAir, null, `${row.type} antiAir`);
      if (row.type !== '7.62cm Pak(R)***' && row.type !== 'Marder III (SP)') {
        assert.equal(row.barrage, null, `${row.type} barrage`);
      } else {
        assert.deepEqual(row.barrage, { value: 9, parenthesized: false }, `${row.type} barrage`);
      }
      if (row.type !== 'Pzjg 1 (SP)****') {
        assert.equal(row.armorProtection, null, `${row.type} armorProtection`);
      } else {
        assert.deepEqual(row.armorProtection, { value: 1, parenthesized: false }, `${row.type} armorProtection`);
      }
    } else {
      assert.notEqual(row.antiAir, null, `${row.type} antiAir`);
      assert.equal(row.barrage, null, `${row.type} barrage`);
      assert.equal(row.armorProtection, null, `${row.type} armorProtection`);
    }
  }
  assert.deepEqual(getGermanTankGunCharacteristics('10.5cm SP K18 Gun').armorProtection, { value: 2, parenthesized: false });
  assert.deepEqual(getGermanTankGunCharacteristics('15cm SP Gun').armorProtection, { value: 2, parenthesized: false });
  assert.deepEqual(getGermanTankGunCharacteristics('Pz III E').vulnerability, { value: 3, parenthesized: false });
});

test('chart 4.49 lookup returns printed rows and rejects unknown or out-of-scope types', () => {
  assert.equal(getGermanTankGunCharacteristics('7.5 cm(IG18) Light Infantry Gun').printedAntiArmor, '3**');
  assert.deepEqual(getGermanTankGunCharacteristics('7.5 cm(IG18) Light Infantry Gun').antiArmor, { value: 3, parenthesized: false });
  assert.equal(getGermanTankGunCharacteristics('PZ I').printedBar, '0');
  assert.equal(getGermanTankGunCharacteristics('PZ I').cpa, 24);
  assert.equal(getGermanTankGunCharacteristics('Pz II').printedCloseAssault, '2/3');
  assert.equal(getGermanTankGunCharacteristics('Pz III J(Special)').printedCpa, '26');
  assert.equal(getGermanTankGunCharacteristics('Pz IV F₂ (Special)').antiArmor?.value, 8);
  assert.equal(getGermanTankGunCharacteristics('Pz IV F₂ (Special)').printedCloseAssault, '6/5');
  // Pz III E printed anomaly transcribed as printed
  const pz3e = getGermanTankGunCharacteristics('Pz III E');
  assert.equal(pz3e.armorProtection, null);
  assert.equal(pz3e.printedArmorProtection, '4/4');
  assert.equal(pz3e.closeAssaultOffensive, null);
  assert.equal(pz3e.closeAssaultDefensive, null);
  assert.equal(pz3e.printedCloseAssault, '3');
  assert.equal(pz3e.fuelRate, null);
  assert.equal(pz3e.printedFuelRate, '4/4');
  assert.equal(pz3e.printedBar, '3');
  assert.equal(getGermanTankGunCharacteristics('15cm SP Gun').printedCpa, '25');
  assert.equal(getGermanTankGunCharacteristics('17cm (K18) Gun').printedCloseAssault, '1/0');
  assert.equal(getGermanTankGunCharacteristics('21cm (mrs18) Howitzer').barrage?.value, 18);
  assert.equal(getGermanTankGunCharacteristics('15cm(K18) Gun').vulnerability?.value, 11);
  assert.equal(getGermanTankGunCharacteristics('149mm Vichy French').printedCloseAssault, '0/1');
  // Anti-Tank (Gun) rows, lower bounded region
  assert.deepEqual(getGermanTankGunCharacteristics('2.8cm s.Pz.B.41…').antiArmor, { value: 4, parenthesized: false });
  assert.equal(getGermanTankGunCharacteristics('2.8cm s.Pz.B.41…').cpa, 15);
  assert.deepEqual(getGermanTankGunCharacteristics('3.7cm Pak 35/36').antiArmor, { value: 2, parenthesized: false });
  const pak38 = getGermanTankGunCharacteristics('5cm Pak 38');
  assert.equal(pak38.printedCloseAssault, '1½/1');
  assert.deepEqual(pak38.closeAssaultOffensive, { value: 1.5, parenthesized: false });
  assert.deepEqual(pak38.closeAssaultDefensive, { value: 1, parenthesized: false });
  const pakR = getGermanTankGunCharacteristics('7.62cm Pak(R)***');
  assert.equal(pakR.printedCpa, '–');
  assert.equal(pakR.cpa, 0);
  assert.equal(pakR.printedArmorProtection, '1/1');
  assert.equal(pakR.armorProtection, null);
  assert.equal(pakR.printedCloseAssault, '1');
  assert.equal(pakR.closeAssaultOffensive, null);
  assert.equal(pakR.closeAssaultDefensive, null);
  assert.equal(pakR.printedBar, '');
  assert.deepEqual(pakR.barrage, { value: 9, parenthesized: false });
  const pzjg = getGermanTankGunCharacteristics('Pzjg 1 (SP)****');
  assert.equal(pzjg.cpa, 30);
  assert.equal(pzjg.printedBar, '0');
  assert.deepEqual(pzjg.armorProtection, { value: 1, parenthesized: false });
  assert.deepEqual(pzjg.closeAssaultOffensive, { value: 2, parenthesized: false });
  assert.deepEqual(pzjg.closeAssaultDefensive, { value: 2, parenthesized: false });
  const marder = getGermanTankGunCharacteristics('Marder III (SP)');
  assert.equal(marder.printedCpa, '–');
  assert.equal(marder.cpa, 0);
  assert.equal(marder.printedArmorProtection, '2/2');
  assert.equal(marder.armorProtection, null);
  assert.equal(marder.printedCloseAssault, '2');
  assert.equal(marder.closeAssaultOffensive, null);
  assert.equal(marder.closeAssaultDefensive, null);
  assert.equal(marder.printedBar, '');
  assert.deepEqual(marder.barrage, { value: 9, parenthesized: false });
  // Anti-Air (Gun) rows, lower bounded region
  const lightAA = getGermanTankGunCharacteristics('Light (20mm & 37mm Flak)');
  assert.deepEqual(lightAA.antiAir, { value: 1, parenthesized: false });
  assert.deepEqual(lightAA.antiArmor, { value: 1, parenthesized: true });
  assert.equal(lightAA.printedAntiArmor, '(1)');
  assert.deepEqual(lightAA.vulnerability, { value: 1, parenthesized: true });
  assert.equal(lightAA.printedCloseAssault, '(1)/(1)');
  assert.deepEqual(lightAA.closeAssaultOffensive, { value: 1, parenthesized: true });
  assert.deepEqual(lightAA.closeAssaultDefensive, { value: 1, parenthesized: true });
  const heavyAA = getGermanTankGunCharacteristics('Heavy (88mm Flak)');
  assert.deepEqual(heavyAA.antiAir, { value: 3, parenthesized: false });
  assert.deepEqual(heavyAA.antiArmor, { value: 13, parenthesized: false });
  assert.equal(heavyAA.printedCloseAssault, '2/1');
  assert.throws(() => getGermanTankGunCharacteristics('M13/40'), /unknown or not yet transcribed/);
});

test('chart 4.49 data validation reports no issues', () => {
  assert.deepEqual(validateGermanTankGunData(), []);
});

test('chart 4.49 source notes and footnote text are source-linked and complete', () => {
  assert.equal(GERMAN_TANK_GUN_SOURCE_NOTES.length, 14);
  for (const note of GERMAN_TANK_GUN_SOURCE_NOTES) {
    assert.ok(note.text.length > 0);
    assert.ok(['S1', 'S6.5', 'S6.6'].includes(note.source.sourceId));
  }
  const texts = GERMAN_TANK_GUN_SOURCE_NOTES.map(note => note.text);
  assert.ok(texts.some(text => text.includes('28 rows') && text.includes('S1 PDF 173') && text.includes('S6.6 PDF 30') && text.includes('Anti-Tank') && text.includes('Anti-Air')));
  assert.ok(texts.some(text => text.includes('S6.6 PDF 30') && text.includes('cell for cell')));
  assert.ok(texts.some(text => text.includes('S6.5 PDF 29') && text.includes('cell for cell') && text.includes('word for word') && text.includes('no needs-human escalation')));
  assert.ok(texts.some(text => text.includes('BAR*') && text.includes('asterisk') && text.includes('unlike chart 4.48')));
  assert.ok(texts.some(text => text.includes("'4/4'") && text.includes("'3'") && text.includes('Pz III E') && text.includes('NOT corrected') && text.includes('Flagged')));
  assert.ok(texts.some(text => text.includes("'3**'") && text.includes('7.5 cm(IG18) Light Infantry Gun') && text.includes('Game-Turn 63')));
  assert.ok(texts.some(text => text.includes("'0'") && text.includes('10.5cm SP K18 Gun') && text.includes('15cm SP Gun') && text.includes('1/31 Game-Turn')));
  assert.ok(texts.some(text => text.includes("'PZ I'") && text.includes('Pz IV F₂ (Special)') && text.includes('155mm (french) 1915 short')));
  assert.ok(texts.some(text => text.includes('GERMAN_TANK_GUN_FOOTNOTE_TEXT') && text.includes('thee') && text.includes('PzI')));
  assert.ok(GERMAN_TANK_GUN_FOOTNOTE_TEXT.startsWith('Key: CPA=Capability Point Allowance'));
  assert.ok(GERMAN_TANK_GUN_FOOTNOTE_TEXT.includes('Armor Prtctn=Armor Protection Rating, in points'));
  assert.ok(GERMAN_TANK_GUN_FOOTNOTE_TEXT.includes("BAR=Breakdown Adjustment Rating in number of column shifts to the Right ('R') or none ('0')"));
  assert.ok(GERMAN_TANK_GUN_FOOTNOTE_TEXT.includes('*All German tanks possess a BAR of 1R until thee beginning of the 1/31 Game-Turn'));
  assert.ok(GERMAN_TANK_GUN_FOOTNOTE_TEXT.includes('**The 7.5cm guns have an anti-armor rating of zero until the first Operations Stage in Jan of 1942 (Game-Turn 63)'));
  assert.ok(GERMAN_TANK_GUN_FOOTNOTE_TEXT.includes('***These are captured Russian anti-tank guns'));
  assert.ok(GERMAN_TANK_GUN_FOOTNOTE_TEXT.includes('****The Pzjg is the German PzI tank chassis with the Czech 47mm gun mounting'));
  assert.ok(GERMAN_TANK_GUN_FOOTNOTE_TEXT.includes('The German 7.5cm Light Infantry Gun and 2.8cm Anti-tank gun are air transportable and airdropable'));
  // issue #49 lower-region notes
  assert.ok(texts.some(text => text.includes('lower bounded region') && text.includes('S6.6 PDF 30') && text.includes('byte-identical') && text.includes('XOR 0') && text.includes('S6.5 PDF 29') && text.includes('no conflicting reading') && text.includes('no needs-human')));
  assert.ok(texts.some(text => text.includes('Dash-CPA') && text.includes("printedCpa '–'") && text.includes('cpa 0')));
  assert.ok(texts.some(text => text.includes("'1/1'") && text.includes("'2/2'") && text.includes('NOT corrected') && text.includes("printedBar ''")));
  assert.ok(texts.some(text => text.includes('1½/1') && text.includes('(1)/(1)') && text.includes('parenthesized')));
  assert.ok(texts.some(text => text.includes('GERMAN_TANK_GUN_CHART_KEY') && text.includes('GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS') && text.includes('11-entry chart key')));
});

test('chart 4.49 chart key lists the 11 printed column definitions, sourced to S1 PDF 173 lower region', () => {
  assert.equal(GERMAN_TANK_GUN_CHART_KEY.length, 11);
  assert.deepEqual(
    GERMAN_TANK_GUN_CHART_KEY.map(entry => entry.column),
    ['CPA', 'AA', 'Barrage', 'Anti-armor', 'Vul', 'Armor Prtctn', 'Close Assault Off/Def', 'Fuel Rate', 'BAR', '–', '( )'],
  );
  for (const entry of GERMAN_TANK_GUN_CHART_KEY) {
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 173);
    assert.ok(entry.source.reference.includes('lower bounded page region'), `${entry.column} key source`);
  }
  assert.equal(GERMAN_TANK_GUN_CHART_KEY[0]?.definition, 'Capability Point Allowance.');
  assert.equal(GERMAN_TANK_GUN_CHART_KEY[1]?.definition, 'Anti-air Rating, in points.');
  assert.equal(GERMAN_TANK_GUN_CHART_KEY[6]?.definition, 'Respectively, the Offensive and Defensive Close Assault Ratings, in points.');
  assert.equal(GERMAN_TANK_GUN_CHART_KEY[8]?.definition, "Breakdown Adjustment Rating in number of column shifts to the Right ('R') or none ('0') when determining breakdown for these vehicles.");
  assert.equal(GERMAN_TANK_GUN_CHART_KEY[9]?.definition, 'Not applicable or zero.');
  assert.equal(GERMAN_TANK_GUN_CHART_KEY[10]?.definition, 'May not use this rating if there are any units in the hex that possess Ammo and non-parenthesized numbers for this rating.');
});

test('chart 4.49 footnote-marker definitions are the four printed markers in order, sourced to S1 PDF 173 lower region', () => {
  assert.equal(GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS.length, 4);
  assert.deepEqual(
    GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS.map(entry => entry.marker),
    ['*', '**', '***', '****'],
  );
  for (const entry of GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS) {
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 173);
    assert.ok(entry.source.reference.includes('lower bounded page region'), `${entry.marker} definition source`);
  }
  assert.equal(GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS[0]?.definition, 'All German tanks possess a BAR of 1R until thee beginning of the 1/31 Game-Turn.');
  assert.equal(GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS[1]?.definition, 'The 7.5cm guns have an anti-armor rating of zero until the first Operations Stage in Jan of 1942 (Game-Turn 63).');
  assert.equal(GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS[2]?.definition, 'These are captured Russian anti-tank guns.');
  assert.equal(GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS[3]?.definition, 'The Pzjg is the German PzI tank chassis with the Czech 47mm gun mounting.');
});
