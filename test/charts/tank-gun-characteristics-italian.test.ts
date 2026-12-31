import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ITALIAN_TANK_GUN_CHART_KEY,
  ITALIAN_TANK_GUN_CHARACTERISTICS,
  ITALIAN_TANK_GUN_FOOTNOTE_DEFINITIONS,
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
  { type: '47/32 Mod. 37', section: 'Anti-tank', printedCpa: '15', cpa: 15, antiAir: NA, barrage: NA, antiArmor: r(4), printedAntiArmor: '4', vulnerability: r(2), armorProtection: NA, closeAssaultOffensive: r(1), closeAssaultDefensive: r(1), printedCloseAssault: '1/1', fuelRate: 1, printedBar: '–' },
  { type: 'Light (20mm M/35 Breda)', section: 'Anti-air', printedCpa: '15', cpa: 15, antiAir: r(1), barrage: NA, antiArmor: r(2), printedAntiArmor: '2', vulnerability: r(2), armorProtection: NA, closeAssaultOffensive: r(1, true), closeAssaultDefensive: r(1, true), printedCloseAssault: '(1)/(1)', fuelRate: 1, printedBar: '–' },
  { type: "'1' Light****", section: 'Anti-air', printedCpa: '0+', cpa: 0, antiAir: r(1), barrage: NA, antiArmor: r(2), printedAntiArmor: '2', vulnerability: r(2), armorProtection: NA, closeAssaultOffensive: r(1, true), closeAssaultDefensive: r(1, true), printedCloseAssault: '(1)/(1)', fuelRate: 1, printedBar: '–' },
  { type: 'Heavy (75/46 Mod. 34)', section: 'Anti-air', printedCpa: '15', cpa: 15, antiAir: r(2), barrage: NA, antiArmor: r(5, true), printedAntiArmor: '(5)', vulnerability: r(2), armorProtection: NA, closeAssaultOffensive: r(1, true), closeAssaultDefensive: r(1, true), printedCloseAssault: '(1)/(1)', fuelRate: 1, printedBar: '–' },
  { type: "'1' Heavy", section: 'Anti-air', printedCpa: '0+', cpa: 0, antiAir: r(2), barrage: NA, antiArmor: r(5, true), printedAntiArmor: '(5)', vulnerability: r(2), armorProtection: NA, closeAssaultOffensive: r(1, true), closeAssaultDefensive: r(1, true), printedCloseAssault: '(1)/(1)', fuelRate: 0, printedBar: '–' },
  { type: 'Heavy (90/53)', section: 'Anti-air', printedCpa: '15', cpa: 15, antiAir: r(3), barrage: NA, antiArmor: r(9), printedAntiArmor: '9', vulnerability: r(2), armorProtection: NA, closeAssaultOffensive: r(1, true), closeAssaultDefensive: r(1, true), printedCloseAssault: '(1)/(1)', fuelRate: 1, printedBar: '–' },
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
  assert.deepEqual(ITALIAN_TANK_GUN_SOURCES.lowerRegion, {
    sourceId: 'S1',
    pdfPage: 172,
    reference: 'chart 4.48 Italian Tank and Gun Characteristics Chart, lower bounded page region, Anti-tank (1 row) and Anti-air (5 rows) sections plus the printed chart key and footnote-marker definitions (issue #47); duplicate printings S6.6 PDF 29 and S6.5 PDF 28 (page rotated 180) cross-checked in full agreement',
  });
  assert.equal(ITALIAN_TANK_GUN_SOURCES.lowerRegionDuplicate.sourceId, 'S6.6');
  assert.equal(ITALIAN_TANK_GUN_SOURCES.lowerRegionDuplicate.pdfPage, 29);
  assert.equal(ITALIAN_TANK_GUN_SOURCES.lowerRegionSecondDuplicate.sourceId, 'S6.5');
  assert.equal(ITALIAN_TANK_GUN_SOURCES.lowerRegionSecondDuplicate.pdfPage, 28);
});

