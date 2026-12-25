import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findMapGridDataIssues,
  formatHexId,
  HEX_NUMBERING,
  isValidHexId,
  MAP_SECTION_SOURCES,
  MAP_SECTIONS,
  parseHexId,
} from '../src/index.js';

test('map grid: five map sections A-E are registered with verified duplicate printings', () => {
  assert.deepEqual(MAP_SECTIONS, ['A', 'B', 'C', 'D', 'E']);
  assert.equal(MAP_SECTION_SOURCES.A.s1PdfPage, 188);
  assert.equal(MAP_SECTION_SOURCES.A.s6PdfPage, 1);
  assert.equal(MAP_SECTION_SOURCES.B.s1PdfPage, 189);
  assert.equal(MAP_SECTION_SOURCES.B.s6PdfPage, 2);
  assert.equal(MAP_SECTION_SOURCES.C.s6PdfPage, 3);
  assert.equal(MAP_SECTION_SOURCES.D.s6PdfPage, 4);
  assert.equal(MAP_SECTION_SOURCES.E.s1PdfPage, 192);
  assert.equal(MAP_SECTION_SOURCES.E.s6PdfPage, 5);
  assert.deepEqual(findMapGridDataIssues(), []);
});

test('map grid: hex ID semantics record the verified coordinate system', () => {
  assert.equal(HEX_NUMBERING.firstPairAxis, 'north-south');
  assert.equal(HEX_NUMBERING.firstPairDirection, 'increases northward');
  assert.equal(HEX_NUMBERING.secondPairAxis, 'east-west');
  assert.equal(HEX_NUMBERING.secondPairDirection, 'increases eastward');
  assert.match(HEX_NUMBERING.scope, /map-relative/);
  assert.ok(HEX_NUMBERING.sources.length >= 3);
  assert.ok(HEX_NUMBERING.sources.some(source => source.pdfPage === 71));
  assert.ok(HEX_NUMBERING.sources.some(source => source.pdfPage === 73));
});

test('map grid: parseHexId decodes map letter and both coordinate pairs', () => {
  assert.deepEqual(parseHexId('A4827'), { mapSection: 'A', northSouth: 48, eastWest: 27 });
  assert.deepEqual(parseHexId('C4807'), { mapSection: 'C', northSouth: 48, eastWest: 7 });
  assert.deepEqual(parseHexId('C0127'), { mapSection: 'C', northSouth: 1, eastWest: 27 });
  assert.deepEqual(parseHexId('E3433'), { mapSection: 'E', northSouth: 34, eastWest: 33 });
  assert.deepEqual(parseHexId('B0513'), { mapSection: 'B', northSouth: 5, eastWest: 13 });
});

test('map grid: parseHexId rejects malformed IDs and zero pairs', () => {
  for (const bad of ['', 'A482', 'A48273', 'F4827', 'a4827', 'A48 27', 'A48-27', '4827', 'A0000', 'A0027', 'A4800', 'AB827', 'A48B7']) {
    assert.throws(() => parseHexId(bad), /invalid CNA hex ID/, bad);
    assert.equal(isValidHexId(bad), false, bad);
  }
});

test('map grid: formatHexId round-trips and pads pairs', () => {
  assert.equal(formatHexId({ mapSection: 'C', northSouth: 1, eastWest: 27 }), 'C0127');
  assert.equal(formatHexId({ mapSection: 'E', northSouth: 34, eastWest: 33 }), 'E3433');
  for (const hex of ['A4827', 'B0513', 'C0127', 'D3714', 'E1730']) {
    assert.equal(formatHexId(parseHexId(hex)), hex);
  }
  assert.throws(() => formatHexId({ mapSection: 'F' as never, northSouth: 1, eastWest: 1 }));
  assert.throws(() => formatHexId({ mapSection: 'A', northSouth: 0, eastWest: 1 }));
  assert.throws(() => formatHexId({ mapSection: 'A', northSouth: 100, eastWest: 1 }));
});

test('map grid: S1 PDF 71 air-distance example is consistent with map-relative numbering', () => {
  const legs = ['A2629', 'B2629', 'C2629', 'D2629', 'E2629'].map(parseHexId);
  for (const leg of legs) {
    assert.equal(leg.northSouth, 26);
    assert.equal(leg.eastWest, 29);
  }
  assert.deepEqual(legs.map(leg => leg.mapSection), ['A', 'B', 'C', 'D', 'E']);
  const northwest = parseHexId('E3425');
  const start = parseHexId('E2629');
  assert.equal(northwest.northSouth - start.northSouth, 8);
  assert.equal(northwest.eastWest - start.eastWest, -4);
  const east = parseHexId('E3433');
  assert.equal(east.eastWest - northwest.eastWest, 8);
  assert.equal(east.northSouth, northwest.northSouth);
});
