import type { SourceReference } from './campaign.js';
import { MAP_SECTIONS, type MapSection } from './weather.js';

export interface HexCoordinates {
  mapSection: MapSection;
  northSouth: number;
  eastWest: number;
}

export interface MapSectionSource {
  s1PdfPage: number;
  s6PdfPage: number;
  source: SourceReference;
}

export const MAP_SECTION_SOURCES: Readonly<Record<MapSection, MapSectionSource>> = {
  A: { s1PdfPage: 188, s6PdfPage: 1, source: { sourceId: 'S6.10', pdfPage: 1, reference: 'Map A (label, Tripolitania/Tripoli); S1 PDF 188 duplicate printing' } },
  B: { s1PdfPage: 189, s6PdfPage: 2, source: { sourceId: 'S6.10', pdfPage: 2, reference: 'Map B (label, Derna Holding Box); S1 PDF 189 duplicate printing' } },
  C: { s1PdfPage: 190, s6PdfPage: 3, source: { sourceId: 'S6.10', pdfPage: 3, reference: 'Map C (Tobruk/Bardia grid labels); S1 PDF 190 duplicate printing' } },
  D: { s1PdfPage: 191, s6PdfPage: 4, source: { sourceId: 'S6.10', pdfPage: 4, reference: 'Map D (label); S1 PDF 191 duplicate printing' } },
  E: { s1PdfPage: 192, s6PdfPage: 5, source: { sourceId: 'S6.10', pdfPage: 5, reference: 'Map E (label, Ismailia); S1 PDF 192 duplicate printing' } },
};

export const HEX_NUMBERING = {
  firstPairAxis: 'north-south',
  firstPairDirection: 'increases northward',
  secondPairAxis: 'east-west',
  secondPairDirection: 'increases eastward',
  scope: 'map-relative; each map section restarts its own grid and sections connect at their edges',
  sources: [
    { sourceId: 'S1', pdfPage: 71, reference: 'Section 37 air-distance Examples 1-2: A2629-B2629-C2629-D2629-E2629 eastward legs of 33 hexes each, then E2629-E3425 (northwest), E3425-E3433 (8 east), E3433-Ismailia (9 east)' },
    { sourceId: 'S1', pdfPage: 73, reference: 'Summary of Important Locations hex IDs cross-checked against geography (Tobruk C4807, Bardia C4321, Sollum C4021, Sidi Barrani C4131)' },
    { sourceId: 'S6.10', pdfPage: 3, reference: 'Map C printed grid labels: first pair increases with image x, second pair with image y in the 90-degree-clockwise view; compass rose and sea position confirm north=image-right, east=image-down' },
  ] as readonly SourceReference[],
} as const;

const HEX_ID_PATTERN = /^([A-E])(\d{2})(\d{2})$/;

export function parseHexId(hexId: string): HexCoordinates {
  const match = HEX_ID_PATTERN.exec(hexId);
  if (!match) {
    throw new Error(`invalid CNA hex ID "${hexId}": expected map letter A-E followed by four digits`);
  }
  const northSouth = Number(match[2]);
  const eastWest = Number(match[3]);
  if (northSouth < 1 || eastWest < 1) {
    throw new Error(`invalid CNA hex ID "${hexId}": coordinate pairs must be 01 or greater`);
  }
  return { mapSection: match[1] as MapSection, northSouth, eastWest };
}

export function formatHexId(coordinates: HexCoordinates): string {
  if (!MAP_SECTIONS.includes(coordinates.mapSection)) {
    throw new Error(`invalid map section "${coordinates.mapSection}"`);
  }
  if (!Number.isInteger(coordinates.northSouth) || coordinates.northSouth < 1 || coordinates.northSouth > 99) {
    throw new Error(`invalid north-south coordinate ${coordinates.northSouth}`);
  }
  if (!Number.isInteger(coordinates.eastWest) || coordinates.eastWest < 1 || coordinates.eastWest > 99) {
    throw new Error(`invalid east-west coordinate ${coordinates.eastWest}`);
  }
  return `${coordinates.mapSection}${String(coordinates.northSouth).padStart(2, '0')}${String(coordinates.eastWest).padStart(2, '0')}`;
}

