import { deepFreeze } from '../engine/json.js';
import type { SourceReference } from './campaign.js';
import { INITIAL_AIR_FACILITIES } from './initial-facilities.js';
import { IMPORTANT_LOCATIONS } from './locations.js';
import {
  enumerateLatticeAdjacencyEdgeIds,
  findMapLatticeDataIssues,
  isValidHexId,
  MAP_C_LATTICE_BOUNDS,
  MAP_SECTION_SOURCES,
} from './map-grid.js';
import { getTerrainRow } from './terrain.js';

/**
 * How a record was verified: 'visual-tile' = read tile-by-tile from the scanned map page;
 * 'lattice-geometry' = derived from the printed hex-grid lattice geometry
 * (src/scenario/map-grid.ts) after reciprocal/anchor validation passes (issue #98).
 */
export type MapFeatureVerification = 'visual-tile' | 'lattice-geometry';
export type MapLocationSymbol = 'major-city' | 'port' | 'village-bir' | 'oasis';
export type MapFacilitySymbol = 'airfield' | 'flying-boat-basin' | 'flying-boat-alighting-area';
export type MapSurfaceType = 'road' | 'unfinished-road' | 'track' | 'railroad' | 'unfinished-railroad' | 'village-bir-oasis' | 'swamp';

interface MapFeatureMetadata {
  readonly verification: MapFeatureVerification;
  readonly verifiedAt: string;
  readonly source: SourceReference;
  readonly notes?: string;
}

export interface MapLocationSymbolRecord extends MapFeatureMetadata {
  readonly hexId: string;
  readonly locationId: string | null;
  readonly symbol: MapLocationSymbol;
}

export interface MapFacilitySymbolRecord extends MapFeatureMetadata {
  readonly hexId: string;
  readonly facilityId: string | null;
  readonly symbol: MapFacilitySymbol;
}

export interface MapSurfaceRecord extends MapFeatureMetadata {
  readonly hexId: string;
  readonly surface: MapSurfaceType;
  readonly connectedHexIds: readonly string[] | null;
}

export interface MapHexsideSide {
  readonly rowId: string | null;
  readonly status: 'verified' | 'not-transcribed';
}

export interface MapHexsideRecord extends MapFeatureMetadata {
  readonly fromHexId: string;
  readonly toHexId: string;
  readonly fromSide: MapHexsideSide;
  readonly toSide: MapHexsideSide;
}

export interface MapAdjacencyRecord extends MapFeatureMetadata {
  readonly fromHexId: string;
  readonly toHexId: string;
}

export interface MapFeatureSet {
  readonly locationSymbols: readonly MapLocationSymbolRecord[];
  readonly facilitySymbols: readonly MapFacilitySymbolRecord[];
  readonly surfaces: readonly MapSurfaceRecord[];
  readonly hexsides: readonly MapHexsideRecord[];
  readonly adjacency: readonly MapAdjacencyRecord[];
}

const MAP_C_SOURCE: SourceReference = {
  sourceId: 'S6.10',
  pdfPage: 3,
  reference: 'Map C printed symbols read against the TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 190)',
};

function featureMetadata(verification: MapFeatureVerification, verifiedAt: string, notes?: string): MapFeatureMetadata {
  return {
    verification,
    verifiedAt,
    source: MAP_C_SOURCE,
    ...(notes === undefined ? {} : { notes }),
  };
}

function metadata(notes?: string): MapFeatureMetadata {
  return featureMetadata('visual-tile', '2026-12-27', notes);
}

function locationSymbol(
  hexId: string,
  locationId: string | null,
  symbol: MapLocationSymbol,
  notes?: string,
): MapLocationSymbolRecord {
  return { hexId, locationId, symbol, ...metadata(notes) };
}

function surface(
  hexId: string,
  surfaceType: MapSurfaceType,
  connectedHexIds: readonly string[] | null,
  notes?: string,
): MapSurfaceRecord {
  return { hexId, surface: surfaceType, connectedHexIds, ...metadata(notes) };
}

