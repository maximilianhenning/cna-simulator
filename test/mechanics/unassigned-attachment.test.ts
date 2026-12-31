import assert from 'node:assert/strict';
import test from 'node:test';

import {
  applyUnassignedAttachment,
  attachableUnassignedPairs,
  attachedUnassignedUnitIds,
  evaluateUnassignedAttachment,
  KNOWN_ATTACHMENT_CLASSES,
  parseMaximumAttachmentLimit,
  resolveMaximumAttachmentRow,
  UNASSIGNED_ATTACHMENT_RULE_IDS,
  UNASSIGNED_ATTACHMENT_SOURCES,
  validateUnassignedAttachment,
} from '../../src/engine/cna/unassigned-attachment.js';
import type { ParsedMaximumAttachmentLimit } from '../../src/engine/cna/unassigned-attachment.js';
import { MAXIMUM_ATTACHMENT_ROWS } from '../../src/scenario/charts/maximum-attachment.js';
import type { CNAState, CNAUnitState } from '../../src/engine/cna/state.js';
import { effectiveHexId, MissingCanonicalDataError } from '../../src/engine/cna/state.js';
import { StateInvariantError } from '../../src/engine/types.js';

/**
 * S1 case 19.42 — attachment of a NON-ASSIGNED unit to a Parent Formation in
 * the same hex, owning player's Reorganization Segment only, 2 CP for EACH of
 * both units (chart 6.3 row 'attach-unassigned-unit', S1 PDF 96), bounded by
 * the chart 19.5 Maximum Attachment limits (S6.4 PDF 6; rule text S1 PDF 29-30,
 * duplicate S6.1 PDF 29-30) with 19.46 chain counting.
 *
 * All units are explicitly SYNTHETIC fixtures (canonical counter/OA data is
 * blocked); the chart rows, CP costs, timings, and rule text are canonical
 * transcribed values. Parser interpretations (max total = max over printed
 * 'or' alternatives, Brigade = 1 unit, '1 Company.'/'1 Artillery unit.' as a
 * required class) are project encoding decisions, flagged in the PR body.
 */

function unit(overrides: Partial<CNAUnitState>): CNAUnitState {
  return {
    id: 'synthetic-unit',
    side: 'axis',
    label: 'Synthetic unit (synthetic fixture)',
    hexId: 'C0101',
    assignedToUnitId: null,
    attachedToUnitId: null,
    capability: { cpa: 8, expendedCp: 0, cohesionLevel: 0 },
    stackingPoints: 2,
    motorized: false,
    engineer: false,
    conductingTraining: false,
    rawDefensiveCaPoints: 10,
    combatUnit: true,
    haltedByZocThisSegment: false,
    status: 'active',
    ...overrides,
  };
}

function parent(overrides: Partial<CNAUnitState>): CNAUnitState {
  return unit({ id: 'parent', label: 'Synthetic Parent Formation (synthetic fixture)', stackingPoints: 5, ...overrides });
}

function stateOf(units: CNAUnitState[]): CNAState {
  return { units: Object.fromEntries(units.map(entry => [entry.id, entry])) } as CNAState;
}

test('19.42 source data: rule id cna.19.42 and canonical source references', () => {
  assert.equal(UNASSIGNED_ATTACHMENT_RULE_IDS.attachUnassigned, 'cna.19.42');
  assert.deepEqual(UNASSIGNED_ATTACHMENT_SOURCES.rule, {
    sourceId: 'S1',
    pdfPage: 29,
    reference: UNASSIGNED_ATTACHMENT_SOURCES.rule.reference,
  });
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.rule.sourceId, 'S1');
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.rule.pdfPage, 29);
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.ruleDuplicate.sourceId, 'S6.1');
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.ruleDuplicate.pdfPage, 29);
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.limitsIntro.pdfPage, 29);
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.limitsRule.sourceId, 'S1');
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.limitsRule.pdfPage, 30);
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.limitsRuleDuplicate.sourceId, 'S6.1');
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.limitsRuleDuplicate.pdfPage, 30);
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.chainCounting.pdfPage, 30); // 19.46
  assert.deepEqual(UNASSIGNED_ATTACHMENT_SOURCES.chart, { sourceId: 'S6.4', pdfPage: 6, reference: 'chart 19.5 Maximum Attachment Chart' });
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.cpChart.sourceId, 'S1');
  assert.equal(UNASSIGNED_ATTACHMENT_SOURCES.cpChart.pdfPage, 96); // chart 6.3
  assert.match(UNASSIGNED_ATTACHMENT_SOURCES.cpChart.reference, /Attach-unassigned/);
});

