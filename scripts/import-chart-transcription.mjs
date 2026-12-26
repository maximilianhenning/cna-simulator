#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assertRecord(value, label) {
  if (!isRecord(value)) throw new Error(`${label} must be an object`);
}

function assertExactKeys(value, expected, label) {
  assertRecord(value, label);
  const allowed = new Set(expected);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new Error(`${label} has unexpected key ${key}`);
  }
  for (const key of expected) {
    if (!(key in value)) throw new Error(`${label} is missing ${key}`);
  }
}

function assertString(value, label) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${label} must be a non-empty string`);
  }
}

function assertStringArray(value, label) {
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || item.trim().length === 0)) {
    throw new Error(`${label} must be an array of non-empty strings`);
  }
}

function validateSourceReference(value, label) {
  assertExactKeys(value, ['sourceId', 'pdfPage', 'reference'], label);
  assertString(value.sourceId, `${label}.sourceId`);
  if (!Number.isInteger(value.pdfPage) || value.pdfPage < 1) {
    throw new Error(`${label}.pdfPage must be a positive integer`);
  }
  assertString(value.reference, `${label}.reference`);
}

export function validateTaskPolicy(task) {
  if (task.mode !== 'structured-data') throw new Error('task.mode must be structured-data');
  for (const key of ['transcriptionSchema', 'chart', 'chartReference', 'outputModule', 'outputTest', 'coveragePath', 'coverageAnchor', 'coverageRow']) {
    assertString(task[key], `task.${key}`);
  }
  assertString(task.source.sourceId, 'task.source.sourceId');
  if (!Number.isInteger(task.source.pdfPage) || task.source.pdfPage < 1) {
    throw new Error('task.source.pdfPage must be a positive integer');
  }
  if (!task.chartReference.includes(task.chart)) throw new Error('task.chartReference must include task.chart');
  for (const key of ['outputModule', 'outputTest', 'coveragePath']) {
    if (!task.allowedPaths.includes(task[key]) || !task.requiredPaths.includes(task[key])) {
      throw new Error(`task.${key} must be allowed and required`);
    }
  }
  if (!task.coverageRow.includes(task.outputModule) || !task.coverageRow.includes(task.outputTest)) {
    throw new Error('task.coverageRow must link the output module and test');
  }
  assertRecord(task.expectedRowCounts, 'task.expectedRowCounts');
  const sides = Object.keys(task.expectedRowCounts);
  if (sides.length === 0) throw new Error('task.expectedRowCounts must not be empty');
  for (const side of sides) {
    if (!Number.isInteger(task.expectedRowCounts[side]) || task.expectedRowCounts[side] < 1) {
      throw new Error(`task.expectedRowCounts.${side} must be a positive integer`);
    }
  }
  assertStringArray(task.expectedDefinitionTerms, 'task.expectedDefinitionTerms');
  if (task.expectedDefinitionTerms.length === 0) throw new Error('task.expectedDefinitionTerms must not be empty');
  if (!Number.isInteger(task.expectedModificationCount) || task.expectedModificationCount < 0) {
    throw new Error('task.expectedModificationCount must be a non-negative integer');
  }
  if (!Array.isArray(task.ruleContext)) throw new Error('task.ruleContext must be an array');
  task.ruleContext.forEach((source, index) => validateSourceReference(source, `task.ruleContext[${index}]`));
  return sides;
}

export function validateTranscription(data, task) {
  const sides = validateTaskPolicy(task);
  data = { sourceNotes: [], ...data };
  assertExactKeys(data, ['schema', 'chart', 'rows', 'definitions', 'modifications', 'sourceNotes', 'ambiguities'], 'transcription');
  if (data.schema !== task.transcriptionSchema) throw new Error(`transcription.schema must be ${task.transcriptionSchema}`);
  if (data.chart !== task.chart) throw new Error(`transcription.chart must be ${task.chart}`);
  if (!Array.isArray(data.rows)) throw new Error('transcription.rows must be an array');
  if (!Array.isArray(data.definitions)) throw new Error('transcription.definitions must be an array');
  if (!Array.isArray(data.modifications)) throw new Error('transcription.modifications must be an array');
  assertStringArray(data.sourceNotes, 'transcription.sourceNotes');
  assertStringArray(data.ambiguities, 'transcription.ambiguities');
  if (data.ambiguities.length > 0) {
    throw new Error(`Transcription has unresolved ambiguities: ${data.ambiguities.join(' | ')}`);
  }
  const seen = new Set();
  const counts = Object.fromEntries(sides.map(side => [side, 0]));
  data.rows.forEach((row, index) => {
    const label = `transcription.rows[${index}]`;
    assertExactKeys(row, ['side', 'unitType', 'maximum'], label);
    if (!sides.includes(row.side)) throw new Error(`${label}.side is not expected: ${row.side}`);
    assertString(row.unitType, `${label}.unitType`);
    assertString(row.maximum, `${label}.maximum`);
    const identity = `${row.side}\0${row.unitType}`;
    if (seen.has(identity)) throw new Error(`duplicate row: ${row.side}/${row.unitType}`);
    seen.add(identity);
    counts[row.side] += 1;
  });
  for (const side of sides) {
    if (counts[side] !== task.expectedRowCounts[side]) {
      throw new Error(`${side} row count ${counts[side]} does not match expected ${task.expectedRowCounts[side]}`);
    }
  }
  data.definitions.forEach((definition, index) => {
    const label = `transcription.definitions[${index}]`;
    assertExactKeys(definition, ['term', 'definition'], label);
    assertString(definition.term, `${label}.term`);
    assertString(definition.definition, `${label}.definition`);
  });
  const terms = data.definitions.map(definition => definition.term);
  if (JSON.stringify(terms) !== JSON.stringify(task.expectedDefinitionTerms)) {
    throw new Error(`definition terms ${JSON.stringify(terms)} do not match expected ${JSON.stringify(task.expectedDefinitionTerms)}`);
  }
  if (data.modifications.length !== task.expectedModificationCount) {
    throw new Error(`modification count ${data.modifications.length} does not match expected ${task.expectedModificationCount}`);
  }
  data.modifications.forEach((modification, index) => {
    const label = `transcription.modifications[${index}]`;
    assertExactKeys(modification, ['text'], label);
    assertString(modification.text, `${label}.text`);
  });
  return { ...data, sourceNotes: data.sourceNotes ?? [] };
}

export function tsString(value) {
  return `'${value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')}'`;
}

