import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildMapManifest,
  enumerateLatticeHexIds,
} from '../src/index.js';
import type { MapFeatureSet, MapLatticeBounds } from '../src/index.js';

const bounds: MapLatticeBounds = {
  section: 'C',
  columnRange: [2, 3],
  rowRange: [1, 2],
  source: { sourceId: 'S6.10', pdfPage: 3, reference: 'Map C fixture' },
};

const terrain = (hexId: string, base: string, verification: 'visual-tile' | 'classifier-auto-accept') => ({
  hexId,
  base,
  verification,
  verifiedAt: '2026-12-27',
  source: bounds.source,
});

test('map manifest: enumerates the complete provisional rectangle in stable order', () => {
  assert.deepEqual(enumerateLatticeHexIds(bounds), ['C0201', 'C0202', 'C0301', 'C0302']);
  assert.throws(() => enumerateLatticeHexIds({ ...bounds, columnRange: [3, 2] }), /invalid column range/);
  assert.throws(() => enumerateLatticeHexIds({ ...bounds, rowRange: [0, 2] }), /invalid row range/);
});

test('map manifest: unions lattice, terrain, and references without losing outside-range hexes', () => {
  const manifest = buildMapManifest(bounds, [
    terrain('C0201', 'clear', 'visual-tile'),
    terrain('C0202', 'desert', 'classifier-auto-accept'),
  ], [
    { hexId: 'C0201', registry: 'location', id: 'example' },
    { hexId: 'C0201', registry: 'location', id: 'example' },
    { hexId: 'C0127', registry: 'facility', id: 'siwa' },
  ]);
  assert.equal(manifest.inventoryStatus, 'provisional-ocr-lattice');
  assert.equal(manifest.summary.manifestHexCount, 5);
  assert.equal(manifest.summary.provisionalLatticeHexCount, 4);
  assert.equal(manifest.summary.referencedHexCount, 2);
  assert.deepEqual(manifest.referencedOutsideLattice, ['C0127']);
  assert.deepEqual(manifest.summary.baseTerrain, {
    recorded: 2,
    visual: 1,
    classifierAutoAccept: 1,
    missing: 3,
  });
  assert.deepEqual(manifest.hexes.map(hex => hex.hexId), ['C0127', 'C0201', 'C0202', 'C0301', 'C0302']);
  assert.equal(manifest.hexes[0]?.inventory, 'referenced-outside-lattice');
  assert.equal(manifest.hexes[0]?.baseTerrain.status, 'missing');
  assert.equal(manifest.hexes[1]?.references.length, 1);
  assert.equal(manifest.hexes[1]?.baseTerrain.value, 'clear');
});

test('map manifest: rejects duplicate terrain and references from another section', () => {
  assert.throws(
    () => buildMapManifest(bounds, [terrain('C0201', 'clear', 'visual-tile'), terrain('C0201', 'desert', 'visual-tile')], []),
    /duplicate terrain record C0201/,
  );
  assert.throws(
    () => buildMapManifest(bounds, [], [{ hexId: 'D0201', registry: 'location', id: 'wrong-section' }]),
    /invalid section hex D0201/,
  );
  assert.throws(
    () => buildMapManifest(bounds, [terrain('D0201', 'clear', 'visual-tile')], []),
    /does not belong to section C/,
  );
});

test('map manifest: includes layered features and preserves cross-section references without misfiling hexes', () => {
  const features: MapFeatureSet = {
    locationSymbols: [{
      hexId: 'C0201',
      locationId: null,
      symbol: 'village-bir',
      verification: 'visual-tile',
      verifiedAt: '2026-12-27',
      source: bounds.source,
    }],
    facilitySymbols: [],
    surfaces: [
      {
        hexId: 'C0201',
        surface: 'track',
        connectedHexIds: null,
        verification: 'visual-tile',
        verifiedAt: '2026-12-27',
        source: bounds.source,
      },
      {
        hexId: 'C0201',
        surface: 'railroad',
        connectedHexIds: ['D0201'],
        verification: 'visual-tile',
        verifiedAt: '2026-12-27',
        source: bounds.source,
      },
    ],
    hexsides: [],
    adjacency: [{
      fromHexId: 'C0201',
      toHexId: 'D0201',
      verification: 'visual-tile',
      verifiedAt: '2026-12-27',
      source: bounds.source,
    }],
  };
  const manifest = buildMapManifest(bounds, [], [], features);
  const hex = manifest.hexes.find(candidate => candidate.hexId === 'C0201');
  assert.deepEqual(hex?.features.locationSymbols, ['unregistered:village-bir']);
  assert.deepEqual(hex?.features.surfaces, [
    { surface: 'railroad', connectedHexIds: ['D0201'], connectivity: 'verified' },
    { surface: 'track', connectedHexIds: null, connectivity: 'pending' },
  ]);
  assert.deepEqual(hex?.features.adjacentHexIds, ['D0201']);
  assert.equal(manifest.hexes.some(candidate => candidate.hexId === 'D0201'), false);
  assert.equal(manifest.schemaVersion, 2);
});
