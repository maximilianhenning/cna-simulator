import assert from 'node:assert/strict';
import test from 'node:test';

import {
  applyTrackCost,
  getTerrainRow,
  MAJOR_CITY_FORTIFICATION_LEVELS,
  minefieldEntryAdditionalCp,
  TERRAIN_ADDENDA,
  TERRAIN_NOTES,
  TERRAIN_PROJECT_RULINGS,
  TERRAIN_ROWS,
  validateTerrainData,
} from '../src/index.js';

test('S1 8.37 registry contains all 27 rows and 13 note references', () => {
  assert.deepEqual(validateTerrainData(), []);
  assert.equal(TERRAIN_ROWS.length, 27);
  assert.equal(TERRAIN_NOTES.length, 13);
  assert.deepEqual(TERRAIN_NOTES.map(note => note.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  for (const row of TERRAIN_ROWS) {
    assert.equal(row.source.pdfPage, 70, row.id);
  }
});

test('S1 8.37 base hex costs, breakdown, and stacking match the chart', () => {
  const expected = {
    clear: [2, 2, 4, 6],
    gravel: [2, 2, 6, 6],
    'salt-marsh': [3, 2, 6, 6],
    'heavy-vegetation': [3, 3, 3, 6],
    rough: [3, 4, 8, 6],
    mountain: [4, 6, 12, 3],
    delta: [2, 4, 2, 6],
    desert: [3, 4, 24, 6],
    'major-city': [1, 0.5, 0.5, 8],
  } as const;
  for (const [id, values] of Object.entries(expected)) {
    const row = getTerrainRow(id);
    assert.deepEqual([row.nonMotorizedCp, row.motorizedCp, row.breakdown, row.stackingLimit], values, id);
  }
  assert.deepEqual(getTerrainRow('salt-marsh').closeAssault, { direction: 'right', columns: 1 });
  assert.deepEqual(getTerrainRow('heavy-vegetation').antiArmor, { direction: 'left', columns: 1 });
  assert.deepEqual(getTerrainRow('rough').barrage, { direction: 'left', columns: 1 });
  assert.deepEqual(getTerrainRow('rough').closeAssault, { direction: 'left', columns: 2 });
  assert.deepEqual(getTerrainRow('mountain').barrage, { direction: 'left', columns: 2 });
  assert.deepEqual(getTerrainRow('mountain').closeAssault, { direction: 'left', columns: 3 });
});

test('S4 8.37 moves fortification footnote 4 from Swamp to Major City', () => {
  assert.deepEqual(getTerrainRow('swamp').printedFootnoteIds, [4]);
  assert.deepEqual(getTerrainRow('swamp').canonicalFootnoteIds, []);
  assert.deepEqual(getTerrainRow('major-city').printedFootnoteIds, []);
  assert.deepEqual(getTerrainRow('major-city').canonicalFootnoteIds, [4]);
  assert.equal(TERRAIN_ADDENDA.majorCityFortificationFootnote, 4);
  assert.deepEqual(MAJOR_CITY_FORTIFICATION_LEVELS, {
    Alexandria: 3,
    Cairo: 3,
    otherMajorCities: 2,
    source: { sourceId: 'S1', pdfPage: 70, reference: '8.37 Terrain Effects Chart' },
    addendumSource: { sourceId: 'S4', pdfPage: 1, reference: '8.37 corrections' },
  });
  assert.equal(getTerrainRow('swamp').nonMotorizedCp, 'road-or-rail-only');
  assert.equal(getTerrainRow('swamp').motorizedCp, 'road-or-rail-only');
});

test('S1 8.37 surface rows preserve same-terrain, road, and printed track values', () => {
  for (const id of ['village-bir-oasis', 'railroad']) {
    const row = getTerrainRow(id);
    assert.equal(row.nonMotorizedCp, 'same-as-terrain', id);
    assert.equal(row.motorizedCp, 'same-as-terrain', id);
    assert.equal(row.breakdown, 'same-as-terrain', id);
    assert.equal(row.stackingLimit, 'same-as-terrain', id);
  }
  assert.equal(getTerrainRow('road').nonMotorizedCp, 1);
  assert.equal(getTerrainRow('road').motorizedCp, 0.5);
  assert.equal(getTerrainRow('road').breakdown, 0.5);
  assert.deepEqual(getTerrainRow('road').printedFootnoteIds, [6, 7]);
  assert.equal(getTerrainRow('track').nonMotorizedCp, 1);
  assert.equal(getTerrainRow('track').motorizedCp, 1);
  assert.equal(getTerrainRow('track').breakdown, null);
  assert.deepEqual(getTerrainRow('track').printedFootnoteIds, [7, 8]);
});

test('S4 8.37 track cost halves terrain except when moving down an escarpment', () => {
  assert.equal(TERRAIN_ADDENDA.trackCost, 'halve-terrain-and-breakdown-except-down-escarpment');
  assert.equal(applyTrackCost(2, false), 1);
  assert.equal(applyTrackCost(3, false), 1.5);
  assert.equal(applyTrackCost(4, false), 2);
  assert.equal(applyTrackCost(8, true), 8);
  assert.equal(applyTrackCost(6, true), 6);
  assert.throws(() => applyTrackCost(-1, false), /non-negative/);
  assert.throws(() => applyTrackCost(Number.POSITIVE_INFINITY, false), /finite/);
});

test('S1 8.37 hexside costs and combat adjustments match every row', () => {
  const expected = {
    ridge: [2, 4, 2],
    'up-slope': [2, 4, 2],
    'down-slope': [1, 2, 2],
    'up-escarpment': [6, 'P', null],
    'down-escarpment': [4, 8, 6],
    wadi: [1, 4, 8],
    'major-river': [8, 'P', null],
    'minor-river': [3, 6, 1],
  } as const;
  for (const [id, values] of Object.entries(expected)) {
    const row = getTerrainRow(id);
    assert.equal(row.category, 'hexside', id);
    assert.equal(row.costRole, 'additional', id);
    assert.deepEqual([row.nonMotorizedCp, row.motorizedCp, row.breakdown], values, id);
  }
  assert.deepEqual(getTerrainRow('ridge').antiArmor, { direction: 'left', columns: 2 });
  assert.deepEqual(getTerrainRow('up-slope').closeAssault, { direction: 'left', columns: 2 });
  assert.deepEqual(getTerrainRow('down-slope').closeAssault, { direction: 'right', columns: 1 });
  assert.equal(getTerrainRow('up-escarpment').antiArmor, 'P');
  assert.deepEqual(getTerrainRow('down-escarpment').antiArmor, { direction: 'left', columns: 2 });
  assert.deepEqual(getTerrainRow('major-river').closeAssault, { direction: 'left', columns: 6 });
});

test('S1 8.37 fortification levels preserve barrage, anti-armor, and assault shifts', () => {
  const expected = {
    'fortification-level-one': [1, 1, 2],
    'fortification-level-two': [2, 2, 3],
    'fortification-level-three': [2, 2, 4],
  } as const;
  for (const [id, columns] of Object.entries(expected)) {
    const row = getTerrainRow(id);
    assert.equal(row.nonMotorizedCp, 'same-as-terrain', id);
    assert.equal(row.motorizedCp, 'same-as-terrain', id);
    assert.deepEqual(row.barrage, { direction: 'left', columns: columns[0] }, id);
    assert.deepEqual(row.antiArmor, { direction: 'left', columns: columns[1] }, id);
    assert.deepEqual(row.closeAssault, { direction: 'left', columns: columns[2] }, id);
    assert.deepEqual(row.printedFootnoteIds, [12], id);
  }
});

test('S1 8.37 minefield rows preserve printed values and combat adjustments', () => {
  const friendly = getTerrainRow('friendly-minefield');
  assert.equal(friendly.nonMotorizedCp, 1);
  assert.equal(friendly.motorizedCp, 4);
  assert.equal(friendly.breakdown, 0);
  assert.deepEqual(friendly.antiArmor, { direction: 'left', columns: 1 });
  assert.deepEqual(friendly.closeAssault, { direction: 'left', columns: 1 });
  const enemy = getTerrainRow('enemy-minefield');
  assert.equal(enemy.nonMotorizedCp, 4);
  assert.equal(enemy.motorizedCp, 'CPA');
  assert.equal(enemy.breakdown, 2);
  assert.deepEqual(enemy.printedFootnoteIds, [13]);
});

test('SI-012 uses Case 26.24 engineer rates and chart rates for other units', () => {
  assert.equal(minefieldEntryAdditionalCp('friendly', false, false, 10), 1);
  assert.equal(minefieldEntryAdditionalCp('friendly', true, false, 20), 4);
  assert.equal(minefieldEntryAdditionalCp('friendly', false, true, 10), 0);
  assert.equal(minefieldEntryAdditionalCp('friendly', true, true, 20), 0);
  assert.equal(minefieldEntryAdditionalCp('enemy', false, false, 10), 4);
  assert.equal(minefieldEntryAdditionalCp('enemy', true, false, 15), 15);
  assert.equal(minefieldEntryAdditionalCp('enemy', false, true, 10), 4);
  assert.equal(minefieldEntryAdditionalCp('enemy', true, true, 20), 4);
  assert.equal(TERRAIN_PROJECT_RULINGS['SI-012'].communityConsensus, 'none-found-thread-inaccessible');
  assert.deepEqual(TERRAIN_PROJECT_RULINGS['SI-012'].alternatives.map(alternative => [
    alternative.enemyNonMotorizedEngineerCp,
    alternative.enemyMotorizedEngineerCp,
  ]), [[2, 4], [3, 6]]);
  assert.match(TERRAIN_PROJECT_RULINGS['SI-012'].resolution, /not official errata/);
  assert.throws(() => minefieldEntryAdditionalCp('enemy', true, false, -1), /non-negative/);
});

test('terrain lookups fail clearly and registry data is immutable', () => {
  assert.throws(() => getTerrainRow('unknown'), /unknown terrain row/);
  assert.throws(() => {
    const row = getTerrainRow('clear') as { name: string };
    row.name = 'changed';
  }, TypeError);
});