export const MAP_LOCATION_SYMBOLS_VERIFIED: readonly MapLocationSymbolRecord[] = deepFreeze([
  locationSymbol('C0127', 'siwa', 'oasis', 'Direct comparison with the printed key confirms blue palms/pool inside C0127; a clean second read also confirms Clear base.'),
  locationSymbol('C3019', 'fort-maddalena', 'village-bir', 'Clean second read confirms a single solid blue dot inside printed 3019, matching the Village/Bir key symbol.'),
  // Map C full location-symbol transcription (issue #96). All dots below are solid blue disks read at 150 DPI
  // on S6.10 PDF 3 (Map C) against the TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 190, rotation 90), using the
  // corrected hexagon geometry (pointy left/right vertices, s=53.72 px); ownership is interior when the disk
  // centroid lies inside the hex with the stated edge distance in px.
  // Registry-linked village/bir dots (S1 PDF 73 Summary of Important Locations):
  locationSymbol('C1014', 'giarabub', 'village-bir', 'Solid blue disk ~15 px at px(942.1,1360.9), interior of C1014 (edge distance 15.7 px); registry-linked Giarabub.'),
  locationSymbol('C1715', 'el-grein', 'village-bir', 'Solid blue disk at px(1516.0,1401.9), interior of C1715 (edge distance 21.3 px); registry-linked el Grein; resolves the earlier boundary/corner doubt via corrected hexagon geometry.'),
  locationSymbol('C3419', 'bir-scheferzen', 'village-bir', 'Solid blue disk at px(2887.5,1790.8), interior of C3419 (edge distance 41.4 px); registry-linked Bir Scheferzen.'),
  locationSymbol('C3618', 'sidi-omar', 'village-bir', 'DISPUTED DOT RESOLVED: pure solid blue disk 14x14 px at px(3041.1,1723.0), centroid interior of C3618 (edge distance 26.4 px) -> owned by C3618, not a boundary share; registry-linked Sidi Omar.'),
  locationSymbol('C4021', 'sollum', 'village-bir', 'Solid blue disk at px(3376.0,2018.1), interior of C4021 (edge distance 10.9 px); registry-linked Sollum. Port symbol is separate, on sea hex C4022.'),
  locationSymbol('C4131', 'sidi-barrani', 'village-bir', 'Solid blue disk at px(3452.9,2886.1), interior of coast hex C4131 (edge distance 28.3 px); disk abuts the coastline waterline band, which merges it in raw scans; registry-linked Sidi Barrani.'),
  // Unregistered village/bir dots (no row in the S1 PDF 73 registry; locationId null):
  locationSymbol('C0805', null, 'village-bir', 'Solid blue disk 16x13 px at px(774.7,480.8), interior of C0805 (edge distance 26.7 px); small dark overprint specks at the edge.'),
  locationSymbol('C0812', null, 'village-bir', 'Pure solid blue disk 13x14 px at px(764.8,1116.9), interior of C0812 (edge distance 10.1 px).'),
  locationSymbol('C1118', null, 'village-bir', 'Solid blue disk at px(1029.6,1640.7), interior of C1118 (edge distance 31.1 px).'),
  locationSymbol('C3020', null, 'village-bir', 'Solid blue disk ~14x12 px at px(2573.3,1908.4), interior of C3020 (edge distance 27.4 px); dark overprint patch upper-right is a label/track glyph, not part of the dot.'),
  locationSymbol('C3111', null, 'village-bir', 'Solid blue disk at px(2643.1,992.2), interior of C3111 (edge distance 35.0 px); dark core-left overprint is a single-disk label overprint.'),
  locationSymbol('C3029', null, 'village-bir', 'Solid blue disk at px(2553.7,2752.5), interior of C3029 (edge distance 22.1 px).'),
  locationSymbol('C3125', null, 'village-bir', 'Solid blue disk at px(2669.3,2336.2), interior of C3125 (edge distance 11.6 px).'),
  locationSymbol('C3427', null, 'village-bir', 'Solid blue disk at px(2877.0,2559.4), interior of C3427 (edge distance 28.8 px).'),
  locationSymbol('C3617', null, 'village-bir', 'Solid blue disk at px(3039.8,1624.0), interior of C3617 (edge distance 32.2 px).'),
  locationSymbol('C3630', null, 'village-bir', 'Solid blue disk at px(3077.4,2845.1), interior of C3630 (edge distance 9.0 px).'),
  locationSymbol('C3714', null, 'village-bir', 'Solid blue disk at px(3114.2,1272.4), interior of C3714 (edge distance 28.8 px).'),
  locationSymbol('C3721', null, 'village-bir', 'Solid blue disk at px(3121.2,1945.5), interior of C3721 (edge distance 35.4 px).'),
  locationSymbol('C3927', null, 'village-bir', 'Solid blue disk 17x13 px at px(3274.4,2453.1); centroid is interior of C3927 (edge distance 4.7 px) with the disk spilling across the top flat edge into C3926; owned by C3927 by centroid.'),
  locationSymbol('C4020', null, 'village-bir', 'Solid blue disk at px(3377.6,1874.7), interior of C4020 (edge distance 31.7 px).'),
  locationSymbol('C4218', null, 'village-bir', 'DISPUTED DOT RESOLVED: solid blue disk 13x13 px with dark vertical bar at right edge (label/track overprint) at px(3533.7,1720.6), centroid interior of C4218 (edge distance 28.8 px) -> owned by C4218. Not in the S1 PDF 73 registry (locationId null). The adjacent ring is an airfield facility mark (counter per S1 PDF 53-54 Cases 36.11/36.2), not a location symbol.'),
  locationSymbol('C4102', null, 'village-bir', 'Solid blue disk at px(3469.9,171.5), interior of C4102 (edge distance 26.6 px).'),
  locationSymbol('C4303', null, 'village-bir', 'Solid blue disk at px(3634.4,262.6), interior of C4303 (edge distance 24.8 px).'),
  locationSymbol('C4409', null, 'village-bir', 'Solid blue disk at px(3686.9,860.0), interior of C4409 (edge distance 39.8 px).'),
  locationSymbol('C4414', null, 'village-bir', 'Solid blue disk at px(3706.3,1336.3), interior of C4414 (edge distance 31.3 px).'),
  // Major cities and ports (non-dot key symbols):
  locationSymbol('C4807', 'tobruk', 'major-city', 'Major-city blue-gray block cluster (x3971-4055, y629-725) interior of C4807; registry-linked Tobruk. Port anchor is separate, on sea hex C4907.'),
  locationSymbol('C4321', 'bardia', 'major-city', 'Major-city blue-gray block cluster (size ~1445 px, x3568-3652, y1926-1983) on C4321; registry-linked Bardia.'),
  locationSymbol('C4321', 'bardia', 'port', 'Port white circle + dark anchor; anchor cluster at px(3643.2,1957.8) lies 5.9 px inside C4321 (edge distance 6.0 px; col 43/44 boundary at x=3652.13), circle straddles into sea hex C4421; owned by C4321. Registry-linked Bardia (port).'),
  locationSymbol('C4907', null, 'port', 'Port anchor at px(4067.9,671.4) inside sea hex C4907 (edge distance 6.2 px); serves Tobruk (C4807), so locationId null with the served city noted.'),
  locationSymbol('C4022', null, 'port', 'Port anchor at px(3378.8,2052.7) deep inside sea hex C4022; serves Sollum (C4021), so locationId null with the served city noted.'),
]);

