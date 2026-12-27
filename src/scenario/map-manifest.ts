import type { SourceReference } from './campaign.js';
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

export interface MapManifestHex {
  readonly hexId: string;
  readonly inventory: 'provisional-lattice' | 'referenced-outside-lattice';
  readonly references: readonly MapManifestReference[];
  readonly baseTerrain: {
    readonly status: MapBaseTerrainStatus;
    readonly value: string | null;
  };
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
  readonly schemaVersion: 1;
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

export function buildMapManifest(
  bounds: Readonly<MapLatticeBounds>,
  terrainRecords: readonly HexTerrainRecord[],
  references: readonly MapHexReference[],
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

  const allHexIds = [...new Set([...latticeHexIds, ...referencesByHex.keys(), ...terrainByHex.keys()])].sort();
  const referencedOutsideLattice = allHexIds.filter(hexId => !lattice.has(hexId) && referencesByHex.has(hexId));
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
    };
  });

  const visual = hexes.filter(hex => hex.baseTerrain.status === 'visual-contact-sheet' || hex.baseTerrain.status === 'visual-tile').length;
  const classifierAutoAccept = hexes.filter(hex => hex.baseTerrain.status === 'classifier-auto-accept').length;
  const recorded = hexes.filter(hex => hex.baseTerrain.status !== 'missing').length;
  return {
    schemaVersion: 1,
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
