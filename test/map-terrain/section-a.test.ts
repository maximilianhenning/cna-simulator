import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findHexTerrain,
  MAP_TERRAIN_VERIFIED,
} from '../../src/index.js';

const SECTION = 'A';
const PDF_PAGE = 1;

test(`map terrain section ${SECTION}: records use correct source page`, () => {
  const records = MAP_TERRAIN_VERIFIED.filter(r => r.hexId.startsWith(SECTION));
  assert.ok(records.length > 0, `no records found for section ${SECTION}`);
  for (const record of records) {
    assert.equal(record.source.pdfPage, PDF_PAGE, record.hexId);
  }
});

test('map terrain: Map A columns 11–20 visual batch 2 matches contextual reads', () => {
  const expected: Record<string, string> = {
    A1212: 'rough',
    A1213: 'rough',
    A1214: 'rough',
    A1216: 'rough',
    A1217: 'clear',
    A1312: 'rough',
    A1313: 'rough',
    A1416: 'clear',
    A1419: 'clear',
    A1420: 'clear',
    A1609: 'gravel',
    A1611: 'gravel',
    A1821: 'rough',
    A1907: 'clear',
    A1914: 'coast',
    A1923: 'rough',
    A2010: 'clear',
    A2012: 'coast',
    A2014: 'coast',
    A2017: 'sea',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-28', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 1, hexId);
  }
});
