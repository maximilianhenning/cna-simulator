import { deepFreeze } from '../engine/json.js';
import type { SourceReference } from './campaign.js';

export type TerrainCost = number | 'CPA' | 'P' | 'same-as-terrain' | 'road-or-rail-only' | 'see-fortifications' | null;
export type CombatAdjustment = { direction: 'left' | 'right'; columns: number } | 'P' | 'see-fortifications' | 'same-as-terrain' | null;
export type StackingLimit = number | 'same-as-terrain' | null;

export interface TerrainRow {
  id: string;
  name: string;
  category: 'hex' | 'surface' | 'hexside' | 'fortification' | 'minefield';
  costRole: 'base' | 'additional' | 'special';
  nonMotorizedCp: TerrainCost;
  motorizedCp: TerrainCost;
  breakdown: TerrainCost;
  barrage: CombatAdjustment;
  antiArmor: CombatAdjustment;
  closeAssault: CombatAdjustment;
  stackingLimit: StackingLimit;
  printedFootnoteIds: readonly number[];
  canonicalFootnoteIds: readonly number[];
  source: SourceReference;
  additionalSources: readonly SourceReference[];
}

export interface TerrainRowOptions {
  category?: TerrainRow['category'];
  costRole?: TerrainRow['costRole'];
  breakdown?: TerrainCost;
  barrage?: CombatAdjustment;
  antiArmor?: CombatAdjustment;
  closeAssault?: CombatAdjustment;
  stackingLimit?: StackingLimit;
  printedFootnoteIds?: readonly number[];
  canonicalFootnoteIds?: readonly number[];
  additionalSources?: readonly SourceReference[];
}

const SOURCE: SourceReference = { sourceId: 'S1', pdfPage: 70, reference: '8.37 Terrain Effects Chart' };
const ADDENDUM: SourceReference = { sourceId: 'S4', pdfPage: 1, reference: '8.37 corrections' };
const LEFT = (columns: number): CombatAdjustment => ({ direction: 'left', columns });
const RIGHT = (columns: number): CombatAdjustment => ({ direction: 'right', columns });

function terrain(
  id: string,
  name: string,
  nonMotorizedCp: TerrainCost,
  motorizedCp: TerrainCost,
  options: TerrainRowOptions = {},
): TerrainRow {
  return {
    id,
    name,
    category: options.category ?? 'hex',
    costRole: options.costRole ?? 'base',
    nonMotorizedCp,
    motorizedCp,
    breakdown: options.breakdown ?? null,
    barrage: options.barrage ?? null,
    antiArmor: options.antiArmor ?? null,
    closeAssault: options.closeAssault ?? null,
    stackingLimit: options.stackingLimit ?? null,
    printedFootnoteIds: options.printedFootnoteIds ?? [],
    canonicalFootnoteIds: options.canonicalFootnoteIds ?? options.printedFootnoteIds ?? [],
    source: SOURCE,
    additionalSources: options.additionalSources ?? [],
  };
}

export const TERRAIN_PROJECT_RULINGS = {
  'SI-012': {
    communityConsensus: 'none-found-thread-inaccessible',
    resolution: 'Project decision: use the specific Case 26.24 minefield rates: engineers pay 0 additional CP for friendly mines and 4 additional CP for enemy mines, regardless of motorization. Other units use the chart rates. This is not official errata.',
    sources: [SOURCE, { sourceId: 'S1', pdfPage: 38, reference: '26.24' }],
    alternatives: [
      { source: { sourceId: 'S1', pdfPage: 96, reference: '6.3' }, enemyNonMotorizedEngineerCp: 2, enemyMotorizedEngineerCp: 4 },
      { source: { sourceId: 'S1', pdfPage: 36, reference: '23.21' }, enemyNonMotorizedEngineerCp: 3, enemyMotorizedEngineerCp: 6 },
    ],
  },
} as const;

export const TERRAIN_ADDENDA = {
  trackCost: 'halve-terrain-and-breakdown-except-down-escarpment',
  majorCityFortificationFootnote: 4,
  source: ADDENDUM,
} as const;

export const MAJOR_CITY_FORTIFICATION_LEVELS = {
  Alexandria: 3,
  Cairo: 3,
  otherMajorCities: 2,
  source: SOURCE,
  addendumSource: ADDENDUM,
} as const;