test('chart 19.5 parser golden: all 20 transcribed rows (S6.4 PDF 6)', () => {
  assert.equal(MAXIMUM_ATTACHMENT_ROWS.length, 20);
  // Expected ParsedMaximumAttachmentLimit per row key `${side}/${unitType}`
  // (project encoding decisions: max total = max over printed 'or'
  // alternatives; a printed Brigade counts as one unit; per-class
  // caps/prohibitions unioned; '1 Company.'/'1 Artillery unit.' = required class).
  const expected: Record<string, Omit<ParsedMaximumAttachmentLimit, 'printedMaximum'>> = {
    'allied/Armor Division (GT-1-67)': { maxTotalUnits: 2, maxByClass: { infantry: 1 }, prohibitedClasses: ['tank'], requiredClass: null },
    'allied/Armor Division (GT 68+ )': { maxTotalUnits: 3, maxByClass: { infantry: 1, tank: 1 }, prohibitedClasses: [], requiredClass: null },
    'allied/Infantry Division': { maxTotalUnits: 2, maxByClass: { infantry: 1 }, prohibitedClasses: ['tank'], requiredClass: null },
    'allied/Tank Brigade (GT 1-67)': { maxTotalUnits: 2, maxByClass: { infantry: 1 }, prohibitedClasses: ['tank'], requiredClass: null },
    'allied/Tank Brigade (GT 68+)': { maxTotalUnits: 1, maxByClass: {}, prohibitedClasses: ['tank'], requiredClass: null },
    'allied/other Brigade': { maxTotalUnits: 1, maxByClass: {}, prohibitedClasses: [], requiredClass: null },
    'allied/any Battalion': { maxTotalUnits: 1, maxByClass: {}, prohibitedClasses: [], requiredClass: 'company' },
    'allied/Matruh Garrison (GT 1-12)': { maxTotalUnits: 6, maxByClass: { gun: 1 }, prohibitedClasses: ['tank'], requiredClass: null },
    'allied/Selby Force (GT 13 +)': { maxTotalUnits: 5, maxByClass: { infantry: 3 }, prohibitedClasses: ['recce', 'tank'], requiredClass: null },
    'german/Armor Division': { maxTotalUnits: 4, maxByClass: {}, prohibitedClasses: ['tank'], requiredClass: null },
    'german/Infantry Division': { maxTotalUnits: 3, maxByClass: {}, prohibitedClasses: ['tank'], requiredClass: null },
    'german/Infantry or Armor Regiment': { maxTotalUnits: 1, maxByClass: {}, prohibitedClasses: [], requiredClass: null },
    'german/Battle Group': { maxTotalUnits: 4, maxByClass: {}, prohibitedClasses: [], requiredClass: null },
    'german/Artillery Brigade HQ': { maxTotalUnits: 1, maxByClass: {}, prohibitedClasses: [], requiredClass: 'artillery' },
    'german/any Battalion': { maxTotalUnits: 1, maxByClass: {}, prohibitedClasses: [], requiredClass: 'company' },
    'italian/Armor Division/Tank Group': { maxTotalUnits: 2, maxByClass: {}, prohibitedClasses: [], requiredClass: null },
    'italian/Infantry Division': { maxTotalUnits: 2, maxByClass: { infantry: 1, tank: 1 }, prohibitedClasses: [], requiredClass: null },
    'italian/Brigade/Regiment': { maxTotalUnits: 1, maxByClass: {}, prohibitedClasses: [], requiredClass: null },
    'italian/Battle Group': { maxTotalUnits: 3, maxByClass: {}, prohibitedClasses: [], requiredClass: null },
    'italian/any Battalion': { maxTotalUnits: 0, maxByClass: {}, prohibitedClasses: [], requiredClass: null },
  };
  for (const row of MAXIMUM_ATTACHMENT_ROWS) {
    const key = `${row.side}/${row.unitType}`;
    const want = expected[key];
    assert.ok(want, `unexpected chart row ${key}`);
    const parsed = parseMaximumAttachmentLimit(row);
    assert.deepEqual(
      { ...parsed, printedMaximum: undefined },
      { ...want, printedMaximum: undefined },
      `chart 19.5 row '${key}'`,
    );
    assert.equal(parsed.printedMaximum, row.printedMaximum);
  }
});

