import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildMapManifest,
  canonicalHexEdgeId,
  findMapAdjacencyDataIssues,
  findMapFacilitySymbolDataIssues,
  findMapFeatureDataIssues,
  findMapHexsideDataIssues,
  findMapLocationSymbolDataIssues,
  findMapSurfaceDataIssues,
  MAP_ADJACENCY_VERIFIED,
  MAP_C_LATTICE_BOUNDS,
  MAP_FACILITY_SYMBOLS_VERIFIED,
  MAP_FEATURES_VERIFIED,
  MAP_HEXSIDES_VERIFIED,
  MAP_LOCATION_SYMBOLS_VERIFIED,
  MAP_SURFACES_VERIFIED,
} from '../src/index.js';
import type {
  MapAdjacencyRecord,
  MapFacilitySymbolRecord,
  MapHexsideRecord,
  MapLocationSymbolRecord,
  MapSurfaceRecord,
} from '../src/index.js';

const source = { sourceId: 'S6.10', pdfPage: 3, reference: 'synthetic Map C validator fixture' } as const;
const metadata = { verification: 'visual-tile', verifiedAt: '2026-12-27', source } as const;

const locationRecord = (overrides: Partial<MapLocationSymbolRecord> = {}): MapLocationSymbolRecord => ({
  hexId: 'C0127',
  locationId: 'siwa',
  symbol: 'oasis',
  ...metadata,
  ...overrides,
});

const facilityRecord = (overrides: Partial<MapFacilitySymbolRecord> = {}): MapFacilitySymbolRecord => ({
  hexId: 'C0127',
  facilityId: 'landing-strip:siwa',
  symbol: 'airfield',
  ...metadata,
  ...overrides,
});

const surfaceRecord = (overrides: Partial<MapSurfaceRecord> = {}): MapSurfaceRecord => ({
  hexId: 'C0201',
  surface: 'track',
  connectedHexIds: null,
  ...metadata,
  ...overrides,
});

const hexsideRecord = (overrides: Partial<MapHexsideRecord> = {}): MapHexsideRecord => ({
  fromHexId: 'C0201',
  toHexId: 'C0202',
  fromSide: { rowId: 'up-slope', status: 'verified' },
  toSide: { rowId: 'down-slope', status: 'verified' },
  ...metadata,
  ...overrides,
});

const adjacencyRecord = (overrides: Partial<MapAdjacencyRecord> = {}): MapAdjacencyRecord => ({
  fromHexId: 'C0201',
  toHexId: 'C0202',
  ...metadata,
  ...overrides,
});

test('map features: reviewed Map C pilot records are sourced, linked, and valid', () => {
  assert.deepEqual(findMapFeatureDataIssues(), []);
  assert.equal(MAP_LOCATION_SYMBOLS_VERIFIED.length, 32);
  assert.equal(MAP_SURFACES_VERIFIED.length, 7);
  assert.equal(MAP_FACILITY_SYMBOLS_VERIFIED.length, 0);
  assert.equal(MAP_FEATURES_VERIFIED.hexsides.length, 5);
  assert.equal(MAP_FEATURES_VERIFIED.adjacency.length, 5635);
  assert.equal(MAP_LOCATION_SYMBOLS_VERIFIED.find(record => record.hexId === 'C0127')?.symbol, 'oasis');
  // Disputed dots resolved as interior village/bir dots (issue #96): C3618 (sidi-omar), C4218 (unregistered).
  assert.equal(
    MAP_LOCATION_SYMBOLS_VERIFIED.find(record => record.hexId === 'C3618')?.symbol,
    'village-bir',
  );
  assert.equal(MAP_LOCATION_SYMBOLS_VERIFIED.find(record => record.hexId === 'C3618')?.locationId, 'sidi-omar');
  assert.equal(
    MAP_LOCATION_SYMBOLS_VERIFIED.find(record => record.hexId === 'C4218')?.symbol,
    'village-bir',
  );
  assert.equal(MAP_LOCATION_SYMBOLS_VERIFIED.find(record => record.hexId === 'C4218')?.locationId, null);
  // Registry-linked Map C locations all carry a symbol: bardia major-city + port, tobruk major-city.
  assert.equal(
    MAP_LOCATION_SYMBOLS_VERIFIED.some(record => record.hexId === 'C4321' && record.symbol === 'major-city'),
    true,
  );
  assert.equal(
    MAP_LOCATION_SYMBOLS_VERIFIED.some(record => record.hexId === 'C4321' && record.symbol === 'port'),
    true,
  );
  assert.equal(
    MAP_LOCATION_SYMBOLS_VERIFIED.some(record => record.hexId === 'C4807' && record.symbol === 'major-city'),
    true,
  );
  assert.equal(new Set(MAP_LOCATION_SYMBOLS_VERIFIED.map(record => record.hexId)).size, 31);
});

