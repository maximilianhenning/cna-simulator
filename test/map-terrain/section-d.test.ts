import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findHexTerrain,
  MAP_TERRAIN_VERIFIED,
} from '../../src/index.js';

const SECTION = 'D';
const PDF_PAGE = 4;

test(`map terrain section ${SECTION}: records use correct source page`, () => {
  const records = MAP_TERRAIN_VERIFIED.filter(r => r.hexId.startsWith(SECTION));
  assert.ok(records.length > 0, `no records found for section ${SECTION}`);
  for (const record of records) {
    assert.equal(record.source.pdfPage, PDF_PAGE, record.hexId);
  }
});

test('map terrain: Map D rough/coast batch 1 (issue #26, 2026-12-28) matches contextual reads', () => {
  const expected: Record<string, string> = {
    D2012: 'clear',
    D3024: 'clear',
    D1217: 'gravel',
    D1521: 'gravel',
    D1420: 'clear',
    D1721: 'salt-marsh',
    D3713: 'rough',
    D2632: 'rough',
    D5825: 'clear',
    D4711: 'clear',
    D5504: 'clear',
    D5516: 'clear',
    D4713: 'clear',
    D5829: 'clear',
    D5827: 'clear',
    D5505: 'clear',
    D5023: 'clear',
    D5006: 'clear',
    D5814: 'clear',
    D5808: 'clear',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-28', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 4, hexId);
  }
});

test('map terrain: Map D rough/coast batch 2 (issue #27, 2026-12-29) matches contextual reads', () => {
  const expected: Record<string, string> = {
    D1313: 'clear',
    D2014: 'clear',
    D0313: 'clear',
    D1509: 'clear',
    D5513: 'clear',
    D5530: 'clear',
    D3923: 'sea',
    D3924: 'sea',
    D3925: 'sea',
    D3926: 'sea',
    D4027: 'sea',
    D4028: 'sea',
    D4130: 'sea',
    D4123: 'sea',
    D4221: 'sea',
    D3831: 'sea',
    D4131: 'coast',
    D2928: 'rough',
    D3516: 'rough',
    D2809: 'rough',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 4, hexId);
  }
});

test('map terrain: Map D desert/salt-marsh batch (issue #28, 2026-12-29) matches contextual reads', () => {
  const expected: Record<string, string> = {
    D3705: 'rough',
    D1904: 'clear',
    D2010: 'clear',
    D2733: 'clear',
    D2317: 'rough',
    D1913: 'clear',
    D2117: 'rough',
    D2004: 'clear',
    D2013: 'clear',
    D0820: 'salt-marsh',
    D0220: 'desert',
    D0229: 'clear',
    D0230: 'clear',
    D0430: 'salt-marsh',
    D0909: 'clear',
    D2922: 'clear',
    D0804: 'clear',
    D0228: 'clear',
    D0526: 'clear',
    D0802: 'clear',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 4, hexId);
  }
});

test('map terrain: Map D rare-class batch (issue #100, 2026-12-29) matches contextual reads', () => {
  const expected: Record<string, string> = {
    D3716: 'coast',
    D3812: 'coast',
    D2018: 'rough',
    D2119: 'rough',
    D2222: 'rough',
    D2134: 'rough',
    D2511: 'desert',
    D2319: 'rough',
    D3811: 'desert',
    D2329: 'rough',
    D2829: 'desert',
    D0831: 'salt-marsh',
    D2108: 'salt-marsh',
    D0834: 'salt-marsh',
    D0533: 'salt-marsh',
    D2034: 'salt-marsh',
    D0817: 'salt-marsh',
    D1215: 'gravel',
    D0630: 'gravel',
    D0431: 'gravel',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 4, hexId);
  }
});
