import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  generateModule,
  generateTest,
  importTranscription,
  upsertCoverage,
  validateTranscription,
} from './import-chart-transcription.mjs';

const task = JSON.parse(readFileSync(new URL('../docs/automation/tasks/3.json', import.meta.url), 'utf8'));

function fixture() {
  return {
    schema: task.transcriptionSchema,
    chart: task.chart,
    rows: Object.entries(task.expectedRowCounts).flatMap(([side, count]) => (
      Array.from({ length: count }, (_, index) => ({
        side,
        unitType: `${side} row ${index + 1}`,
        maximum: `${index + 1} unit.`,
      }))
    )),
    definitions: task.expectedDefinitionTerms.map(term => ({ term, definition: `${term} definition` })),
    modifications: [{ text: 'Printed modification note' }],
    sourceNotes: ['Printed spacing preserved'],
    ambiguities: [],
  };
}

test('accepts complete structured transcription and defaults omitted source notes', () => {
  const data = fixture();
  delete data.sourceNotes;
  const normalized = validateTranscription(data, task);
  assert.equal(normalized.rows.length, 20);
  assert.deepEqual(normalized.sourceNotes, []);
});

test('generates source-linked module and golden tests without normalized mechanics', () => {
  const data = fixture();
  const module = generateModule(data, task);
  const testFile = generateTest(data, task);
  assert.match(module, /S6\.4/);
  assert.match(module, /pdfPage: 6/);
  assert.match(module, /19\.5/);
  assert.doesNotMatch(module, /maxUnits/);
  assert.match(testFile, /\.\.\/\.\.\/src\/scenario\/charts\/maximum-attachment\.js/);
  assert.match(testFile, /expectedRows/);
});

test('imports exactly the module, test, and one idempotent coverage row', t => {
  const repo = mkdtempSync(path.join(tmpdir(), 'cna-chart-import-'));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const coveragePath = path.join(repo, task.coveragePath);
  mkdirSync(path.dirname(coveragePath), { recursive: true });
  writeFileSync(coveragePath, `# Coverage\n\n${task.coverageAnchor}\n| 20.0 Next |\n`);
  const data = fixture();
  importTranscription({ repo, task, data });
  const firstCoverage = readFileSync(coveragePath, 'utf8');
  importTranscription({ repo, task, data });
  const secondCoverage = readFileSync(coveragePath, 'utf8');
  assert.equal(firstCoverage, secondCoverage);
  assert.equal(secondCoverage.split(task.coverageRow).length - 1, 1);
  assert.equal(readFileSync(path.join(repo, task.outputModule), 'utf8'), generateModule(data, task));
  assert.equal(readFileSync(path.join(repo, task.outputTest), 'utf8'), generateTest(data, task));
});

test('replaces an existing chart coverage row without duplicating it', () => {
  const content = `# Coverage\n\n${task.coverageAnchor}\n| ${task.chart} old row |\n| 20.0 Next |\n`;
  const updated = upsertCoverage(content, task);
  assert.equal(updated.split(task.coverageRow).length - 1, 1);
  assert.doesNotMatch(updated, /old row/);
});

test('rejects incorrect side counts', () => {
  const data = fixture();
  data.rows = data.rows.slice(1);
  assert.throws(() => validateTranscription(data, task), /row count .* does not match expected/);
});

test('rejects duplicate rows and unexpected keys', () => {
  const duplicate = fixture();
  duplicate.rows[1] = { ...duplicate.rows[0] };
  assert.throws(() => validateTranscription(duplicate, task), /duplicate row/);
  const extra = fixture();
  extra.unexpected = true;
  assert.throws(() => validateTranscription(extra, task), /unexpected key unexpected/);
});

test('rejects unresolved ambiguities', () => {
  const data = fixture();
  data.ambiguities = ['Unclear printed value'];
  assert.throws(() => validateTranscription(data, task), /unresolved ambiguities/);
});
