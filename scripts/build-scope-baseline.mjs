#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  COMBINED_SEQUENCE_NODES,
  MAP_SECTION_SOURCES,
} from '../dist/src/index.js';
import {
  BASELINE_SCHEMA,
  MAP_SECTIONS,
  renderBaselineReport,
  validateBaseline,
} from './scope-baseline.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const NODE_SECTION = {
  movement: 8,
  'movement-combat': 8,
  'commonwealth-rail-movement': 8,
  'truck-convoy-movement': 8,
  reorganization: 19,
  'reserve-designation': 18,
  'reserve-release': 18,
  'position-determination': 11,
  combat: 11,
  barrage: 12,
  'retreat-before-assault': 13,
  'anti-armor': 14,
  'close-assault': 15,
  repair: 22,
  towing: 22,
  maintenance: 22,
  patrol: 16,
  construction: 24,
  'construction-completion': 24,
  'construction-initiation-continuation': 24,
  training: 17,
  'training-completion': 17,
  'training-initiation-continuation': 17,
  breakdown: 21,
  'water-distribution': 52,
  attrition: 54,
  'supply-distribution': 54,
  'tactical-shipping': 56,
  'naval-convoy-arrival': 20,
  'commonwealth-fleet': 30,
  'fleet-assignment': 30,
  'fleet-repair': 22,
  'air-designation': 33,
  'axis-malta-availability': 44,
  'strategic-mission-assignment': 39,
  'malta-raid': 44,
  'naval-convoy-schedule': 56,
  'convoy-resolution': 56,
  'convoy-reconnaissance': 56,
  'convoy-lane-assignment': 56,
  'convoy-bombing': 41,
  'stores-expenditure': 51,
  'land-support-air': 33,
  'mission-assignment': 39,
  'mission-deployment': 37,
  'air-to-air-resolution': 45,
  'flak-resolution': 46,
  'mission-completion': 39,
  'tactical-return-to-base': 37,
  'tactical-maintenance': 38,
  'strategic-air-recovery': 33,
  'strategic-return-to-base': 37,
  'strategic-aircraft-maintenance': 38,
};

const GATE_TRACKS = ['data', 'data', 'scope', 'mechanics', 'mechanics', 'mechanics', 'ai', 'scope'];

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function docsRef(reference) {
  return { sourceId: 'docs', pdfPage: null, reference };
}

export function parseSourceRefs(text) {
  const refs = [];
  const pattern = /\b(S\d+(?:\.\d+)?)\s+PDF\s+(\d+)(?:\s*[–-]\s*(\d+))?/g;
  for (const match of text.matchAll(pattern)) {
    const page = Number(match[2]);
    const last = match[3] ? Number(match[3]) : page;
    refs.push({
      sourceId: match[1],
      pdfPage: page,
      reference: `${match[1]} PDF ${page}${last !== page ? `–${last}` : ''}`,
    });
  }
  return refs;
}

function withDocsFallback(refs, text) {
  return refs.length > 0 ? refs : [docsRef(text)];
}

export function splitTableRow(line) {
  const cells = [];
  let current = '';
  let inCode = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '\\' && line[index + 1] === '|') {
      current += '|';
      index += 1;
      continue;
    }
    if (character === '`') {
      inCode = !inCode;
      current += character;
      continue;
    }
    if (character === '|' && !inCode) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += character;
  }
  cells.push(current.trim());
  if (cells[0] === '') cells.shift();
  if (cells.at(-1) === '') cells.pop();
  return cells;
}

export function parseRuleRows(markdown) {
  const sections = [];
  const detailRows = [];
  for (const line of markdown.split('\n')) {
    if (!/^\| \d/.test(line)) continue;
    const cells = splitTableRow(line);
    if (cells.length < 6) continue;
    const sectionMatch = /^(\d+)\.0\s+(.+)$/.exec(cells[0]);
    const implementation = cells.slice(3, -2).join(' | ');
    const tests = cells.at(-2);
    const statusText = cells.at(-1);
    const row = {
      label: cells[0],
      sourceText: cells[1],
      scope: cells[2],
      implementation,
      tests,
      statusText,
      sourceRefs: withDocsFallback(parseSourceRefs(`${cells[1]} ${implementation}`), cells[1]),
    };
    if (sectionMatch) {
      sections.push({ number: Number(sectionMatch[1]), title: sectionMatch[2], ...row });
    } else {
      detailRows.push(row);
    }
  }
  return { sections, detailRows };
}