export const TERRAIN_NOTES: readonly { id: number; key: string; source: SourceReference }[] = deepFreeze([
  { id: 1, key: 'garrison-and-aa-stacking-exceptions', source: SOURCE },
  { id: 2, key: 'salt-marsh-entry-and-combat-restrictions', source: SOURCE },
  { id: 3, key: 'desert-prohibited-light-vehicles', source: SOURCE },
  { id: 4, key: 'major-city-fortification-levels', source: SOURCE },
  { id: 5, key: 'commonwealth-rail-movement', source: SOURCE },
  { id: 6, key: 'road-negates-hexsides', source: SOURCE },
  { id: 7, key: 'road-track-stacking-current-units', source: SOURCE },
  { id: 8, key: 'track-halves-terrain-and-breakdown-except-down-escarpment', source: SOURCE },
  { id: 9, key: 'down-escarpment-track-only', source: SOURCE },
  { id: 10, key: 'wadi-rainstorm-road-rail-only-plus-2', source: SOURCE },
  { id: 11, key: 'major-river-road-rail-only-motorized-free', source: SOURCE },
  { id: 12, key: 'fortification-armor-major-city-only', source: SOURCE },
  { id: 13, key: 'minefield-engineer-and-assault-shifts', source: SOURCE },
]);

export const TERRAIN_ROWS: readonly TerrainRow[] = deepFreeze([
  terrain('clear', 'Clear', 2, 2, { breakdown: 4, stackingLimit: 6 }),
  terrain('gravel', 'Gravel', 2, 2, { breakdown: 6, stackingLimit: 6 }),
  terrain('salt-marsh', 'Salt Marsh', 3, 2, { breakdown: 6, closeAssault: RIGHT(1), stackingLimit: 6, printedFootnoteIds: [2] }),
  terrain('heavy-vegetation', 'Heavy Vegetation', 3, 3, { breakdown: 3, antiArmor: LEFT(1), closeAssault: LEFT(1), stackingLimit: 6 }),
  terrain('rough', 'Rough', 3, 4, { breakdown: 8, barrage: LEFT(1), antiArmor: LEFT(1), closeAssault: LEFT(2), stackingLimit: 6 }),
  terrain('mountain', 'Mountain', 4, 6, { breakdown: 12, barrage: LEFT(2), antiArmor: LEFT(2), closeAssault: LEFT(3), stackingLimit: 3 }),
  terrain('delta', 'Delta', 2, 4, { breakdown: 2, stackingLimit: 6 }),
  terrain('desert', 'Desert', 3, 4, { breakdown: 24, stackingLimit: 6, printedFootnoteIds: [3] }),
  terrain('major-city', 'Major City', 1, 0.5, { breakdown: 0.5, barrage: 'see-fortifications', stackingLimit: 8, canonicalFootnoteIds: [4], additionalSources: [ADDENDUM] }),
  terrain('swamp', 'Swamp', 'road-or-rail-only', 'road-or-rail-only', { category: 'surface', costRole: 'special', stackingLimit: 6, printedFootnoteIds: [4], canonicalFootnoteIds: [], additionalSources: [ADDENDUM] }),
  terrain('village-bir-oasis', 'Village/Bir/Oasis', 'same-as-terrain', 'same-as-terrain', { category: 'surface', costRole: 'special', breakdown: 'same-as-terrain', barrage: 'same-as-terrain', antiArmor: 'same-as-terrain', closeAssault: 'same-as-terrain', stackingLimit: 'same-as-terrain' }),
  terrain('railroad', 'Railroad', 'same-as-terrain', 'same-as-terrain', { category: 'surface', costRole: 'special', breakdown: 'same-as-terrain', barrage: 'same-as-terrain', antiArmor: 'same-as-terrain', closeAssault: 'same-as-terrain', stackingLimit: 'same-as-terrain', printedFootnoteIds: [5] }),
  terrain('road', 'Road', 1, 0.5, { category: 'surface', breakdown: 0.5, stackingLimit: 5, printedFootnoteIds: [6, 7] }),
  terrain('track', 'Track', 1, 1, { category: 'surface', stackingLimit: 5, printedFootnoteIds: [7, 8], additionalSources: [ADDENDUM] }),
  terrain('ridge', 'Ridge', 2, 4, { category: 'hexside', costRole: 'additional', breakdown: 2, antiArmor: LEFT(2), closeAssault: LEFT(2) }),
  terrain('up-slope', 'Up Slope', 2, 4, { category: 'hexside', costRole: 'additional', breakdown: 2, antiArmor: LEFT(1), closeAssault: LEFT(2) }),
  terrain('down-slope', 'Down Slope', 1, 2, { category: 'hexside', costRole: 'additional', breakdown: 2, antiArmor: LEFT(1), closeAssault: RIGHT(1) }),
  terrain('up-escarpment', 'Up Escarpment', 6, 'P', { category: 'hexside', costRole: 'additional', antiArmor: 'P', closeAssault: LEFT(3) }),
  terrain('down-escarpment', 'Down Escarpment', 4, 8, { category: 'hexside', costRole: 'additional', breakdown: 6, antiArmor: LEFT(2), closeAssault: RIGHT(1), printedFootnoteIds: [9] }),
  terrain('wadi', 'Wadi', 1, 4, { category: 'hexside', costRole: 'additional', breakdown: 8, closeAssault: LEFT(1), printedFootnoteIds: [10] }),
  terrain('major-river', 'Major River', 8, 'P', { category: 'hexside', costRole: 'additional', closeAssault: LEFT(6), printedFootnoteIds: [11] }),
  terrain('minor-river', 'Minor River', 3, 6, { category: 'hexside', costRole: 'additional', breakdown: 1, closeAssault: LEFT(2) }),
  terrain('fortification-level-one', 'Level One', 'same-as-terrain', 'same-as-terrain', { category: 'fortification', costRole: 'special', barrage: LEFT(1), antiArmor: LEFT(1), closeAssault: LEFT(2), printedFootnoteIds: [12] }),
  terrain('fortification-level-two', 'Level Two', 'same-as-terrain', 'same-as-terrain', { category: 'fortification', costRole: 'special', barrage: LEFT(2), antiArmor: LEFT(2), closeAssault: LEFT(3), printedFootnoteIds: [12] }),
  terrain('fortification-level-three', 'Level Three', 'same-as-terrain', 'same-as-terrain', { category: 'fortification', costRole: 'special', barrage: LEFT(2), antiArmor: LEFT(2), closeAssault: LEFT(4), printedFootnoteIds: [12] }),
  terrain('friendly-minefield', 'Friendly Minefield', 1, 4, { category: 'minefield', costRole: 'additional', breakdown: 0, antiArmor: LEFT(1), closeAssault: LEFT(1), printedFootnoteIds: [13], additionalSources: [{ sourceId: 'S1', pdfPage: 38, reference: '26.24' }] }),
  terrain('enemy-minefield', 'Enemy Minefield', 4, 'CPA', { category: 'minefield', costRole: 'additional', breakdown: 2, printedFootnoteIds: [13], additionalSources: [{ sourceId: 'S1', pdfPage: 38, reference: '26.24' }, { sourceId: 'S1', pdfPage: 36, reference: '23.21' }, { sourceId: 'S1', pdfPage: 96, reference: '6.3' }] }),
]);