function sourceLiteral(source) {
  return `{ sourceId: ${tsString(source.sourceId)}, pdfPage: ${source.pdfPage}, reference: ${tsString(source.reference)} }`;
}

function chartSource(task) {
  return {
    sourceId: task.source.sourceId,
    pdfPage: task.source.pdfPage,
    reference: task.chartReference,
  };
}

export function generateModule(data, task) {
  const sides = Object.keys(task.expectedRowCounts);
  const source = chartSource(task);
  const lines = [
    "import type { SourceReference } from '../campaign.js';",
    '',
    'export const MAXIMUM_ATTACHMENT_SOURCES = {',
    `  chart: ${sourceLiteral(source)},`,
    '  ruleContext: [',
    ...task.ruleContext.map(entry => `    ${sourceLiteral(entry)},`),
    '  ],',
    '} as const satisfies { chart: SourceReference; ruleContext: readonly SourceReference[] };',
    '',
    `export type MaximumAttachmentSide = ${sides.map(side => tsString(side)).join(' | ')};`,
    '',
    'export interface MaximumAttachmentRow {',
    '  side: MaximumAttachmentSide;',
    '  unitType: string;',
    '  printedMaximum: string;',
    '  source: SourceReference;',
    '}',
    '',
    'export interface MaximumAttachmentDefinition {',
    '  term: string;',
    '  definition: string;',
    '  source: SourceReference;',
    '}',
    '',
    'export interface MaximumAttachmentModification {',
    '  text: string;',
    '  source: SourceReference;',
    '}',
    '',
    'export interface MaximumAttachmentSourceNote {',
    '  text: string;',
    '  source: SourceReference;',
    '}',
    '',
    'const chartSource: SourceReference = MAXIMUM_ATTACHMENT_SOURCES.chart;',
    '',
    'export const MAXIMUM_ATTACHMENT_ROWS: readonly MaximumAttachmentRow[] = [',
    ...data.rows.map(row => `  { side: ${tsString(row.side)}, unitType: ${tsString(row.unitType)}, printedMaximum: ${tsString(row.maximum)}, source: chartSource },`),
    '];',
    '',
    'export const MAXIMUM_ATTACHMENT_DEFINITIONS: readonly MaximumAttachmentDefinition[] = [',
    ...data.definitions.map(definition => `  { term: ${tsString(definition.term)}, definition: ${tsString(definition.definition)}, source: chartSource },`),
    '];',
    '',
    'export const MAXIMUM_ATTACHMENT_MODIFICATIONS: readonly MaximumAttachmentModification[] = [',
    ...data.modifications.map(modification => `  { text: ${tsString(modification.text)}, source: chartSource },`),
    '];',
    '',
    'export const MAXIMUM_ATTACHMENT_SOURCE_NOTES: readonly MaximumAttachmentSourceNote[] = [',
    ...data.sourceNotes.map(note => `  { text: ${tsString(note)}, source: chartSource },`),
    '];',
    '',
    'export function findMaximumAttachmentRows(side?: MaximumAttachmentSide): readonly MaximumAttachmentRow[] {',
    '  return side === undefined',
    '    ? MAXIMUM_ATTACHMENT_ROWS',
    '    : MAXIMUM_ATTACHMENT_ROWS.filter(row => row.side === side);',
    '}',
    '',
    'export function getMaximumAttachmentRow(side: MaximumAttachmentSide, unitType: string): MaximumAttachmentRow {',
    '  const row = MAXIMUM_ATTACHMENT_ROWS.find(entry => entry.side === side && entry.unitType === unitType);',
    '  if (!row) throw new Error(`Unknown maximum-attachment row: ${side}/${unitType}`);',
    '  return row;',
    '}',
    '',
  ];
  return lines.join('\n');
}

