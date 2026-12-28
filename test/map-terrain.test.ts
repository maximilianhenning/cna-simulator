import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findHexTerrain,
  findMapTerrainDataIssues,
  MAP_TERRAIN_VERIFIED,
  TERRAIN_ROWS,
} from '../src/index.js';

test('map terrain: verified pilot records are well-formed and sourced', () => {
  // Minimum threshold, not exact count — data grows as more hexes are verified.
  // Exact counts are verified by `npm run map:manifest`, not unit tests.
  assert.ok(
    MAP_TERRAIN_VERIFIED.length >= 2800,
    `expected at least 2800 terrain records, got ${MAP_TERRAIN_VERIFIED.length}`,
  );
  assert.deepEqual(findMapTerrainDataIssues(), []);
  const pageBySection: Record<string, number> = { A: 1, B: 2, C: 3, D: 4, E: 5 };
  for (const record of MAP_TERRAIN_VERIFIED) {
    assert.equal(record.source.sourceId, 'S6.10', record.hexId);
    const section = record.hexId[0] as string;
    const expectedPage = pageBySection[section];
    assert.ok(expectedPage !== undefined, `no page mapping for section ${section}`);
    assert.equal(record.source.pdfPage, expectedPage, record.hexId);
    assert.ok(['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'].includes(record.verifiedAt), record.hexId);
    assert.ok(
      ['visual-contact-sheet', 'visual-tile', 'classifier-auto-accept'].includes(record.verification),
      record.hexId,
    );
  }
});

test('map terrain: all expected base terrain types are represented', () => {
  const byBase = new Map<string, number>();
  for (const record of MAP_TERRAIN_VERIFIED) {
    byBase.set(record.base, (byBase.get(record.base) ?? 0) + 1);
  }
  // Presence checks, not exact counts — distributions shift as verification progresses.
  // Rare types have lower minimums since they may have few confirmed hexes.
  const minimums: Record<string, number> = {
    desert: 400, clear: 1500, 'salt-marsh': 30, rough: 40, coast: 20,
    sea: 400, gravel: 1, swamp: 1, delta: 1, 'heavy-vegetation': 1,
  };
  for (const [base, min] of Object.entries(minimums)) {
    const count = byBase.get(base) ?? 0;
    assert.ok(count >= min, `expected at least ${min} '${base}' records, got ${count}`);
  }
});

test('map terrain: verification method breakdown', () => {
  const byMethod = new Map<string, number>();
  for (const record of MAP_TERRAIN_VERIFIED) {
    byMethod.set(record.verification, (byMethod.get(record.verification) ?? 0) + 1);
  }
  const visual = (byMethod.get('visual-contact-sheet') ?? 0) + (byMethod.get('visual-tile') ?? 0);
  // Both verification methods must be represented. Exact counts shift as
  // visual verification progresses and classifier records are upgraded.
  assert.ok(visual >= 350, `expected at least 350 visual records, got ${visual}`);
  assert.ok(
    (byMethod.get('classifier-auto-accept') ?? 0) >= 2000,
    `expected at least 2000 classifier-auto-accept records, got ${byMethod.get('classifier-auto-accept') ?? 0}`,
  );
});

test('map terrain: columns 06–15 rough/salt-marsh candidate batch 1 matches contextual reads', () => {
  const expected: Record<string, string> = {
    C1027: 'clear',
    C1108: 'desert',
    C0827: 'clear',
    C1411: 'clear',
    C1222: 'clear',
    C0729: 'clear',
    C0815: 'clear',
    C1412: 'clear',
    C1521: 'desert',
    C1322: 'clear',
    C0725: 'clear',
    C1127: 'clear',
    C1205: 'clear',
    C0802: 'clear',
    C0933: 'clear',
    C1022: 'clear',
    C1105: 'desert',
    C1125: 'clear',
    C0610: 'clear',
    C0915: 'clear',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-27', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 3, hexId);
  }
});

