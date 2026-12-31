import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  buildBaseline,
  fingerprint,
  parseMapRows,
  parseSourceRefs,
  splitTableRow,
} from './build-scope-baseline.mjs';
import {
  renderBaselineReport,
  validateBaseline,
} from './scope-baseline.mjs';

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const [rulesMarkdown, progressMarkdown, sourceIssuesMarkdown, overrides, legacy] = await Promise.all([
  readFile(new URL('../docs/rules-coverage.md', import.meta.url), 'utf8'),
  readFile(new URL('../docs/progress.md', import.meta.url), 'utf8'),
  readFile(new URL('../docs/source-issues.md', import.meta.url), 'utf8'),
  readJson('../docs/scope-overrides.json'),
  readJson('../docs/scope-legacy-issues.json'),
]);

const input = {
  rulesMarkdown,
  progressMarkdown,
  sourceIssuesMarkdown,
  overrides,
  legacy,
  sourceCommit: 'a'.repeat(40),
  revision: '2026-12-31T18:36:48.117Z',
};
const baseline = buildBaseline(input);
const packagesById = new Map(baseline.packages.map(pkg => [pkg.id, pkg]));

test('real baseline covers every rule section, gate, phase node, and map section', () => {
  assert.deepEqual(validateBaseline(baseline), []);
  assert.equal(baseline.sections.length, 65);
  assert.equal(baseline.gates.length, 8);
  assert.equal(baseline.packages.filter(pkg => pkg.kind === 'phase-integration').length, 64);
  assert.equal(baseline.packages.filter(pkg => pkg.kind === 'map-decomposition').length, 10);
  for (const section of baseline.sections) assert.ok(section.packageIds.length > 0, `section ${section.number}`);
});

test('package IDs and legacy issue mappings are unique', () => {
  assert.equal(new Set(baseline.packages.map(pkg => pkg.id)).size, baseline.packages.length);
  const mappings = baseline.packages.flatMap(pkg => pkg.legacyIssueNumbers ?? []);
  assert.equal(new Set(mappings).size, mappings.length);
});

test('every dependency and retirement replacement resolves', () => {
  for (const pkg of baseline.packages) {
    for (const dependency of pkg.dependsOn ?? []) assert.ok(packagesById.has(dependency), `${pkg.id} -> ${dependency}`);
    for (const replacement of pkg.retirement?.replacedBy ?? []) assert.ok(packagesById.has(replacement));
  }
});

test('every legacy open issue is preserved or explicitly replaced', () => {
  const covered = new Set(baseline.packages.flatMap(pkg => [
    ...(pkg.legacyIssueNumbers ?? []),
    ...(pkg.replacesIssueNumbers ?? []),
  ]));
  for (const issue of legacy.issues) assert.ok(covered.has(issue.number), `issue #${issue.number} is unmapped`);
});

test('broad umbrellas are not preserved as ready legacy work', () => {
  const protectedNumbers = new Set(legacy.openPrIssueNumbers);
  for (const pkg of baseline.packages.filter(pkg => pkg.id.startsWith('LEGACY-') && !(pkg.legacyIssueNumbers ?? []).some(number => protectedNumbers.has(number)))) {
    assert.doesNotMatch(pkg.title, /^Implement \d+\.0\b/);
    assert.doesNotMatch(pkg.title, /^Data: transcribe\b/);
    assert.doesNotMatch(pkg.title, /^Map [A-E]:/);
  }
});

test('protected open-PR issue remains preserved', () => {
  assert.ok(packagesById.has('LEGACY-154'));
  assert.deepEqual(packagesById.get('LEGACY-154').legacyIssueNumbers, [154]);
});

test('Map C broad issue is replaced by lattice decomposition', () => {
  assert.ok(packagesById.get('MAP-C-BASE-DECOMPOSE').replacesIssueNumbers.includes(188));
  assert.equal(packagesById.has('LEGACY-188'), false);
});

test('pure-leaf sections have integration packages, including stale Repair documentation', () => {
  for (const section of [17, 20, 22, 27, 28, 34, 35, 37]) {
    const id = `RULE-${String(section).padStart(2, '0')}-INTEGRATION`;
    assert.ok(packagesById.has(id), id);
    assert.equal(packagesById.get(id).kind, 'rule-implementation');
  }
  assert.match(packagesById.get('RULE-22-INTEGRATION').details.documentedStatus, /pure rules leaf module/);
});

test('new implementation packages require official sources', () => {
  for (const pkg of baseline.packages.filter(pkg => !pkg.id.startsWith('LEGACY-') && ['ready', 'blocked', 'needs-human'].includes(pkg.status) && ['rule-implementation', 'data-transcription', 'phase-integration', 'map-base'].includes(pkg.kind))) {
    assert.ok(pkg.sourceRefs.some(ref => ref.sourceId !== 'docs'), pkg.id);
  }
});

test('implemented phase nodes carry completion evidence', () => {
  for (const id of overrides.implementedPhaseNodeIds) {
    const pkg = baseline.packages.find(candidate => candidate.details.nodeId === id);
    assert.equal(pkg.status, 'complete', id);
    assert.ok(pkg.completionEvidence, id);
  }
});

test('phase coverage links preserve existing specific issues', () => {
  const movement = packagesById.get('PHASE-MOVEMENT');
  for (const number of [35, 36, 37, 50, 51, 73]) assert.ok(movement.coveredByIssueNumbers.includes(number));
  assert.ok(packagesById.get('PHASE-CLOSE-ASSAULT').coveredByIssueNumbers.includes(65));
  assert.ok(packagesById.get('PHASE-CLOSE-ASSAULT').coveredByIssueNumbers.includes(66));
});