export const MAP_FACILITY_SYMBOLS_VERIFIED: readonly MapFacilitySymbolRecord[] = deepFreeze([]);

export const MAP_SURFACES_VERIFIED: readonly MapSurfaceRecord[] = deepFreeze([
  // Surface connectivity transcription (issue #97). Each record lists the sorted neighbor hexes whose shared
  // hexside the printed line crosses (canonical undirected edges; no runtime directions inferred before
  // geometry validation). Read at 150 DPI on S6.10 PDF 3 (Map C) against the TERRAIN KEY (S6.10 PDF 1;
  // duplicate S1 PDF 190, rotation 90): road = double solid, track = single dark dashed, railroad = blue
  // line with perpendicular ties. Evidence = 10 px edge-band ink counts (dark/blue) per shared edge.
  surface('C0127', 'track', ['C0226', 'C0227'], 'S6.10 PDF 3 (dup S1 PDF 190): dark dashed track crosses the UR edge to C0226 (edge band dark=8, continues C0226->C0225 dark=7) and the LR edge to C0227 (dark=20, continues C0227->C0228 dark=20, C0228->C0229 dark=36); through-track C0225-C0226-C0127-C0227-C0228-C0229. The blue line on the C0226|C0227 edge (blue=82, y~2516) bypasses the Siwa oasis and is a separate symbol, not this track.'),
  surface('C3019', 'track', null, 'S6.10 PDF 3 (dup S1 PDF 190): NEEDS-HUMAN, endpoints not decided. A blue dashed line with dark perpendicular ties (railroad-ladder per the key) crosses FOUR C3019 edges: C3018|C3019 top (y~1758, x~2584) and C3019|C3020 bottom (y~1851, x~2584) on the vertical r=30 line C3017-C3022, plus the zigzag C2919|C3019 (px~2513,1796) and C3019|C3119 (px~2611,1796) continuing C2720-C2819-C2919-C3019-C3119-C3218-C3319. Small dark comps on C3019|C3120 are junction ties, not unambiguous track dashes. Type (track vs railroad) and the 4-edge junction stay open as needs-human; connectedHexIds left null.'),
  surface('C1715', 'track', ['C1615', 'C1815'], 'S6.10 PDF 3 (dup S1 PDF 190): dark dashed track crosses the LL edge to C1615 (edge band dark=2, continues C1615->C1515 dark=12) and the LR edge to C1815 (dark=9, continues C1815->C1916 dark=13). The C1715|C1716 edge (dark=6, blue=31) is the El Grein village dot, not a track.'),
  surface('C4218', 'railroad', ['C4119', 'C4217'], 'S6.10 PDF 3 (dup S1 PDF 190): blue cross-tied railroad crosses the top edge to C4217 (y~1664; edge band blue=8, dark tie=30) and the UR edge to C4119 (blue=21). CORRECTS the earlier [C4217, C4219] entry: the C4218|C4219 edge carries blue=33 from the separate track line below, not the railroad.'),
  surface('C4218', 'track', ['C4118', 'C4219', 'C4319'], 'S6.10 PDF 3 (dup S1 PDF 190): separate dark dashed track (no cross ties) crosses three edges: UL to C4118 (dark=10), bottom to C4219 (dark=13, blue=33 is the coincident blue line), LR to C4319 (dark=8); 3-way junction inside C4218.'),
  surface('C1014', 'track', ['C1013', 'C1015', 'C1115'], 'S6.10 PDF 3 (dup S1 PDF 190): heavier long-dashed track crosses three edges: top to C1013 (dark=5, continues C1013->C0913 dark=6), bottom to C1015 (dark=7, continues C1015->C1016 dark=15), LR to C1115 (dark=10, continues C1115->C1215 dark=5); all other edge bands dark=0; 3-way junction inside C1014.'),
  surface('C4108', 'track', ['C4107', 'C4109'], 'S6.10 PDF 3 (dup S1 PDF 190): vertical dark dashed track (x~3460) crosses the top edge to C4107 (dark=19, continues C4107->C4106 dark=40 and C4107->C4206 dark=21) and the bottom edge to C4109 (dark=7); UR band dark=5 is noise. NEEDS-HUMAN: the LL edge to C4008 (dark=7, blue=56; C4008|C4108 blue=60, C4008|C4109 blue=51) is a SEPARATE blue railroad-type line, not part of this track. Direct key comparison confirms track only; the earlier unfinished-road record was removed as unsupported.'),
]);