test('chart 19.5 parser fails loudly on cells with no parseable unit count', () => {
  for (const printedMaximum of ['some unquantified text', 'no tank', 'a few']) {
    assert.throws(
      () => parseMaximumAttachmentLimit({ printedMaximum }),
      (err: unknown) => {
        assert.ok(err instanceof MissingCanonicalDataError);
        assert.equal(err.dataId, 'maximum-attachment-limit');
        return true;
      },
    );
  }
});

test('resolveMaximumAttachmentRow: resolves known keys, loud on unset/unknown/bad-side keys', () => {
  const row = resolveMaximumAttachmentRow(parent({ maximumAttachmentRowKey: 'german/Battle Group' }));
  assert.equal(row.side, 'german');
  assert.equal(row.unitType, 'Battle Group');
  assert.equal(row.printedMaximum, '4 units.');
  assert.equal(row.source.sourceId, 'S6.4');
  assert.equal(row.source.pdfPage, 6);

  const expectMissing = (unit_: CNAUnitState, fragment: string) => {
    assert.throws(
      () => resolveMaximumAttachmentRow(unit_),
      (err: unknown) => {
        assert.ok(err instanceof MissingCanonicalDataError);
        assert.equal(err.dataId, 'maximum-attachment-row');
        assert.ok(err.message.includes(fragment), `message '${err.message}' should include '${fragment}'`);
        return true;
      },
    );
  };
  expectMissing(parent({}), 'no chart 19.5 row transcribed');
  expectMissing(parent({ maximumAttachmentRowKey: null }), 'no chart 19.5 row transcribed');
  expectMissing(parent({ maximumAttachmentRowKey: 'french/Battle Group' }), "unknown chart side 'french'");
  expectMissing(parent({ maximumAttachmentRowKey: 'german/No Such Row' }), 'unknown chart 19.5 row key');
});

test('19.46 chain counting: attachedUnassignedUnitIds walks attachedToUnitId chains, skips assigned/eliminated', () => {
  const p = parent({ id: 'p', maximumAttachmentRowKey: 'german/Battle Group', hexId: 'C0101' });
  const direct = unit({ id: 'direct', attachedToUnitId: 'p', hexId: null });
  const chained = unit({ id: 'chained', attachedToUnitId: 'direct', hexId: null });
  const assigned = unit({ id: 'assigned', assignedToUnitId: 'p', attachedToUnitId: 'p', hexId: null }); // 19.4: assigned units do not count against 19.5
  const destroyed = unit({ id: 'dead', attachedToUnitId: 'p', hexId: null, status: 'destroyed' });
  const unrelated = unit({ id: 'other', hexId: 'C0102' });
  const state = stateOf([p, direct, chained, assigned, destroyed, unrelated]);
  assert.deepEqual(attachedUnassignedUnitIds(state, 'p').sort(), ['chained', 'direct']);
  assert.deepEqual(attachedUnassignedUnitIds(state, 'other'), []);

  // A cycle that does NOT include the target is detected during the walk.
  const cyclic = stateOf([
    parent({ id: 'p', maximumAttachmentRowKey: 'german/Battle Group' }),
    unit({ id: 'x', attachedToUnitId: 'y', hexId: null }),
    unit({ id: 'y', attachedToUnitId: 'x', hexId: null }),
  ]);
  assert.throws(
    () => attachedUnassignedUnitIds(cyclic, 'p'),
    (err: unknown) => {
      assert.ok(err instanceof StateInvariantError);
      assert.match(err.message, /attachment cycle/);
      return true;
    },
  );
});

test('19.42 evaluate: positive eligibility with chart 19.5 row data attached', () => {
  const p = parent({ id: 'p', maximumAttachmentRowKey: 'german/Battle Group' });
  const u = unit({ id: 'u', hexId: 'C0101' });
  const state = stateOf([p, u]);
  const check = evaluateUnassignedAttachment(state, 'u', 'p');
  assert.ok(check.eligible);
  assert.equal(check.unitId, 'u');
  assert.equal(check.parentUnitId, 'p');
  assert.equal(check.rowKey, 'german/Battle Group');
  assert.equal(check.printedMaximum, '4 units.');
  assert.equal(check.attachedCount, 0);
  assert.deepEqual(check.attachedIds, []);
  assert.equal(check.maximum.maxTotalUnits, 4);
  // Class-unconstrained row: candidate without attachmentClasses does not throw.
});