test('chart 4.48 tank, gun, anti-tank and anti-air rows match the bounded transcription', () => {
  assert.equal(ITALIAN_TANK_GUN_CHARACTERISTICS.length, 21);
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
    if (row.section === 'Anti-tank' || row.section === 'Anti-air') {
      assert.ok(row.source.reference.includes('lower page region'), `${row.type} source reference names the lower page region`);
      assert.ok(row.corroboratingSource.reference.includes('lower page region'), `${row.type} corroborating reference names the lower page region`);
    }
  }
});

test('chart 4.48 section counts and order are complete', () => {
  const tanks = findItalianTankGunsBySection('Tank Weapon Systems');
  const guns = findItalianTankGunsBySection('Gun Weapon Systems');
  const antiTank = findItalianTankGunsBySection('Anti-tank');
  const antiAir = findItalianTankGunsBySection('Anti-air');
  assert.equal(tanks.length, 5);
  assert.equal(guns.length, 10);
  assert.equal(antiTank.length, 1);
  assert.equal(antiAir.length, 5);
  assert.deepEqual(tanks.map(entry => entry.type), [
    'CV 33(L3/35)', 'L 6/40', 'M 11/39', 'M 13/40', 'M14/41',
  ]);
  assert.deepEqual(guns.map(entry => entry.type), [
    '65/17 Gun', '75/18 Gun-Howitzer', '75/18 Gun*', '75/27 Gun', '100/17 Howitzer',
    '105/28 Gun', '149/13 Howitzer', 'ParaArt***', '149mm Vichy French', '155mm Rimhailo(Fr.)',
  ]);
  assert.deepEqual(antiTank.map(entry => entry.type), ['47/32 Mod. 37']);
  assert.deepEqual(antiAir.map(entry => entry.type), [
    'Light (20mm M/35 Breda)', "'1' Light****", 'Heavy (75/46 Mod. 34)', "'1' Heavy", 'Heavy (90/53)',
  ]);
});

test('chart 4.48 tank rows print a dashed barrage column and no vulnerability; gun rows print a dashed anti-air column and no armor protection except the SP 75/18; anti-tank/anti-air rows print dashed AA or barrage and dashed armor/BAR columns', () => {
  for (const row of ITALIAN_TANK_GUN_CHARACTERISTICS) {
    if (row.section === 'Tank Weapon Systems') {
      assert.equal(row.barrage, null, `${row.type} barrage`);
      if (row.type !== 'CV 33(L3/35)') {
        assert.equal(row.vulnerability, null, `${row.type} vulnerability`);
      }
    } else if (row.section === 'Gun Weapon Systems') {
      assert.equal(row.antiAir, null, `${row.type} antiAir`);
      if (row.type !== '75/18 Gun*') {
        assert.equal(row.armorProtection, null, `${row.type} armorProtection`);
      }
    } else if (row.section === 'Anti-tank') {
      assert.equal(row.antiAir, null, `${row.type} antiAir`);
      assert.equal(row.barrage, null, `${row.type} barrage`);
      assert.equal(row.armorProtection, null, `${row.type} armorProtection`);
      assert.equal(row.printedBar, '–', `${row.type} printedBar`);
    } else {
      assert.equal(row.section, 'Anti-air', `${row.type} section`);
      assert.equal(row.barrage, null, `${row.type} barrage`);
      assert.equal(row.armorProtection, null, `${row.type} armorProtection`);
      assert.equal(row.printedBar, '–', `${row.type} printedBar`);
      assert.equal(row.printedCloseAssault, '(1)/(1)', `${row.type} printedCloseAssault`);
      assert.ok(row.antiAir !== null && row.antiAir.value >= 1, `${row.type} antiAir`);
    }
  }
  assert.deepEqual(getItalianTankGunCharacteristics('75/18 Gun*').armorProtection, { value: 3, parenthesized: false });
  assert.deepEqual(getItalianTankGunCharacteristics('CV 33(L3/35)').vulnerability, { value: 1, parenthesized: false });
});

