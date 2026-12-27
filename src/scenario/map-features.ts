import { deepFreeze } from '../engine/json.js';
import type { SourceReference } from './campaign.js';
import { INITIAL_AIR_FACILITIES } from './initial-facilities.js';
import { IMPORTANT_LOCATIONS } from './locations.js';
import { isValidHexId, MAP_SECTION_SOURCES } from './map-grid.js';
import { getTerrainRow } from './terrain.js';

export type MapFeatureVerification = 'visual-tile';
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

function metadata(notes?: string): MapFeatureMetadata {
  return {
    verification: 'visual-tile',
    verifiedAt: '2026-12-27',
    source: MAP_C_SOURCE,
    ...(notes === undefined ? {} : { notes }),
  };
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
  locationSymbol('C0127', 'siwa', 'oasis', 'Blue palm/pool symbol inside printed 0127; neighboring lettering is not treated as target-hex terrain.'),
  locationSymbol('C3019', 'fort-maddalena', 'village-bir', 'Single solid blue dot inside printed 3019, matching the printed Village/Bir key symbol.'),
  locationSymbol('C3618', 'sidi-omar', 'village-bir', 'Single solid blue dot inside C3618; the separate upper dot belongs to neighboring C3617 and is not recorded here.'),
  locationSymbol('C4218', null, 'village-bir', 'Single solid blue dot inside C4218; no Summary of Important Locations linkage is asserted.'),
]);

export const MAP_FACILITY_SYMBOLS_VERIFIED: readonly MapFacilitySymbolRecord[] = deepFreeze([]);

export const MAP_SURFACES_VERIFIED: readonly MapSurfaceRecord[] = deepFreeze([
  surface('C3019', 'track', null, 'Single thick dashed gray line through printed 3019; endpoints are not yet transcribed.'),
  surface('C3419', 'track', null, 'Single thick dashed segment inside C3419; endpoints and the separate edge railroad remain unresolved.'),
  surface('C1715', 'track', null, 'Single thick dashed gray line across lower C1715; endpoints are not yet transcribed.'),
  surface('C4218', 'railroad', ['C4217', 'C4219'], 'Blue cross-tied line through C4218 toward C4217 and C4219.'),
  surface('C4218', 'track', null, 'Separate single thick dashed line through C4218; endpoints are not yet transcribed.'),
  surface('C1014', 'track', null, 'Single thick dashed gray track through C1014; endpoints are not yet transcribed.'),
  surface('C4108', 'unfinished-road', null, 'Double-dashed line through C4108; endpoints are not yet transcribed.'),
  surface('C4108', 'track', null, 'Separate single thick dashed line through C4108; endpoints are not yet transcribed.'),
]);

export const MAP_HEXSIDES_VERIFIED: readonly MapHexsideRecord[] = deepFreeze([]);
export const MAP_ADJACENCY_VERIFIED: readonly MapAdjacencyRecord[] = deepFreeze([]);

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
  if (record.verification !== 'visual-tile') issues.push(`${label}: unsupported verification ${record.verification}`);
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
      else {
        if (!facility.location.hexes.includes(record.hexId)) issues.push(`${label}: hex is not assigned to ${record.facilityId}`);
        const expectedSymbol = facility.type === 'airfield' || facility.type === 'landing-strip' ? 'airfield' : facility.type;
        if (record.symbol !== expectedSymbol) issues.push(`${label}: symbol does not match ${facility.type}`);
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
  return [
    ...findMapLocationSymbolDataIssues(features.locationSymbols),
    ...findMapFacilitySymbolDataIssues(features.facilitySymbols),
    ...findMapSurfaceDataIssues(features.surfaces),
    ...findMapHexsideDataIssues(features.hexsides),
    ...findMapAdjacencyDataIssues(features.adjacency),
  ];
}
