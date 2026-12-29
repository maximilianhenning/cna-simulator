import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findHexTerrain,
  MAP_TERRAIN_VERIFIED,
} from '../../src/index.js';

const SECTION = 'C';
const PDF_PAGE = 3;

test(`map terrain section ${SECTION}: records use correct source page`, () => {
  const records = MAP_TERRAIN_VERIFIED.filter(r => r.hexId.startsWith(SECTION));
  assert.ok(records.length > 0, `no records found for section ${SECTION}`);
  for (const record of records) {
    assert.equal(record.source.pdfPage, PDF_PAGE, record.hexId);
  }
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

test('map terrain: columns 36–43 rough/salt-marsh candidate batch 1 matches contextual reads', () => {
  const expected: Record<string, string> = {
    C3604: 'clear',
    C3606: 'rough',
    C3615: 'clear',
    C3624: 'desert',
    C3705: 'clear',
    C3716: 'clear',
    C3730: 'rough',
    C3804: 'clear',
    C3807: 'rough',
    C3828: 'rough',
    C3831: 'desert',
    C3832: 'rough',
    C3902: 'salt-marsh',
    C3905: 'clear',
    C4005: 'clear',
    C4007: 'desert',
    C4107: 'rough',
    C4203: 'clear',
    C4206: 'rough',
    C4307: 'clear',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-28', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 3, hexId);
  }
  assert.match(findHexTerrain('C3902')?.notes ?? '', /Salt Marsh key symbol/);
  assert.match(findHexTerrain('C3624')?.notes ?? '', /C3628/);
  assert.match(findHexTerrain('C3831')?.notes ?? '', /Desert key symbol/);
});

test('map terrain: columns 36–43 rough/salt-marsh candidate batch 2 matches contextual reads', () => {
  const expected: Record<string, string> = {
    C3607: 'clear',
    C3627: 'rough',
    C3702: 'rough',
    C3729: 'rough',
    C3731: 'rough',
    C3805: 'clear',
    C3808: 'clear',
    C3824: 'clear',
    C3812: 'clear',
    C3907: 'rough',
    C3908: 'rough',
    C3934: 'clear',
    C4008: 'clear',
    C4108: 'clear',
    C4111: 'clear',
    C4112: 'clear',
    C4207: 'clear',
    C4211: 'clear',
    C4311: 'clear',
    C4320: 'rough',
  };
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 3, hexId);
  }
  assert.match(findHexTerrain('C4320')?.notes ?? '', /Rough key symbol/);
  assert.match(findHexTerrain('C3908')?.notes ?? '', /Rough key symbol/);
  assert.match(findHexTerrain('C3607')?.notes ?? '', /Clear key symbol/);
  assert.match(findHexTerrain('C3805')?.notes ?? '', /upgrades classifier-auto-accept/);
});

test('map terrain: columns 44–46 Tobruk coast batch (issue #15) matches contextual reads', () => {
  const expected: Record<string, string> = {
    C4409: 'rough',
    C4514: 'rough',
    C4609: 'rough',
    C4423: 'sea',
    C4429: 'sea',
    C4430: 'sea',
    C4431: 'sea',
    C4432: 'sea',
    C4433: 'sea',
    C4434: 'sea',
    C4521: 'sea',
    C4523: 'sea',
    C4526: 'sea',
    C4527: 'sea',
    C4533: 'sea',
    C4623: 'sea',
    C4625: 'sea',
    C4628: 'sea',
    C4629: 'sea',
    C4633: 'sea',
  };
  assert.equal(Object.keys(expected).length, 20);
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 3, hexId);
  }
  assert.match(findHexTerrain('C4526')?.notes ?? '', /Holding Box/);
  assert.match(findHexTerrain('C4527')?.notes ?? '', /Holding Box/);
  assert.match(findHexTerrain('C4625')?.notes ?? '', /Holding Box/);
  assert.match(findHexTerrain('C4423')?.notes ?? '', /coast prediction/);
  assert.match(findHexTerrain('C4623')?.notes ?? '', /coast prediction/);
  assert.match(findHexTerrain('C4609')?.notes ?? '', /salt-marsh/);
  assert.match(findHexTerrain('C4409')?.notes ?? '', /salt-marsh/);
  assert.match(findHexTerrain('C4514')?.notes ?? '', /ratio 0\.382/);
  assert.match(findHexTerrain('C4514')?.notes ?? '', /confirmed/);
});

