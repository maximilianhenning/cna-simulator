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
    schema: 'cna-map-manifest-v1',
    inventoryStatus: 'provisional-ocr-lattice',
    sections,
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
  console.log(`wrote ${out}`);
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