test('map terrain: columns 06–15 rough/salt-marsh candidate batch 2 matches contextual reads', () => {
  const expected: Record<string, string> = {
    C0934: 'clear',
    C1326: 'clear',
    C0932: 'clear',
    C0631: 'clear',
    C0831: 'clear',
    C0928: 'clear',
    C0732: 'clear',
    C1313: 'salt-marsh',
    C1423: 'clear',
    C1019: 'clear',
    C1321: 'desert',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-27', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 3, hexId);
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

test('map terrain: C1314 matches contextual reads', () => {
  const record = findHexTerrain('C1314');
  assert.equal(record?.base, 'clear');
  assert.equal(record?.verification, 'visual-tile');
  assert.equal(record?.verifiedAt, '2026-12-27');
  assert.equal(record?.source.sourceId, 'S6.10');
  assert.equal(record?.source.pdfPage, 3);
  assert.match(record?.notes ?? '', /neighboring C1313/);
});

test('map terrain: columns 16–25 rough/salt-marsh candidate batch 1 matches contextual reads', () => {
  const expected: Record<string, string> = {
    C2216: 'clear',
    C1623: 'clear',
    C2510: 'clear',
    C1904: 'clear',
    C2420: 'clear',
    C2522: 'clear',
    C2329: 'clear',
    C1818: 'clear',
    C2211: 'clear',
    C1622: 'desert',
    C2213: 'rough',
    C2015: 'clear',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-27', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 3, hexId);
  }
  assert.match(findHexTerrain('C2213')?.notes ?? '', /neighboring C2314/);
  assert.match(findHexTerrain('C2015')?.notes ?? '', /neighboring C2014/);
});

test('map terrain: columns 26–35 rough/salt-marsh candidate batch 1 matches contextual reads', () => {
  const expected: Record<string, string> = {
    C2824: 'clear',
    C3216: 'rough',
    C3524: 'clear',
    C2606: 'rough',
    C3512: 'clear',
    C3516: 'clear',
    C3517: 'clear',
    C3034: 'clear',
    C3505: 'clear',
    C3318: 'clear',
    C3404: 'clear',
    C3421: 'clear',
    C2616: 'clear',
    C3102: 'clear',
    C3406: 'rough',
    C3507: 'rough',
    C2809: 'clear',
    C3107: 'rough',
    C3205: 'rough',
    C3306: 'rough',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-28', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 3, hexId);
  }
  assert.match(findHexTerrain('C2606')?.notes ?? '', /not the mountain key symbol/);
  assert.match(findHexTerrain('C3107')?.notes ?? '', /not the mountain key symbol/);
});

test('map terrain: columns 26–35 rough/salt-marsh candidate batch 2 matches contextual reads', () => {
  const expected: Record<string, string> = {
    C2617: 'clear',
    C2715: 'clear',
    C2722: 'clear',
    C2724: 'rough',
    C2732: 'salt-marsh',
    C2733: 'clear',
    C2821: 'clear',
    C2822: 'desert',
    C2905: 'desert',
    C2908: 'clear',
    C2922: 'desert',
    C2928: 'clear',
    C3005: 'desert',
    C3024: 'desert',
    C3105: 'rough',
    C3212: 'clear',
    C3527: 'desert',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-28', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 3, hexId);
  }
  assert.match(findHexTerrain('C2732')?.notes ?? '', /Salt Marsh key symbol/);
  assert.match(findHexTerrain('C2724')?.notes ?? '', /Rough key symbol/);
  assert.match(findHexTerrain('C3527')?.notes ?? '', /Coast key symbol does not apply/);
  assert.match(findHexTerrain('C2905')?.notes ?? '', /E3125 precedent/);
});

test('map terrain: column 04 transect is complete', () => {
  const expected: string[] = [
    ...Array(21).fill('desert'),
    'clear', 'rough', 'clear', 'salt-marsh', 'rough', 'rough', 'clear',
    'clear', 'rough', 'clear', 'clear', 'clear', 'clear',
  ];
  assert.equal(expected.length, 34);
  expected.forEach((base, index) => {
    const hexId = `C04${String(index + 1).padStart(2, '0')}`;
    assert.equal(findHexTerrain(hexId)?.base, base, hexId);
  });
  assert.equal(findHexTerrain('C0401')?.verifiedAt, '2026-12-26');
});

test('map terrain: column 05 transect is complete', () => {
  const expected: string[] = [
    ...Array(20).fill('desert'),
    ...Array(4).fill('clear'),
    'salt-marsh',
    ...Array(9).fill('clear'),
  ];
  assert.equal(expected.length, 34);
  expected.forEach((base, index) => {
    const hexId = `C05${String(index + 1).padStart(2, '0')}`;
    assert.equal(findHexTerrain(hexId)?.base, base, hexId);
  });
  assert.equal(findHexTerrain('C0501')?.verifiedAt, '2026-12-26');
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
  assert.equal(findHexTerrain('C0401')?.base, 'desert');
  assert.equal(findHexTerrain('C0421')?.base, 'desert');
  assert.equal(findHexTerrain('C0422')?.base, 'clear');
  assert.equal(findHexTerrain('C0424')?.base, 'clear');
  assert.equal(findHexTerrain('C0425')?.base, 'salt-marsh');
  assert.equal(findHexTerrain('C0427')?.base, 'rough');
  assert.equal(findHexTerrain('C0428')?.base, 'clear');
  assert.equal(findHexTerrain('C0431')?.base, 'clear');
  assert.equal(findHexTerrain('C0434')?.base, 'clear');
  assert.equal(findHexTerrain('C0501')?.base, 'desert');
  assert.equal(findHexTerrain('C0507')?.base, 'desert');
  assert.equal(findHexTerrain('C0520')?.base, 'desert');
  assert.equal(findHexTerrain('C0521')?.base, 'clear');
  assert.equal(findHexTerrain('C0525')?.base, 'salt-marsh');
  assert.equal(findHexTerrain('C0526')?.base, 'clear');
  assert.equal(findHexTerrain('C0532')?.base, 'clear');
  assert.equal(findHexTerrain('C0534')?.base, 'clear');
  assert.equal(findHexTerrain('C0423')?.base, 'rough');
  assert.equal(findHexTerrain('C3924')?.base, 'coast');
  assert.equal(findHexTerrain('C4023')?.base, 'sea');
  assert.equal(findHexTerrain('C4124')?.base, 'sea');
  assert.equal(findHexTerrain('C0127')?.base, 'clear');
  assert.equal(findHexTerrain('C3019')?.base, 'clear');
  assert.equal(findHexTerrain('C3419')?.base, 'clear');
  assert.equal(findHexTerrain('C1715')?.base, 'clear');
  assert.equal(findHexTerrain('C1715')?.verification, 'visual-tile');
  assert.equal(findHexTerrain('C4507')?.base, 'clear');
  assert.equal(findHexTerrain('C4218')?.base, 'clear');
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
