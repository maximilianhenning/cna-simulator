import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findTerrainKeyDataIssues,
  findTerrainKeyEntry,
  TERRAIN_KEY,
  TERRAIN_ROWS,
} from '../src/index.js';

test('terrain key: all transcribed entries carry source attribution', () => {
  assert.equal(TERRAIN_KEY.length, 32);
  for (const entry of TERRAIN_KEY) {
    assert.equal(entry.source.sourceId, 'S6.10', entry.id);
    assert.equal(entry.source.pdfPage, 1, entry.id);
    assert.match(entry.source.reference, /TERRAIN KEY/, entry.id);
    assert.ok(entry.symbol.length > 10, entry.id);
  }
  assert.deepEqual(findTerrainKeyDataIssues(TERRAIN_ROWS.map(row => row.id)), []);
});

test('terrain key: base hex terrains match the TEC vocabulary', () => {
  for (const id of ['clear', 'salt-marsh', 'desert', 'rock-gravel', 'rough', 'mountain', 'heavy-vegetation', 'delta', 'swamp']) {
    const entry = findTerrainKeyEntry(id);
    assert.ok(entry, id);
    assert.equal(entry.category, 'hex', id);
    assert.ok(entry.tecTerrainId, id);
  }
  assert.equal(findTerrainKeyEntry('rock-gravel')?.tecTerrainId, 'gravel');
  assert.match(findTerrainKeyEntry('rock-gravel')?.notes ?? '', /Gravel/);
});

test('terrain key: line and edge symbols link to TEC rows', () => {
  assert.equal(findTerrainKeyEntry('road')?.tecTerrainId, 'road');
  assert.equal(findTerrainKeyEntry('track')?.tecTerrainId, 'track');
  assert.equal(findTerrainKeyEntry('railroad')?.tecTerrainId, 'railroad');
  assert.equal(findTerrainKeyEntry('unfinished-road')?.tecTerrainId, 'track');
  assert.equal(findTerrainKeyEntry('ridge')?.tecTerrainId, 'ridge');
  assert.equal(findTerrainKeyEntry('escarpment')?.tecTerrainId, 'up-escarpment');
  assert.equal(findTerrainKeyEntry('slope')?.tecTerrainId, 'up-slope');
  assert.equal(findTerrainKeyEntry('wadi')?.tecTerrainId, 'wadi');
  assert.equal(findTerrainKeyEntry('major-river')?.tecTerrainId, 'major-river');
  assert.equal(findTerrainKeyEntry('minor-river')?.tecTerrainId, 'minor-river');
  assert.match(findTerrainKeyEntry('escarpment')?.notes ?? '', /down side/);
});

test('terrain key: facility and location symbols are recorded', () => {
  for (const id of ['airfield', 'flying-boat-basin', 'flying-boat-alighting-area', 'off-map-airbases', 'port', 'major-city', 'village-bir', 'oasis', 'sea', 'coast', 'training-area', 'border']) {
    assert.ok(findTerrainKeyEntry(id), id);
  }
  assert.equal(findTerrainKeyEntry('sea')?.tecTerrainId, undefined);
  assert.match(findTerrainKeyEntry('coast')?.notes ?? '', /image-right/);
});
