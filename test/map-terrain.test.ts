import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findHexTerrain,
  findMapTerrainDataIssues,
  MAP_TERRAIN_VERIFIED,
  TERRAIN_ROWS,
} from '../src/index.js';

test('map terrain: verified pilot records are well-formed and sourced', () => {
  assert.equal(MAP_TERRAIN_VERIFIED.length, 85);
  assert.deepEqual(findMapTerrainDataIssues(), []);
  for (const record of MAP_TERRAIN_VERIFIED) {
    assert.equal(record.source.sourceId, 'S6.10', record.hexId);
    assert.equal(record.source.pdfPage, 3, record.hexId);
    assert.equal(record.verifiedAt, '2026-12-25', record.hexId);
    assert.ok(['visual-contact-sheet', 'visual-tile'].includes(record.verification), record.hexId);
  }
});

test('map terrain: verified base terrains match the visually confirmed pilot sets', () => {
  const byBase = new Map<string, number>();
  for (const record of MAP_TERRAIN_VERIFIED) {
    byBase.set(record.base, (byBase.get(record.base) ?? 0) + 1);
  }
  assert.equal(byBase.get('desert'), 45);
  assert.equal(byBase.get('clear'), 16);
  assert.equal(byBase.get('salt-marsh'), 7);
  assert.equal(byBase.get('rough'), 6);
  assert.equal(byBase.get('coast'), 5);
  assert.equal(byBase.get('sea'), 6);
});

test('map terrain: anchor hexes match their visual verification', () => {
  assert.equal(findHexTerrain('C0201')?.base, 'desert');
  assert.equal(findHexTerrain('C0212')?.base, 'desert');
  assert.equal(findHexTerrain('C0228')?.base, 'salt-marsh');
  assert.equal(findHexTerrain('C0230')?.base, 'salt-marsh');
  assert.equal(findHexTerrain('C0224')?.base, 'clear');
  assert.equal(findHexTerrain('C0223')?.base, 'desert');
  assert.equal(findHexTerrain('C0231')?.base, 'clear');
  assert.equal(findHexTerrain('C0232')?.base, 'salt-marsh');
  assert.equal(findHexTerrain('C0233')?.base, 'salt-marsh');
  assert.equal(findHexTerrain('C0234')?.base, 'clear');
  assert.equal(findHexTerrain('C0301')?.base, 'desert');
  assert.equal(findHexTerrain('C0322')?.base, 'desert');
  assert.equal(findHexTerrain('C0323')?.base, 'clear');
  assert.equal(findHexTerrain('C0328')?.base, 'clear');
  assert.equal(findHexTerrain('C0331')?.base, 'clear');
  assert.equal(findHexTerrain('C0332')?.base, 'salt-marsh');
  assert.equal(findHexTerrain('C0333')?.base, 'salt-marsh');
  assert.equal(findHexTerrain('C0334')?.base, 'clear');
  assert.equal(findHexTerrain('C0423')?.base, 'rough');
  assert.equal(findHexTerrain('C3924')?.base, 'coast');
  assert.equal(findHexTerrain('C4023')?.base, 'sea');
  assert.equal(findHexTerrain('C4124')?.base, 'sea');
});

test('map terrain: city hexes are not yet transcribed and stay absent', () => {
  assert.equal(findHexTerrain('C4807'), undefined);
  assert.equal(findHexTerrain('C4321'), undefined);
  assert.equal(findHexTerrain('C4021'), undefined);
});

test('map terrain: every non-sea/coast base is a TEC terrain id', () => {
  const tecIds = new Set(TERRAIN_ROWS.map(row => row.id));
  for (const record of MAP_TERRAIN_VERIFIED) {
    if (record.base === 'sea' || record.base === 'coast') continue;
    assert.ok(tecIds.has(record.base), `${record.hexId} ${record.base}`);
  }
});
