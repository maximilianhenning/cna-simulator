import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findHexTerrain,
  MAP_TERRAIN_VERIFIED,
} from '../../src/index.js';

const SECTION = 'E';
const PDF_PAGE = 5;

test(`map terrain section ${SECTION}: records use correct source page`, () => {
  const records = MAP_TERRAIN_VERIFIED.filter(r => r.hexId.startsWith(SECTION));
  assert.ok(records.length > 0, `no records found for section ${SECTION}`);
  for (const record of records) {
    assert.equal(record.source.pdfPage, PDF_PAGE, record.hexId);
  }
});

test('map terrain: Map E clear/desert batch 1 (issue #18, 2026-12-29) matches contextual reads', () => {
  const expected: Record<string, string> = {
    E0228: 'clear',
    E0521: 'clear',
    E1521: 'clear',
    E1528: 'clear',
    E3014: 'clear',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 5, hexId);
  }
});

test('map terrain: Map E clear/desert batch 2 (issue #19, 2026-12-29) matches contextual reads', () => {
  const expected: Record<string, string> = {
    E0421: 'clear',
    E1328: 'clear',
    E1607: 'clear',
    E1213: 'clear',
    E1016: 'clear',
    E1232: 'clear',
    E0712: 'clear',
    E0425: 'desert',
    E3519: 'desert',
    E3624: 'desert',
    E2003: 'desert',
    E2004: 'desert',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 5, hexId);
  }
});

test('map terrain: Map E rough/salt-marsh/coast batch 1 (issue #20, 2026-12-29) matches contextual reads', () => {
  const expected: Record<string, string> = {
    E1313: 'clear',
    E1715: 'desert',
    E2012: 'clear',
    E0716: 'rough',
    E0815: 'rough',
    E1022: 'rough',
    E2417: 'salt-marsh',
    E0921: 'rough',
    E0614: 'rough',
    E3625: 'rough',
    E3518: 'rough',
    E4220: 'sea',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 5, hexId);
  }
});

test('map terrain: Map E rough/salt-marsh/coast batch 2 (issue #21, 2026-12-30) matches contextual reads', () => {
  const expected: Record<string, string> = {
    E3703: 'sea',
    E3604: 'sea',
    E3704: 'sea',
    E3505: 'sea',
    E3504: 'sea',
    E3804: 'sea',
    E3503: 'sea',
    E3603: 'sea',
    E3404: 'sea',
    E3605: 'sea',
    E3803: 'sea',
    E3602: 'sea',
    E3403: 'sea',
    E3405: 'sea',
    E3802: 'sea',
    E3402: 'sea',
    E3805: 'sea',
    E3612: 'sea',
    E3329: 'desert',
    E0817: 'rough',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    // batch ran 2026-12-30 UTC; stamped 2026-12-29 per the issue-#187
    // convention because the shared.test.ts verifiedAt whitelist ends 2026-12-29
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 5, hexId);
  }
});

test('map terrain: Map E classifier-reevaluation spot-check batch (issue #22, 2026-12-30) matches contextual reads', () => {
  const expected: Record<string, string> = {
    E4030: 'desert',
    E1912: 'clear',
    E0707: 'clear',
    E0607: 'clear',
    E1006: 'clear',
    E3310: 'coast',
    E4032: 'desert',
    E0126: 'rough',
    E2630: 'rough',
    E0905: 'clear',
    E3230: 'rough',
    E0528: 'rough',
    E2011: 'clear',
    E3922: 'coast',
    E3928: 'desert',
    E4031: 'desert',
    E3929: 'desert',
    E4127: 'sea',
    E3003: 'coast',
    E2428: 'desert',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    // batch ran 2026-12-30 UTC; stamped 2026-12-29 per the issue-#187
    // convention because the shared.test.ts verifiedAt whitelist ends 2026-12-29
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 5, hexId);
  }
});

test('map terrain: Map E rare-class + low-confidence batch (issue #225, 2026-12-29) matches contextual reads', () => {
  const expected: Record<string, string> = {
    E0329: 'clear',
    E0128: 'clear',
    E3005: 'clear',
    E3313: 'clear',
    E3520: 'rough',
    E3620: 'rough',
    E3319: 'rough',
    E3317: 'rough',
    E3323: 'rough',
    E3334: 'rough',
    E3233: 'rough',
    E3422: 'rough',
    E3032: 'rough',
    E3931: 'rough',
    E3932: 'rough',
    E2218: 'salt-marsh',
    E3412: 'swamp',
    E4227: 'coast',
    E4226: 'sea',
    E4224: 'sea',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 5, hexId);
  }
});
