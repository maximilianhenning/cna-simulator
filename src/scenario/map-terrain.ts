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
  verifiedAt?: string;
  notes?: string;
}

function verified(row: VerifiedRow): HexTerrainRecord {
  const record: HexTerrainRecord = {
    hexId: row.hexId,
    base: row.base,
    verification: row.verification ?? 'visual-contact-sheet',
    verifiedAt: row.verifiedAt ?? '2026-12-25',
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
  verified({ hexId: 'C0213', base: 'desert' }),
  verified({ hexId: 'C0214', base: 'desert' }),
  verified({ hexId: 'C0215', base: 'desert' }),
  verified({ hexId: 'C0216', base: 'desert' }),
  verified({ hexId: 'C0217', base: 'desert' }),
  verified({ hexId: 'C0218', base: 'desert' }),
  verified({ hexId: 'C0219', base: 'desert' }),
  verified({ hexId: 'C0220', base: 'desert' }),
  verified({ hexId: 'C0221', base: 'desert' }),
  verified({ hexId: 'C0222', base: 'desert' }),
  verified({ hexId: 'C0223', base: 'desert' }),
  verified({ hexId: 'C0224', base: 'clear' }),
  verified({ hexId: 'C0225', base: 'clear' }),
  verified({ hexId: 'C0226', base: 'clear' }),
  verified({ hexId: 'C0227', base: 'clear' }),
  verified({ hexId: 'C0228', base: 'salt-marsh', notes: 'branching yellow channels visible in crop' }),
  verified({ hexId: 'C0229', base: 'salt-marsh' }),
  verified({ hexId: 'C0230', base: 'salt-marsh', notes: 'yellow channel lines visible at top edge of crop' }),
  verified({ hexId: 'C0231', base: 'clear', verification: 'visual-tile', notes: 'high-zoom contextual read: channels are in neighboring hexes, not inside C0231' }),
  verified({ hexId: 'C0232', base: 'salt-marsh', verification: 'visual-tile', notes: 'high-zoom contextual read; an earlier contact-sheet read said Desert — corrected' }),
  verified({ hexId: 'C0233', base: 'salt-marsh', verification: 'visual-tile', notes: 'high-zoom contextual read; conflicting earlier reads resolved to Salt Marsh' }),
  verified({ hexId: 'C0234', base: 'clear' }),
  verified({ hexId: 'C0301', base: 'desert' }),
  verified({ hexId: 'C0302', base: 'desert' }),
  verified({ hexId: 'C0303', base: 'desert' }),
  verified({ hexId: 'C0304', base: 'desert' }),
  verified({ hexId: 'C0305', base: 'desert' }),
  verified({ hexId: 'C0306', base: 'desert' }),
  verified({ hexId: 'C0307', base: 'desert' }),
  verified({ hexId: 'C0308', base: 'desert' }),
  verified({ hexId: 'C0309', base: 'desert' }),
  verified({ hexId: 'C0310', base: 'desert' }),
  verified({ hexId: 'C0311', base: 'desert' }),
  verified({ hexId: 'C0312', base: 'desert' }),
  verified({ hexId: 'C0313', base: 'desert' }),
  verified({ hexId: 'C0314', base: 'desert' }),
  verified({ hexId: 'C0315', base: 'desert' }),
  verified({ hexId: 'C0316', base: 'desert' }),
  verified({ hexId: 'C0317', base: 'desert' }),
  verified({ hexId: 'C0318', base: 'desert' }),
  verified({ hexId: 'C0319', base: 'desert' }),
  verified({ hexId: 'C0320', base: 'desert' }),
  verified({ hexId: 'C0321', base: 'desert' }),
  verified({ hexId: 'C0322', base: 'desert', notes: 'cream intrusion at lower edge; numbered area golden' }),
  verified({ hexId: 'C0323', base: 'clear', verification: 'visual-tile', notes: 'high-zoom: channels are in neighboring hexes only' }),
  verified({ hexId: 'C0324', base: 'clear', verification: 'visual-tile', notes: 'high-zoom: golden/rough patches are in neighboring hexes only' }),
  verified({ hexId: 'C0325', base: 'clear' }),
  verified({ hexId: 'C0326', base: 'clear' }),
  verified({ hexId: 'C0327', base: 'clear' }),
  verified({ hexId: 'C0328', base: 'clear', verification: 'visual-tile', notes: 'high-zoom: plain cream inside; earlier sheet read ambiguous' }),
  verified({ hexId: 'C0329', base: 'clear' }),
  verified({ hexId: 'C0330', base: 'clear', verification: 'visual-tile', notes: 'high-zoom: brown/olive only along neighboring edges' }),
  verified({ hexId: 'C0331', base: 'clear', verification: 'visual-tile', notes: 'high-zoom: golden-brown band at edge/neighbors only' }),
  verified({ hexId: 'C0332', base: 'salt-marsh' }),
  verified({ hexId: 'C0333', base: 'salt-marsh', notes: 'dense branching yellow channels' }),
  verified({ hexId: 'C0334', base: 'clear' }),
  verified({ hexId: 'C0401', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0402', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0403', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0404', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0405', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0406', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0407', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0408', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0409', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0410', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0411', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0412', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0413', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0414', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0415', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0416', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0417', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0418', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0419', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0420', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: cream intrusion at edge; numbered area and majority golden' }),
  verified({ hexId: 'C0421', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: printed number and most of hex golden; cream along edge only' }),
  verified({ hexId: 'C0422', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream interior; golden terrain is at edges/neighbors' }),
  verified({ hexId: 'C0423', base: 'rough' }),
  verified({ hexId: 'C0424', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream interior; rough patch belongs to C0423 and golden edges are neighboring terrain' }),
  verified({ hexId: 'C0425', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: branching yellow channels inside printed hex; color triage incorrectly suggested Clear' }),
  verified({ hexId: 'C0426', base: 'rough' }),
  verified({ hexId: 'C0427', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: brown/olive patch inside printed hex' }),
  verified({ hexId: 'C0428', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: cream interior; golden color is edge/neighbor contamination' }),
  verified({ hexId: 'C0429', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: cream interior; golden color is edge/neighbor contamination' }),
  verified({ hexId: 'C0430', base: 'rough' }),
  verified({ hexId: 'C0431', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream interior; golden band and dashed track do not change base terrain' }),
  verified({ hexId: 'C0432', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: salt-marsh channels are in neighboring C0332, not inside C0432' }),
  verified({ hexId: 'C0433', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: salt-marsh channels are in neighboring C0333, not inside C0433' }),
  verified({ hexId: 'C0434', base: 'clear', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0501', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0502', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0503', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0504', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0505', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0506', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0507', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden interior; earlier contact-sheet Rough read corrected' }),
  verified({ hexId: 'C0508', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden interior; earlier contact-sheet Rough read corrected' }),
  verified({ hexId: 'C0509', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden interior; earlier contact-sheet Rough read corrected' }),
  verified({ hexId: 'C0510', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0511', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0512', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0513', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0514', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0515', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0516', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0517', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0518', base: 'desert', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0519', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0520', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden interior before the Clear transition at C0521' }),
  verified({ hexId: 'C0521', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream interior' }),
  verified({ hexId: 'C0522', base: 'clear', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0523', base: 'clear', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0524', base: 'clear', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0525', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: branching yellow channels; matches verified C0425 pattern' }),
  verified({ hexId: 'C0526', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream interior; earlier contact-sheet Salt Marsh read corrected' }),
  verified({ hexId: 'C0527', base: 'clear', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0528', base: 'clear', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0529', base: 'clear', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0530', base: 'clear', verifiedAt: '2026-12-26' }),
  verified({ hexId: 'C0531', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream interior' }),
  verified({ hexId: 'C0532', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: cream interior; golden edges belong to neighboring terrain; earlier Rough read corrected' }),
  verified({ hexId: 'C0533', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream interior' }),
  verified({ hexId: 'C0534', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: cream interior; golden edges belong to neighboring terrain; earlier Rough read corrected' }),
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
  verified({ hexId: 'C0715', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: branching yellow channels inside hex boundaries' }),
  verified({ hexId: 'C0717', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: branching yellow channels inside hex boundaries' }),
  verified({ hexId: 'C0816', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: pale cream with branching yellow channel lines' }),
  verified({ hexId: 'C1015', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C2014', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C0905', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: brown/olive with cream patches' }),
  verified({ hexId: 'C0804', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C1421', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C1722', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C3926', base: 'coast', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: wavy blue/cream split inside hex' }),
  verified({ hexId: 'C4132', base: 'coast', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: wavy vertical blue line, cream west / blue east' }),
  verified({ hexId: 'C4723', base: 'coast', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C4724', base: 'coast', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C4125', base: 'sea', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: solid light blue' }),
  verified({ hexId: 'C4126', base: 'sea', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: solid light blue' }),
  verified({ hexId: 'C4223', base: 'sea', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: solid light blue' }),
  verified({ hexId: 'C4224', base: 'sea', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: solid light blue' }),
  verified({ hexId: 'C4225', base: 'sea', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: solid light blue, no cream or coastline' }),
  verified({ hexId: 'C0716', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; classifier candidate for salt-marsh rejected' }),
  verified({ hexId: 'C0718', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; channels belong to C0717 above; classifier candidate for salt-marsh rejected' }),
  verified({ hexId: 'C1921', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; gold/brown at left edge is adjacent desert; classifier candidate for rough rejected' }),
  verified({ hexId: 'C4501', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden yellow; classifier candidate for salt-marsh rejected' }),
  verified({ hexId: 'C4502', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden yellow with orange patches; classifier candidate for salt-marsh rejected' }),
  verified({ hexId: 'C0709', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden yellow; classifier candidate for rough rejected' }),
  verified({ hexId: 'C1107', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden yellow with orange patches; classifier candidate for rough rejected' }),
  verified({ hexId: 'C1004', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden yellow; classifier candidate for rough rejected' }),
  verified({ hexId: 'C1007', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden yellow; classifier candidate for rough rejected' }),
  verified({ hexId: 'C1819', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden yellow; classifier candidate for rough rejected' }),
  verified({ hexId: 'C4324', base: 'sea', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: solid light blue; classifier candidate for coast rejected' }),
  verified({ hexId: 'C4022', base: 'sea', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: solid light blue; classifier candidate for coast rejected' }),
  verified({ hexId: 'C4930', base: 'sea', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: solid light blue; classifier candidate for coast rejected' }),
  verified({ hexId: 'C5303', base: 'sea', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: solid light blue; classifier candidate for coast rejected' }),
  verified({ hexId: 'C1017', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: branching yellow channels' }),
  verified({ hexId: 'C0917', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: branching yellow channels' }),
  verified({ hexId: 'C0918', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: branching yellow channels' }),
  verified({ hexId: 'C1016', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: branching yellow channels' }),
  verified({ hexId: 'C2314', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: pale cream with branching yellow channel lines' }),
  verified({ hexId: 'C0817', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: branching yellow channels' }),
  verified({ hexId: 'C1018', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; classifier candidate for salt-marsh rejected' }),
  verified({ hexId: 'C0818', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; v2 contact-sheet read as salt-marsh corrected by contextual crop' }),
  verified({ hexId: 'C0625', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; boundary hex near salt-marsh' }),
  verified({ hexId: 'C0626', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; boundary hex near salt-marsh' }),
  verified({ hexId: 'C4028', base: 'coast', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: wavy vertical split, blue east / cream west' }),
  verified({ hexId: 'C3923', base: 'coast', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: wavy blue line split' }),
  verified({ hexId: 'C4131', base: 'coast', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: wavy blue/cream split' }),
  verified({ hexId: 'C4027', base: 'coast', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: wavy blue/cream split' }),
  verified({ hexId: 'C5420', base: 'coast', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: wavy blue/cream split; new geographic area' }),
  verified({ hexId: 'C5419', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; classifier candidate for coast rejected' }),
  verified({ hexId: 'C5417', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; classifier candidate for coast rejected' }),
  verified({ hexId: 'C5418', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; classifier candidate for coast rejected' }),
  verified({ hexId: 'C5612', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream; classifier candidate for coast rejected' }),
  verified({ hexId: 'C5633', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream, no wavy blue/cream boundary; classifier candidate for coast rejected' }),
  verified({ hexId: 'C2624', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: brown/olive with cream patches' }),
  verified({ hexId: 'C1216', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C1522', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C4221', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C4515', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C3125', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C3528', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C1821', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read' }),
  verified({ hexId: 'C4003', base: 'rough', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: brown/olive; classifier predicted desert, corrected' }),
  verified({ hexId: 'C0704', base: 'desert', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: golden yellow; boundary test near rough areas' }),
  verified({ hexId: 'C0916', base: 'clear', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: plain cream, no channels inside; v3 contact-sheet salt-marsh read corrected' }),
  verified({ hexId: 'C0721', base: 'salt-marsh', verification: 'visual-tile', verifiedAt: '2026-12-26', notes: 'high-zoom contextual read: branching yellow channels inside hex; v2 contact-sheet clear read corrected' }),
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
