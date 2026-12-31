import { readFile } from 'node:fs/promises';

export const BASELINE_SCHEMA = 'cna-scope-baseline-v1';
export const RULE_SECTION_COUNT = 65;
export const VALIDATION_GATE_COUNT = 8;
export const MAP_SECTIONS = ['A', 'B', 'C', 'D', 'E'];
export const ISSUE_STATUSES = new Set(['ready', 'blocked', 'needs-human']);
export const NON_ISSUE_STATUSES = new Set([
  'awaiting-source',
  'awaiting-decomposition',
  'complete',
  'reference-only',
  'retired',
]);
export const TRACKS = new Set([
  'scope',
  'mechanics',
  'data',
  'cli',
  'ai',
  'map-section-a',
  'map-section-b',
  'map-section-c',
  'map-section-d',
  'map-section-e',
]);

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateSourceRef(ref, path, issues, officialRequired) {
  if (!isObject(ref)) {
    issues.push(`${path}: source reference must be an object`);
    return;
  }
  if (typeof ref.sourceId !== 'string' || ref.sourceId.length === 0) {
    issues.push(`${path}: sourceId is required`);
  }
  if (typeof ref.reference !== 'string' || ref.reference.length === 0) {
    issues.push(`${path}: reference text is required`);
  }
  if (officialRequired && ref.sourceId === 'docs') {
    issues.push(`${path}: implementation package requires an official source, not only documentation`);
  }
  if (ref.pdfPage !== null && !Number.isSafeInteger(ref.pdfPage)) {
    issues.push(`${path}: pdfPage must be an integer or null`);
  }
}

export function validateBaseline(baseline) {
  const issues = [];
  if (!isObject(baseline)) return ['baseline must be an object'];
  if (baseline.schema !== BASELINE_SCHEMA) issues.push(`schema must be ${BASELINE_SCHEMA}`);
  if (typeof baseline.revision !== 'string' || Number.isNaN(Date.parse(baseline.revision))) {
    issues.push('revision must be an ISO timestamp');
  }
  if (typeof baseline.sourceCommit !== 'string' || !/^[0-9a-f]{40}$/.test(baseline.sourceCommit)) {
    issues.push('sourceCommit must be a full git SHA');
  }
  if (!Array.isArray(baseline.sections)) {
    issues.push('sections must be an array');
  } else {
    const numbers = baseline.sections.map(section => section.number).sort((a, b) => a - b);
    const expected = Array.from({ length: RULE_SECTION_COUNT }, (_, index) => index + 1);
    if (JSON.stringify(numbers) !== JSON.stringify(expected)) {
      issues.push(`sections must contain each rule number 1..${RULE_SECTION_COUNT} exactly once`);
    }
  }
  if (!Array.isArray(baseline.gates) || baseline.gates.length !== VALIDATION_GATE_COUNT) {
    issues.push(`gates must contain exactly ${VALIDATION_GATE_COUNT} entries`);
  }
  if (!Array.isArray(baseline.packages)) {
    issues.push('packages must be an array');
    return issues;
  }

  const ids = new Set();
  const legacyIssues = new Map();
  for (const [index, pkg] of baseline.packages.entries()) {
    const path = `packages[${index}]`;
    if (!isObject(pkg)) {
      issues.push(`${path}: package must be an object`);
      continue;
    }
    if (typeof pkg.id !== 'string' || !/^[A-Z0-9][A-Z0-9-]{1,119}$/.test(pkg.id)) {
      issues.push(`${path}: invalid package ID`);
    } else if (ids.has(pkg.id)) {
      issues.push(`${path}: duplicate package ID ${pkg.id}`);
    } else {
      ids.add(pkg.id);
    }
    if (typeof pkg.kind !== 'string' || pkg.kind.length === 0) issues.push(`${path}: kind is required`);
    if (typeof pkg.title !== 'string' || pkg.title.length === 0) issues.push(`${path}: title is required`);
    if (!TRACKS.has(pkg.track)) issues.push(`${path}: invalid track ${pkg.track}`);
    if (!ISSUE_STATUSES.has(pkg.status) && !NON_ISSUE_STATUSES.has(pkg.status)) {
      issues.push(`${path}: invalid status ${pkg.status}`);
    }
    if (!Array.isArray(pkg.acceptance) || pkg.acceptance.length === 0 || pkg.acceptance.some(item => typeof item !== 'string' || item.length === 0)) {
      issues.push(`${path}: at least one non-empty acceptance criterion is required`);
    }
    if (!Array.isArray(pkg.sourceRefs) || pkg.sourceRefs.length === 0) {
      issues.push(`${path}: at least one source reference is required`);
    } else {
      const officialRequired = !pkg.id.startsWith('LEGACY-')
        && ['rule-implementation', 'data-transcription', 'phase-integration', 'map-base'].includes(pkg.kind)
        && ISSUE_STATUSES.has(pkg.status);
      pkg.sourceRefs.forEach((ref, refIndex) => validateSourceRef(ref, `${path}.sourceRefs[${refIndex}]`, issues, officialRequired));
    }
    if (!Array.isArray(pkg.dependsOn)) {
      issues.push(`${path}: dependsOn must be an array`);
    }
    for (const field of ['legacyIssueNumbers', 'replacesIssueNumbers', 'coveredByIssueNumbers']) {
      if (pkg[field] !== undefined && (!Array.isArray(pkg[field]) || pkg[field].some(number => !Number.isSafeInteger(number) || number < 1))) {
        issues.push(`${path}: ${field} must contain positive issue numbers`);
      }
    }
    for (const number of pkg.legacyIssueNumbers ?? []) {
      if (legacyIssues.has(number)) issues.push(`${path}: issue #${number} is also mapped to ${legacyIssues.get(number)}`);
      legacyIssues.set(number, pkg.id);
    }
    if (pkg.status === 'complete' && !pkg.completionEvidence) {
      issues.push(`${path}: complete packages require completionEvidence`);
    }
    if (pkg.status === 'retired') {
      if (!isObject(pkg.retirement) || typeof pkg.retirement.reason !== 'string' || pkg.retirement.reason.length === 0) {
        issues.push(`${path}: retired packages require retirement.reason`);
      }
      if (!Array.isArray(pkg.retirement?.replacedBy) || pkg.retirement.replacedBy.length === 0) {
        issues.push(`${path}: retired packages require replacement IDs`);
      }
    }
    if (pkg.status === 'awaiting-source' && pkg.issueState !== undefined) {
      issues.push(`${path}: awaiting-source packages cannot carry issue state`);
    }
  }

  for (const pkg of baseline.packages) {
    for (const dependency of pkg.dependsOn ?? []) {
      if (!ids.has(dependency)) issues.push(`${pkg.id}: unknown dependency ${dependency}`);
      if (dependency === pkg.id) issues.push(`${pkg.id}: package cannot depend on itself`);
    }
    for (const replacement of pkg.retirement?.replacedBy ?? []) {
      if (!ids.has(replacement)) issues.push(`${pkg.id}: unknown replacement ${replacement}`);
    }
  }

  const gateIds = new Set();
  for (const [index, gate] of (baseline.gates ?? []).entries()) {
    if (!isObject(gate) || typeof gate.id !== 'string' || gate.id.length === 0) {
      issues.push(`gates[${index}]: invalid gate`);
      continue;
    }
    if (gateIds.has(gate.id)) issues.push(`gates[${index}]: duplicate gate ID ${gate.id}`);
    gateIds.add(gate.id);
    if (!ids.has(gate.packageId)) issues.push(`${gate.id}: unknown packageId ${gate.packageId}`);
  }
  return issues;
}

