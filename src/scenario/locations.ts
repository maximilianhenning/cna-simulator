import { deepFreeze } from '../engine/json.js';
import type { SourceReference } from './campaign.js';
import { VICTORY_LOCATIONS } from './campaign.js';
import { isValidHexId } from './map-grid.js';

export interface ImportantLocation {
  id: string;
  name: string;
  nameVariants: readonly string[];
  hexes: readonly string[];
  offMap: boolean;
  majorCity: boolean;
  port: boolean;
  assignedGarrison: boolean;
  victoryCondition: boolean;
  notes?: string;
  source: SourceReference;
}

const TABLE_SOURCE: SourceReference = { sourceId: 'S1', pdfPage: 73, reference: 'Summary of Important Locations' };

interface LocationRow {
  id: string;
  name: string;
  hexes?: readonly string[];
  offMap?: boolean;
  majorCity?: boolean;
  port?: boolean;
  assignedGarrison?: boolean;
  victoryCondition?: boolean;
  nameVariants?: readonly string[];
  notes?: string;
}

function location(row: LocationRow): ImportantLocation {
  const result: ImportantLocation = {
    id: row.id,
    name: row.name,
    nameVariants: row.nameVariants ?? [],
    hexes: row.hexes ?? [],
    offMap: row.offMap ?? false,
    majorCity: row.majorCity ?? false,
    port: row.port ?? false,
    assignedGarrison: row.assignedGarrison ?? false,
    victoryCondition: row.victoryCondition ?? false,
    source: TABLE_SOURCE,
  };
  if (row.notes !== undefined) {
    result.notes = row.notes;
  }
  return result;
}

export const IMPORTANT_LOCATIONS: readonly ImportantLocation[] = deepFreeze([
  location({ id: 'aboukir', name: 'Aboukir', hexes: ['E3815'], port: true }),
  location({ id: 'agedabia', name: 'Agedabia', hexes: ['A2629'], victoryCondition: true, nameVariants: ['Agadabia'], notes: 'S1 prints both spellings (SI-014); hex A2629 is consistent across printings' }),
  location({ id: 'alexandria', name: 'Alexandria', hexes: ['E3613', 'E3714'], majorCity: true, port: true, victoryCondition: true }),
  location({ id: 'bardia', name: 'Bardia', hexes: ['C4321'], majorCity: true, port: true, assignedGarrison: true, victoryCondition: true }),
  location({ id: 'benghazi', name: 'Benghazi', hexes: ['A4827'], majorCity: true, port: true, victoryCondition: true, notes: 'Case 60.31 prints B4827; SI-001 user ruling selects A4827 from this table' }),
  location({ id: 'benina', name: 'Benina', hexes: ['A4829'], assignedGarrison: true }),
  location({ id: 'bir-scheferzen', name: 'Bir Scheferzen', hexes: ['C3419'], assignedGarrison: true }),
  location({ id: 'bizerta', name: 'Bizerta', offMap: true, port: true }),
  location({ id: 'cairo', name: 'Cairo', hexes: ['E1730', 'E1829', 'E1830', 'E1930', 'E1931'], majorCity: true, victoryCondition: true }),
  location({ id: 'derna', name: 'Derna', hexes: ['B5925'], port: true, assignedGarrison: true, victoryCondition: true }),
  location({ id: 'el-agheila', name: 'el Agheila', hexes: ['A1816'], victoryCondition: true }),
  location({ id: 'el-grein', name: 'el Grein', hexes: ['C1715'], assignedGarrison: true }),
  location({ id: 'fort-maddalena', name: 'Fort Maddalena', hexes: ['C3019'], assignedGarrison: true, victoryCondition: true }),
  location({ id: 'giarabub', name: 'Giarabub', hexes: ['C1014'], assignedGarrison: true, victoryCondition: true }),
  location({ id: 'halfaya-pass', name: 'Halfaya Pass', hexes: ['C3922', 'C3821'], victoryCondition: true }),
  location({ id: 'helwan', name: 'Helwan', hexes: ['E1430'], majorCity: true }),
  location({ id: 'jalo', name: 'Jalo', hexes: ['B0513'], victoryCondition: true }),
  location({ id: 'marble-arch', name: 'Marble Arch', hexes: ['A2109'], victoryCondition: true }),
  location({ id: 'mechili', name: 'Mechili', hexes: ['B4921'], assignedGarrison: true }),
  location({ id: 'mersa-brega', name: 'Mersa Brega', hexes: ['A2021'], victoryCondition: true }),
  location({ id: 'mersa-matruh', name: 'Mersa Matruh', hexes: ['D3714'], port: true, assignedGarrison: true, victoryCondition: true }),
  location({ id: 'nofilia', name: 'Nofilia', hexes: ['A2703'], port: true }),
  location({ id: 'ras-el-ali', name: 'Ras el Ali', hexes: ['A2010'], port: true }),
  location({ id: 'rosetta', name: 'Rosetta', hexes: ['E4019'], port: true }),
  location({ id: 'sidi-barrani', name: 'Sidi Barrani', hexes: ['C4131'], victoryCondition: true }),
  location({ id: 'sidi-omar', name: 'Sidi Omar', hexes: ['C3618'], victoryCondition: true }),
  location({ id: 'siwa', name: 'Siwa', hexes: ['C0127'], victoryCondition: true }),
  location({ id: 'sollum', name: 'Sollum', hexes: ['C4021'], port: true, victoryCondition: true }),
  location({ id: 'soluch', name: 'Soluch', hexes: ['A4130'], assignedGarrison: true }),
  location({ id: 'tobruk', name: 'Tobruk', hexes: ['C4807'], majorCity: true, port: true, assignedGarrison: true, victoryCondition: true }),
  location({ id: 'zuetina', name: 'Zuetina', hexes: ['A2928'], port: true }),
]);

export function findImportantLocation(id: string): ImportantLocation | undefined {
  return IMPORTANT_LOCATIONS.find(location => location.id === id);
}

export function findLocationDataIssues(): string[] {
  const issues: string[] = [];
  const seenIds = new Set<string>();
  for (const location of IMPORTANT_LOCATIONS) {
    if (seenIds.has(location.id)) {
      issues.push(`duplicate location id ${location.id}`);
    }
    seenIds.add(location.id);
    if (location.offMap && location.hexes.length > 0) {
      issues.push(`${location.id} is off-map but lists hexes`);
    }
    if (!location.offMap && location.hexes.length === 0) {
      issues.push(`${location.id} is on-map but lists no hexes`);
    }
    for (const hex of location.hexes) {
      if (!isValidHexId(hex)) {
        issues.push(`${location.id} has invalid hex ID ${hex}`);
      }
    }
  }
  for (const victory of VICTORY_LOCATIONS) {
    const match = IMPORTANT_LOCATIONS.find(location => location.id === victory.id);
    if (!match) {
      issues.push(`campaign victory location ${victory.id} is missing from the Summary of Important Locations`);
      continue;
    }
    for (const hex of victory.hexes) {
      if (!match.hexes.includes(hex)) {
        issues.push(`campaign victory location ${victory.id} hex ${hex} is not listed for ${match.name} in the Summary table`);
      }
    }
  }
  return issues;
}