export function isValidHexId(hexId: string): boolean {
  try {
    parseHexId(hexId);
    return true;
  } catch {
    return false;
  }
}

/**
 * Lattice geometry for a map section's printed hex grid (issue #98).
 *
 * A section grid is a flat-top hex lattice: the first hex-ID pair (columns)
 * runs north-south and the second pair (rows) runs east-west
 * (HEX_NUMBERING above; S6.10 PDF 3 for Map C). In the scanned page the
 * odd-numbered columns sit half a row above the even-numbered columns
 * (150 DPI Map C scan: column x(c) = 218.27 + (c-1)*80.823 px,
 * row y = (c even ? 128.26 : 77.12) + (r-1)*93.949 px), so the cross-column
 * neighbors of a hex depend on the parity of its column:
 *   even column c -> (c-1, r), (c-1, r+1), (c+1, r), (c+1, r+1)
 *   odd  column c -> (c-1, r), (c-1, r-1), (c+1, r), (c+1, r-1)
 * plus the two same-column neighbors (c, r-1) and (c, r+1).
 * This rule reproduces every visually verified track/railroad edge of
 * issue #97 (e.g. C1014-C1013/C1015/C1115 and C4218-C4118/C4119/C4217/C4219/C4319).
 *
 * IMPORTANT (acceptance criterion of issue #98): runtime movement directions
 * (N/NE/SE/S/SW/NW, see src/engine/cna/map.ts HEX_DIRECTIONS) are deliberately
 * NOT derived here. Directed runtime edges may only be derived after the
 * geometry validation below (findMapLatticeDataIssues) passes.
 */
export interface MapSectionLatticeBounds {
  readonly section: MapSection;
  readonly columnRange: readonly [number, number];
  readonly rowRange: readonly [number, number];
  readonly source: SourceReference;
}

/**
 * Map C printed grid lattice: columns 2-58 x rows 1-34 (docs/map-coordinate-system.md
 * extraction table: 909 detected cells, 883 OCR-verified, 2.5 px grid tolerance).
 * Column 1 is outside the extracted lattice; the only referenced col-1 hex is C0127 (Siwa).
 */
export const MAP_C_LATTICE_BOUNDS: MapSectionLatticeBounds = {
  section: 'C',
  columnRange: [2, 58],
  rowRange: [1, 34],
  source: {
    sourceId: 'S6.10',
    pdfPage: 3,
    reference: 'Map C printed grid lattice, columns 2-58 x rows 1-34 per the docs/map-coordinate-system.md extraction table (909 detected cells, 883 OCR-verified); S1 PDF 190 duplicate printing',
  },
};

/** Sorted canonical "A--B" edge id; mirrors canonicalHexEdgeId in map-features.ts (kept local to avoid an import cycle: map-features imports this module). */
function sortedLatticeEdgeId(a: string, b: string): string {
  return a === b ? a : [a, b].sort().join('--');
}

/** Lattice neighbors of one coordinate, clamped to the bounds rectangle. The query coordinate itself need not lie inside the bounds (used for col-1 hex C0127). */
export function latticeNeighborCoordinates(coordinates: HexCoordinates, bounds: MapSectionLatticeBounds = MAP_C_LATTICE_BOUNDS): HexCoordinates[] {
  const [columnMin, columnMax] = bounds.columnRange;
  const [rowMin, rowMax] = bounds.rowRange;
  const neighbors: HexCoordinates[] = [];
  const push = (northSouth: number, eastWest: number): void => {
    if (northSouth >= columnMin && northSouth <= columnMax && eastWest >= rowMin && eastWest <= rowMax) {
      neighbors.push({ mapSection: bounds.section, northSouth, eastWest });
    }
  };
  push(coordinates.northSouth, coordinates.eastWest - 1);
  push(coordinates.northSouth, coordinates.eastWest + 1);
  const rowOffsets = coordinates.northSouth % 2 === 0 ? [0, 1] : [0, -1];
  for (const columnDelta of [-1, 1]) {
    for (const rowDelta of rowOffsets) {
      push(coordinates.northSouth + columnDelta, coordinates.eastWest + rowDelta);
    }
  }
  return neighbors;
}

