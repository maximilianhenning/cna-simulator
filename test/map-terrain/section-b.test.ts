import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findHexTerrain,
  MAP_TERRAIN_VERIFIED,
} from '../../src/index.js';

const SECTION = 'B';
const PDF_PAGE = 2;

test(`map terrain section ${SECTION}: records use correct source page`, () => {
  const records = MAP_TERRAIN_VERIFIED.filter(r => r.hexId.startsWith(SECTION));
  assert.ok(records.length > 0, `no records found for section ${SECTION}`);
  for (const record of records) {
    assert.equal(record.source.pdfPage, PDF_PAGE, record.hexId);
  }
});

test('map terrain: Map B rough/salt-marsh candidate batch 1 matches contextual reads', () => {
  const expected: Record<string, string> = {
    B1313: 'clear',
    B1509: 'clear',
    B1520: 'clear',
    B1528: 'clear',
    B2329: 'clear',
    B2423: 'clear',
    B2608: 'clear',
    B2612: 'clear',
    B2819: 'clear',
    B2922: 'clear',
    B3017: 'clear',
    B3018: 'clear',
    B3031: 'clear',
    B3125: 'clear',
    B3219: 'clear',
    B3227: 'clear',
    B3615: 'clear',
    B4221: 'rough',
    B4303: 'rough',
    B6032: 'sea',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-28', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 2, hexId);
  }
  assert.match(findHexTerrain('B4221')?.notes ?? '', /TERRAIN KEY Rough/);
  assert.match(findHexTerrain('B4303')?.notes ?? '', /TERRAIN KEY Rough/);
  assert.match(findHexTerrain('B6032')?.notes ?? '', /sea/);
  assert.match(findHexTerrain('B3125')?.notes ?? '', /B3126/);
});

test('map terrain: Map B rough/salt-marsh candidate batch 2 matches contextual reads', () => {
  const expected: Record<string, string> = {
    B3632: 'clear',
    B3115: 'clear',
    B3102: 'clear',
    B3512: 'clear',
    B1715: 'rough',
    B4502: 'rough',
    B1529: 'clear',
    B4602: 'rough',
    B1409: 'clear',
    B1331: 'clear',
    B2003: 'salt-marsh',
    B1608: 'clear',
    B4601: 'rough',
    B4402: 'rough',
    B1310: 'clear',
    B4401: 'rough',
    B1903: 'salt-marsh',
    B1607: 'clear',
    B2109: 'clear',
    B3922: 'rough',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 2, hexId);
  }
  assert.match(findHexTerrain('B1715')?.notes ?? '', /TERRAIN KEY Rough/);
  assert.match(findHexTerrain('B4601')?.notes ?? '', /TERRAIN KEY Rough/);
  assert.match(findHexTerrain('B3922')?.notes ?? '', /TERRAIN KEY Rough/);
  assert.match(findHexTerrain('B2003')?.notes ?? '', /TERRAIN KEY Salt Marsh/);
  assert.match(findHexTerrain('B1903')?.notes ?? '', /TERRAIN KEY Salt Marsh/);
  assert.match(findHexTerrain('B3632')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B2109')?.notes ?? '', /corrected/);
});