test('map features: surface presence and connectivity are independent', () => {
  assert.equal(new Set(MAP_SURFACES_VERIFIED.map(record => record.hexId)).size, 6);
  assert.equal(MAP_SURFACES_VERIFIED.filter(record => record.connectedHexIds !== null).length, 6);
  assert.equal(MAP_SURFACES_VERIFIED.filter(record => record.connectedHexIds === null).length, 1);
  assert.deepEqual(
    MAP_SURFACES_VERIFIED.find(record => record.hexId === 'C4218' && record.surface === 'railroad')?.connectedHexIds,
    ['C4119', 'C4217'],
  );
  assert.equal(MAP_SURFACES_VERIFIED.filter(record => record.hexId === 'C4218').length, 2);
  assert.deepEqual(
    MAP_SURFACES_VERIFIED.find(record => record.hexId === 'C4218' && record.surface === 'track')?.connectedHexIds,
    ['C4118', 'C4219', 'C4319'],
  );
  assert.deepEqual(
    MAP_SURFACES_VERIFIED.find(record => record.hexId === 'C0127' && record.surface === 'track')?.connectedHexIds,
    ['C0226', 'C0227'],
  );
  assert.deepEqual(
    MAP_SURFACES_VERIFIED.find(record => record.hexId === 'C1715' && record.surface === 'track')?.connectedHexIds,
    ['C1615', 'C1815'],
  );
  assert.deepEqual(
    MAP_SURFACES_VERIFIED.find(record => record.hexId === 'C1014' && record.surface === 'track')?.connectedHexIds,
    ['C1013', 'C1015', 'C1115'],
  );
  assert.deepEqual(
    MAP_SURFACES_VERIFIED.find(record => record.hexId === 'C4108' && record.surface === 'track')?.connectedHexIds,
    ['C4107', 'C4109'],
  );
  // C3019 stays null pending the needs-human railroad-vs-track decision (issue #97).
  assert.equal(
    MAP_SURFACES_VERIFIED.find(record => record.hexId === 'C3019')?.connectedHexIds,
    null,
  );
  assert.equal(MAP_SURFACES_VERIFIED.filter(record => record.hexId === 'C4108').length, 1);
  assert.equal(MAP_SURFACES_VERIFIED.some(record => record.hexId === 'C3419'), false);
  assert.equal(MAP_SURFACES_VERIFIED.some(record => record.hexId === 'C4108' && record.surface === 'unfinished-road'), false);
  assert.equal(MAP_SURFACES_VERIFIED.some(record => record.hexId === 'C0127' && record.surface === 'track'), true);
});

test('map features: canonical edge IDs are order-independent and reject self-edges', () => {
  assert.equal(canonicalHexEdgeId('C0202', 'C0201'), 'C0201--C0202');
  assert.equal(canonicalHexEdgeId('C0201', 'C0202'), 'C0201--C0202');
  assert.throws(() => canonicalHexEdgeId('C0201', 'C0201'), /distinct hexes/);
});

test('map features: synthetic location and facility validators check registry links without inferring symbol equivalence', () => {
  assert.deepEqual(findMapLocationSymbolDataIssues([locationRecord()]), []);
  assert.match(
    findMapLocationSymbolDataIssues([locationRecord({ hexId: 'C0201' })]).join('\n'),
    /hex is not assigned to siwa/,
  );
  assert.deepEqual(findMapFacilitySymbolDataIssues([facilityRecord()]), []);
  assert.match(
    findMapFacilitySymbolDataIssues([facilityRecord({ hexId: 'C0201' })]).join('\n'),
    /hex is not assigned to landing-strip:siwa/,
  );
});

