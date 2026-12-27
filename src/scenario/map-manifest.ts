import type { SourceReference } from './campaign.js';
import { canonicalHexEdgeId } from './map-features.js';
import type {
  MapFacilitySymbolRecord,
  MapFeatureSet,
  MapLocationSymbolRecord,
  MapSurfaceRecord,
  MapSurfaceType,
} from './map-features.js';
import { formatHexId, isValidHexId } from './map-grid.js';
import type { HexTerrainRecord } from './map-terrain.js';
import type { MapSection } from './weather.js';

export interface MapLatticeBounds {
  readonly section: MapSection;
  readonly columnRange: readonly [number, number];
  readonly rowRange: readonly [number, number];
  readonly source: SourceReference;
}

export interface MapHexReference {
  readonly hexId: string;
  readonly registry: string;
  readonly id: string;
}

export interface MapManifestReference {
  readonly registry: string;
  readonly id: string;
}

export type MapBaseTerrainStatus = HexTerrainRecord['verification'] | 'missing';

export interface MapManifestSurface {
  readonly surface: MapSurfaceType;
  readonly connectedHexIds: readonly string[] | null;
  readonly connectivity: 'verified' | 'pending';
}

export interface MapManifestFeatures {
  readonly locationSymbols: readonly string[];
  readonly facilitySymbols: readonly string[];
  readonly surfaces: readonly MapManifestSurface[];
  readonly hexsideEdgeIds: readonly string[];
  readonly adjacentHexIds: readonly string[];
}

export interface MapManifestHex {
  readonly hexId: string;
  readonly inventory: 'provisional-lattice' | 'referenced-outside-lattice';
  readonly references: readonly MapManifestReference[];
  readonly baseTerrain: {
    readonly status: MapBaseTerrainStatus;
    readonly value: string | null;
  };
  readonly features: MapManifestFeatures;
}

export interface MapManifestSummary {
  readonly manifestHexCount: number;
  readonly provisionalLatticeHexCount: number;
  readonly referencedHexCount: number;
  readonly referencedOutsideLatticeCount: number;
  readonly baseTerrain: {
    readonly recorded: number;
    readonly visual: number;
    readonly classifierAutoAccept: number;
    readonly missing: number;
  };
}

export interface MapManifest {
  readonly schemaVersion: 2;
  readonly section: MapSection;
  readonly inventoryStatus: 'provisional-ocr-lattice';
  readonly source: SourceReference;
  readonly lattice: {
    readonly columnRange: readonly [number, number];
    readonly rowRange: readonly [number, number];
  };
  readonly summary: MapManifestSummary;
  readonly referencedOutsideLattice: readonly string[];
  readonly hexes: readonly MapManifestHex[];
}

const EMPTY_FEATURES: MapFeatureSet = {
  locationSymbols: [],
  facilitySymbols: [],
  surfaces: [],
  hexsides: [],
  adjacency: [],
};

function assertCoordinateRange(range: readonly [number, number], label: string): void {
  const [first, last] = range;
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first < 1 || last > 99 || first > last) {
    throw new RangeError(`invalid ${label} range ${first}-${last}`);
  }
}

export function enumerateLatticeHexIds(bounds: Readonly<MapLatticeBounds>): readonly string[] {
  assertCoordinateRange(bounds.columnRange, 'column');
  assertCoordinateRange(bounds.rowRange, 'row');
  const hexIds: string[] = [];
  for (let column = bounds.columnRange[0]; column <= bounds.columnRange[1]; column += 1) {
    for (let row = bounds.rowRange[0]; row <= bounds.rowRange[1]; row += 1) {
      hexIds.push(formatHexId({ mapSection: bounds.section, northSouth: column, eastWest: row }));
    }
  }
  return hexIds;
}

function compareReferences(a: Readonly<MapManifestReference>, b: Readonly<MapManifestReference>): number {
  return a.registry.localeCompare(b.registry) || a.id.localeCompare(b.id);
}

