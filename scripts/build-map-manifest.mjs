#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ALEXANDRIA_HEXES,
  CAIRO_HEXES,
  INITIAL_AIR_FACILITIES,
  INITIAL_CONSTRUCTION_STATE,
  INITIAL_DEPLOYMENT_GROUPS,
  INITIAL_SUPPLY_STOCKS,
  INITIAL_TRUCK_STOCKS,
  IMPORTANT_LOCATIONS,
  MAP_FEATURES_VERIFIED,
  MAP_SECTIONS,
  MAP_SECTION_SOURCES,
  MAP_TERRAIN_VERIFIED,
  SECTION_60_CAMPAIGN_MODIFIERS,
  UNLIMITED_COMMONWEALTH_SUPPLY,
  VICTORY_LOCATIONS,
  buildMapManifest,
} from '../dist/src/index.js';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    if (!argv[index].startsWith('--')) throw new Error(`unexpected argument ${argv[index]}`);
    const key = argv[index].slice(2);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) throw new Error(`--${key} requires a value`);
    args[key] = value;
    index += 1;
  }
  return args;
}

function createReferenceCollector() {
  const references = [];
  const add = (registry, id, hexIds) => {
    for (const hexId of hexIds) references.push({ registry, id, hexId });
  };
  for (const location of IMPORTANT_LOCATIONS) add('location', location.id, location.hexes);
  for (const facility of INITIAL_AIR_FACILITIES) add('facility', facility.id, facility.location.hexes);
  for (const group of INITIAL_DEPLOYMENT_GROUPS) add('deployment', group.id, group.location.hexes);
  for (const stock of INITIAL_SUPPLY_STOCKS) add('supply', `${stock.side}:${stock.id}`, stock.location.hexes);
  for (const stock of INITIAL_TRUCK_STOCKS) add('trucks', `${stock.side}:${stock.location.label}`, stock.location.hexes);
  for (const location of VICTORY_LOCATIONS) add('victory', location.id, location.hexes);
  for (const location of UNLIMITED_COMMONWEALTH_SUPPLY.locations) add('unlimited-supply', location.name, location.hexes);
  add('campaign', 'alexandria', ALEXANDRIA_HEXES);
  add('campaign', 'cairo', CAIRO_HEXES);
  add('campaign', 'railway-terminus', [SECTION_60_CAMPAIGN_MODIFIERS.railwayTerminus]);
  add('construction', 'railroad-terminus', [INITIAL_CONSTRUCTION_STATE.railroadTerminus]);
  return references;
}

function inSection(section, hexId) {
  return section === null || hexId.startsWith(section);
}

function uniqueCount(values) {
  return new Set(values).size;
}