export function getTerrainRow(id: string): TerrainRow {
  const row = TERRAIN_ROWS.find(candidate => candidate.id === id);
  if (!row) {
    throw new TypeError(`unknown terrain row ${id}`);
  }
  return row;
}

export function applyTrackCost(baseCp: number, movingDownEscarpment: boolean): number {
  if (!Number.isFinite(baseCp) || baseCp < 0) {
    throw new RangeError(`base CP must be non-negative and finite; received ${baseCp}`);
  }
  if (typeof movingDownEscarpment !== 'boolean') {
    throw new TypeError('movingDownEscarpment must be boolean');
  }
  return movingDownEscarpment ? baseCp : baseCp / 2;
}

export function minefieldEntryAdditionalCp(
  minefield: 'friendly' | 'enemy',
  motorized: boolean,
  hasEngineer: boolean,
  cpa: number,
): number {
  if (minefield !== 'friendly' && minefield !== 'enemy') {
    throw new RangeError(`invalid minefield ${minefield}`);
  }
  if (typeof motorized !== 'boolean' || typeof hasEngineer !== 'boolean') {
    throw new TypeError('motorized and hasEngineer must be boolean');
  }
  if (!Number.isFinite(cpa) || cpa < 0) {
    throw new RangeError(`CPA must be non-negative and finite; received ${cpa}`);
  }
  if (hasEngineer) {
    return minefield === 'friendly' ? 0 : 4;
  }
  if (minefield === 'friendly') {
    return motorized ? 4 : 1;
  }
  return motorized ? cpa : 4;
}

export function validateTerrainData(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const row of TERRAIN_ROWS) {
    if (ids.has(row.id)) {
      issues.push(`duplicate terrain row ${row.id}`);
    }
    ids.add(row.id);
    for (const footnote of [...row.printedFootnoteIds, ...row.canonicalFootnoteIds]) {
      if (!Number.isSafeInteger(footnote) || footnote < 1 || footnote > 13) {
        issues.push(`${row.id}: invalid footnote ${footnote}`);
      }
    }
  }
  if (TERRAIN_ROWS.length !== 27) {
    issues.push(`expected 27 terrain rows, found ${TERRAIN_ROWS.length}`);
  }
  if (TERRAIN_NOTES.length !== 13) {
    issues.push(`expected 13 terrain notes, found ${TERRAIN_NOTES.length}`);
  }
  if (getTerrainRow('major-city').canonicalFootnoteIds.join(',') !== '4') {
    issues.push('major-city missing canonical footnote 4');
  }
  if (getTerrainRow('swamp').canonicalFootnoteIds.length !== 0) {
    issues.push('swamp retains reassigned footnote 4');
  }
  return issues;
}