test('map features: synthetic surface validator preserves multiple types but rejects duplicates and self-links', () => {
  assert.deepEqual(findMapSurfaceDataIssues([
    surfaceRecord({ surface: 'track' }),
    surfaceRecord({ surface: 'railroad', connectedHexIds: ['C0202'] }),
  ]), []);
  assert.match(
    findMapSurfaceDataIssues([surfaceRecord(), surfaceRecord()]).join('\n'),
    /duplicate surface C0201\/track/,
  );
  assert.match(
    findMapSurfaceDataIssues([surfaceRecord({ connectedHexIds: ['C0201'] })]).join('\n'),
    /self-connection C0201/,
  );
});

test('map features: synthetic hexside validator distinguishes verified absence from missing transcription', () => {
  assert.deepEqual(findMapHexsideDataIssues([hexsideRecord({
    fromSide: { rowId: null, status: 'verified' },
    toSide: { rowId: null, status: 'not-transcribed' },
  })]), []);
  assert.match(
    findMapHexsideDataIssues([hexsideRecord({
      fromSide: { rowId: null, status: 'not-transcribed' },
      toSide: { rowId: null, status: 'not-transcribed' },
    })]).join('\n'),
    /both sides are not transcribed/,
  );
  assert.match(
    findMapHexsideDataIssues([hexsideRecord({ fromSide: { rowId: 'clear', status: 'verified' } })]).join('\n'),
    /clear is not a hexside TEC row/,
  );
});

test('map features: synthetic adjacency validator rejects reversed duplicate edges', () => {
  assert.deepEqual(findMapAdjacencyDataIssues([adjacencyRecord()]), []);
  assert.match(
    findMapAdjacencyDataIssues([
      adjacencyRecord(),
      adjacencyRecord({ fromHexId: 'C0202', toHexId: 'C0201' }),
    ]).join('\n'),
    /duplicate adjacency edge C0201--C0202/,
  );
});

test('map features: issue #98 hexside records carry explicit directed-side state (S6.10 PDF 3)', () => {
  assert.deepEqual(findMapHexsideDataIssues(MAP_HEXSIDES_VERIFIED), []);
  const byEdge = new Map(MAP_HEXSIDES_VERIFIED.map(record => [canonicalHexEdgeId(record.fromHexId, record.toHexId), record]));
  assert.deepEqual([...byEdge.keys()].sort(), [
    'C3723--C3823',
    'C3821--C3922',
    'C3921--C3922',
    'C3921--C4020',
    'C3921--C4021',
  ]);
  // Halfaya Pass: ridge is two-sided (S1 8.35, S1 PDF 14).
  const ridge = byEdge.get('C3821--C3922')!;
  assert.deepEqual(ridge.fromSide, { rowId: 'ridge', status: 'verified' });
  assert.deepEqual(ridge.toSide, { rowId: 'ridge', status: 'verified' });
  // Escarpments: splash contours on the down side fix the orientation (S1 8.35, S1 PDF 14);
  // in all four records the lexicographically smaller hex is the up side.
  for (const edge of ['C3921--C4021', 'C3921--C3922', 'C3921--C4020', 'C3723--C3823']) {
    const record = byEdge.get(edge)!;
    assert.deepEqual(record.fromSide, { rowId: 'up-escarpment', status: 'verified' }, edge);
    assert.deepEqual(record.toSide, { rowId: 'down-escarpment', status: 'verified' }, edge);
    assert.equal(record.verification, 'visual-tile');
    assert.equal(record.verifiedAt, '2026-12-28');
    assert.equal(record.source.sourceId, 'S6.10');
    assert.equal(record.source.pdfPage, 3);
  }
});