function hexside(
  fromHexId: string,
  toHexId: string,
  fromSide: MapHexsideSide,
  toSide: MapHexsideSide,
  notes?: string,
): MapHexsideRecord {
  return { fromHexId, toHexId, fromSide, toSide, ...featureMetadata('visual-tile', '2026-12-28', notes) };
}

function adjacency(
  fromHexId: string,
  toHexId: string,
  verification: MapFeatureVerification,
  notes?: string,
): MapAdjacencyRecord {
  return { fromHexId, toHexId, ...featureMetadata(verification, '2026-12-28', notes) };
}

/**
 * Required opposite-side hexside TEC row for each verified hexside row.
 * S1 8.35 (S1 PDF 14): slopes and escarpments have an up and a down side; ridges are
 * two-sided and appear identically on both edges. TERRAIN KEY (S6.10 PDF 1; duplicate
 * S1 PDF 188): wadi and river bands print across the hex edge identically on both sides.
 */
const HEXSIDE_SIDE_PARTNER: Readonly<Record<string, string>> = {
  'ridge': 'ridge',
  'up-slope': 'down-slope',
  'down-slope': 'up-slope',
  'up-escarpment': 'down-escarpment',
  'down-escarpment': 'up-escarpment',
  'wadi': 'wadi',
  'major-river': 'major-river',
  'minor-river': 'minor-river',
};