test('19.42 evaluate: precondition negatives with reasons (checked before any data lookup)', () => {
  const p = parent({ id: 'p', maximumAttachmentRowKey: 'german/Battle Group' });
  const eliminatedU = unit({ id: 'eu', status: 'destroyed' });
  const eliminatedP = parent({ id: 'ep', maximumAttachmentRowKey: 'german/Battle Group', status: 'surrendered' });
  const assigned = unit({ id: 'asg', assignedToUnitId: 'p' });
  const attached = unit({ id: 'att', attachedToUnitId: 'p', hexId: null });
  const enemy = unit({ id: 'en', side: 'commonwealth' });
  const farAway = unit({ id: 'far', hexId: 'C0102' });
  // Parent WITHOUT a row key: precondition failures must not trigger loud data errors.
  const bareP = parent({ id: 'bare' });
  const state = stateOf([p, bareP, eliminatedU, eliminatedP, assigned, attached, enemy, farAway]);

  const reason = (unitId: string, parentId: string) => {
    const check = evaluateUnassignedAttachment(state, unitId, parentId);
    assert.ok(!check.eligible);
    return check.reason;
  };
  assert.equal(reason('ghost', 'p'), 'unit-unknown');
  assert.equal(reason('eu', 'ghost'), 'parent-unknown');
  assert.equal(reason('p', 'p'), 'same-unit');
  assert.equal(reason('eu', 'p'), 'unit-eliminated');
  assert.equal(reason('far', 'ep'), 'parent-eliminated');
  assert.equal(reason('asg', 'p'), 'not-unassigned');
  assert.equal(reason('att', 'p'), 'already-attached');
  assert.equal(reason('en', 'p'), 'side-mismatch');
  assert.equal(reason('far', 'p'), 'not-same-hex');
  // Same preconditions against a parent with no row key: still no data error.
  assert.equal(reason('far', 'bare'), 'not-same-hex');
  assert.equal(reason('en', 'bare'), 'side-mismatch');

  // Once preconditions pass, a parent without a transcribed row key fails loudly.
  const u = unit({ id: 'u', hexId: 'C0101' });
  const loudState = stateOf([bareP, u]);
  assert.throws(
    () => evaluateUnassignedAttachment(loudState, 'u', 'bare'),
    (err: unknown) => {
      assert.ok(err instanceof MissingCanonicalDataError);
      assert.equal(err.dataId, 'maximum-attachment-row');
      return true;
    },
  );
});

test('19.5 boundary: capacity-1 eligible, at capacity blocked, No-units row always blocked', () => {
  const attachedN = (n: number) =>
    Array.from({ length: n }, (_, i) => unit({ id: `a${i}`, attachedToUnitId: 'p', hexId: null }));
  const p = parent({ id: 'p', maximumAttachmentRowKey: 'german/Battle Group' }); // '4 units.'
  const u = unit({ id: 'u', hexId: 'C0101' });

  let state = stateOf([p, u, ...attachedN(3)]);
  let check = evaluateUnassignedAttachment(state, 'u', 'p');
  assert.ok(check.eligible);
  assert.equal(check.attachedCount, 3);

  state = stateOf([p, u, ...attachedN(4)]);
  check = evaluateUnassignedAttachment(state, 'u', 'p');
  assert.ok(!check.eligible);
  assert.equal(check.reason, 'at-capacity');

  // 'No units.' row (italian/any Battalion): blocked even with nothing attached.
  // Italian units are side 'axis'; the chart-side key stays 'italian/any Battalion'.
  const noUnits = parent({ id: 'np', side: 'axis', maximumAttachmentRowKey: 'italian/any Battalion' });
  const iu = unit({ id: 'iu', side: 'axis', hexId: 'C0101' });
  const noUnitsState = stateOf([noUnits, iu]);
  const noUnitsCheck = evaluateUnassignedAttachment(noUnitsState, 'iu', 'np');
  assert.ok(!noUnitsCheck.eligible);
  assert.equal(noUnitsCheck.reason, 'at-capacity');
});