/** Sorted hex IDs of the lattice neighbors of a hex (issue #98). */
export function enumerateLatticeNeighborHexIds(hexId: string, bounds: MapSectionLatticeBounds = MAP_C_LATTICE_BOUNDS): string[] {
  const coordinates = parseHexId(hexId);
  if (coordinates.mapSection !== bounds.section) {
    throw new Error(`hex ${hexId} is not on map section ${bounds.section}`);
  }
  return latticeNeighborCoordinates(coordinates, bounds).map(formatHexId).sort();
}

/**
 * All lattice hex IDs inside the bounds, in column-then-row order.
 * Named `enumerateSectionLatticeHexIds` (not `enumerateLatticeHexIds`) because
 * map-manifest.ts already exports `enumerateLatticeHexIds` and src/index.ts
 * re-exports both modules with `export *` (TS2308 on collision).
 */
export function enumerateSectionLatticeHexIds(bounds: MapSectionLatticeBounds = MAP_C_LATTICE_BOUNDS): string[] {
  const hexIds: string[] = [];
  for (let column = bounds.columnRange[0]; column <= bounds.columnRange[1]; column++) {
    for (let row = bounds.rowRange[0]; row <= bounds.rowRange[1]; row++) {
      hexIds.push(formatHexId({ mapSection: bounds.section, northSouth: column, eastWest: row }));
    }
  }
  return hexIds;
}

/**
 * Canonical undirected lattice adjacency edges ("A--B", sorted array) for the
 * whole bounds rectangle. Each unordered pair appears exactly once; the
 * canonical form records both directions (A-B and B-A) in a single record, so
 * reciprocity is structural. Map C: 57 columns * 33 same-column edges
 * + 56 column gaps * 67 cross-column edges = 5633 edges.
 */
export function enumerateLatticeAdjacencyEdgeIds(bounds: MapSectionLatticeBounds = MAP_C_LATTICE_BOUNDS): string[] {
  const edges = new Set<string>();
  for (const hexId of enumerateSectionLatticeHexIds(bounds)) {
    for (const neighbor of enumerateLatticeNeighborHexIds(hexId, bounds)) {
      edges.add(sortedLatticeEdgeId(hexId, neighbor));
    }
  }
  return [...edges].sort();
}

/**
 * Anchor edges cross-checking the parity rule against visually verified
 * track/railroad edges from the issue #97 surface records (S6.10 PDF 3;
 * recorded in src/scenario/map-features.ts MAP_SURFACES_VERIFIED), plus the
 * five visually verified hexside edges of issue #98.
 */
export const MAP_C_LATTICE_ANCHOR_EDGE_IDS: readonly string[] = [
  'C1013--C1014',
  'C1014--C1015',
  'C1014--C1115',
  'C1615--C1715',
  'C1715--C1815',
  'C3723--C3823',
  'C3821--C3922',
  'C3921--C3922',
  'C3921--C4020',
  'C3921--C4021',
  'C4107--C4108',
  'C4108--C4109',
  'C4118--C4218',
  'C4119--C4218',
  'C4217--C4218',
  'C4218--C4219',
  'C4218--C4319',
];

/**
 * Geometry validation for a section lattice (issue #98 acceptance criterion:
 * reciprocal consistency must pass before any runtime direction derivation).
 * Checks bounds sanity, per-hex reciprocity (every neighbor lists the hex back),
 * the closed-form edge count, and the presence of the anchor edges.
 */