export function generateTest(data, task) {
  const source = chartSource(task);
  const relativeImport = path.relative(path.dirname(task.outputTest), task.outputModule).replace(/\.ts$/, '.js');
  const importSpecifier = relativeImport.startsWith('.') ? relativeImport : `./${relativeImport}`;
  const lines = [
    "import assert from 'node:assert/strict';",
    "import test from 'node:test';",
    '',
    'import {',
    '  findMaximumAttachmentRows,',
    '  getMaximumAttachmentRow,',
    '  MAXIMUM_ATTACHMENT_DEFINITIONS,',
    '  MAXIMUM_ATTACHMENT_MODIFICATIONS,',
    '  MAXIMUM_ATTACHMENT_ROWS,',
    '  MAXIMUM_ATTACHMENT_SOURCES,',
    '  MAXIMUM_ATTACHMENT_SOURCE_NOTES,',
    `} from ${tsString(importSpecifier)};`,
    '',
    'const expectedRows = [',
    ...data.rows.map(row => `  { side: ${tsString(row.side)}, unitType: ${tsString(row.unitType)}, printedMaximum: ${tsString(row.maximum)} },`),
    '] as const;',
    '',
    'const expectedDefinitions = [',
    ...data.definitions.map(definition => `  { term: ${tsString(definition.term)}, definition: ${tsString(definition.definition)} },`),
    '] as const;',
    '',
    'const expectedModifications = [',
    ...data.modifications.map(modification => `  { text: ${tsString(modification.text)} },`),
    '] as const;',
    '',
    'const expectedSourceNotes = [',
    ...data.sourceNotes.map(note => `  ${tsString(note)},`),
    '] as const;',
    '',
    `test('chart ${task.chart} sources and rule context are exact', () => {`,
    `  assert.deepEqual(MAXIMUM_ATTACHMENT_SOURCES.chart, ${sourceLiteral(source)});`,
    '  assert.deepEqual(MAXIMUM_ATTACHMENT_SOURCES.ruleContext, [',
    ...task.ruleContext.map(entry => `    ${sourceLiteral(entry)},`),
    '  ]);',
    '});',
    '',
    `test('chart ${task.chart} rows match the bounded transcription', () => {`,
    '  assert.deepEqual(MAXIMUM_ATTACHMENT_ROWS.map(row => ({',
    '    side: row.side,',
    '    unitType: row.unitType,',
    '    printedMaximum: row.printedMaximum,',
    '  })), expectedRows);',
    '  for (const row of MAXIMUM_ATTACHMENT_ROWS) {',
    '    assert.equal(row.source, MAXIMUM_ATTACHMENT_SOURCES.chart);',
    '  }',
    '});',
    '',
    `test('chart ${task.chart} side counts are complete', () => {`,
    ...Object.entries(task.expectedRowCounts).map(([side, count]) => `  assert.equal(findMaximumAttachmentRows(${tsString(side)}).length, ${count});`),
    '});',
    '',
    `test('chart ${task.chart} definitions, modifications, and source notes are source-linked', () => {`,
    '  assert.deepEqual(MAXIMUM_ATTACHMENT_DEFINITIONS.map(entry => ({ term: entry.term, definition: entry.definition })), expectedDefinitions);',
    '  assert.deepEqual(MAXIMUM_ATTACHMENT_MODIFICATIONS.map(entry => ({ text: entry.text })), expectedModifications);',
    '  assert.deepEqual(MAXIMUM_ATTACHMENT_SOURCE_NOTES.map(entry => entry.text), expectedSourceNotes);',
    '  for (const entry of [...MAXIMUM_ATTACHMENT_DEFINITIONS, ...MAXIMUM_ATTACHMENT_MODIFICATIONS, ...MAXIMUM_ATTACHMENT_SOURCE_NOTES]) {',
    '    assert.equal(entry.source, MAXIMUM_ATTACHMENT_SOURCES.chart);',
    '  }',
    '});',
    '',
    `test('chart ${task.chart} lookup returns printed rows and rejects unknown rows', () => {`,
    '  const first = expectedRows[0];',
    '  assert.ok(first);',
    '  assert.equal(getMaximumAttachmentRow(first.side, first.unitType).printedMaximum, first.printedMaximum);',
    "  assert.throws(() => getMaximumAttachmentRow(first.side, 'not a printed row'), /Unknown maximum-attachment row/);",
    '});',
    '',
  ];
  return lines.join('\n');
}