function addToMap<T>(map: Map<string, T[]>, key: string, value: T): void {
  const values = map.get(key) ?? [];
  values.push(value);
  map.set(key, values);
}

function addToSetMap(map: Map<string, Set<string>>, key: string, value: string): void {
  const values = map.get(key) ?? new Set<string>();
  values.add(value);
  map.set(key, values);
}

function assertFeatureHex(hexId: string): void {
  if (!isValidHexId(hexId)) throw new TypeError(`invalid feature hex ID ${hexId}`);
}

function locationSymbolId(record: Readonly<MapLocationSymbolRecord>): string {
  return `${record.locationId ?? 'unregistered'}:${record.symbol}`;
}

function facilitySymbolId(record: Readonly<MapFacilitySymbolRecord>): string {
  return `${record.facilityId ?? 'unregistered'}:${record.symbol}`;
}

export function buildMapManifest(
  bounds: Readonly<MapLatticeBounds>,
  terrainRecords: readonly HexTerrainRecord[],
  references: readonly MapHexReference[],
  features: MapFeatureSet = EMPTY_FEATURES,
): MapManifest {
  const latticeHexIds = enumerateLatticeHexIds(bounds);
  const lattice = new Set(latticeHexIds);
  const terrainByHex = new Map<string, HexTerrainRecord>();
  for (const record of terrainRecords) {
    if (!isValidHexId(record.hexId) || record.hexId[0] !== bounds.section) {
      throw new TypeError(`terrain record ${record.hexId} does not belong to section ${bounds.section}`);
    }
    if (terrainByHex.has(record.hexId)) {
      throw new TypeError(`duplicate terrain record ${record.hexId}`);
    }
    terrainByHex.set(record.hexId, record);
  }

  const referencesByHex = new Map<string, Map<string, MapManifestReference>>();
  for (const reference of references) {
    if (!isValidHexId(reference.hexId) || reference.hexId[0] !== bounds.section) {
      throw new TypeError(`reference ${reference.registry}:${reference.id} has invalid section hex ${reference.hexId}`);
    }
    if (reference.registry.length === 0 || reference.id.length === 0) {
      throw new TypeError(`reference for ${reference.hexId} requires non-empty registry and id`);
    }
    const hexReferences = referencesByHex.get(reference.hexId) ?? new Map<string, MapManifestReference>();
    const key = `${reference.registry}\0${reference.id}`;
    hexReferences.set(key, { registry: reference.registry, id: reference.id });
    referencesByHex.set(reference.hexId, hexReferences);
  }

  const featureHexIds = new Set<string>();
  const locationSymbolsByHex = new Map<string, MapLocationSymbolRecord[]>();
  const facilitySymbolsByHex = new Map<string, MapFacilitySymbolRecord[]>();
  const surfacesByHex = new Map<string, MapSurfaceRecord[]>();
  const hexsideEdgesByHex = new Map<string, Set<string>>();
  const adjacencyByHex = new Map<string, Set<string>>();

  for (const record of features.locationSymbols) {
    assertFeatureHex(record.hexId);
    if (record.hexId[0] !== bounds.section) continue;
    featureHexIds.add(record.hexId);
    addToMap(locationSymbolsByHex, record.hexId, record);
  }
  for (const record of features.facilitySymbols) {
    assertFeatureHex(record.hexId);
    if (record.hexId[0] !== bounds.section) continue;
    featureHexIds.add(record.hexId);
    addToMap(facilitySymbolsByHex, record.hexId, record);
  }
  for (const record of features.surfaces) {
    assertFeatureHex(record.hexId);
    if (record.connectedHexIds !== null) record.connectedHexIds.forEach(assertFeatureHex);
    if (record.hexId[0] !== bounds.section) continue;
    featureHexIds.add(record.hexId);
    for (const connectedHexId of record.connectedHexIds ?? []) {
      if (connectedHexId[0] === bounds.section) featureHexIds.add(connectedHexId);
    }
    addToMap(surfacesByHex, record.hexId, record);
  }
  for (const record of features.hexsides) {
    assertFeatureHex(record.fromHexId);
    assertFeatureHex(record.toHexId);
    const fromHere = record.fromHexId[0] === bounds.section;
    const toHere = record.toHexId[0] === bounds.section;
    if (!fromHere && !toHere) continue;
    const edgeId = canonicalHexEdgeId(record.fromHexId, record.toHexId);
    if (fromHere) {
      featureHexIds.add(record.fromHexId);
      addToSetMap(hexsideEdgesByHex, record.fromHexId, edgeId);
    }
    if (toHere) {
      featureHexIds.add(record.toHexId);
      addToSetMap(hexsideEdgesByHex, record.toHexId, edgeId);
    }
  }
  for (const record of features.adjacency) {
    assertFeatureHex(record.fromHexId);
    assertFeatureHex(record.toHexId);
    const fromHere = record.fromHexId[0] === bounds.section;
    const toHere = record.toHexId[0] === bounds.section;
    if (!fromHere && !toHere) continue;
    if (fromHere) {
      featureHexIds.add(record.fromHexId);
      addToSetMap(adjacencyByHex, record.fromHexId, record.toHexId);
    }
    if (toHere) {
      featureHexIds.add(record.toHexId);
      addToSetMap(adjacencyByHex, record.toHexId, record.fromHexId);
    }
  }

  const allHexIds = [...new Set([
    ...latticeHexIds,
    ...referencesByHex.keys(),
    ...terrainByHex.keys(),
    ...featureHexIds,
  ])].sort();
  const referencedOutsideLattice = allHexIds.filter(hexId => !lattice.has(hexId));
  const hexes = allHexIds.map((hexId): MapManifestHex => {
    const terrain = terrainByHex.get(hexId);
    return {
      hexId,
      inventory: lattice.has(hexId) ? 'provisional-lattice' : 'referenced-outside-lattice',
      references: [...(referencesByHex.get(hexId)?.values() ?? [])].sort(compareReferences),
      baseTerrain: {
        status: terrain?.verification ?? 'missing',
        value: terrain?.base ?? null,
      },
      features: {
        locationSymbols: (locationSymbolsByHex.get(hexId) ?? []).map(locationSymbolId).sort(),
        facilitySymbols: (facilitySymbolsByHex.get(hexId) ?? []).map(facilitySymbolId).sort(),
        surfaces: (surfacesByHex.get(hexId) ?? []).map((record): MapManifestSurface => ({
          surface: record.surface,
          connectedHexIds: record.connectedHexIds,
          connectivity: record.connectedHexIds === null ? 'pending' : 'verified',
        })).sort((a, b) => a.surface.localeCompare(b.surface)),
        hexsideEdgeIds: [...(hexsideEdgesByHex.get(hexId) ?? [])].sort(),
        adjacentHexIds: [...(adjacencyByHex.get(hexId) ?? [])].sort(),
      },
    };
  });

  const visual = hexes.filter(hex => hex.baseTerrain.status === 'visual-contact-sheet' || hex.baseTerrain.status === 'visual-tile').length;
  const classifierAutoAccept = hexes.filter(hex => hex.baseTerrain.status === 'classifier-auto-accept').length;
  const recorded = hexes.filter(hex => hex.baseTerrain.status !== 'missing').length;
  return {
    schemaVersion: 2,
    section: bounds.section,
    inventoryStatus: 'provisional-ocr-lattice',
    source: bounds.source,
    lattice: { columnRange: bounds.columnRange, rowRange: bounds.rowRange },
    summary: {
      manifestHexCount: hexes.length,
      provisionalLatticeHexCount: latticeHexIds.length,
      referencedHexCount: referencesByHex.size,
      referencedOutsideLatticeCount: referencedOutsideLattice.length,
      baseTerrain: {
        recorded,
        visual,
        classifierAutoAccept,
        missing: hexes.length - recorded,
      },
    },
    referencedOutsideLattice,
    hexes,
  };
}
