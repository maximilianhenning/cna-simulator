import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GERMAN_TANK_GUN_CHARACTERISTICS,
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
});

test('chart 4.49 tank and gun rows match the bounded transcription', () => {
  assert.equal(GERMAN_TANK_GUN_CHARACTERISTICS.length, 20);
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
  }
});

test('chart 4.49 section counts and order are complete', () => {
  const tanks = findGermanTankGunsBySection('Tank Weapon Systems');
  const guns = findGermanTankGunsBySection('Gun Weapon Systems');
  assert.equal(tanks.length, 8);
  assert.equal(guns.length, 12);
  assert.deepEqual(tanks.map(entry => entry.type), [
    'PZ I', 'Pz II', 'Pz III E', 'Pz III H', 'Pz III J(Special)', 'Pz IV D', 'Pz IV E', 'Pz IV F₂ (Special)',
  ]);
  assert.deepEqual(guns.map(entry => entry.type), [
    '7.5 cm(IG18) Light Infantry Gun', '10.5cm(K18) Medium Gun', '10.5cm(leFH18) Light Field Howitzer', '10.5cm SP K18 Gun',
    '149mm Vichy French', '15cm (sIG33) Medium Infantry Gun', '15cm(sFH18) Medium Field Howitzer', '15cm(K18) Gun',
    '15cm SP Gun', '155mm (french) 1915 short', '17cm (K18) Gun', '21cm (mrs18) Howitzer',
  ]);
});

test('chart 4.49 tank rows print a dashed barrage column; gun rows print a dashed anti-air column and no armor protection except the two SP guns; tank armor protection is null only on the Pz III E anomaly', () => {
  for (const row of GERMAN_TANK_GUN_CHARACTERISTICS) {
    if (row.section === 'Tank Weapon Systems') {
      assert.equal(row.barrage, null, `${row.type} barrage`);
      if (row.type !== 'Pz III E') {
        assert.equal(row.vulnerability, null, `${row.type} vulnerability`);
        assert.notEqual(row.armorProtection, null, `${row.type} armorProtection`);
      }
    } else {
      assert.equal(row.antiAir, null, `${row.type} antiAir`);
      if (row.type !== '10.5cm SP K18 Gun' && row.type !== '15cm SP Gun') {
        assert.equal(row.armorProtection, null, `${row.type} armorProtection`);
        assert.equal(row.printedBar, '–', `${row.type} printedBar`);
      } else {
        assert.equal(row.printedBar, '0', `${row.type} printedBar`);
      }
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
  assert.throws(() => getGermanTankGunCharacteristics('2.8cm s.Pz.B.41'), /unknown or not yet transcribed/);
  assert.throws(() => getGermanTankGunCharacteristics('3.7cm Pak 35/36'), /unknown or not yet transcribed/);
  assert.throws(() => getGermanTankGunCharacteristics('Heavy(88mm Flak)'), /unknown or not yet transcribed/);
  assert.throws(() => getGermanTankGunCharacteristics('M13/40'), /unknown or not yet transcribed/);
});

test('chart 4.49 data validation reports no issues', () => {
  assert.deepEqual(validateGermanTankGunData(), []);
});

test('chart 4.49 source notes and footnote text are source-linked and complete', () => {
  assert.equal(GERMAN_TANK_GUN_SOURCE_NOTES.length, 9);
  for (const note of GERMAN_TANK_GUN_SOURCE_NOTES) {
    assert.ok(note.text.length > 0);
    assert.ok(['S1', 'S6.5', 'S6.6'].includes(note.source.sourceId));
  }
  const texts = GERMAN_TANK_GUN_SOURCE_NOTES.map(note => note.text);
  assert.ok(texts.some(text => text.includes('20 rows') && text.includes('S1 PDF 173') && text.includes('S6.6 PDF 30') && text.includes('Anti-Tank') && text.includes('Anti-Air')));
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
});