const HEXSIDE_BASE_NOTE =
  'Read at 150 DPI on S6.10 PDF 3 (Map C; duplicate S1 PDF 190) against the TERRAIN KEY ' +
  '(S6.10 PDF 1; duplicate S1 PDF 188): ridge = gold/brown textured band, two-sided; escarpment = ' +
  'dark stippled band whose white splash contours sit on the DOWN side (S1 8.35, S1 PDF 14).';

// Hexside transcription (issue #98): the five hexside feature edges verified on Map C.
// Each record is the canonical undirected edge with the explicit directed-side state on
// both endpoints (fromSide = state on the fromHexId side of the shared edge). In all five
// records the lexicographically smaller hex is the UP side, so fromHexId is the up hex.
// Runtime N/NE/... directions are deliberately NOT derived here (see map-grid.ts note).
export const MAP_HEXSIDES_VERIFIED: readonly MapHexsideRecord[] = deepFreeze([
  hexside(
    'C3821', 'C3922',
    { rowId: 'ridge', status: 'verified' },
    { rowId: 'ridge', status: 'verified' },
    `${HEXSIDE_BASE_NOTE} Gold/brown ridge band crosses the C3821|C3922 edge (Halfaya Pass; ` +
      'location halfaya-pass spans C3821+C3922 per src/scenario/locations.ts); ridges have no ' +
      'direction and read identically on both sides (S1 8.35, S1 PDF 14).',
  ),
  hexside(
    'C3921', 'C4021',
    { rowId: 'up-escarpment', status: 'verified' },
    { rowId: 'down-escarpment', status: 'verified' },
    `${HEXSIDE_BASE_NOTE} Dark stippled escarpment band crosses the C3921|C4021 edge with white ` +
      'splash speckles on the C4021 side, so C4021 is the DOWN side and C3921 the UP side (S1 8.35, S1 PDF 14).',
  ),
  hexside(
    'C3921', 'C3922',
    { rowId: 'up-escarpment', status: 'verified' },
    { rowId: 'down-escarpment', status: 'verified' },
    `${HEXSIDE_BASE_NOTE} Dark stippled escarpment band crosses the C3921|C3922 edge with white ` +
      'splash speckles toward C3922, so C3922 is the DOWN side and C3921 the UP side (S1 8.35, S1 PDF 14).',
  ),
  hexside(
    'C3921', 'C4020',
    { rowId: 'up-escarpment', status: 'verified' },
    { rowId: 'down-escarpment', status: 'verified' },
    `${HEXSIDE_BASE_NOTE} Dark stippled escarpment band crosses the C3921|C4020 edge with white ` +
      'splash speckles toward C4020, so C4020 is the DOWN side and C3921 the UP side (S1 8.35, S1 PDF 14).',
  ),
  hexside(
    'C3723', 'C3823',
    { rowId: 'up-escarpment', status: 'verified' },
    { rowId: 'down-escarpment', status: 'verified' },
    `${HEXSIDE_BASE_NOTE} Dark stippled escarpment band crosses the C3723|C3823 edge with white ` +
      'splash speckles toward C3823, so C3823 is the DOWN side and C3723 the UP side (S1 8.35, S1 PDF 14).',
  ),
]);