export function findMapLatticeDataIssues(
  bounds: MapSectionLatticeBounds = MAP_C_LATTICE_BOUNDS,
  anchorEdgeIds: readonly string[] = MAP_C_LATTICE_ANCHOR_EDGE_IDS,
): string[] {
  const issues: string[] = [];
  if (!MAP_SECTIONS.includes(bounds.section)) {
    issues.push(`lattice bounds have unknown map section "${bounds.section}"`);
    return issues;
  }
  const [columnMin, columnMax] = bounds.columnRange;
  const [rowMin, rowMax] = bounds.rowRange;
  for (const [label, value] of [['columnMin', columnMin], ['columnMax', columnMax], ['rowMin', rowMin], ['rowMax', rowMax]] as const) {
    if (!Number.isInteger(value) || value < 1 || value > 99) {
      issues.push(`lattice bounds ${label}=${value} outside 1..99`);
    }
  }
  if (columnMin > columnMax || rowMin > rowMax) {
    issues.push('lattice bounds ranges are inverted');
    return issues;
  }
  const columnCount = columnMax - columnMin + 1;
  const rowCount = rowMax - rowMin + 1;
  const neighborByHex = new Map<string, string[]>();
  for (const hexId of enumerateSectionLatticeHexIds(bounds)) {
    const neighbors = enumerateLatticeNeighborHexIds(hexId, bounds);
    neighborByHex.set(hexId, neighbors);
    if (neighbors.includes(hexId)) {
      issues.push(`lattice hex ${hexId} lists itself as a neighbor`);
    }
    for (const neighbor of neighbors) {
      if (!neighborByHex.get(neighbor)?.includes(hexId) && !enumerateLatticeNeighborHexIds(neighbor, bounds).includes(hexId)) {
        issues.push(`lattice edge ${hexId}-${neighbor} is not reciprocal (${neighbor} does not list ${hexId} back)`);
      }
    }
  }
  const edges = enumerateLatticeAdjacencyEdgeIds(bounds);
  const expectedEdgeCount = columnCount * (rowCount - 1) + (columnCount - 1) * (2 * rowCount - 1);
  if (edges.length !== expectedEdgeCount) {
    issues.push(`lattice edge count ${edges.length} != closed-form expectation ${expectedEdgeCount} (same-column ${columnCount}*${rowCount - 1} + cross-column ${columnCount - 1}*${2 * rowCount - 1})`);
  }
  const edgeSet = new Set(edges);
  for (const anchor of anchorEdgeIds) {
    if (!edgeSet.has(anchor)) {
      issues.push(`anchor edge ${anchor} is not a lattice edge of section ${bounds.section}`);
    }
  }
  return issues;
}

export function findMapGridDataIssues(): string[] {
  const issues: string[] = [];
  for (const section of MAP_SECTIONS) {
    const entry = MAP_SECTION_SOURCES[section];
    if (!entry) {
      issues.push(`map section ${section} has no source registry entry`);
      continue;
    }
    if (entry.s1PdfPage < 188 || entry.s1PdfPage > 192) {
      issues.push(`map section ${section} has out-of-range S1 PDF page ${entry.s1PdfPage}`);
    }
    if (entry.s6PdfPage < 1 || entry.s6PdfPage > 5) {
      issues.push(`map section ${section} has out-of-range S6.10 PDF page ${entry.s6PdfPage}`);
    }
  }
  const s1Pages = MAP_SECTIONS.map(section => MAP_SECTION_SOURCES[section].s1PdfPage);
  if (new Set(s1Pages).size !== s1Pages.length) {
    issues.push('S1 map PDF pages are not unique across sections');
  }
  const s6Pages = MAP_SECTIONS.map(section => MAP_SECTION_SOURCES[section].s6PdfPage);
  if (new Set(s6Pages).size !== s6Pages.length) {
    issues.push('S6.10 map PDF pages are not unique across sections');
  }
  issues.push(...findMapLatticeDataIssues(MAP_C_LATTICE_BOUNDS, MAP_C_LATTICE_ANCHOR_EDGE_IDS));
  return issues;
}