test('all current needs-human source rulings become human packages', () => {
  const expected = [...sourceIssuesMarkdown.matchAll(/^## (SI-\d+) — .+ — needs-human$/gm)].map(match => match[1]);
  const actual = baseline.packages.filter(pkg => pkg.kind === 'source-ruling').map(pkg => pkg.id).sort();
  assert.deepEqual(actual, expected.sort());
  for (const pkg of baseline.packages.filter(pkg => pkg.kind === 'source-ruling')) assert.equal(pkg.status, 'needs-human');
});

test('validation gates have distinct packages and policy semantics', () => {
  assert.equal(baseline.gates.length, 8);
  assert.equal(packagesById.get('GATE-02').status, 'ready');
  assert.equal(packagesById.get('GATE-08').status, 'reference-only');
  for (const gate of baseline.gates) assert.equal(gate.packageId, gate.id);
});

test('project components retain their tracks and dependency order', () => {
  assert.equal(packagesById.get('CLI-ACTION-SCHEMA').track, 'cli');
  assert.equal(packagesById.get('AI-POLICY-MATRIX').track, 'ai');
  assert.deepEqual(packagesById.get('AI-POLICY-MATRIX').dependsOn, ['CLI-ACTION-SCHEMA']);
  assert.equal(packagesById.get('SETUP-OA-LINKING').track, 'data');
});

test('map parser preserves the documented total', () => {
  const rows = parseMapRows(progressMarkdown);
  assert.equal(rows.length, 5);
  assert.equal(rows.reduce((total, row) => total + row.missing, 0), 4605);
});

test('source parser keeps source IDs and page ranges', () => {
  assert.deepEqual(parseSourceRefs('S1 PDF 34–35 and S6.10 PDF 3'), [
    { sourceId: 'S1', pdfPage: 34, reference: 'S1 PDF 34–35' },
    { sourceId: 'S6.10', pdfPage: 3, reference: 'S6.10 PDF 3' },
  ]);
});

test('table parser ignores literal pipes inside inline code', () => {
  const cells = splitTableRow('| 35.0 Example | S1 PDF 52 | `fighter|bomber|transport` | implementation | tests | pure rules leaf module |');
  assert.equal(cells.length, 6);
  assert.equal(cells[2], '`fighter|bomber|transport`');
  assert.equal(cells[5], 'pure rules leaf module');
  assert.match(packagesById.get('RULE-35-DECOMPOSE').details.documentedStatus, /pure rules leaf module/);
  assert.ok(packagesById.has('RULE-35-INTEGRATION'));
});

test('report is explicitly generated and includes coverage counts', () => {
  const report = renderBaselineReport(baseline);
  assert.match(report, /Do not edit this report directly/);
  assert.ok(report.includes(`| 65 | 8 | ${baseline.packages.length} |`));
  assert.match(report, /## Validation gates/);
  assert.match(report, /## Work packages/);
});

test('validator rejects duplicate package IDs', () => {
  const candidate = structuredClone(baseline);
  candidate.packages[1].id = candidate.packages[0].id;
  assert.ok(validateBaseline(candidate).some(issue => issue.includes('duplicate package ID')));
});

test('validator rejects docs-only new implementation source', () => {
  const candidate = structuredClone(baseline);
  const pkg = candidate.packages.find(pkg => pkg.id === 'RULE-22-INTEGRATION');
  pkg.sourceRefs = [{ sourceId: 'docs', pdfPage: null, reference: 'unsupported' }];
  assert.ok(validateBaseline(candidate).some(issue => issue.includes('requires an official source')));
});

test('validator rejects awaiting-source issue state', () => {
  const candidate = structuredClone(baseline);
  const pkg = candidate.packages.find(pkg => pkg.id === 'RULE-01-REFERENCE');
  pkg.status = 'awaiting-source';
  pkg.issueState = 'ready';
  assert.ok(validateBaseline(candidate).some(issue => issue.includes('awaiting-source packages cannot carry issue state')));
});

test('validator rejects retirement without replacement proof', () => {
  const candidate = structuredClone(baseline);
  const pkg = candidate.packages.find(pkg => pkg.id === 'RULE-02-DECOMPOSE');
  pkg.status = 'retired';
  pkg.retirement = { reason: 'test', replacedBy: [] };
  assert.ok(validateBaseline(candidate).some(issue => issue.includes('require replacement IDs')));
});

test('validator rejects complete packages without evidence', () => {
  const candidate = structuredClone(baseline);
  const pkg = candidate.packages.find(pkg => pkg.status === 'complete');
  delete pkg.completionEvidence;
  assert.ok(validateBaseline(candidate).some(issue => issue.includes('require completionEvidence')));
});

test('rebuild preserves mappings and completion evidence when fingerprints match', () => {
  const rebuilt = buildBaseline({ ...input, previousBaseline: baseline });
  assert.deepEqual(validateBaseline(rebuilt), []);
  assert.deepEqual(
    rebuilt.packages.map(pkg => [pkg.id, pkg.status, pkg.legacyIssueNumbers]),
    baseline.packages.map(pkg => [pkg.id, pkg.status, pkg.legacyIssueNumbers]),
  );
});

test('fingerprint changes with structured detail but not generated fields or legacy prose', () => {
  const pkg = packagesById.get('MAP-C-BASE-DECOMPOSE');
  const changedDetail = structuredClone(pkg);
  changedDetail.details.missing += 1;
  assert.notEqual(fingerprint(changedDetail), fingerprint(pkg));
  const changedLegacyBody = structuredClone(pkg);
  changedLegacyBody.details.legacyBody = 'changed human prose';
  changedLegacyBody.details.fingerprint = '0'.repeat(64);
  assert.equal(fingerprint(changedLegacyBody), fingerprint(pkg));
});