function featureCoverage(section) {
  const locationRecords = MAP_FEATURES_VERIFIED.locationSymbols.filter(record => inSection(section, record.hexId));
  const facilityRecords = MAP_FEATURES_VERIFIED.facilitySymbols.filter(record => inSection(section, record.hexId));
  const surfaceRecords = MAP_FEATURES_VERIFIED.surfaces.filter(record => inSection(section, record.hexId));
  const hexsideRecords = MAP_FEATURES_VERIFIED.hexsides.filter(record => (
    inSection(section, record.fromHexId) || inSection(section, record.toHexId)
  ));
  const adjacencyRecords = MAP_FEATURES_VERIFIED.adjacency.filter(record => (
    inSection(section, record.fromHexId) || inSection(section, record.toHexId)
  ));
  const locationRegistryHexes = IMPORTANT_LOCATIONS.flatMap(location => location.hexes).filter(hexId => inSection(section, hexId));
  const facilityRegistryHexes = INITIAL_AIR_FACILITIES.flatMap(facility => facility.location.hexes).filter(hexId => inSection(section, hexId));
  const surfaceCounts = new Map();
  for (const record of surfaceRecords) surfaceCounts.set(record.hexId, (surfaceCounts.get(record.hexId) ?? 0) + 1);
  return {
    locationSymbols: {
      verifiedRecordCount: locationRecords.length,
      verifiedHexCount: uniqueCount(locationRecords.map(record => record.hexId)),
      verifiedRegistryHexCount: uniqueCount(locationRecords.filter(record => record.locationId !== null).map(record => record.hexId)),
      unregisteredVerifiedHexCount: uniqueCount(locationRecords.filter(record => record.locationId === null).map(record => record.hexId)),
      registryReferencedHexCount: uniqueCount(locationRegistryHexes),
      status: 'partial-transcription',
    },
    facilitySymbols: {
      verifiedRecordCount: facilityRecords.length,
      verifiedHexCount: uniqueCount(facilityRecords.map(record => record.hexId)),
      verifiedRegistryHexCount: uniqueCount(facilityRecords.filter(record => record.facilityId !== null).map(record => record.hexId)),
      unregisteredVerifiedHexCount: uniqueCount(facilityRecords.filter(record => record.facilityId === null).map(record => record.hexId)),
      registryReferencedHexCount: uniqueCount(facilityRegistryHexes),
      status: facilityRecords.length === 0 ? 'not-transcribed' : 'partial-transcription',
    },
    surfaces: {
      verifiedRecordCount: surfaceRecords.length,
      verifiedHexCount: uniqueCount(surfaceRecords.map(record => record.hexId)),
      connectivityVerifiedRecordCount: surfaceRecords.filter(record => record.connectedHexIds !== null).length,
      pendingConnectivityRecordCount: surfaceRecords.filter(record => record.connectedHexIds === null).length,
      multipleSurfaceHexCount: [...surfaceCounts.values()].filter(count => count > 1).length,
      totalRequiredHexCount: null,
      status: surfaceRecords.length === 0 ? 'not-transcribed' : 'partial-transcription',
    },
    hexsides: {
      verifiedRecordCount: hexsideRecords.length,
      totalRequiredEdgeCount: null,
      status: hexsideRecords.length === 0 ? 'not-transcribed' : 'partial-transcription',
    },
    adjacency: {
      verifiedRecordCount: adjacencyRecords.length,
      totalRequiredEdgeCount: null,
      status: adjacencyRecords.length === 0 ? 'not-transcribed' : 'partial-transcription',
    },
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const gridDir = path.resolve(args['grid-dir'] ?? path.join(repo, '.cache/cna-sources/grid'));
  const out = path.resolve(args.out ?? path.join(gridDir, 'manifest.json'));
  const references = createReferenceCollector();
  const sections = [];
  for (const section of MAP_SECTIONS) {
    const gridPath = path.join(gridDir, `${section}.json`);
    const grid = JSON.parse(await readFile(gridPath, 'utf8'));
    if (grid.section !== section) throw new Error(`${gridPath} contains section ${grid.section}`);
    const manifest = buildMapManifest(
      {
        section,
        columnRange: grid.columnRange,
        rowRange: grid.rowRange,
        source: MAP_SECTION_SOURCES[section].source,
      },
      MAP_TERRAIN_VERIFIED.filter(record => record.hexId.startsWith(section)),
      references.filter(reference => reference.hexId.startsWith(section)),
      MAP_FEATURES_VERIFIED,
    );
    sections.push({
      ...manifest,
      gridEvidence: {
        path: path.relative(repo, gridPath),
        scale: grid.scale,
        tokenCount: grid.tokenCount,
        ocrCellCount: grid.cellCount,
        ocrVerifiedCellCount: grid.ocrVerifiedCellCount,
        mismatchCount: grid.mismatchCount,
        largeTextCount: grid.largeTextCount,
      },
      registryReferences: Object.fromEntries(
        [...new Set(references.filter(reference => reference.hexId.startsWith(section)).map(reference => reference.registry))]
          .sort()
          .map(registry => [registry, new Set(
            references
              .filter(reference => reference.hexId.startsWith(section) && reference.registry === registry)
              .map(reference => reference.hexId),
          ).size]),
      ),
      featureCoverage: featureCoverage(section),
    });
    const summary = manifest.summary;
    console.log(
      `${section}: manifest=${summary.manifestHexCount} lattice=${summary.provisionalLatticeHexCount} ` +
      `outside=${summary.referencedOutsideLatticeCount} base=${summary.baseTerrain.recorded} ` +
      `visual=${summary.baseTerrain.visual} classifier=${summary.baseTerrain.classifierAutoAccept} ` +
      `missing=${summary.baseTerrain.missing}`,
    );
    if (manifest.referencedOutsideLattice.length > 0) {
      console.log(`  outside provisional lattice: ${manifest.referencedOutsideLattice.join(', ')}`);
    }
  }
  const report = {
    schema: 'cna-map-manifest-v2',
    inventoryStatus: 'provisional-ocr-lattice',
    coverageSemantics: 'Null feature totals mean required absence has not been visually established; unrecorded features are not inferred to be absent.',
    sections,
    featureCoverage: featureCoverage(null),
    totals: sections.reduce((total, section) => ({
      manifestHexCount: total.manifestHexCount + section.summary.manifestHexCount,
      provisionalLatticeHexCount: total.provisionalLatticeHexCount + section.summary.provisionalLatticeHexCount,
      referencedOutsideLatticeCount: total.referencedOutsideLatticeCount + section.summary.referencedOutsideLatticeCount,
      baseRecorded: total.baseRecorded + section.summary.baseTerrain.recorded,
      baseVisual: total.baseVisual + section.summary.baseTerrain.visual,
      baseClassifierAutoAccept: total.baseClassifierAutoAccept + section.summary.baseTerrain.classifierAutoAccept,
      baseMissing: total.baseMissing + section.summary.baseTerrain.missing,
    }), {
      manifestHexCount: 0,
      provisionalLatticeHexCount: 0,
      referencedOutsideLatticeCount: 0,
      baseRecorded: 0,
      baseVisual: 0,
      baseClassifierAutoAccept: 0,
      baseMissing: 0,
    }),
  };
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`totals: ${JSON.stringify(report.totals)}`);
  console.log(`features: ${JSON.stringify(report.featureCoverage)}`);
  console.log(`wrote ${out}`);
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
