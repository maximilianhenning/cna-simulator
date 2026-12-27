import { deepFreeze } from '../../engine/json.js';
import type { SourceReference } from '../campaign.js';
import { isValidHexId } from '../map-grid.js';
import { TERRAIN_ROWS } from '../terrain.js';

export type TerrainVerification =
  | 'visual-contact-sheet'
  | 'visual-tile'
  | 'classifier-auto-accept';

export interface HexTerrainRecord {
  hexId: string;
  base: string;
  verification: TerrainVerification;
  verifiedAt: string;
  source: SourceReference;
  notes?: string;
}

export const MAP_C_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 3,
  reference: 'Map C hex terrain read visually against the TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 190)',
};

export const MAP_C_CLASSIFIER_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 3,
  reference: 'Map C hex terrain classified by scripts/hash-hex-tiles.py k-NN against visually verified reference set; not individually visually verified',
};

export const MAP_E_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 5,
  reference: 'Map E hex terrain read visually against the TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 192)',
};

export const MAP_E_CLASSIFIER_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 5,
  reference: 'Map E hex terrain classified by scripts/hash-hex-tiles.py k-NN cross-map transfer from Map C reference set; not individually visually verified',
};

export const MAP_A_CLASSIFIER_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 1,
  reference: 'Map A hex terrain classified by scripts/hash-hex-tiles.py k-NN cross-map transfer from Map C+E reference set; not individually visually verified',
};

export const MAP_B_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 2,
  reference: 'Map B hex terrain read visually against the TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 189)',
};

export const MAP_B_CLASSIFIER_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 2,
  reference: 'Map B hex terrain classified by scripts/hash-hex-tiles.py k-NN cross-map transfer from Map C reference set; not individually visually verified',
};

export const MAP_D_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 4,
  reference: 'Map D hex terrain read visually against the TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 191)',
};

export const MAP_D_CLASSIFIER_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 4,
  reference: 'Map D hex terrain classified by scripts/hash-hex-tiles.py k-NN cross-map transfer from Map C reference set; not individually visually verified',
};

export function classifierSourceFor(hexId: string): SourceReference {
  const section = hexId[0];
  if (section === 'A') return MAP_A_CLASSIFIER_SOURCE;
  if (section === 'B') return MAP_B_CLASSIFIER_SOURCE;
  if (section === 'D') return MAP_D_CLASSIFIER_SOURCE;
  if (section === 'E') return MAP_E_CLASSIFIER_SOURCE;
  return MAP_C_CLASSIFIER_SOURCE;
}

export interface VerifiedRow {
  hexId: string;
  base: string;
  verification?: TerrainVerification;
  verifiedAt?: string;
  notes?: string;
  source?: SourceReference;
}

export function verified(row: VerifiedRow): HexTerrainRecord {
  const record: HexTerrainRecord = {
    hexId: row.hexId,
    base: row.base,
    verification: row.verification ?? 'visual-contact-sheet',
    verifiedAt: row.verifiedAt ?? '2026-12-25',
    source: row.source ?? MAP_C_SOURCE,
  };
  if (row.notes !== undefined) record.notes = row.notes;
  return record;
}

export function classifierAccepted(hexId: string, base: string, ratio: number): HexTerrainRecord {
  return verified({
    hexId,
    base,
    verification: 'classifier-auto-accept',
    verifiedAt: '2026-12-26',
    source: classifierSourceFor(hexId),
    notes: `k-NN classifier auto-accept, confidence ratio ${ratio.toFixed(1)}; not visually verified`,
  });
}

