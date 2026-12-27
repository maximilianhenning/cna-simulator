// Backward-compatible re-export. Section data lives in map-terrain/section-*.ts
// so parallel workers can edit different map sections without merge conflicts.
import { deepFreeze } from '../engine/json.js';
import type { HexTerrainRecord } from './map-terrain/types.js';
import { MAP_TERRAIN_A } from './map-terrain/section-a.js';
import { MAP_TERRAIN_B } from './map-terrain/section-b.js';
import { MAP_TERRAIN_C } from './map-terrain/section-c.js';
import { MAP_TERRAIN_D } from './map-terrain/section-d.js';
import { MAP_TERRAIN_E } from './map-terrain/section-e.js';
import { isValidHexId } from './map-grid.js';
import { TERRAIN_ROWS } from './terrain.js';

export type { HexTerrainRecord, TerrainVerification } from './map-terrain/types.js';

export const MAP_TERRAIN_VERIFIED: readonly HexTerrainRecord[] = deepFreeze([
  ...MAP_TERRAIN_A,
  ...MAP_TERRAIN_B,
  ...MAP_TERRAIN_C,
  ...MAP_TERRAIN_D,
  ...MAP_TERRAIN_E,
]);

export function findHexTerrain(hexId: string): HexTerrainRecord | undefined {
  return MAP_TERRAIN_VERIFIED.find(record => record.hexId === hexId);
}

export function findMapTerrainDataIssues(): string[] {
  const issues: string[] = [];
  const seen = new Set<string>();
  const tecIds = new Set(TERRAIN_ROWS.map(row => row.id));
  const extraBaseIds = new Set(['sea', 'coast']);
  for (const record of MAP_TERRAIN_VERIFIED) {
    if (seen.has(record.hexId)) issues.push(`duplicate hex terrain record ${record.hexId}`);
    seen.add(record.hexId);
    if (!isValidHexId(record.hexId)) issues.push(`invalid hex ID ${record.hexId}`);
    if (!tecIds.has(record.base) && !extraBaseIds.has(record.base)) {
      issues.push(`${record.hexId} has unknown base terrain ${record.base}`);
    }
  }
  return issues;
}
