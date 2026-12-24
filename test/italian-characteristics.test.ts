import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getItalianUnitCharacteristics,
  ITALIAN_CHARACTERISTICS_SOURCES,
  ITALIAN_OA_UNITS,
  ITALIAN_UNIT_CHARACTERISTICS,
  resolveItalianOaUnitToe,
  validateItalianCharacteristicsData,
} from '../src/index.js';
import type { PrintedNumericValue } from '../src/index.js';

const v = (value: number, parenthesized = false): PrintedNumericValue => ({ value, parenthesized });

test('S1 4.46b required Italian rows match both chart printings without validation issues', () => {
  assert.deepEqual(validateItalianCharacteristicsData(), []);
  assert.equal(ITALIAN_UNIT_CHARACTERISTICS.length, 5);
  const expected = {
    b: { unitType: 'Headquarters', cpa: 30, offensive: v(0), defensive: v(1, true), maximum: v(1, true) },
    u: { unitType: 'Infantry Bn-Eq', cpa: 10, offensive: v(1), defensive: v(1), maximum: v(7) },
    bb: { unitType: 'Infantry Bn-Eq', cpa: 8, offensive: v(5), defensive: v(7), maximum: v(2) },
    aaa: { unitType: 'Reconnaissance Company-Eq', cpa: 25, offensive: v(4), defensive: v(3), maximum: v(1) },
    bbb: { unitType: 'Engineer Battalion-Eq', cpa: 25, offensive: v(0), defensive: v(1, true), maximum: v(1, true) },
  } as const;
  for (const [idCode, row] of Object.entries(expected)) {
    const characteristics = getItalianUnitCharacteristics(idCode);
    assert.equal(characteristics.unitType, row.unitType, idCode);
    assert.equal(characteristics.cpa, row.cpa, idCode);
    assert.equal(characteristics.cpaQualifier, 'none', idCode);
    assert.deepEqual(characteristics.closeAssaultOffensive, row.offensive, idCode);
    assert.deepEqual(characteristics.closeAssaultDefensive, row.defensive, idCode);
    assert.deepEqual(characteristics.maximumToe, row.maximum, idCode);
    assert.equal(characteristics.antiAir, null, idCode);
    assert.equal(characteristics.barrage, null, idCode);
    assert.equal(characteristics.antiArmor, null, idCode);
    assert.equal(characteristics.vulnerability, null, idCode);
    assert.equal(characteristics.armorProtection, null, idCode);
    assert.equal(characteristics.corroboratingSource.pdfPage, 136, idCode);
  }
  assert.equal(getItalianUnitCharacteristics('b').source.pdfPage, 169);
  assert.equal(getItalianUnitCharacteristics('u').source.pdfPage, 169);
  assert.equal(getItalianUnitCharacteristics('bb').source.pdfPage, 169);
  assert.equal(getItalianUnitCharacteristics('aaa').source.pdfPage, 170);
  assert.equal(getItalianUnitCharacteristics('bbb').source.pdfPage, 170);
});

test('S1 4.44b N resolves every normal OA unit to its chart maximum', () => {
  const normalUnits = ITALIAN_OA_UNITS.filter(unit => unit.toe.kind === 'normal');
  assert.equal(normalUnits.length, 29);
  const counts: Record<string, number> = {};
  const expected = {
    b: { quantity: 1, parenthesized: true, count: 3 },
    u: { quantity: 7, parenthesized: false, count: 18 },
    bb: { quantity: 2, parenthesized: false, count: 3 },
    aaa: { quantity: 1, parenthesized: false, count: 2 },
    bbb: { quantity: 1, parenthesized: true, count: 3 },
  } as const;
  for (const unit of normalUnits) {
    const resolved = resolveItalianOaUnitToe(unit);
    assert.equal(resolved.kind, 'normal');
    if (resolved.kind !== 'normal') {
      continue;
    }
    const expectation = expected[unit.idCode as keyof typeof expected];
    assert.ok(expectation, `unexpected normal OA ID code ${unit.idCode}`);
    assert.equal(resolved.code, 'N');
    assert.equal(resolved.quantity, expectation.quantity, unit.name);
    assert.equal(resolved.parenthesized, expectation.parenthesized, unit.name);
    counts[unit.idCode] = (counts[unit.idCode] ?? 0) + 1;
  }
  assert.deepEqual(counts, { b: 3, u: 18, bb: 3, bbb: 3, aaa: 2 });
  assert.equal(ITALIAN_CHARACTERISTICS_SOURCES.normalToe.pdfPage, 147);
});

test('weapon-system OA rows bypass normal-TOE resolution unchanged', () => {
  const unit = ITALIAN_OA_UNITS.find(candidate => candidate.idCode === 'rr');
  assert.ok(unit);
  assert.deepEqual(resolveItalianOaUnitToe(unit), {
    kind: 'weapons',
    systems: [{ weapon: '47/32 Gun', quantity: 2 }],
  });
});

test('parenthesized values and dashes remain distinct from ordinary numbers and zero', () => {
  const headquarters = getItalianUnitCharacteristics('b');
  assert.deepEqual(headquarters.closeAssaultOffensive, v(0));
  assert.deepEqual(headquarters.closeAssaultDefensive, v(1, true));
  assert.deepEqual(headquarters.maximumToe, v(1, true));
  assert.equal(headquarters.antiAir, null);
  assert.equal(ITALIAN_CHARACTERISTICS_SOURCES.parenthesizedRatings.reference, '3.4 Units with Parenthesized Strengths');
  assert.deepEqual(ITALIAN_CHARACTERISTICS_SOURCES.parenthesizedClarification, {
    sourceId: 'S4',
    pdfPage: 1,
    reference: '3.4 clarification',
  });
});

test('unknown characteristics fail clearly and registry data is immutable', () => {
  assert.throws(() => getItalianUnitCharacteristics('unknown'), /unknown or not yet transcribed/);
  assert.throws(() => {
    const row = getItalianUnitCharacteristics('u') as { cpa: number };
    row.cpa = 99;
  }, TypeError);
});