test('19.5 class constraints: prohibitions, required class, per-class caps, loud missing classes', () => {
  // '1 Brigade and 1 unit or 4 units. No Tank.' (german/Armor Division).
  const armorP = parent({ id: 'ad', maximumAttachmentRowKey: 'german/Armor Division' });
  const tankU = unit({ id: 'tank', hexId: 'C0101', attachmentClasses: ['tank'] });
  const infU = unit({ id: 'inf', hexId: 'C0101', attachmentClasses: ['infantry'] });
  let state = stateOf([armorP, tankU, infU]);
  assert.equal((() => { const c = evaluateUnassignedAttachment(state, 'tank', 'ad'); return c.eligible ? null : c.reason; })(), 'prohibited-class');
  assert.ok(evaluateUnassignedAttachment(state, 'inf', 'ad').eligible);

  // Missing/unknown attachmentClasses on a class-constrained row: loud.
  const noClass = unit({ id: 'nc', hexId: 'C0101' });
  const badClass = unit({ id: 'bc', hexId: 'C0101', attachmentClasses: ['hovercraft'] });
  for (const [candidate, dataId] of [[noClass, 'maximum-attachment-class'], [badClass, 'maximum-attachment-class']] as const) {
    const s = stateOf([armorP, candidate]);
    assert.throws(
      () => evaluateUnassignedAttachment(s, candidate.id, 'ad'),
      (err: unknown) => {
        assert.ok(err instanceof MissingCanonicalDataError);
        assert.equal(err.dataId, dataId);
        return true;
      },
    );
  }
  assert.deepEqual([...KNOWN_ATTACHMENT_CLASSES].sort(), ['artillery', 'brigade', 'company', 'gun', 'infantry', 'recce', 'tank']);

  // Required class: '1 Company.' (german/any Battalion).
  const bnP = parent({ id: 'bn', maximumAttachmentRowKey: 'german/any Battalion' });
  const infOnly = unit({ id: 'io', hexId: 'C0101', attachmentClasses: ['infantry'] });
  const company = unit({ id: 'co', hexId: 'C0101', attachmentClasses: ['company'] });
  const bnState = stateOf([bnP, infOnly, company]);
  const reqMiss = evaluateUnassignedAttachment(bnState, 'io', 'bn');
  assert.ok(!reqMiss.eligible);
  assert.equal(reqMiss.reason, 'missing-required-class');
  assert.ok(evaluateUnassignedAttachment(bnState, 'co', 'bn').eligible);

  // Required class: '1 Artillery unit.' (german/Artillery Brigade HQ).
  const artP = parent({ id: 'art', maximumAttachmentRowKey: 'german/Artillery Brigade HQ' });
  const artU = unit({ id: 'au', hexId: 'C0101', attachmentClasses: ['artillery'] });
  const artState = stateOf([artP, infOnly, artU]);
  assert.ok(!evaluateUnassignedAttachment(artState, 'io', 'art').eligible);
  assert.ok(evaluateUnassignedAttachment(artState, 'au', 'art').eligible);

  // Per-class cap: '2 units. 1 Infantry; no Tank.' (allied/Infantry Division).
  // Allied units are side 'commonwealth'; the chart-side key stays 'allied/...'.
  const divP = parent({ id: 'div', side: 'commonwealth', maximumAttachmentRowKey: 'allied/Infantry Division' });
  const attachedInf = unit({ id: 'ai', side: 'commonwealth', attachedToUnitId: 'div', hexId: null, attachmentClasses: ['infantry'] });
  const candInf = unit({ id: 'ci', side: 'commonwealth', hexId: 'C0101', attachmentClasses: ['infantry'] });
  const candRecce = unit({ id: 'cr', side: 'commonwealth', hexId: 'C0101', attachmentClasses: ['recce'] });
  const capState = stateOf([divP, attachedInf, candInf, candRecce]);
  const capHit = evaluateUnassignedAttachment(capState, 'ci', 'div');
  assert.ok(!capHit.eligible);
  assert.equal(capHit.reason, 'class-cap-exceeded');
  // A recce candidate is under no cap (and tank is prohibited, not recce).
  assert.ok(evaluateUnassignedAttachment(capState, 'cr', 'div').eligible);
});

