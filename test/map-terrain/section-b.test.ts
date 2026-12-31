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

test('map terrain: Map B desert/clear candidate batch matches contextual reads', () => {
  const expected: Record<string, string> = {
    B1233: 'clear',
    B6005: 'sea',
    B1232: 'rough',
    B6020: 'desert',
    B5104: 'desert',
    B6021: 'desert',
    B5830: 'sea',
    B5310: 'desert',
    B5626: 'desert',
    B5203: 'desert',
    B5906: 'sea',
    B4233: 'clear',
    B2320: 'clear',
    B4906: 'desert',
    B5004: 'desert',
    B5722: 'desert',
    B6016: 'desert',
    B5005: 'desert',
    B5707: 'desert',
    B4026: 'clear',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 2, hexId);
  }
  assert.match(findHexTerrain('B1232')?.notes ?? '', /TERRAIN KEY Rough/);
  assert.match(findHexTerrain('B6020')?.notes ?? '', /TERRAIN KEY Desert/);
  assert.match(findHexTerrain('B5626')?.notes ?? '', /TERRAIN KEY Desert/);
  assert.match(findHexTerrain('B6005')?.notes ?? '', /TERRAIN KEY Sea/);
  assert.match(findHexTerrain('B5830')?.notes ?? '', /TERRAIN KEY Sea/);
  assert.match(findHexTerrain('B5906')?.notes ?? '', /TERRAIN KEY Sea/);
  assert.match(findHexTerrain('B1233')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B4026')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B5203')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B4906')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B5626')?.notes ?? '', /corrected/);
});

test('map terrain: Map B rare-class/low-confidence candidate batch 3 matches contextual reads', () => {
  const expected: Record<string, string> = {
    B4301: 'desert',
    B4101: 'desert',
    B4009: 'clear',
    B2717: 'clear',
    B3003: 'salt-marsh',
    B2622: 'clear',
    B2207: 'clear',
    B2927: 'clear',
    B3433: 'clear',
    B1734: 'clear',
    B6129: 'clear',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 2, hexId);
  }
  assert.match(findHexTerrain('B3003')?.notes ?? '', /TERRAIN KEY Salt Marsh/);
  assert.match(findHexTerrain('B4301')?.notes ?? '', /TERRAIN KEY Desert/);
  assert.match(findHexTerrain('B4101')?.notes ?? '', /TERRAIN KEY Desert/);
  assert.match(findHexTerrain('B4301')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B4009')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B2717')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B2622')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B2207')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B2927')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B3433')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B1734')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B6129')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B6129')?.notes ?? '', /corrected/);
});

test('map terrain: Map B rare-class/low-confidence candidate batch 4 matches contextual reads', () => {
  const expected: Record<string, string> = {
    B5827: 'sea',
    B5123: 'gravel',
    B4821: 'gravel',
    B5024: 'gravel',
    B4820: 'gravel',
    B4813: 'gravel',
    B4619: 'gravel',
    B5022: 'gravel',
    B4923: 'gravel',
    B5324: 'rough',
    B4225: 'rough',
    B4902: 'rough',
    B5910: 'coast',
    B5033: 'coast',
    B5805: 'rough',
    B4908: 'gravel',
    B4605: 'gravel',
    B5411: 'desert',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 2, hexId);
  }
  assert.match(findHexTerrain('B5827')?.notes ?? '', /TERRAIN KEY Sea/);
  assert.match(findHexTerrain('B5827')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B5123')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B4821')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B5024')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B4820')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B4813')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B4619')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B5022')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B4923')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B4908')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B4605')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B5324')?.notes ?? '', /TERRAIN KEY Rough/);
  assert.match(findHexTerrain('B4225')?.notes ?? '', /TERRAIN KEY Rough/);
  assert.match(findHexTerrain('B4902')?.notes ?? '', /TERRAIN KEY Rough/);
  assert.match(findHexTerrain('B5805')?.notes ?? '', /TERRAIN KEY Rough/);
  assert.match(findHexTerrain('B5805')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('B5910')?.notes ?? '', /TERRAIN KEY Coast/);
  assert.match(findHexTerrain('B5033')?.notes ?? '', /TERRAIN KEY Coast/);
  assert.match(findHexTerrain('B5411')?.notes ?? '', /TERRAIN KEY Desert/);
  for (const hexId of ['B5123', 'B4821', 'B5024', 'B4820', 'B4813', 'B4619', 'B5022', 'B4923']) {
    assert.match(findHexTerrain(hexId)?.notes ?? '', /corrected/, hexId);
  }
});

test('map terrain: Map B rare-class/low-confidence candidate batch 5 matches contextual reads', () => {
  const expected: Record<string, string> = {
    B2417: 'clear',
    B3421: 'clear',
    B2822: 'clear',
    B3212: 'clear',
    B4523: 'gravel',
    B1914: 'clear',
    B4623: 'clear',
    B0510: 'desert',
    B5420: 'gravel',
    B5418: 'gravel',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 2, hexId);
  }
  assert.match(findHexTerrain('B2417')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B3421')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B2822')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B3212')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B1914')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B4623')?.notes ?? '', /TERRAIN KEY Clear/);
  assert.match(findHexTerrain('B4523')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B5420')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B5418')?.notes ?? '', /TERRAIN KEY Rock\/Gravel/);
  assert.match(findHexTerrain('B0510')?.notes ?? '', /TERRAIN KEY Desert/);
  assert.match(findHexTerrain('B2417')?.notes ?? '', /B2318/);
  assert.match(findHexTerrain('B2822')?.notes ?? '', /B2821/);
  assert.match(findHexTerrain('B4623')?.notes ?? '', /B4523/);
  assert.match(findHexTerrain('B5418')?.notes ?? '', /B5518/);
  for (const hexId of ['B2417', 'B3421', 'B2822', 'B3212', 'B1914', 'B4623', 'B0510', 'B5418']) {
    assert.match(findHexTerrain(hexId)?.notes ?? '', /corrected/, hexId);
  }
});
