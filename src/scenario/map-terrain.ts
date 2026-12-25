import { deepFreeze } from '../engine/json.js';
import type { SourceReference } from './campaign.js';
import { isValidHexId } from './map-grid.js';
import { TERRAIN_ROWS } from './terrain.js';

export type TerrainVerification = 'visual-contact-sheet' | 'visual-tile';

export interface HexTerrainRecord {
  hexId: string;
  base: string;
  verification: TerrainVerification;
  verifiedAt: string;
  source: SourceReference;
  notes?: string;
}

const MAP_C_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 3,
  reference: 'Map C hex terrain read visually against the TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 190)',
};

interface VerifiedRow {
  hexId: string;
  base: string;
  verification?: TerrainVerification;
  notes?: string;
}

function verified(row: VerifiedRow): HexTerrainRecord {
  const record: HexTerrainRecord = {
    hexId: row.hexId,
    base: row.base,
    verification: row.verification ?? 'visual-contact-sheet',
    verifiedAt: '2026-12-25',
    source: MAP_C_SOURCE,
  };
  if (row.notes !== undefined) record.notes = row.notes;
  return record;
}

export const MAP_TERRAIN_VERIFIED: readonly HexTerrainRecord[] = deepFreeze([
  verified({ hexId: 'C0201', base: 'desert' }),
  verified({ hexId: 'C0202', base: 'desert' }),
  verified({ hexId: 'C0203', base: 'desert' }),
  verified({ hexId: 'C0204', base: 'desert' }),
  verified({ hexId: 'C0205', base: 'desert' }),
  verified({ hexId: 'C0206', base: 'desert' }),
  verified({ hexId: 'C0207', base: 'desert' }),
  verified({ hexId: 'C0208', base: 'desert' }),
  verified({ hexId: 'C0209', base: 'desert' }),
  verified({ hexId: 'C0210', base: 'desert' }),
  verified({ hexId: 'C0211', base: 'desert' }),
  verified({ hexId: 'C0212', base: 'desert' }),
  verified({ hexId: 'C0224', base: 'clear' }),
  verified({ hexId: 'C0225', base: 'clear' }),
  verified({ hexId: 'C0226', base: 'clear' }),
  verified({ hexId: 'C0227', base: 'clear' }),
  verified({ hexId: 'C0228', base: 'salt-marsh', notes: 'branching yellow channels visible in crop' }),
  verified({ hexId: 'C0230', base: 'salt-marsh', notes: 'yellow channel lines visible at top edge of crop' }),
  verified({ hexId: 'C0423', base: 'rough' }),
  verified({ hexId: 'C0426', base: 'rough' }),
  verified({ hexId: 'C0430', base: 'rough' }),
  verified({ hexId: 'C0632', base: 'rough' }),
  verified({ hexId: 'C0633', base: 'rough' }),
  verified({ hexId: 'C0809', base: 'rough' }),
  verified({ hexId: 'C3924', base: 'coast', notes: 'TEC has no coast row; recorded as coast per TERRAIN KEY, water side image-right (north)' }),
  verified({ hexId: 'C3925', base: 'coast', notes: 'TEC has no coast row; recorded as coast per TERRAIN KEY' }),
  verified({ hexId: 'C4122', base: 'coast', notes: 'cream land with wavy blue water edge' }),
  verified({ hexId: 'C4130', base: 'coast' }),
  verified({ hexId: 'C4133', base: 'coast' }),
  verified({ hexId: 'C4023', base: 'sea', notes: 'TEC has no sea row; sea is impassable to land units' }),
  verified({ hexId: 'C4024', base: 'sea' }),
  verified({ hexId: 'C4025', base: 'sea' }),
  verified({ hexId: 'C4026', base: 'sea' }),
  verified({ hexId: 'C4123', base: 'sea' }),
  verified({ hexId: 'C4124', base: 'sea' }),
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