export function upsertCoverage(content, task) {
  const lines = content.split('\n');
  const existing = lines.findIndex(line => line.startsWith(`| ${task.chart} `));
  if (existing >= 0) {
    lines[existing] = task.coverageRow;
    return lines.join('\n');
  }
  const anchor = lines.findIndex(line => line.startsWith(task.coverageAnchor));
  if (anchor < 0) throw new Error(`coverage anchor not found: ${task.coverageAnchor}`);
  lines.splice(anchor + 1, 0, task.coverageRow);
  return lines.join('\n');
}

export function importTranscription({ repo, task, data }) {
  const normalized = validateTranscription(data, task);
  const moduleContent = generateModule(normalized, task);
  const testContent = generateTest(normalized, task);
  const coveragePath = path.join(repo, task.coveragePath);
  const coverageContent = upsertCoverage(readFileSync(coveragePath, 'utf8'), task);
  const outputs = [
    [task.outputModule, moduleContent],
    [task.outputTest, testContent],
    [task.coveragePath, coverageContent],
  ];
  for (const [filePath, content] of outputs) {
    const absolute = path.join(repo, filePath);
    mkdirSync(path.dirname(absolute), { recursive: true });
    writeFileSync(absolute, content);
  }
  return normalized;
}

function parseArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    if (!key?.startsWith('--') || !argv[index + 1]) throw new Error(`invalid arguments near ${key}`);
    result[key.slice(2)] = argv[index + 1];
  }
  for (const key of ['repo', 'task', 'input', 'report']) {
    if (!result[key]) throw new Error(`missing --${key}`);
  }
  return result;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const task = JSON.parse(readFileSync(args.task, 'utf8'));
  const data = JSON.parse(readFileSync(args.input, 'utf8'));
  const normalized = importTranscription({ repo: path.resolve(args.repo), task, data });
  const counts = Object.entries(task.expectedRowCounts).map(([side, count]) => `${count} ${side}`).join(', ');
  const report = `Structured transcription validated for chart ${task.chart}: ${normalized.rows.length} rows (${counts}), ${normalized.definitions.length} definitions, and ${normalized.modifications.length} modification note(s). Deterministic module, tests, and coverage were generated; the agent wrote no code.`;
  writeFileSync(args.report, `${report}\n`);
  console.log(report);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
