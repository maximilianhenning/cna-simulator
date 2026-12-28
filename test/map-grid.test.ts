import assert from 'node:assert/strict';
import test from 'node:test';

import {
  enumerateLatticeAdjacencyEdgeIds,
  enumerateLatticeNeighborHexIds,
  enumerateSectionLatticeHexIds,
  findMapGridDataIssues,
  findMapLatticeDataIssues,
  formatHexId,
  HEX_NUMBERING,
  isValidHexId,
  latticeNeighborCoordinates,
  MAP_C_LATTICE_ANCHOR_EDGE_IDS,
  MAP_C_LATTICE_BOUNDS,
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

test('map grid: issue #98 Map C lattice bounds come from the extraction table (S6.10 PDF 3)', () => {
  assert.equal(MAP_C_LATTICE_BOUNDS.section, 'C');
  assert.deepEqual(MAP_C_LATTICE_BOUNDS.columnRange, [2, 58]);
  assert.deepEqual(MAP_C_LATTICE_BOUNDS.rowRange, [1, 34]);
  assert.equal(MAP_C_LATTICE_BOUNDS.source.sourceId, 'S6.10');
  assert.equal(MAP_C_LATTICE_BOUNDS.source.pdfPage, 3);
  assert.match(MAP_C_LATTICE_BOUNDS.source.reference, /map-coordinate-system\.md/);
});

test('map grid: issue #98 lattice parity rule and clamping at bounds edges', () => {
  // even column 2: cross-column neighbors are (c+/-1, r) and (c+/-1, r+1); column 1 is clamped away
  assert.deepEqual(latticeNeighborCoordinates(parseHexId('C0205')), [
    { mapSection: 'C', northSouth: 2, eastWest: 4 },
    { mapSection: 'C', northSouth: 2, eastWest: 6 },
    { mapSection: 'C', northSouth: 3, eastWest: 5 },
    { mapSection: 'C', northSouth: 3, eastWest: 6 },
  ]);
  assert.deepEqual(enumerateLatticeNeighborHexIds('C0205'), ['C0204', 'C0206', 'C0305', 'C0306']);
  // odd column 3: cross-column neighbors are (c+/-1, r) and (c+/-1, r-1)
  assert.deepEqual(enumerateLatticeNeighborHexIds('C0305'), ['C0204', 'C0205', 'C0304', 'C0306', 'C0404', 'C0405']);
  // corner hex C0201 clamps row 0 and column 1 away
  assert.deepEqual(enumerateLatticeNeighborHexIds('C0201'), ['C0202', 'C0301', 'C0302']);
  // col-1 hex C0127 (Siwa) lies outside the bounds; its in-bounds lattice neighbors are C0226/C0227
  assert.deepEqual(enumerateLatticeNeighborHexIds('C0127'), ['C0226', 'C0227']);
  assert.throws(() => enumerateLatticeNeighborHexIds('A0205'), /not on map section C/);
});

test('map grid: issue #98 lattice enumeration matches the closed-form counts', () => {
  const hexIds = enumerateSectionLatticeHexIds();
  assert.equal(hexIds.length, 57 * 34); // 1938 hexes: columns 2-58 x rows 1-34
  assert.equal(hexIds[0], 'C0201');
  assert.equal(hexIds[hexIds.length - 1], 'C5834');
  const edges = enumerateLatticeAdjacencyEdgeIds();
  // 57*33 same-column + 56*67 cross-column = 5633 canonical undirected edges
  assert.equal(edges.length, 57 * 33 + 56 * 67);
  assert.equal(new Set(edges).size, edges.length);
  assert.deepEqual([...edges].sort(), edges); // sorted canonical "A--B" ids
  const edgeSet = new Set(edges);
  for (const anchor of MAP_C_LATTICE_ANCHOR_EDGE_IDS) {
    assert.ok(edgeSet.has(anchor), `anchor edge ${anchor} must be a lattice edge`);
  }
  // reciprocal consistency: every canonical edge A--B has B listing A (and A listing B) as a neighbor
  for (const edgeId of edges) {
    const separator = edgeId.indexOf('--');
    const a = edgeId.slice(0, separator);
    const b = edgeId.slice(separator + 2);
    assert.ok(enumerateLatticeNeighborHexIds(a).includes(b), `${a} lists ${b}`);
    assert.ok(enumerateLatticeNeighborHexIds(b).includes(a), `${b} lists ${a}`);
  }
});

test('map grid: issue #98 lattice geometry validation passes and rejects bad bounds/anchors', () => {
  assert.deepEqual(findMapLatticeDataIssues(), []);
  assert.deepEqual(findMapGridDataIssues(), []);
  assert.match(
    findMapLatticeDataIssues(MAP_C_LATTICE_BOUNDS, ['C0201--C9999']).join('\n'),
    /anchor edge C0201--C9999 is not a lattice edge/,
  );
  assert.match(
    findMapLatticeDataIssues({ ...MAP_C_LATTICE_BOUNDS, columnRange: [58, 2] }).join('\n'),
    /ranges are inverted/,
  );
  assert.match(
    findMapLatticeDataIssues({ ...MAP_C_LATTICE_BOUNDS, section: 'F' as never }).join('\n'),
    /unknown map section "F"/,
  );
});