const LATTICE_ADJACENCY_NOTE =
  'Lattice-geometry edge of the Map C printed grid (S6.10 PDF 3; duplicate S1 PDF 190): columns 2-58 ' +
  'x rows 1-34 per the docs/map-coordinate-system.md extraction table; parity-rule neighbor per ' +
  'latticeNeighborCoordinates in src/scenario/map-grid.ts, reciprocal and anchor-checked by ' +
  'findMapLatticeDataIssues. Canonical undirected edge (records both directions A-B and B-A in one ' +
  'record); runtime N/NE/SE/S/SW/NW directions deliberately not derived yet.';

const C0127_EDGE_NOTE =
  'Col-1 hex C0127 (Siwa) lies outside the extracted lattice (columns 2-58); its two edges are the ' +
  'parity-rule lattice neighbors (2,26)/(2,27) of column 1 and are visually confirmed by the issue #97 ' +
  'track record (S6.10 PDF 3; duplicate S1 PDF 190): the dark dashed track crosses C0127-C0226 and ' +
  'C0127-C0227.';

// Adjacency transcription (issue #98): canonical undirected edges, one record per unordered
// pair (reciprocal consistency is structural: A-B and B-A are the same record, and reversed
// duplicates are rejected by findMapAdjacencyDataIssues). 5633 lattice edges + 2 explicit
// col-1 edges of C0127 = 5635 total for Map C.
export const MAP_ADJACENCY_VERIFIED: readonly MapAdjacencyRecord[] = deepFreeze([
  ...enumerateLatticeAdjacencyEdgeIds(MAP_C_LATTICE_BOUNDS).map(edgeId => {
    const separator = edgeId.indexOf('--');
    return adjacency(edgeId.slice(0, separator), edgeId.slice(separator + 2), 'lattice-geometry', LATTICE_ADJACENCY_NOTE);
  }),
  adjacency('C0127', 'C0226', 'visual-tile', C0127_EDGE_NOTE),
  adjacency('C0127', 'C0227', 'visual-tile', C0127_EDGE_NOTE),
]);

export const MAP_FEATURES_VERIFIED: MapFeatureSet = deepFreeze({
  locationSymbols: MAP_LOCATION_SYMBOLS_VERIFIED,
  facilitySymbols: MAP_FACILITY_SYMBOLS_VERIFIED,
  surfaces: MAP_SURFACES_VERIFIED,
  hexsides: MAP_HEXSIDES_VERIFIED,
  adjacency: MAP_ADJACENCY_VERIFIED,
});

export function canonicalHexEdgeId(firstHexId: string, secondHexId: string): string {
  if (firstHexId === secondHexId) throw new TypeError(`hex edge requires two distinct hexes: ${firstHexId}`);
  return [firstHexId, secondHexId].sort().join('--');
}

function validateMetadata(record: MapFeatureMetadata, hexId: string, label: string, issues: string[]): void {
  if (!isValidHexId(hexId)) issues.push(`${label}: invalid hex ID ${hexId}`);
  if (record.verifiedAt.length === 0) issues.push(`${label}: empty verification date`);
  if (record.verification !== 'visual-tile' && record.verification !== 'lattice-geometry') {
    issues.push(`${label}: unsupported verification ${record.verification}`);
  }
  const section = hexId[0] as keyof typeof MAP_SECTION_SOURCES;
  const expected = MAP_SECTION_SOURCES[section];
  if (expected === undefined || record.source.sourceId !== 'S6.10' || record.source.pdfPage !== expected.s6PdfPage) {
    issues.push(`${label}: source does not match the section map page for ${hexId}`);
  }
}

