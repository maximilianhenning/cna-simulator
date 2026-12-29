import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findMapTerrainDataIssues,
  MAP_TERRAIN_VERIFIED,
  TERRAIN_ROWS,
} from '../../src/index.js';

test('map terrain: verified records are well-formed and sourced', () => {
  // Minimum threshold, not exact count — data grows as more hexes are verified.
  // Exact counts are verified by `npm run map:manifest`, not unit tests.
  assert.ok(
    MAP_TERRAIN_VERIFIED.length >= 2800,
    `expected at least 2800 terrain records, got ${MAP_TERRAIN_VERIFIED.length}`,
  );
  assert.deepEqual(findMapTerrainDataIssues(), []);
  for (const record of MAP_TERRAIN_VERIFIED) {
    assert.equal(record.source.sourceId, 'S6.10', record.hexId);
    assert.ok(
      ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29'].includes(record.verifiedAt),
      record.hexId,
    );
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

test('map terrain: every non-sea/coast base is a TEC terrain id', () => {
  const tecIds = new Set(TERRAIN_ROWS.map(row => row.id));
  for (const record of MAP_TERRAIN_VERIFIED) {
    if (record.base === 'sea' || record.base === 'coast') continue;
    assert.ok(tecIds.has(record.base), `${record.hexId} ${record.base}`);
  }
});