export function renderBaselineReport(baseline) {
  const counts = {};
  for (const pkg of baseline.packages) {
    const key = `${pkg.kind}/${pkg.status}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  const lines = [
    '# CNA scope baseline',
    '',
    `Revision: ${baseline.revision}`,
    '',
    `Source commit: \`${baseline.sourceCommit}\``,
    '',
    'This report is generated from `docs/scope-baseline.json`. The JSON file, together with `docs/scope-overrides.json` and the tracked source data used by `scripts/build-scope-baseline.mjs`, is the authoritative scope ledger. Do not edit this report directly.',
    '',
    'Status semantics:',
    '',
    '- `ready`, `blocked`, and `needs-human` packages have issue-backed work.',
    '- `awaiting-source` and `awaiting-decomposition` packages must not become ready implementation issues until structured evidence is added.',
    '- `complete` packages require completion evidence; `reference-only` packages require no implementation issue.',
    '- `retired` packages may close a mapped issue only after replacement proof exists.',
    '',
    '## Coverage summary',
    '',
    `| Rule sections | Validation gates | Packages | Legacy issue mappings |`,
    '| ---: | ---: | ---: | ---: |',
    `| ${baseline.sections.length} | ${baseline.gates.length} | ${baseline.packages.length} | ${baseline.packages.reduce((total, pkg) => total + (pkg.legacyIssueNumbers ?? []).length, 0)} |`,
    '',
    '| Kind / status | Packages |',
    '| --- | ---: |',
    ...Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)).map(([key, count]) => `| ${key} | ${count} |`),
    '',
    '## Rule sections',
    '',
    '| Section | Documented status | Baseline package IDs |',
    '| --- | --- | --- |',
    ...baseline.sections.map(section => `| ${section.number}.0 ${section.title} | ${section.status} | ${(section.packageIds ?? []).join(', ')} |`),
    '',
    '## Validation gates',
    '',
    '| Gate | Package | Status | Requirement |',
    '| --- | --- | --- | --- |',
    ...baseline.gates.map(gate => `| ${gate.id} | ${gate.packageId} | ${gate.status} | ${gate.requirement} |`),
    '',
    '## Work packages',
    '',
    '| ID | Kind | Track | Status | Title | Legacy issues | Replaces |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...baseline.packages.map(pkg => `| ${pkg.id} | ${pkg.kind} | ${pkg.track} | ${pkg.status} | ${pkg.title.replaceAll('|', '\\|')} | ${(pkg.legacyIssueNumbers ?? []).map(number => `#${number}`).join(', ')} | ${(pkg.replacesIssueNumbers ?? []).map(number => `#${number}`).join(', ')} |`),
    '',
  ];
  return lines.join('\n');
}

export async function readBaseline(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}