test('chart 4.48 lookup returns printed rows and rejects unknown types', () => {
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
  // Lower bounded page region (issue #47): Anti-tank and Anti-air rows now resolve.
  assert.equal(getItalianTankGunCharacteristics('47/32 Mod. 37').section, 'Anti-tank');
  assert.deepEqual(getItalianTankGunCharacteristics('47/32 Mod. 37').antiArmor, { value: 4, parenthesized: false });
  assert.equal(getItalianTankGunCharacteristics('Heavy (90/53)').antiAir?.value, 3);
  assert.equal(getItalianTankGunCharacteristics('Heavy (90/53)').printedCloseAssault, '(1)/(1)');
  assert.equal(getItalianTankGunCharacteristics("'1' Light****").printedCpa, '0+');
  assert.equal(getItalianTankGunCharacteristics("'1' Light****").cpa, 0);
  assert.equal(getItalianTankGunCharacteristics("'1' Heavy").fuelRate, 0);
  assert.deepEqual(getItalianTankGunCharacteristics('Heavy (75/46 Mod. 34)').antiArmor, { value: 5, parenthesized: true });
  assert.equal(getItalianTankGunCharacteristics('Heavy (75/46 Mod. 34)').printedAntiArmor, '(5)');
  assert.equal(getItalianTankGunCharacteristics('Light (20mm M/35 Breda)').antiAir?.value, 1);
  assert.throws(() => getItalianTankGunCharacteristics('M 15/42'), /unknown or not yet transcribed/);
});

test('chart 4.48 data validation reports no issues', () => {
  assert.deepEqual(validateItalianTankGunData(), []);
});

test('chart 4.48 source notes and footnote text are source-linked and complete', () => {
  assert.equal(ITALIAN_TANK_GUN_SOURCE_NOTES.length, 12);
  for (const note of ITALIAN_TANK_GUN_SOURCE_NOTES) {
    assert.ok(note.text.length > 0);
    assert.ok(['S1', 'S6.5', 'S6.6'].includes(note.source.sourceId));
  }
  const texts = ITALIAN_TANK_GUN_SOURCE_NOTES.map(note => note.text);
  assert.ok(texts.some(text => text.includes('21 rows') && text.includes('S1 PDF 172') && text.includes('S6.6 PDF 29') && text.includes('Anti-tank') && text.includes('Anti-air')));
  assert.ok(texts.some(text => text.includes('S6.6 PDF 29') && text.includes('fc531079bb43d6e49c6c7dcead8f998a')));
  assert.ok(texts.some(text => text.includes('S6.5 PDF 28') && text.includes('cell for cell') && text.includes('no needs-human escalation')));
  assert.ok(texts.some(text => text.includes('BAR') && text.includes('no asterisk')));
  assert.ok(texts.some(text => text.includes("'2**'") && text.includes('75/27 Gun') && text.includes('11942')));
  assert.ok(texts.some(text => text.includes("'2R'") && text.includes("'1R'") && text.includes("'0'")));
  assert.ok(texts.some(text => text.includes("'M14/41'") && text.includes("'155mm Rimhailo(Fr.)'") && text.includes('Rimhailo')));
  assert.ok(texts.some(text => text.includes('ITALIAN_TANK_GUN_FOOTNOTE_TEXT') && text.includes('Semonvente') && text.includes('11942')));
  assert.ok(texts.some(text => text.includes('Issue #47') && text.includes('lower bounded page region') && text.includes('47/32 Mod. 37') && text.includes('Heavy (90/53)')));
  assert.ok(texts.some(text => text.includes("'0+'") && text.includes("'1' Light****") && text.includes("'1' Heavy") && text.includes('Tobruk, Benghazi and Benina')));
  assert.ok(texts.some(text => text.includes("'(1)/(1)'") && text.includes("'(5)'") && text.includes('parenthesized')));
  assert.ok(texts.some(text => text.includes('ITALIAN_TANK_GUN_CHART_KEY') && text.includes('ITALIAN_TANK_GUN_FOOTNOTE_DEFINITIONS') && text.includes('10 printed entries') && text.includes('4 markers')));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('CPA = Capability Point Allowance'));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('BAR = Breakdown Adjustment Rating'));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('Semonvente self-propelled 75/18 gun'));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('Jan of 11942 (Game-Turn 63)'));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('only Italian Gun Weapons System that may be airdropped'));
  assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes('Tobruk, Benghazi and Benina'));
});