test('map features: issue #98 adjacency is canonical, reciprocal, and complete for the Map C lattice', () => {
  assert.deepEqual(findMapAdjacencyDataIssues(MAP_ADJACENCY_VERIFIED), []);
  assert.equal(MAP_ADJACENCY_VERIFIED.length, 5635);
  assert.equal(MAP_ADJACENCY_VERIFIED.filter(record => record.verification === 'lattice-geometry').length, 5633);
  assert.equal(MAP_ADJACENCY_VERIFIED.filter(record => record.verification === 'visual-tile').length, 2);
  const edgeIds = MAP_ADJACENCY_VERIFIED.map(record => canonicalHexEdgeId(record.fromHexId, record.toHexId));
  assert.equal(new Set(edgeIds).size, edgeIds.length); // no reversed duplicates: A-B and B-A are one record
  for (const record of MAP_ADJACENCY_VERIFIED) {
    assert.ok(record.fromHexId < record.toHexId, `canonical order ${record.fromHexId}--${record.toHexId}`);
    // issue #98 acceptance: runtime directions are NOT derived in this pass
    assert.equal('direction' in record, false);
    assert.equal(record.source.sourceId, 'S6.10');
    assert.equal(record.source.pdfPage, 3);
  }
  // col-1 Siwa hex lies outside the extracted lattice; its two edges are explicit records
  assert.ok(edgeIds.includes('C0127--C0226'));
  assert.ok(edgeIds.includes('C0127--C0227'));
  // cross-layer reciprocal consistency: every hexside edge also exists as an adjacency edge
  for (const record of MAP_HEXSIDES_VERIFIED) {
    assert.ok(edgeIds.includes(canonicalHexEdgeId(record.fromHexId, record.toHexId)));
  }
});

test('map features: manifest symmetrizes issue #98 records into reciprocal per-hex neighbor lists', () => {
  const manifest = buildMapManifest(MAP_C_LATTICE_BOUNDS, [], [], MAP_FEATURES_VERIFIED);
  const adjacentByHex = new Map(manifest.hexes.map(hex => [hex.hexId, [...hex.features.adjacentHexIds].sort()]));
  for (const [hexId, neighbors] of adjacentByHex) {
    for (const neighbor of neighbors) {
      assert.ok(adjacentByHex.get(neighbor)?.includes(hexId), `${hexId}<->${neighbor} must be reciprocal`);
    }
  }
  assert.deepEqual(adjacentByHex.get('C0127'), ['C0226', 'C0227']);
  for (const record of MAP_HEXSIDES_VERIFIED) {
    assert.ok(adjacentByHex.get(record.fromHexId)?.includes(record.toHexId));
    assert.ok(adjacentByHex.get(record.toHexId)?.includes(record.fromHexId));
    const fromHex = manifest.hexes.find(hex => hex.hexId === record.fromHexId)!;
    const toHex = manifest.hexes.find(hex => hex.hexId === record.toHexId)!;
    const edgeId = canonicalHexEdgeId(record.fromHexId, record.toHexId);
    assert.ok(fromHex.features.hexsideEdgeIds.includes(edgeId));
    assert.ok(toHex.features.hexsideEdgeIds.includes(edgeId));
  }
});

test('map features: validators accept the lattice-geometry label and reject unknown labels', () => {
  const latticeMetadata = { verification: 'lattice-geometry', verifiedAt: '2026-12-28', source } as const;
  assert.deepEqual(findMapAdjacencyDataIssues([adjacencyRecord({ ...latticeMetadata })]), []);
  assert.deepEqual(findMapHexsideDataIssues([hexsideRecord({ ...latticeMetadata })]), []);
  assert.match(
    findMapAdjacencyDataIssues([adjacencyRecord({ verification: 'ocr-guess' as never })]).join('\n'),
    /unsupported verification ocr-guess/,
  );
});

test('map features: aggregator flags hexside edges missing from adjacency and mismatched side pairs', () => {
  const orphan = findMapFeatureDataIssues({
    locationSymbols: [],
    facilitySymbols: [],
    surfaces: [],
    hexsides: [hexsideRecord()],
    adjacency: [],
  });
  assert.match(orphan.join('\n'), /canonical edge C0201--C0202 has no adjacency record/);
  const mismatched = findMapHexsideDataIssues([hexsideRecord({
    fromSide: { rowId: 'ridge', status: 'verified' },
    toSide: { rowId: 'up-escarpment', status: 'verified' },
  })]);
  assert.match(mismatched.join('\n'), /from-side ridge requires ridge on the opposite side, found up-escarpment/);
  assert.match(mismatched.join('\n'), /to-side up-escarpment requires down-escarpment on the opposite side, found ridge/);
  // complementary up/down pairs pass (S1 8.35, S1 PDF 14)
  assert.deepEqual(findMapHexsideDataIssues([hexsideRecord({
    fromSide: { rowId: 'up-escarpment', status: 'verified' },
    toSide: { rowId: 'down-escarpment', status: 'verified' },
  })]), []);
});