export function parseMapRows(markdown) {
  const rows = [];
  for (const line of markdown.split('\n')) {
    const cells = splitTableRow(line);
    if (cells.length !== 7 || !/^[A-E]$/.test(cells[0]) || !/^[\d,]+$/.test(cells[1])) continue;
    const numbers = cells.slice(1).map(value => Number(value.replaceAll(',', '')));
    if (numbers.some(number => !Number.isSafeInteger(number))) continue;
    rows.push({
      section: cells[0],
      manifest: numbers[0],
      recorded: numbers[1],
      visual: numbers[2],
      classifier: numbers[3],
      missing: numbers[4],
      outside: numbers[5],
    });
  }
  const bySection = new Map(rows.map(row => [row.section, row]));
  return MAP_SECTIONS.map(section => {
    const row = bySection.get(section);
    if (!row) throw new Error(`map manifest row ${section} is missing`);
    return row;
  });
}

export function parseGateRequirements(markdown) {
  const match = /## Validation gates\s*\n([\s\S]*?)(?:\n## |\s*$)/.exec(markdown);
  if (!match) throw new Error('validation gates section is missing');
  const requirements = [...match[1].matchAll(/- \[ \] (.+)/g)].map(match => match[1].trim());
  if (requirements.length !== 8) throw new Error(`expected 8 validation gates, found ${requirements.length}`);
  return requirements;
}

export function parseSourceRulings(markdown) {
  const rulings = [];
  const pattern = /^## (SI-\d+) — (.+?) — needs-human\s*$([\s\S]*?)(?=^## |\s*$)/gm;
  for (const match of markdown.matchAll(pattern)) {
    rulings.push({
      id: match[1],
      title: match[2],
      body: match[3].trim(),
      sourceRefs: withDocsFallback(parseSourceRefs(match[3]), `docs/source-issues.md ${match[1]}`),
    });
  }
  return rulings;
}

function labelsOf(issue) {
  return (issue.labels ?? []).map(label => typeof label === 'string' ? label : label.name);
}

function labelValue(labels, prefix, fallback) {
  return labels.find(label => label.startsWith(prefix))?.slice(prefix.length) ?? fallback;
}

function issueStatus(issue) {
  const labels = labelsOf(issue);
  if (labels.includes('needs-human')) return 'needs-human';
  if (labels.includes('status/blocked')) return 'blocked';
  return 'ready';
}

function isBroadIssue(issue, protectedNumbers) {
  if (protectedNumbers.has(issue.number)) return false;
  return /^Implement \d+\.0\b/.test(issue.title)
    || /^Data: transcribe\b/.test(issue.title)
    || /^Map [A-E]:/.test(issue.title);
}

function sectionForIssue(issue, overrides) {
  const phaseNode = overrides.phaseIssueMap?.[String(issue.number)];
  if (phaseNode && NODE_SECTION[phaseNode] !== undefined) return NODE_SECTION[phaseNode];
  const titleMatch = /(?<!\d)(\d{1,2})\.\d+/.exec(issue.title);
  if (titleMatch) return Number(titleMatch[1]);
  const milestoneMatch = /\bM\d\s+(\d{1,2})\b/.exec(issue.title);
  if (milestoneMatch) return Number(milestoneMatch[1]);
  const bodyMatch = /(?<!\d)(\d{1,2})\.\d+/.exec(issue.body ?? '');
  return bodyMatch ? Number(bodyMatch[1]) : null;
}

function acceptanceFromBody(body) {
  const section = /## Acceptance criteria\s*\n([\s\S]*?)(?=\n## |\s*$)/.exec(body ?? '');
  const criteria = section
    ? [...section[1].matchAll(/^- (?:\[ \] )?(.+)$/gm)].map(match => match[1].trim()).filter(Boolean)
    : [];
  return criteria.length > 0 ? criteria : ['Complete the scoped work with source attribution and tests.'];
}

