import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COMBAT_CALCULATION_ACTIVITIES,
  COMBAT_CALCULATIONS,
  COMBAT_CALCULATIONS_SOURCES,
  getCombatCalculationBlock,
  validateCombatCalculationsData,
} from '../../src/scenario/mechanics/combat-calculations.js';

/**
 * Chart [11.4] Land Combat Calculations Summary is transcribed verbatim from
 * S1 PDF 97 and cross-checked against the duplicate printing S6.4 PDF 2
 * (pixel-identical in the chart 11.4 area); both pages were visually
 * checked. These tests pin the verbatim formula lines and notes as golden
 * printed text.
 */

test('sources cite S1 PDF 97 and duplicate S6.4 PDF 2', () => {
  assert.deepEqual(COMBAT_CALCULATIONS_SOURCES.chart, {
    sourceId: 'S1',
    pdfPage: 97,
    reference: 'chart [11.4] Land Combat Calculations Summary',
  });
  assert.equal(COMBAT_CALCULATIONS_SOURCES.duplicateChart.sourceId, 'S6.4');
  assert.equal(COMBAT_CALCULATIONS_SOURCES.duplicateChart.pdfPage, 2);
});

test('three activities are present in printed order', () => {
  assert.deepEqual(COMBAT_CALCULATION_ACTIVITIES, ['barrage', 'anti-armor', 'close-assault']);
});

test('barrage block is verbatim chart [11.4] (S1 PDF 97)', () => {
  const block = getCombatCalculationBlock('barrage');
  assert.equal(block.heading, 'Barrage:');
  assert.equal(
    block.rawFormula,
    'Raw Barrage Points= Sum of the various Ratings × the respective assigned TOE Strength Points',
  );
  assert.equal(block.actualFormula, 'Actual Barrage Points = Raw Points ÷ 10');
  assert.deepEqual(block.notes, [
    'Ability to combine to attack a single target is affected by whether the barraging unit is Forward or Back and/or Italian.',
    'Terrain may benefit the target.',
  ]);
  assert.equal(block.source.sourceId, 'S1');
  assert.equal(block.source.pdfPage, 97);
  assert.equal(block.corroboratingSource.sourceId, 'S6.4');
  assert.equal(block.corroboratingSource.pdfPage, 2);
});

test('anti-armor block is verbatim, including printed singular "Point" (S1 PDF 97)', () => {
  const block = getCombatCalculationBlock('anti-armor');
  assert.equal(block.heading, 'Anti-armor:');
  assert.equal(
    block.rawFormula,
    'Raw Anti-armor Points= Sum of the various Ratings × the respective assigned TOE Strength Points',
  );
  // The chart prints the singular "Actual Anti-armor Point="; sic preserved.
  assert.equal(block.actualFormula, 'Actual Anti-armor Point= Raw Points ÷ 10');
  assert.deepEqual(block.notes, [
    'Terrain may benefit either Player.',
    'Minefields benefit the non-Phasing Player.',
    "Non-phasing Player is benefitted by the Phasing Player's forces having to enter the Non-Phasing Player's hex.",
  ]);
});

test('close-assault block is verbatim with all eight printed note lines (S1 PDF 97)', () => {
  const block = getCombatCalculationBlock('close-assault');
  assert.equal(block.heading, 'Close Assault');
  assert.equal(
    block.rawFormula,
    'Raw Close Assault Points= Sum of the Various respective Offensive or Defensive Ratings × the respective assigned TOE Strength Points',
  );
  assert.equal(block.actualFormula, 'Actual Close Assault Points= Raw Points ÷ 10');
  assert.deepEqual(block.notes, [
    'Phasing Player may be restricted because he is performing a Probe',
    "Either Player's Ratings may be reduced because their tank TOE Strength Points are not involved in a Combined Arms attack.",
    'Terrain may benefit either Player.',
    'Morale may benefit either Player.',
    'Organizational size of the units involved may benefit either Player.',
    '2:1 superiority in Raw Close Assault Points may benefit either Player.',
    'Minefields may benefit the non-Phasing Player.',
    'Engineer Units may benefit the Phasing Player.',
  ]);
});

test('getCombatCalculationBlock throws on unknown activity', () => {
  assert.throws(
    () => getCombatCalculationBlock('nonsense' as never),
    TypeError,
  );
});

test('COMBAT_CALCULATIONS keys match the activities exactly', () => {
  assert.deepEqual(Object.keys(COMBAT_CALCULATIONS).sort(), [...COMBAT_CALCULATION_ACTIVITIES].sort());
});

test('validateCombatCalculationsData reports no issues', () => {
  assert.deepEqual(validateCombatCalculationsData(), []);
});
