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

test('map terrain: Map A columns 06–10 visual batch 3 matches contextual reads', () => {
  const expected: Record<string, string> = {
    A0612: 'rough',
    A0824: 'rough',
    A0825: 'clear',
    A0922: 'rough',
    A0923: 'salt-marsh',
    A0927: 'desert',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 1, hexId);
  }
});

test('map terrain: Map A columns 01–05 visual batch 1 matches contextual reads', () => {
  const expected: Record<string, string> = {
    A0101: 'gravel',
    A0103: 'gravel',
    A0104: 'gravel',
    A0106: 'gravel',
    A0111: 'gravel',
    A0112: 'gravel',
    A0113: 'gravel',
    A0116: 'salt-marsh',
    A0122: 'clear',
    A0134: 'desert',
    A0228: 'clear',
    A0229: 'desert',
    A0230: 'desert',
    A0231: 'desert',
    A0232: 'desert',
    A0233: 'desert',
    A0234: 'desert',
    A0313: 'gravel',
    A0426: 'clear',
    A0427: 'clear',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 1, hexId);
  }
});

test('map terrain: Map A visual batch 4 (issue #223) matches contextual reads', () => {
  const expected: Record<string, string> = {
    A0210: 'gravel',
    A0212: 'gravel',
    A0722: 'rough',
    A0724: 'rough',
    A0818: 'salt-marsh',
    A0820: 'rough',
    A0821: 'rough',
    A0822: 'rough',
    A0916: 'salt-marsh',
    A1222: 'salt-marsh',
    A2306: 'clear',
    A2417: 'sea',
    A2503: 'clear',
    A3127: 'sea',
    A3428: 'coast',
    A3923: 'sea',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 1, hexId);
  }
});