function makeLegacyPackage(issue, overrides) {
  const labels = labelsOf(issue);
  const track = labelValue(labels, 'track/', 'scope');
  const kind = track === 'data' ? 'data-transcription' : track.startsWith('map-') ? 'map-base' : 'rule-implementation';
  const officialRefs = parseSourceRefs(issue.body ?? '');
  return {
    id: `LEGACY-${issue.number}`,
    kind,
    title: issue.title,
    track,
    status: issueStatus(issue),
    priority: labelValue(labels, 'priority/', 'normal'),
    section: sectionForIssue(issue, overrides),
    sourceRefs: withDocsFallback(officialRefs, `Legacy issue #${issue.number}: ${issue.title}`),
    acceptance: acceptanceFromBody(issue.body),
    dependsOn: [],
    legacyIssueNumbers: [issue.number],
    replacesIssueNumbers: [],
    coveredByIssueNumbers: [],
    details: {
      legacyBody: issue.body ?? '',
      legacyTitle: issue.title,
      legacyDependencyNumbers: labels.filter(label => label.startsWith('depends/')).map(label => Number(label.slice(8))),
    },
  };
}

function decompositionAcceptance(section) {
  return [
    `Visually read the listed sources for section ${section.number}.0 ${section.title}, including duplicate printings where available, and enumerate only the remaining cases, charts, exceptions, and integration work not already represented by baseline packages.`,
    'Add one structured package per bounded case, chart, or integration increment to docs/scope-overrides.json with stable IDs, official source references, dependencies, and objective acceptance tests; never invent unread rules or values.',
    'Record unresolved source ambiguities as needs-human SI entries and keep affected implementation packages blocked.',
    'Update docs/rules-coverage.md and regenerate docs/scope-baseline.json and docs/scope-baseline.md.',
    'Run npm run scope:build, npm run scope:validate, npm test, npm run typecheck, and npm run build.',
  ];
}

function integrationAcceptance(section) {
  return [
    `Wire the existing source-attributed module for section ${section.number}.0 ${section.title} into the canonical CnaModule phase node or nodes; do not re-implement the tested leaf helpers.`,
    'Use the shared legal-action generator and validator, serializable actions, deterministic events/RNG, explicit state, and loud missing-data failures.',
    'Add positive, negative, boundary, and end-to-end integration tests, including official golden examples where applicable.',
    'Update docs/rules-coverage.md, docs/mechanics-progress.md, the appropriate progress log, and the structured baseline with objective completion evidence.',
    'Run npm run scope:build, npm run scope:validate, npm test, npm run typecheck, and npm run build.',
  ];
}

function phaseAcceptance(node) {
  return [
    `Implement or complete the canonical transition for sequence node \`${node.id}\` (${node.title}) using its listed source references.`,
    'Use the shared legal-action generator and validator where player decisions exist, with serializable actions, explicit active player/pending decisions, deterministic events/RNG, and loud unsupported-data failures.',
    'Add positive, negative, boundary, and phase-transition tests; label synthetic fixtures and do not present them as full-campaign evidence.',
    'Update docs/rules-coverage.md, docs/mechanics-progress.md, and the structured baseline with objective completion evidence.',
    'Run npm run scope:build, npm run scope:validate, npm test, npm run typecheck, and npm run build.',
  ];
}

function mapAcceptance(row, featureLayer = false) {
  if (featureLayer) {
    return [
      `Inventory section ${row.section} location symbols, facility symbols, surfaces, hexsides, and adjacency against the printed map and TERRAIN KEY; do not infer that unrecorded features are absent.`,
      'Record verified totals and unknown denominators, then add bounded structured packages with exact hex/edge IDs, official source references, and independent-review requirements.',
      'Preserve disputed records as needs-human items and keep shared map-feature writes serialized.',
      'Update docs/progress.md and the structured baseline, then run npm run map:manifest, npm run scope:build, npm run scope:validate, and the full test suite.',
    ];
  }
  return [
    `Verify the provisional lattice and outside-lattice references for Map ${row.section}; the current documented inventory is ${row.manifest.toLocaleString()} hexes with ${row.missing.toLocaleString()} base-missing records, not a final printed-map total.`,
    'Regenerate the grid/manifest from registered sources and add fixed batches of at most 20 exact missing hex IDs to docs/scope-overrides.json with stable package IDs and source pages.',
    'Do not infer boundary cells, final map totals, terrain values, or feature absence from the provisional rectangle.',
    'For each implementation batch, update only its assigned hex records, matching tests, docs/progress.md, and baseline completion evidence.',
    'Run npm run map:manifest, npm run scope:build, npm run scope:validate, npm test, npm run typecheck, and npm run build.',
  ];
}