export function findMapLocationSymbolDataIssues(
  records: readonly MapLocationSymbolRecord[],
): string[] {
  const issues: string[] = [];
  const seen = new Set<string>();
  const symbols = new Set<MapLocationSymbol>(['major-city', 'port', 'village-bir', 'oasis']);
  for (const record of records) {
    const label = `location symbol ${record.hexId}/${record.locationId ?? 'unregistered'}/${record.symbol}`;
    validateMetadata(record, record.hexId, label, issues);
    if (!symbols.has(record.symbol)) issues.push(`${label}: unknown symbol`);
    const key = `${record.hexId}\0${record.locationId}\0${record.symbol}`;
    if (seen.has(key)) issues.push(`duplicate ${label}`);
    seen.add(key);
    if (record.locationId !== null) {
      const location = IMPORTANT_LOCATIONS.find(candidate => candidate.id === record.locationId);
      if (location === undefined) issues.push(`${label}: unknown location registry ID`);
      else if (!location.hexes.includes(record.hexId)) issues.push(`${label}: hex is not assigned to ${record.locationId}`);
    }
  }
  return issues;
}

export function findMapFacilitySymbolDataIssues(
  records: readonly MapFacilitySymbolRecord[],
): string[] {
  const issues: string[] = [];
  const seen = new Set<string>();
  const symbols = new Set<MapFacilitySymbol>(['airfield', 'flying-boat-basin', 'flying-boat-alighting-area']);
  for (const record of records) {
    const label = `facility symbol ${record.hexId}/${record.facilityId ?? 'unregistered'}/${record.symbol}`;
    validateMetadata(record, record.hexId, label, issues);
    if (!symbols.has(record.symbol)) issues.push(`${label}: unknown symbol`);
    const key = `${record.hexId}\0${record.facilityId}\0${record.symbol}`;
    if (seen.has(key)) issues.push(`duplicate ${label}`);
    seen.add(key);
    if (record.facilityId !== null) {
      const facility = INITIAL_AIR_FACILITIES.find(candidate => candidate.id === record.facilityId);
      if (facility === undefined) issues.push(`${label}: unknown facility registry ID`);
      else if (!facility.location.hexes.includes(record.hexId)) {
        issues.push(`${label}: hex is not assigned to ${record.facilityId}`);
      }
    }
  }
  return issues;
}

export function findMapSurfaceDataIssues(records: readonly MapSurfaceRecord[]): string[] {
  const issues: string[] = [];
  const seen = new Set<string>();
  const surfaces = new Set<MapSurfaceType>([
    'road', 'unfinished-road', 'track', 'railroad', 'unfinished-railroad', 'village-bir-oasis', 'swamp',
  ]);
  for (const record of records) {
    const label = `surface ${record.hexId}/${record.surface}`;
    validateMetadata(record, record.hexId, label, issues);
    if (!surfaces.has(record.surface)) issues.push(`${label}: unknown surface`);
    const key = `${record.hexId}\0${record.surface}`;
    if (seen.has(key)) issues.push(`duplicate ${label}`);
    seen.add(key);
    if (record.connectedHexIds !== null) {
      const connections = new Set<string>();
      for (const hexId of record.connectedHexIds) {
        if (!isValidHexId(hexId)) issues.push(`${label}: invalid connected hex ${hexId}`);
        if (hexId === record.hexId) issues.push(`${label}: self-connection ${hexId}`);
        if (connections.has(hexId)) issues.push(`${label}: duplicate connection ${hexId}`);
        connections.add(hexId);
      }
    }
  }
  return issues;
}

function validateHexsideSide(side: MapHexsideSide, label: string, issues: string[]): void {
  if (side.status === 'not-transcribed' && side.rowId !== null) {
    issues.push(`${label}: not-transcribed side has row ID ${side.rowId}`);
  }
  if (side.rowId === null) return;
  try {
    if (getTerrainRow(side.rowId).category !== 'hexside') issues.push(`${label}: ${side.rowId} is not a hexside TEC row`);
  } catch {
    issues.push(`${label}: unknown hexside TEC row ${side.rowId}`);
  }
}