test('19.42 generator: inert without row key, one pair per eligible unit/parent, skips ineligible', () => {
  const bareP = parent({ id: 'bare' });
  const u = unit({ id: 'u', hexId: 'C0101' });
  const inert = stateOf([bareP, u]);
  assert.deepEqual(attachableUnassignedPairs(inert, 'axis'), []);

  const p = parent({ id: 'p', maximumAttachmentRowKey: 'german/Battle Group' });
  const ok = unit({ id: 'ok', hexId: 'C0101' });
  const far = unit({ id: 'far', hexId: 'C0102' });
  const enemy = unit({ id: 'en', side: 'commonwealth', hexId: 'C0101' });
  const deadP = parent({ id: 'deadp', maximumAttachmentRowKey: 'german/Battle Group', status: 'destroyed', hexId: 'C0202' });
  const state = stateOf([p, deadP, ok, far, enemy, u]);
  const pairs = attachableUnassignedPairs(state, 'axis');
  assert.deepEqual(pairs.map(pair => [pair.unitId, pair.parentUnitId]), [['ok', 'p'], ['u', 'p']]);
  // Other actor gets nothing (owning player's segment only, 19.42).
  assert.deepEqual(attachableUnassignedPairs(state, 'commonwealth'), []);
});

test('19.42 validate: throws StateInvariantError with reason when ineligible, returns evaluation when eligible', () => {
  const p = parent({ id: 'p', maximumAttachmentRowKey: 'german/Battle Group' });
  const far = unit({ id: 'far', hexId: 'C0102' });
  const u = unit({ id: 'u', hexId: 'C0101' });
  const state = stateOf([p, far, u]);
  assert.throws(() => validateUnassignedAttachment(state, 'far', 'p'), (err: unknown) => {
    assert.ok(err instanceof StateInvariantError);
    assert.match(err.message, /not-same-hex/);
    return true;
  });
  const evaluation = validateUnassignedAttachment(state, 'u', 'p');
  assert.equal(evaluation.rowKey, 'german/Battle Group');
  assert.equal(evaluation.attachedCount, 0);
});

test('19.42 apply: 2 CP for EACH of both units (chart 6.3 row attach-unassigned-unit, S1 PDF 96), attach state set, input untouched', () => {
  const p = parent({ id: 'p', maximumAttachmentRowKey: 'german/Battle Group', hexId: 'C0101' });
  const u = unit({ id: 'u', hexId: 'C0101' });
  const state = stateOf([p, u]);
  const { units, evaluation, expenditure } = applyUnassignedAttachment(state, 'u', 'p');

  assert.equal(evaluation.rowKey, 'german/Battle Group');
  assert.equal(units.u?.attachedToUnitId, 'p');
  assert.equal(units.u?.hexId, null);
  assert.equal(units.u?.assignedToUnitId, null); // 19.42 attaches only; assignment is 19.21
  assert.equal(units.u?.capability.expendedCp, 2);
  assert.equal(units.p?.capability.expendedCp, 2);
  assert.deepEqual(expenditure.results.map(result => result.cpExpended), [2, 2]);
  assert.deepEqual(expenditure.results.map(result => result.unit.id).sort(), ['p', 'u']);
  // 19.46: effective hex still resolves through the parent.
  const next = stateOf([units.p as CNAUnitState, units.u as CNAUnitState]);
  assert.equal(effectiveHexId(next, 'u'), 'C0101');
  // Input state is not mutated.
  assert.equal(state.units.u?.attachedToUnitId, null);
  assert.equal(state.units.u?.hexId, 'C0101');
  assert.equal(state.units.u?.capability.expendedCp, 0);

  // Applying an ineligible pair throws and does not mutate.
  const far = unit({ id: 'far', hexId: 'C0102' });
  const state2 = stateOf([p, far]);
  assert.throws(() => applyUnassignedAttachment(state2, 'far', 'p'), StateInvariantError);
  assert.equal(state2.units.far?.attachedToUnitId, null);
});

test('19.42 apply: CP beyond a unit’s CPA earns Disorganization Points for each payer (6.21 analog)', () => {
  const p = parent({
    id: 'p',
    maximumAttachmentRowKey: 'german/Battle Group',
    hexId: 'C0101',
    capability: { cpa: 1, expendedCp: 0, cohesionLevel: 0 },
  });
  const u = unit({ id: 'u', hexId: 'C0101', capability: { cpa: 1, expendedCp: 0, cohesionLevel: 0 } });
  const state = stateOf([p, u]);
  const { units, expenditure } = applyUnassignedAttachment(state, 'u', 'p');
  // 2 CP against CPA 1: expended 2, one point over CPA -> 1 Disorganization Point each.
  assert.equal(units.u?.capability.expendedCp, 2);
  assert.equal(units.u?.capability.cohesionLevel, -1);
  assert.equal(units.p?.capability.expendedCp, 2);
  assert.equal(units.p?.capability.cohesionLevel, -1);
  assert.deepEqual(expenditure.results.map(result => result.disorganizationPointsEarned), [1, 1]);
});