export function fingerprint(pkg) {
  const details = { ...(pkg.details ?? {}) };
  delete details.fingerprint;
  delete details.legacyBody;
  return createHash('sha256').update(JSON.stringify({
    kind: pkg.kind,
    title: pkg.title,
    track: pkg.track,
    sourceRefs: pkg.sourceRefs,
    acceptance: pkg.acceptance,
    dependsOn: pkg.dependsOn ?? [],
    legacyIssueNumbers: pkg.legacyIssueNumbers ?? [],
    replacesIssueNumbers: pkg.replacesIssueNumbers ?? [],
    coveredByIssueNumbers: pkg.coveredByIssueNumbers ?? [],
    retirement: pkg.retirement ?? null,
    details,
  })).digest('hex');
}

async function readJsonIfExists(filePath, fallback) {
  try {
    return JSON.parse(await readFile(filePath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

export function buildBaseline({
  rulesMarkdown,
  progressMarkdown,
  sourceIssuesMarkdown,
  overrides,
  legacy,
  previousBaseline = null,
  sequenceNodes = COMBINED_SEQUENCE_NODES,
  mapSources = MAP_SECTION_SOURCES,
  sourceCommit,
  revision,
}) {
  const { sections } = parseRuleRows(rulesMarkdown);
  if (sections.length !== 65) throw new Error(`expected 65 rule sections, found ${sections.length}`);
  const mapRows = parseMapRows(progressMarkdown);
  const gates = parseGateRequirements(rulesMarkdown);
  const rulings = parseSourceRulings(sourceIssuesMarkdown);
  const legacyIssues = legacy.issues ?? [];
  const protectedNumbers = new Set([
    ...(overrides.protectedIssueNumbers ?? []),
    ...(legacy.openPrIssueNumbers ?? []),
  ]);
  const packages = [];
  const broadBySection = new Map();
  const specificBySection = new Map();
  const broadMapBySection = new Map();

  for (const issue of legacyIssues) {
    if (isBroadIssue(issue, protectedNumbers)) {
      if (/^Map [A-E]:/.test(issue.title)) {
        const section = issue.title[4];
        if (!broadMapBySection.has(section)) broadMapBySection.set(section, []);
        broadMapBySection.get(section).push(issue.number);
      } else if (/^Implement (\d+)\.0/.test(issue.title)) {
        const section = Number(/^Implement (\d+)\.0/.exec(issue.title)[1]);
        if (!broadBySection.has(section)) broadBySection.set(section, []);
        broadBySection.get(section).push(issue.number);
      } else {
        for (const section of overrides.broadDataIssueSections?.[String(issue.number)] ?? []) {
          if (!broadBySection.has(section)) broadBySection.set(section, []);
          broadBySection.get(section).push(issue.number);
        }
      }
      continue;
    }
    const pkg = makeLegacyPackage(issue, overrides);
    packages.push(pkg);
    if (pkg.section !== null) {
      if (!specificBySection.has(pkg.section)) specificBySection.set(pkg.section, []);
      specificBySection.get(pkg.section).push(issue.number);
    }
  }

  for (const section of sections) {
    const override = overrides.sectionOverrides?.[String(section.number)] ?? {};
    const statusText = override.statusText ?? section.statusText;
    const sourceText = override.sourceText ?? section.sourceText;
    const implementation = override.implementation ?? section.implementation;
    const tests = override.tests ?? section.tests;
    const sourceRefs = withDocsFallback(parseSourceRefs(`${sourceText} ${implementation}`), sourceText);
    const referenceOnly = statusText === 'Reference only' || statusText === 'Optional—not canonical';
    const base = {
      kind: referenceOnly ? 'rule-reference' : 'rule-decomposition',
      title: `${section.number}.0 ${section.title}${referenceOnly ? '' : ': decompose remaining documented scope'}`,
      track: 'scope',
      status: referenceOnly ? 'reference-only' : sourceRefs.some(ref => ref.sourceId !== 'docs') ? 'ready' : 'awaiting-source',
      priority: 'normal',
      section: section.number,
      sourceRefs,
      acceptance: referenceOnly ? [`Reference-only section; no canonical implementation issue is required. Documented status: ${statusText}`] : decompositionAcceptance(section),
      dependsOn: [],
      legacyIssueNumbers: [],
      replacesIssueNumbers: [...(broadBySection.get(section.number) ?? [])],
      coveredByIssueNumbers: [],
      details: {
        documentedStatus: statusText,
        documentedImplementation: implementation,
        documentedTests: tests,
        existingLegacyIssueNumbers: specificBySection.get(section.number) ?? [],
      },
    };
    packages.push({
      id: `RULE-${String(section.number).padStart(2, '0')}-${referenceOnly ? 'REFERENCE' : 'DECOMPOSE'}`,
      ...base,
    });

    const pureLeaf = /pure rules leaf module|Data \+ pure helpers implemented/.test(statusText);
    if (pureLeaf) {
      const moduleMatch = /`(src\/[^`]+\.ts)`/.exec(implementation);
      const blocked = section.number === 17;
      packages.push({
        id: `RULE-${String(section.number).padStart(2, '0')}-INTEGRATION`,
        kind: 'rule-implementation',
        title: `${section.number}.0 ${section.title}: integrate the existing leaf module and close documented deferrals`,
        track: 'mechanics',
        status: blocked ? 'blocked' : 'ready',
        priority: 'normal',
        section: section.number,
        sourceRefs,
        acceptance: integrationAcceptance(section),
        dependsOn: blocked ? ['PHASE-CLOSE-ASSAULT'] : [],
        legacyIssueNumbers: [],
        replacesIssueNumbers: [],
        coveredByIssueNumbers: specificBySection.get(section.number) ?? [],
        details: {
          module: moduleMatch?.[1] ?? null,
          documentedStatus: statusText,
          documentedImplementation: implementation,
          documentedTests: tests,
        },
      });
    }
    section.statusText = statusText;
    section.sourceRefs = sourceRefs;
    section.implementation = implementation;
    section.tests = tests;
  }

  const phaseIssueMap = overrides.phaseIssueMap ?? {};
  const coveredByNode = new Map();
  for (const [numberText, nodeId] of Object.entries(phaseIssueMap)) {
    const number = Number(numberText);
    if (!coveredByNode.has(nodeId)) coveredByNode.set(nodeId, []);
    coveredByNode.get(nodeId).push(number);
  }
  const implementedNodes = new Set(overrides.implementedPhaseNodeIds ?? []);
  const nodeIds = new Set(sequenceNodes.map(node => node.id));
  for (const node of sequenceNodes) {
    const id = `PHASE-${slug(node.id).toUpperCase()}`;
    const coveredByIssueNumbers = coveredByNode.get(node.id) ?? [];
    const hasChildren = sequenceNodes.some(candidate => candidate.parentId === node.id);
    const complete = implementedNodes.has(node.id);
    const status = complete ? 'complete' : hasChildren || node.kind === 'stage' || node.templateRef ? 'blocked' : 'ready';
    packages.push({
      id,
      kind: 'phase-integration',
      title: `${node.title} (\`${node.id}\`)`,
      track: 'mechanics',
      status,
      priority: 'normal',
      section: NODE_SECTION[node.id] ?? null,
      sourceRefs: node.sources.length > 0 ? node.sources : [docsRef(`Sequence node ${node.id}`)],
      acceptance: complete ? [`Canonical node integration is present in src/engine/cna/module.ts and test/cna-module.test.ts; preserve it while dependent mechanics are completed.`] : phaseAcceptance(node),
      dependsOn: node.parentId && nodeIds.has(node.parentId) && !implementedNodes.has(node.parentId) ? [`PHASE-${slug(node.parentId).toUpperCase()}`] : [],
      legacyIssueNumbers: [],
      replacesIssueNumbers: [],
      coveredByIssueNumbers,
      details: {
        nodeId: node.id,
        nodeKind: node.kind,
        parentId: node.parentId,
        actors: node.actors,
        ordering: node.ordering,
        conditionId: node.conditionId,
        alternateConditionIds: node.alternateConditionIds,
        templateRef: node.templateRef,
      },
      completionEvidence: complete ? { evidence: 'src/engine/cna/module.ts and test/cna-module.test.ts' } : undefined,
    });
  }

  for (const row of mapRows) {
    const mapSource = mapSources[row.section];
    const sourceRefs = [
      mapSource.source,
      { sourceId: 'S1', pdfPage: mapSource.s1PdfPage, reference: `S1 PDF ${mapSource.s1PdfPage} duplicate Map ${row.section}` },
      docsRef(`docs/progress.md authoritative working manifest, Map ${row.section}`),
    ];
    packages.push({
      id: `MAP-${row.section}-BASE-DECOMPOSE`,
      kind: 'map-decomposition',
      title: `Map ${row.section}: verify lattice and decompose ${row.missing.toLocaleString()} base-missing records into exact batches`,
      track: `map-section-${row.section.toLowerCase()}`,
      status: 'ready',
      priority: row.missing > 800 ? 'high' : 'normal',
      section: null,
      sourceRefs,
      acceptance: mapAcceptance(row),
      dependsOn: [],
      legacyIssueNumbers: [],
      replacesIssueNumbers: broadMapBySection.get(row.section) ?? [],
      coveredByIssueNumbers: [],
      details: { mapSection: row.section, ...row },
    });
    packages.push({
      id: `MAP-${row.section}-FEATURES-DECOMPOSE`,
      kind: 'map-decomposition',
      title: `Map ${row.section}: inventory and decompose remaining feature layers`,
      track: `map-section-${row.section.toLowerCase()}`,
      status: 'ready',
      priority: 'normal',
      section: null,
      sourceRefs,
      acceptance: mapAcceptance(row, true),
      dependsOn: [`MAP-${row.section}-BASE-DECOMPOSE`],
      legacyIssueNumbers: [],
      replacesIssueNumbers: [],
      coveredByIssueNumbers: [],
      details: { mapSection: row.section, featureLayers: ['locationSymbols', 'facilitySymbols', 'surfaces', 'hexsides', 'adjacency'] },
    });
  }

  for (const ruling of rulings) {
    packages.push({
      id: ruling.id,
      kind: 'source-ruling',
      title: `${ruling.id}: ${ruling.title}`,
      track: 'scope',
      status: 'needs-human',
      priority: 'high',
      section: null,
      sourceRefs: ruling.sourceRefs,
      acceptance: [
        'A human must resolve the documented source ambiguity or supply a clearer authoritative printing; do not choose a value automatically.',
        'Record the decision and evidence in docs/source-issues.md and update every affected baseline package before implementation resumes.',
      ],
      dependsOn: [],
      legacyIssueNumbers: [],
      replacesIssueNumbers: [],
      coveredByIssueNumbers: [],
      details: { rulingBody: ruling.body },
    });
  }

  for (const pkg of overrides.packages ?? []) {
    packages.push({
      priority: 'normal',
      section: null,
      dependsOn: [],
      legacyIssueNumbers: [],
      replacesIssueNumbers: [],
      coveredByIssueNumbers: [],
      details: {},
      ...pkg,
    });
  }

  const gatePackages = gates.map((requirement, index) => {
    const number = index + 1;
    const id = `GATE-${String(number).padStart(2, '0')}`;
    const status = number === 2 ? 'ready' : number === 8 ? 'reference-only' : 'blocked';
    return {
      id,
      kind: 'validation-gate',
      title: `Validation gate ${number}: ${requirement}`,
      track: GATE_TRACKS[index],
      status,
      priority: number === 2 ? 'high' : 'normal',
      section: null,
      sourceRefs: [docsRef(`docs/rules-coverage.md#validation-gates gate ${number}`)],
      acceptance: number === 8 ? [requirement, 'Preserve this as a reporting policy; no implementation issue is required.'] : [requirement, 'Record objective evidence and independent review in the structured baseline before marking this gate complete.'],
      dependsOn: [],
      legacyIssueNumbers: [],
      replacesIssueNumbers: [],
      coveredByIssueNumbers: [],
      details: { gateNumber: number, requirement },
    };
  });
  packages.push(...gatePackages);

  const previousById = new Map((previousBaseline?.packages ?? []).map(pkg => [pkg.id, pkg]));
  for (const pkg of packages) {
    pkg.details = { ...(pkg.details ?? {}) };
    const previous = previousById.get(pkg.id);
    if (previous) {
      pkg.legacyIssueNumbers = [...new Set([...(previous.legacyIssueNumbers ?? []), ...(pkg.legacyIssueNumbers ?? [])])].sort((a, b) => a - b);
      pkg.replacesIssueNumbers = [...new Set([...(previous.replacesIssueNumbers ?? []), ...(pkg.replacesIssueNumbers ?? [])])].sort((a, b) => a - b);
      if (pkg.details.legacyBody === undefined && previous.details?.legacyBody !== undefined) {
        pkg.details.legacyBody = previous.details.legacyBody;
      }
    }
    pkg.details.fingerprint = fingerprint(pkg);
    if (previous?.status === 'complete' && previous.completionEvidence && previous.details?.fingerprint === pkg.details.fingerprint) {
      pkg.status = 'complete';
      pkg.completionEvidence = previous.completionEvidence;
    }
  }

  const sectionPackages = packages.filter(pkg => pkg.section !== null && pkg.section !== undefined);
  const baseline = {
    schema: BASELINE_SCHEMA,
    revision,
    sourceCommit,
    policies: {
      issueMarker: 'cna-scope-id',
      defaultBatchSize: 20,
      closureRequiresProof: true,
      futureDataRequiresStructuredBaselineUpdate: true,
    },
    sections: sections.map(section => ({
      number: section.number,
      title: section.title,
      status: section.statusText,
      sourceRefs: section.sourceRefs,
      packageIds: sectionPackages.filter(pkg => pkg.section === section.number).map(pkg => pkg.id),
    })),
    gates: gatePackages.map((pkg, index) => ({
      id: pkg.id,
      packageId: pkg.id,
      status: pkg.status,
      requirement: gates[index],
    })),
    packages,
  };
  const issues = validateBaseline(baseline);
  if (issues.length > 0) throw new Error(`baseline validation failed:\n${issues.join('\n')}`);
  return baseline;
}

async function main() {
  const args = process.argv.slice(2);
  const value = (name, fallback) => {
    const index = args.indexOf(`--${name}`);
    return index >= 0 ? args[index + 1] : fallback;
  };
  const sourceCommit = value('source-commit', process.env.GIT_COMMIT ?? '');
  if (!/^[0-9a-f]{40}$/.test(sourceCommit)) throw new Error('--source-commit must be a full git SHA');
  const revision = value('revision', new Date().toISOString());
  const [rulesMarkdown, progressMarkdown, sourceIssuesMarkdown, overrides, legacy, previousBaseline] = await Promise.all([
    readFile(path.join(repo, 'docs/rules-coverage.md'), 'utf8'),
    readFile(path.join(repo, 'docs/progress.md'), 'utf8'),
    readFile(path.join(repo, 'docs/source-issues.md'), 'utf8'),
    readJsonIfExists(path.join(repo, 'docs/scope-overrides.json'), {}),
    readJsonIfExists(path.join(repo, value('issues', 'docs/scope-legacy-issues.json')), { issues: [], openPrIssueNumbers: [] }),
    readJsonIfExists(path.join(repo, 'docs/scope-baseline.json'), null),
  ]);
  const baseline = buildBaseline({
    rulesMarkdown,
    progressMarkdown,
    sourceIssuesMarkdown,
    overrides,
    legacy,
    previousBaseline,
    sourceCommit,
    revision,
  });
  await writeFile(path.join(repo, 'docs/scope-baseline.json'), `${JSON.stringify(baseline, null, 2)}\n`);
  await writeFile(path.join(repo, 'docs/scope-baseline.md'), renderBaselineReport(baseline));
  console.log(`wrote ${baseline.packages.length} packages across ${baseline.sections.length} rule sections and ${baseline.gates.length} gates`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
