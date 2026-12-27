#!/usr/bin/env node
/** Split map-terrain.ts into per-section files for parallel worker access. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcPath = join(root, 'src/scenario/map-terrain.ts');
const outDir = join(root, 'src/scenario/map-terrain');

const content = readFileSync(srcPath, 'utf8');
const lines = content.split('\n');

// Find the data array: starts at "export const MAP_TERRAIN_VERIFIED" and ends at "]);"
const arrayStartLine = lines.findIndex(l => l.includes('export const MAP_TERRAIN_VERIFIED'));
const arrayEndLine = lines.findIndex((l, i) => i > arrayStartLine && l.trim() === ']);');

const headerLines = lines.slice(0, arrayStartLine);
const dataLines = lines.slice(arrayStartLine + 1, arrayEndLine);

// Group entries by section prefix
const sections = { A: [], B: [], C: [], D: [], E: [] };
for (const line of dataLines) {
  const trimmed = line.trim();
  if (!trimmed) continue;
  const match = trimmed.match(/hexId: '([A-E])|classifierAccepted\('([A-E])/);
  if (match) {
    const section = match[1] || match[2];
    sections[section].push(line);
  }
}

// Build types.ts: header with exports added to internal functions/constants
let typesContent = headerLines.join('\n');
// Export the source constants and helper functions that section files need
typesContent = typesContent
  .replace(/^const (MAP_[A-E]_SOURCE)/gm, 'export const $1')
  .replace(/^const (MAP_[A-E]_CLASSIFIER_SOURCE)/gm, 'export const $1')
  .replace(/^function classifierSourceFor/gm, 'export function classifierSourceFor')
  .replace(/^function verified/gm, 'export function verified')
  .replace(/^function classifierAccepted/gm, 'export function classifierAccepted')
  .replace(/^interface VerifiedRow/gm, 'export interface VerifiedRow');

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'types.ts'), typesContent + '\n');

// Build section files
const sectionFileNames = { A: 'a', B: 'b', C: 'c', D: 'd', E: 'e' };
for (const [section, entries] of Object.entries(sections)) {
  const name = sectionFileNames[section];
  // Determine which imports this section needs
  const needsVerified = entries.some(l => l.includes('verified('));
  const needsClassifier = entries.some(l => l.includes('classifierAccepted('));
  const needsSources = entries.some(l => l.includes('MAP_'));

  const imports = [
    `import { deepFreeze } from '../../engine/json.js';`,
    `import type { HexTerrainRecord } from './types.js';`,
  ];
  const typeImports = [];
  if (needsVerified) typeImports.push('verified');
  if (needsClassifier) typeImports.push('classifierAccepted');
  // Collect specific source constants used
  const sourceConstants = new Set();
  for (const line of entries) {
    const matches = line.matchAll(/MAP_[A-E]_?(?:CLASSIFIER_)?SOURCE/g);
    for (const m of matches) sourceConstants.add(m[0]);
  }
  for (const c of sourceConstants) typeImports.push(c);

  if (typeImports.length > 0) {
    imports.push(`import { ${typeImports.join(', ')} } from './types.js';`);
  }

  const sectionContent = `${imports.join('\n')}

export const MAP_TERRAIN_${section}: readonly HexTerrainRecord[] = deepFreeze([
${entries.join('\n')}
]);
`;
  writeFileSync(join(outDir, `section-${name}.ts`), sectionContent);
  console.log(`section-${name}.ts: ${entries.length} records`);
}

// Build the new index file
const indexContent = `// Backward-compatible re-export. Section data lives in map-terrain/section-*.ts
// so parallel workers can edit different map sections without merge conflicts.
import { deepFreeze } from '../engine/json.js';
import type { HexTerrainRecord } from './map-terrain/types.js';
import { MAP_TERRAIN_A } from './map-terrain/section-a.js';
import { MAP_TERRAIN_B } from './map-terrain/section-b.js';
import { MAP_TERRAIN_C } from './map-terrain/section-c.js';
import { MAP_TERRAIN_D } from './map-terrain/section-d.js';
import { MAP_TERRAIN_E } from './map-terrain/section-e.js';
import { isValidHexId } from './map-grid.js';
import { TERRAIN_ROWS } from './terrain.js';

export type { HexTerrainRecord, TerrainVerification } from './map-terrain/types.js';

export const MAP_TERRAIN_VERIFIED: readonly HexTerrainRecord[] = deepFreeze([
  ...MAP_TERRAIN_A,
  ...MAP_TERRAIN_B,
  ...MAP_TERRAIN_C,
  ...MAP_TERRAIN_D,
  ...MAP_TERRAIN_E,
]);

export function findHexTerrain(hexId: string): HexTerrainRecord | undefined {
  return MAP_TERRAIN_VERIFIED.find(record => record.hexId === hexId);
}

export function findMapTerrainDataIssues(): string[] {
  const issues: string[] = [];
  const seen = new Set<string>();
  const tecIds = new Set(TERRAIN_ROWS.map(row => row.id));
  const extraBaseIds = new Set(['sea', 'coast']);
  for (const record of MAP_TERRAIN_VERIFIED) {
    if (seen.has(record.hexId)) issues.push(\`duplicate hex terrain record \${record.hexId}\`);
    seen.add(record.hexId);
    if (!isValidHexId(record.hexId)) issues.push(\`invalid hex ID \${record.hexId}\`);
    if (!tecIds.has(record.base) && !extraBaseIds.has(record.base)) {
      issues.push(\`\${record.hexId} has unknown base terrain \${record.base}\`);
    }
  }
  return issues;
}
`;
writeFileSync(srcPath, indexContent);
console.log(`\nDone. Total: ${Object.values(sections).flat().length} records across 5 sections`);
