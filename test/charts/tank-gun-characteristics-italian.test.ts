import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ITALIAN_TANK_GUN_CHARACTERISTICS,
  ITALIAN_TANK_GUN_FOOTNOTE_TEXT,
  ITALIAN_TANK_GUN_SOURCES,
  ITALIAN_TANK_GUN_SOURCE_NOTES,
  findItalianTankGunsBySection,
  getItalianTankGunCharacteristics,
  validateItalianTankGunData,
  type ItalianTankGunCharacteristics,
} from '../../src/scenario/charts/tank-gun-characteristics-italian.js';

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
  closeAssaultOffensive: Rating;
  closeAssaultDefensive: Rating;
  printedCloseAssault: string;
  fuelRate: number;
  printedBar: string;
}

const NA: Rating = null;
const r = (value: number, parenthesized = false): Rating => ({ value, parenthesized });

const expectedRows: readonly ExpectedRow[] = [
  { type: 'CV 33(L3/35)', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(0), barrage: NA, antiArmor: r(0), printedAntiArmor: '0', vulnerability: r(1), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(2), printedCloseAssault: '1/2', fuelRate: 1, printedBar: '2R' },
  { type: 'L 6/40', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: r(0), barrage: NA, antiArmor: r(1), printedAntiArmor: '1', vulnerability: NA, armorProtection: r(2), closeAssaultOffensive: r(2), closeAssaultDefensive: r(2), printedCloseAssault: '2/2', fuelRate: 2, printedBar: '0' },
  { type: 'M 11/39', section: 'Tank Weapon Systems', printedCpa: '20', cpa: 20, antiAir: r(1), barrage: NA, antiArmor: r(2), printedAntiArmor: '2', vulnerability: NA, armorProtection: r(2), closeAssaultOffensive: r(3), closeAssaultDefensive: r(3), printedCloseAssault: '3/3', fuelRate: 2, printedBar: '1R' },
  { type: 'M 13/40', section: 'Tank Weapon Systems', printedCpa: '20', cpa: 20, antiAir: r(1), barrage: NA, antiArmor: r(3), printedAntiArmor: '3', vulnerability: NA, armorProtection: r(3), closeAssaultOffensive: r(3), closeAssaultDefensive: r(3), printedCloseAssault: '3/3', fuelRate: 2, printedBar: '1R' },
  { type: 'M14/41', section: 'Tank Weapon Systems', printedCpa: '20', cpa: 20, antiAir: r(1), barrage: NA, antiArmor: r(3), printedAntiArmor: '3', vulnerability: NA, armorProtection: r(3), closeAssaultOffensive: r(3), closeAssaultDefensive: r(3), printedCloseAssault: '3/3', fuelRate: 2, printedBar: '0' },
  { type: '65/17 Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(5), antiArmor: r(0), printedAntiArmor: '0', vulnerability: r(3), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedBar: '–' },
  { type: '75/18 Gun-Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(6), antiArmor: r(0), printedAntiArmor: '0', vulnerability: r(5), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedBar: '–' },
  { type: '75/18 Gun*', section: 'Gun Weapon Systems', printedCpa: '20', cpa: 20, antiAir: NA, barrage: r(6), antiArmor: r(6), printedAntiArmor: '6', vulnerability: r(4), armorProtection: r(3), closeAssaultOffensive: r(3), closeAssaultDefensive: r(3), printedCloseAssault: '3/3', fuelRate: 2, printedBar: '1R' },
  { type: '75/27 Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(6), antiArmor: r(2), printedAntiArmor: '2**', vulnerability: r(4), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedBar: '–' },
  { type: '100/17 Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(8), antiArmor: r(0), printedAntiArmor: '0', vulnerability: r(5), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedBar: '–' },
  { type: '105/28 Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(9), antiArmor: r(1), printedAntiArmor: '1', vulnerability: r(7), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedBar: '–' },
  { type: '149/13 Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(15), antiArmor: r(0), printedAntiArmor: '0', vulnerability: r(5), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(0), printedCloseAssault: '1/0', fuelRate: 1, printedBar: '–' },
  { type: 'ParaArt***', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(2), antiArmor: r(2), printedAntiArmor: '2', vulnerability: r(1), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedBar: '–' },
  { type: '149mm Vichy French', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(10), antiArmor: r(1), printedAntiArmor: '1', vulnerability: r(5), armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(1), printedCloseAssault: '0/1', fuelRate: 1, printedBar: '–' },
  { type: '155mm Rimhailo(Fr.)', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, antiAir: NA, barrage: r(13), antiArmor: r(0), printedAntiArmor: '0', vulnerability: r(3), armorProtection: NA, closeAssaultOffensive: r(0), closeAssaultDefensive: r(0), printedCloseAssault: '0/0', fuelRate: 1, printedBar: '–' },
];

const project = (row: ItalianTankGunCharacteristics): ExpectedRow => ({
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
  closeAssaultOffensive: row.closeAssaultOffensive,
  closeAssaultDefensive: row.closeAssaultDefensive,
  printedCloseAssault: row.printedCloseAssault,
  fuelRate: row.fuelRate,
  printedBar: row.printedBar,
});

test('chart 4.48 sources are exact', () => {
  assert.deepEqual(ITALIAN_TANK_GUN_SOURCES.chart, {
    sourceId: 'S1',
    pdfPage: 172,
    reference: 'chart 4.48 Italian Tank and Gun Characteristics Chart, upper page region, Tank Weapon Systems and Gun Weapon Systems rows',
  });
  assert.deepEqual(ITALIAN_TANK_GUN_SOURCES.duplicateChart, {
    sourceId: 'S6.6',
    pdfPage: 29,
    reference: 'chart 4.48 Italian Tank and Gun Characteristics Chart, Tank Weapon Systems and Gun Weapon Systems rows (duplicate printing; 150-DPI render byte-identical to S1 PDF 172, md5 fc531079bb43d6e49c6c7dcead8f998a)',
  });
  assert.deepEqual(ITALIAN_TANK_GUN_SOURCES.secondDuplicateChart, {
    sourceId: 'S6.5',
    pdfPage: 28,
    reference: 'chart 4.48 Italian Tank and Gun Characteristics Chart, Tank Weapon Systems and Gun Weapon Systems rows and footnote paragraph (duplicate printing, page rotated 180; cross-checked row by row, full agreement)',
  });
});

test('chart 4.48 tank and gun rows match the bounded transcription', () => {
  assert.equal(ITALIAN_TANK_GUN_CHARACTERISTICS.length, 15);
  assert.deepEqual(ITALIAN_TANK_GUN_CHARACTERISTICS.map(project), expectedRows);
});

test('every chart 4.48 row carries its S1/172 + S6.6/29 references naming the row', () => {
  for (const row of ITALIAN_TANK_GUN_CHARACTERISTICS) {
    assert.equal(row.source.sourceId, 'S1');
    assert.equal(row.source.pdfPage, 172, `${row.type} source page`);
    assert.ok(row.source.reference.includes(`row "${row.type}"`), `${row.type} source reference`);
    assert.equal(row.corroboratingSource.sourceId, 'S6.6');
    assert.equal(row.corroboratingSource.pdfPage, 29, `${row.type} corroborating page`);
    assert.ok(row.corroboratingSource.reference.includes(`row "${row.type}"`), `${row.type} corroborating reference`);
  }
});

test('chart 4.48 section counts and order are complete', () => {
  const tanks = findItalianTankGunsBySection('Tank Weapon Systems');
  const guns = findItalianTankGunsBySection('Gun Weapon Systems');
  assert.equal(tanks.length, 5);
  assert.equal(guns.length, 10);
  assert.deepEqual(tanks.map(entry => entry.type), [
    'CV 33(L3/35)', 'L 6/40', 'M 11/39', 'M 13/40', 'M14/41',
  ]);
  assert.deepEqual(guns.map(entry => entry.type), [
    '65/17 Gun', '75/18 Gun-Howitzer', '75/18 Gun*', '75/27 Gun', '100/17 Howitzer',
    '105/28 Gun', '149/13 Howitzer', 'ParaArt***', '149mm Vichy French', '155mm Rimhailo(Fr.)',
  ]);
});

test('chart 4.48 tank rows print a dashed barrage column and no vulnerability; gun rows print a dashed anti-air column and no armor protection except the SP 75/18', () => {
  for (const row of ITALIAN_TANK_GUN_CHARACTERISTICS) {
    if (row.section === 'Tank Weapon Systems') {
      assert.equal(row.barrage, null, `${row.type} barrage`);
      if (row.type !== 'CV 33(L3/35)') {
        assert.equal(row.vulnerability, null, `${row.type} vulnerability`);
      }
    } else {
      assert.equal(row.antiAir, null, `${row.type} antiAir`);
      if (row.type !== '75/18 Gun*') {
        assert.equal(row.armorProtection, null, `${row.type} armorProtection`);
      }
    }
  }
  assert.deepEqual(getItalianTankGunCharacteristics('75/18 Gun*').armorProtection, { value: 3, parenthesized: false });
  assert.deepEqual(getItalianTankGunCharacteristics('CV 33(L3/35)').vulnerability, { value: 1, parenthesized: false });
});

test('chart 4.48 lookup returns printed rows and rejects unknown or out-of-scope types', () => {
  assert.equal(getItalianTankGunCharacteristics('75/27 Gun').printedAntiArmor, '2**');
  assert.deepEqual(getItalianTankGunCharacteristics('75/27 Gun').antiArmor, { value: 2, parenthesized: false });
  assert.equal(getItalianTankGunCharacteristics('CV 33(L3/35)').printedBar, '2R');
  assert.equal(getItalianTankGunCharacteristics('CV 33(L3/35)').printedCloseAssault, '1/2');
  assert.equal(getItalianTankGunCharacteristics('75/18 Gun*').printedBar, '1R');
  assert.equal(getItalianTankGunCharacteristics('75/18 Gun*').printedCpa, '20');
  assert.equal(getItalianTankGunCharacteristics('M14/41').type, 'M14/41');
  assert.equal(getItalianTankGunCharacteristics('M14/41').printedBar, '0');
  assert.equal(getItalianTankGunCharacteristics('ParaArt***').barrage?.value, 2);
  assert.equal(getItalianTankGunCharacteristics('155mm Rimhailo(Fr.)').printedCloseAssault, '0/0');
  assert.equal(getItalianTankGunCharacteristics('149/13 Howitzer').barrage?.value, 15);
  assert.equal(getItalianTankGunCharacteristics('L 6/40').fuelRate, 2);
  assert.throws(() => getItalianTankGunCharacteristics('47/32 Mod. 37'), /unknown or not yet transcribed/);
  assert.throws(() => getItalianTankGunCharacteristics('M 15/42'), /unknown or not yet transcribed/);
  assert.throws(() => getItalianTankGunCharacteristics('90/53'), /unknown or not yet transcribed/);
});

test('chart 4.48 data validation reports no issues', () => {
  assert.deepEqual(validateItalianTankGunData(), []);
});

test('chart 4.48 source notes and footnote text are source-linked and complete', () => {
  assert.equal(ITALIAN_TANK_GUN_SOURCE_NOTES.length, 8);
  for (const note of ITALIAN_TANK_GUN_SOURCE_NOTES) {
    assert.ok(note.text.length > 0);
    assert.ok(['S1', 'S6.5', 'S6.6'].includes(note.source.sourceId));
  }
  const texts = ITALIAN_TANK_GUN_SOURCE_NOTES.map(note => note.text);
  assert.ok(texts.some(text => text.includes('15 rows') && text.includes('S1 PDF 172') && text.includes('S6.6 PDF 29') && text.includes('AntiTank') && text.includes('Anti-Air')));
  assert.ok(texts.some(text => text.includes('S6.6 PDF 29') && text.includes('fc531079bb43d6e49c6c7dcead8f998a')));
  assert.ok(texts.some(text => text.includes('S6.5 PDF 28') && text.includes('cell for cell') && text.includes('no needs-human escalation')));
  assert.ok(texts.some(text => text.includes('BAR') && text.includes('no asterisk')));
  assert.ok(texts.some(text => text.includes("'2**'") && text.includes('75/27 Gun') && text.includes('11942')));
  assert.ok(texts.some(text => text.includes("'2R'") && text.includes("'1R'") && text.includes("'0'")));
  assert.ok(texts.some(text => text.includes("'M14/41'") && text.includes("'155mm Rimhailo(Fr.)'") && text.includes('Rimhailo')));
  assert.ok(texts.some(text => text.includes('ITALIAN_TANK_GUN_FOOTNOTE_TEXT') && text.includes('Semonvente') && text.includes('11942')));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('CPA = Capability Point Allowance'));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('BAR = Breakdown Adjustment Rating'));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('Semonvente self-propelled 75/18 gun'));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('Jan of 11942 (Game-Turn 63)'));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('only Italian Gun Weapons System that may be airdropped'));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('Tobruk, Benghazi and Benina'));
});
