import { deepFreeze } from '../engine/json.js';
import type { SourceReference } from './campaign.js';

export type TerrainKeyCategory = 'hex' | 'surface' | 'hexside' | 'facility' | 'location' | 'other';

export interface TerrainKeyEntry {
  id: string;
  name: string;
  category: TerrainKeyCategory;
  symbol: string;
  tecTerrainId?: string;
  notes?: string;
  source: SourceReference;
}

const KEY_SOURCE: SourceReference = { sourceId: 'S6.10', pdfPage: 1, reference: 'Map A TERRAIN KEY (duplicate printing: S1 PDF 188)' };

interface KeyRow {
  id: string;
  name: string;
  category: TerrainKeyCategory;
  symbol: string;
  tecTerrainId?: string;
  notes?: string;
}

function key(row: KeyRow): TerrainKeyEntry {
  const entry: TerrainKeyEntry = {
    id: row.id,
    name: row.name,
    category: row.category,
    symbol: row.symbol,
    source: KEY_SOURCE,
  };
  if (row.tecTerrainId !== undefined) entry.tecTerrainId = row.tecTerrainId;
  if (row.notes !== undefined) entry.notes = row.notes;
  return entry;
}

export const TERRAIN_KEY: readonly TerrainKeyEntry[] = deepFreeze([
  key({ id: 'clear', name: 'Clear', category: 'hex', symbol: 'plain cream/white hex, thin dark outline, no fill', tecTerrainId: 'clear' }),
  key({ id: 'salt-marsh', name: 'Salt Marsh', category: 'hex', symbol: 'pale cream hex with branching yellow channel/river lines', tecTerrainId: 'salt-marsh' }),
  key({ id: 'desert', name: 'Desert', category: 'hex', symbol: 'golden yellow hex with darker orange-yellow irregular patches', tecTerrainId: 'desert', notes: 'soft-sand terrain; distinct from the cream Clear hexes that cover most of the map' }),
  key({ id: 'rock-gravel', name: 'Rock/Gravel', category: 'hex', symbol: 'cream hex stippled with small yellow/orange outlined pebble circles', tecTerrainId: 'gravel', notes: 'key prints "Rock/Gravel"; TEC row is "Gravel"' }),
  key({ id: 'rough', name: 'Rough', category: 'hex', symbol: 'brown/olive hex with lighter cream-colored patches', tecTerrainId: 'rough' }),
  key({ id: 'mountain', name: 'Mountain', category: 'hex', symbol: 'brown/olive hex with a lighter gray-tan mountain silhouette', tecTerrainId: 'mountain' }),
  key({ id: 'heavy-vegetation', name: 'Heavy Vegetation', category: 'hex', symbol: 'cream hex with a bright yellow-green irregular blob', tecTerrainId: 'heavy-vegetation' }),
  key({ id: 'delta', name: 'Delta', category: 'hex', symbol: 'olive/light green hex with a pale green area and cream corner', tecTerrainId: 'delta' }),
  key({ id: 'swamp', name: 'Swamp', category: 'hex', symbol: 'cream hex with thin vertical green reed/grass strokes', tecTerrainId: 'swamp' }),
  key({ id: 'sea', name: 'Sea', category: 'hex', symbol: 'solid light blue hex, no other marking', notes: 'not a TEC row; sea hexes are impassable to land units' }),
  key({ id: 'coast', name: 'Coast', category: 'hex', symbol: 'hex split by a wavy vertical line: water side light blue, land side cream', notes: 'in the 90-degree-clockwise map view the water side is image-right (north)' }),
  key({ id: 'port', name: 'Port', category: 'location', symbol: 'light blue hex with a white circle containing a dark anchor symbol' }),
  key({ id: 'major-city', name: 'Major City', category: 'location', symbol: 'cream hex with clusters of blue-gray rectangular blocks (built-up area)', tecTerrainId: 'major-city' }),
  key({ id: 'village-bir', name: 'Village/Bir', category: 'location', symbol: 'cream hex with a single small solid blue dot', tecTerrainId: 'village-bir-oasis' }),
  key({ id: 'oasis', name: 'Oasis', category: 'location', symbol: 'cream hex with blue palm trees over a small blue water patch', tecTerrainId: 'village-bir-oasis' }),
  key({ id: 'road', name: 'Road', category: 'surface', symbol: 'two parallel solid black lines', tecTerrainId: 'road' }),
  key({ id: 'unfinished-road', name: 'Unfinished Road', category: 'surface', symbol: 'two parallel dashed black lines', tecTerrainId: 'track', notes: 'Case 24.51-24.52: unfinished and destroyed road hexes are treated as tracks' }),
  key({ id: 'track', name: 'Track', category: 'surface', symbol: 'single thick black dashed line', tecTerrainId: 'track' }),
  key({ id: 'railroad', name: 'Railroad', category: 'surface', symbol: 'blue line with perpendicular cross-ties', tecTerrainId: 'railroad' }),
  key({ id: 'unfinished-railroad', name: 'Unfinished Railroad', category: 'surface', symbol: 'blue dashed line with cross-ties', tecTerrainId: 'railroad', notes: 'treated as road per Case 24.51-24.52 road construction rules' }),
  key({ id: 'ridge', name: 'Ridge', category: 'hexside', symbol: 'brown/gold textured band across the hex edge', tecTerrainId: 'ridge', notes: 'ridges have no direction (S1 PDF 14)' }),
  key({ id: 'escarpment', name: 'Escarpment', category: 'hexside', symbol: 'dark gray/black stippled band across the hex edge', tecTerrainId: 'up-escarpment', notes: 'covers Up/Down Escarpment; splash contours are always on the down side (S1 PDF 14)' }),
  key({ id: 'slope', name: 'Slope', category: 'hexside', symbol: 'brown/gold dotted textured band across the hex edge', tecTerrainId: 'up-slope', notes: 'covers Up/Down Slope; splash contours are always on the down side (S1 PDF 14)' }),
  key({ id: 'wadi', name: 'Wadi', category: 'hexside', symbol: 'green wavy band across the hex edge', tecTerrainId: 'wadi' }),
  key({ id: 'border', name: 'Border', category: 'other', symbol: 'two plain crossing lines, no fill' }),
  key({ id: 'major-river', name: 'Major River', category: 'hexside', symbol: 'wide blue wavy band across the hex edge', tecTerrainId: 'major-river' }),
  key({ id: 'minor-river', name: 'Minor River', category: 'hexside', symbol: 'narrow light-blue wavy line', tecTerrainId: 'minor-river' }),
  key({ id: 'airfield', name: 'Airfield', category: 'facility', symbol: 'blue right-triangle/flag', notes: 'facility capacities per Cases 36.1-36.4 (src/scenario/initial-facilities.ts)' }),
  key({ id: 'flying-boat-basin', name: 'Flying Boat Basin', category: 'facility', symbol: 'anchor with black triangle' }),
  key({ id: 'flying-boat-alighting-area', name: 'Flying Boat Alighting Area', category: 'facility', symbol: 'anchor with crossed black strokes' }),
  key({ id: 'training-area', name: 'Training Area', category: 'other', symbol: 'hex containing three infantry figures' }),
  key({ id: 'off-map-airbases', name: 'Off Map Airbases', category: 'facility', symbol: 'two joined rectangles: airfield symbol in left box, anchor/flying-boat symbol in right box' }),
]);

export function findTerrainKeyEntry(id: string): TerrainKeyEntry | undefined {
  return TERRAIN_KEY.find(entry => entry.id === id);
}

export function findTerrainKeyDataIssues(tecTerrainIds: readonly string[]): string[] {
  const issues: string[] = [];
  const seen = new Set<string>();
  for (const entry of TERRAIN_KEY) {
    if (seen.has(entry.id)) issues.push(`duplicate terrain key id ${entry.id}`);
    seen.add(entry.id);
    if (entry.tecTerrainId !== undefined && !tecTerrainIds.includes(entry.tecTerrainId)) {
      issues.push(`${entry.id} references unknown TEC terrain id ${entry.tecTerrainId}`);
    }
  }
  return issues;
}