test('chart 4.48 chart key transcribes the 10 key entries printed below the chart on S1 PDF 172 (no Anti-Armor definition is printed)', () => {
  assert.equal(ITALIAN_TANK_GUN_CHART_KEY.length, 10);
  assert.deepEqual(ITALIAN_TANK_GUN_CHART_KEY.map(entry => entry.column), [
    'CPA', 'AA', 'Barrage', 'Vul', 'Armor Protection', 'Close Assault Off/Def', 'Fuel Rate', 'BAR', '–', '( )',
  ]);
  for (const entry of ITALIAN_TANK_GUN_CHART_KEY) {
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 172);
    assert.ok(entry.source.reference.includes('lower bounded page region'));
    assert.ok(entry.definition.length > 0);
  }
  const byColumn = new Map(ITALIAN_TANK_GUN_CHART_KEY.map(entry => [entry.column, entry.definition]));
  assert.equal(byColumn.get('CPA'), 'Capability Point Allowance.');
  assert.equal(byColumn.get('AA'), 'Anti-air Rating, in points.');
  assert.equal(byColumn.get('Barrage'), 'Barrage Rating, in points.');
  assert.equal(byColumn.get('Vul'), 'Vulnerability Rating, in points.');
  assert.equal(byColumn.get('Armor Protection'), 'Armor Protection Rating, in points.');
  assert.equal(byColumn.get('Close Assault Off/Def'), 'Respectively, the Offensive and Defensive Close Assault Ratings in points.');
  assert.equal(byColumn.get('Fuel Rate'), 'In Points.');
  assert.equal(byColumn.get('BAR'), "Breakdown Adjustment Rating in number of column shifts to the right ('R') or none ('0') when determining breakdown for these vehicles.");
  assert.equal(byColumn.get('–'), 'Not applicable or zero.');
  assert.equal(byColumn.get('( )'), 'May not use this rating if there are any units in the hex that possess Ammo and non-parenthesized numbers for this rating. Note that replacement points do not prevent the unit from using this rating.');
});

test('chart 4.48 footnote-marker definitions transcribe the 4 markers printed below the chart on S1 PDF 172', () => {
  assert.equal(ITALIAN_TANK_GUN_FOOTNOTE_DEFINITIONS.length, 4);
  assert.deepEqual(ITALIAN_TANK_GUN_FOOTNOTE_DEFINITIONS.map(entry => entry.marker), ['*', '**', '***', '****']);
  for (const entry of ITALIAN_TANK_GUN_FOOTNOTE_DEFINITIONS) {
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 172);
    assert.ok(entry.source.reference.includes('lower bounded page region'));
  }
  const byMarker = new Map(ITALIAN_TANK_GUN_FOOTNOTE_DEFINITIONS.map(entry => [entry.marker, entry.definition]));
  assert.equal(byMarker.get('*'), 'Semonvente self-propelled 75/18 gun. These proved to be one of the best weapons the Italians had.');
  assert.equal(byMarker.get('**'), 'The 75/27 guns have an anti-armor rating of zero until the first Operations Stage in Jan of 11942 (Game-Turn 63).');
  assert.equal(byMarker.get('***'), 'This is comprised of 81mm mortars and light (37mm, etc.) anti-tank guns. It is the only Italian Gun Weapons System that may be airdropped.');
  assert.equal(byMarker.get('****'), 'These 0+ CPA anti-aircraft TOE Strength Points were without organic transport rather than being encased in cement bunkers. They may be moved if sufficient truck points are assigned to motorize the unit. Note, however, that those assigned to the Tobruk 1st thru 5th CD Artillery Groups are part of immobile units and may not be moved unless the artillery TOE Strength Points are entirely eliminated. The only 0+ CAP TOE Strength Points in the entire game of CNA are initially deployed at Tobruk, Benghazi and Benina.');
  // Every key entry and marker definition must also appear verbatim inside the footnote paragraph.
  for (const entry of ITALIAN_TANK_GUN_CHART_KEY) {
    assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes(entry.definition), `footnote text contains definition of ${entry.column}`);
  }
  for (const entry of ITALIAN_TANK_GUN_FOOTNOTE_DEFINITIONS) {
    assert.ok(ITALIAN_TANK_GUN_FOOTNOTE_TEXT.includes(entry.definition), `footnote text contains definition of ${entry.marker}`);
  }
});