test('map terrain: columns 47–49 Tobruk coast batch (issue #16) matches contextual reads', () => {
  const expected: Record<string, string> = {
    C4703: 'rough',
    C4707: 'rough',
    C4709: 'rough',
    C4712: 'rough',
    C4713: 'rough',
    C4722: 'sea',
    C4725: 'sea',
    C4726: 'sea',
    C4727: 'sea',
    C4728: 'sea',
    C4729: 'sea',
    C4731: 'sea',
    C4732: 'sea',
    C4828: 'sea',
    C4829: 'sea',
    C4904: 'clear',
    C4905: 'clear',
    C4920: 'sea',
    C4921: 'sea',
    C4929: 'sea',
  };
  assert.equal(Object.keys(expected).length, 20);
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 3, hexId);
  }
  assert.match(findHexTerrain('C4725')?.notes ?? '', /Holding Box/);
  assert.match(findHexTerrain('C4726')?.notes ?? '', /Holding Box/);
  assert.match(findHexTerrain('C4727')?.notes ?? '', /Holding Box/);
  assert.match(findHexTerrain('C4728')?.notes ?? '', /Holding Box/);
  assert.match(findHexTerrain('C4729')?.notes ?? '', /Holding Box/);
  assert.match(findHexTerrain('C4722')?.notes ?? '', /coast prediction/);
  assert.match(findHexTerrain('C4725')?.notes ?? '', /coast prediction/);
  assert.match(findHexTerrain('C4726')?.notes ?? '', /coast prediction/);
  assert.match(findHexTerrain('C4904')?.notes ?? '', /coast prediction/);
  assert.match(findHexTerrain('C4905')?.notes ?? '', /coast prediction/);
  assert.match(findHexTerrain('C4703')?.notes ?? '', /Rough key symbol/);
  assert.match(findHexTerrain('C4707')?.notes ?? '', /Rough key symbol/);
  assert.match(findHexTerrain('C4709')?.notes ?? '', /Rough key symbol/);
  assert.match(findHexTerrain('C4712')?.notes ?? '', /Rough key symbol/);
  assert.match(findHexTerrain('C4713')?.notes ?? '', /Rough key symbol/);
  assert.match(findHexTerrain('C4904')?.notes ?? '', /Clear key symbol/);
  assert.match(findHexTerrain('C4905')?.notes ?? '', /Clear key symbol/);
  assert.match(findHexTerrain('C4713')?.notes ?? '', /ratio -0\.182/);
  assert.match(findHexTerrain('C4713')?.notes ?? '', /confirmed/);
  assert.match(findHexTerrain('C4921')?.notes ?? '', /ratio -0\.196/);
});

test('map terrain: columns 50–52 Tobruk coast batch (issue #17) matches contextual reads', () => {
  const expected: Record<string, string> = {
    C5011: 'sea',
    C5012: 'sea',
    C5016: 'sea',
    C5019: 'sea',
    C5112: 'sea',
    C5211: 'sea',
    C5217: 'sea',
    C5233: 'sea',
    C5122: 'coast',
    C5029: 'coast',
    C5229: 'coast',
    C5210: 'clear',
    C5130: 'clear',
    C5224: 'clear',
    C5226: 'clear',
    C5227: 'clear',
    C5026: 'clear',
    C5027: 'clear',
    C5028: 'clear',
    C5228: 'clear',
  };
  assert.equal(Object.keys(expected).length, 20);
  for (const [hexId, base] of Object.entries(expected)) {
    const record = findHexTerrain(hexId);
    assert.equal(record?.base, base, hexId);
    assert.equal(record?.verification, 'visual-tile', hexId);
    assert.equal(record?.verifiedAt, '2026-12-29', hexId);
    assert.equal(record?.source.sourceId, 'S6.10', hexId);
    assert.equal(record?.source.pdfPage, 3, hexId);
  }
  assert.match(findHexTerrain('C5011')?.notes ?? '', /Sea key symbol/);
  assert.match(findHexTerrain('C5217')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('C5217')?.notes ?? '', /Sea key symbol/);
  assert.match(findHexTerrain('C5233')?.notes ?? '', /open sea/);
  assert.match(findHexTerrain('C5122')?.notes ?? '', /Coast key symbol/);
  assert.match(findHexTerrain('C5029')?.notes ?? '', /Coast key symbol/);
  assert.match(findHexTerrain('C5229')?.notes ?? '', /Coast key symbol/);
  assert.match(findHexTerrain('C5122')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('C5029')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('C5229')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('C5210')?.notes ?? '', /Clear key symbol/);
  assert.match(findHexTerrain('C5130')?.notes ?? '', /Clear key symbol/);
  assert.match(findHexTerrain('C5224')?.notes ?? '', /holding-box table/);
  assert.match(findHexTerrain('C5226')?.notes ?? '', /holding-box table/);
  assert.match(findHexTerrain('C5227')?.notes ?? '', /holding-box table/);
  assert.match(findHexTerrain('C5026')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('C5027')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('C5228')?.notes ?? '', /corrected/);
  assert.match(findHexTerrain('C5224')?.notes ?? '', /Clear key symbol/);
  assert.match(findHexTerrain('C5028')?.notes ?? '', /confirmed/);
  assert.match(findHexTerrain('C5112')?.notes ?? '', /ratio 1\.000/);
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