export function findMapHexsideDataIssues(records: readonly MapHexsideRecord[]): string[] {
  const issues: string[] = [];
  const seen = new Set<string>();
  for (const record of records) {
    const label = `hexside ${record.fromHexId}/${record.toHexId}`;
    validateMetadata(record, record.fromHexId, label, issues);
    if (!isValidHexId(record.toHexId)) issues.push(`${label}: invalid destination hex`);
    let edgeId: string;
    try {
      edgeId = canonicalHexEdgeId(record.fromHexId, record.toHexId);
    } catch {
      issues.push(`${label}: edge requires distinct valid hexes`);
      continue;
    }
    if (seen.has(edgeId)) issues.push(`duplicate hexside edge ${edgeId}`);
    seen.add(edgeId);
    validateHexsideSide(record.fromSide, `${label} from-side`, issues);
    validateHexsideSide(record.toSide, `${label} to-side`, issues);
    if (record.fromSide.status === 'not-transcribed' && record.toSide.status === 'not-transcribed') {
      issues.push(`${label}: both sides are not transcribed`);
    }
    for (const [side, opposite, sideLabel] of [
      [record.fromSide, record.toSide, 'from-side'],
      [record.toSide, record.fromSide, 'to-side'],
    ] as const) {
      if (side.status !== 'verified' || side.rowId === null) continue;
      const expectedPartner = HEXSIDE_SIDE_PARTNER[side.rowId];
      if (expectedPartner === undefined) continue; // unknown row already flagged by validateHexsideSide
      if (opposite.status === 'verified' && opposite.rowId !== expectedPartner) {
        issues.push(
          `${label}: ${sideLabel} ${side.rowId} requires ${expectedPartner} on the opposite side, ` +
            `found ${opposite.rowId ?? 'clear'}`,
        );
      }
    }
  }
  return issues;
}

export function findMapAdjacencyDataIssues(records: readonly MapAdjacencyRecord[]): string[] {
  const issues: string[] = [];
  const seen = new Set<string>();
  for (const record of records) {
    const label = `adjacency ${record.fromHexId}/${record.toHexId}`;
    validateMetadata(record, record.fromHexId, label, issues);
    if (!isValidHexId(record.toHexId)) issues.push(`${label}: invalid destination hex`);
    let edgeId: string;
    try {
      edgeId = canonicalHexEdgeId(record.fromHexId, record.toHexId);
    } catch {
      issues.push(`${label}: edge requires distinct valid hexes`);
      continue;
    }
    if (seen.has(edgeId)) issues.push(`duplicate adjacency edge ${edgeId}`);
    seen.add(edgeId);
  }
  return issues;
}

export function findMapFeatureDataIssues(features: MapFeatureSet = MAP_FEATURES_VERIFIED): string[] {
  // Cross-layer reciprocal consistency: every hexside edge must also exist as an adjacency
  // edge (canonical id), and the lattice geometry itself must validate before any runtime
  // direction derivation is attempted (issue #98 acceptance criteria).
  const adjacencyEdges = new Set<string>();
  for (const record of features.adjacency) {
    try {
      adjacencyEdges.add(canonicalHexEdgeId(record.fromHexId, record.toHexId));
    } catch {
      // invalid/self edges are already flagged by findMapAdjacencyDataIssues
    }
  }
  const crossLayer: string[] = [];
  for (const record of features.hexsides) {
    let edgeId: string | null = null;
    try {
      edgeId = canonicalHexEdgeId(record.fromHexId, record.toHexId);
    } catch {
      // already flagged by findMapHexsideDataIssues
    }
    if (edgeId !== null && !adjacencyEdges.has(edgeId)) {
      crossLayer.push(`hexside ${record.fromHexId}/${record.toHexId}: canonical edge ${edgeId} has no adjacency record (reciprocal consistency)`);
    }
  }
  return [
    ...findMapLocationSymbolDataIssues(features.locationSymbols),
    ...findMapFacilitySymbolDataIssues(features.facilitySymbols),
    ...findMapSurfaceDataIssues(features.surfaces),
    ...findMapHexsideDataIssues(features.hexsides),
    ...findMapAdjacencyDataIssues(features.adjacency),
    ...crossLayer,
    ...findMapLatticeDataIssues(MAP_C_LATTICE_BOUNDS),
  ];
}
