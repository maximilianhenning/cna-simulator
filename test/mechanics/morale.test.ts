import assert from 'node:assert/strict';
import test from 'node:test';

import {
  adjustedMoraleRating,
  assaultCohesionLevel,
  canVoluntarilySurrender,
  combatBattalionPresentForTraining,
  countValidRollsInRange,
  destroyedStrengthPoints,
  isValidMoraleDiceRoll,
  moraleChartResult,
  moraleChartRowLevel,
  MORALE_CHART_17_4,
  MORALE_CHART_17_4_FOOTNOTE,
  MORALE_CHART_ROW_LEVELS,
  MORALE_MODIFIER_COLUMNS,
  MORALE_RULE_IDS,
  MORALE_SOURCES,
  raiseUntrainedMoraleRating,
  resolveAssaultMorale,
  ROMMEL_ADJUSTED_MORALE_BONUS,
  trainingCountsThisOperationsStage,
  trainingStagesRequiredByChart17_6,
  validateMoraleChartData,
  voluntarySurrenderDestructionPercentages,
  VOLUNTARY_SURRENDER_ACCEPTANCE_COST_CP,
  VOLUNTARY_SURRENDER_TANKS_GUNS_PERCENT_PER_DIE,
  VOLUNTARY_SURRENDER_TRUCKS_PERCENT_PER_DIE,
} from '../../src/index.js';

/**
 * Rule area 17.0 — Morale. Golden vectors are the printed examples and chart
 * cells of S1 PDF 27–28 (rule text) and S1 PDF 100 (chart [17.4], top-left).
 * Chart [17.4] row −4 prints no cell for roll 56 (SI-018, needs-human) and
 * chart [17.6] values are pending SI-019; both fail loudly by design.
 */

test('sources and rule IDs are pinned to S1', () => {
  assert.equal(MORALE_SOURCES.rules.sourceId, 'S1');
  assert.equal(MORALE_SOURCES.rules.pdfPage, 27);
  assert.equal(MORALE_SOURCES.chart17_4.sourceId, 'S1');
  assert.equal(MORALE_SOURCES.chart17_4.pdfPage, 100);
  assert.equal(MORALE_SOURCES.chart17_6.pdfPage, 100);
  assert.equal(MORALE_RULE_IDS.chartLookup, 'cna.17.22');
  assert.equal(MORALE_RULE_IDS.surrenderResult, 'cna.17.25');
  assert.equal(MORALE_RULE_IDS.surrenderExceptions, 'cna.17.26');
  assert.equal(MORALE_RULE_IDS.rommelBonus, 'cna.17.28');
  assert.equal(MORALE_RULE_IDS.destructionRoll, 'cna.17.56');
});

test('chart [17.4] structure: 10 printed columns and 26 rows from +8+ to −17−', () => {
  assert.deepEqual([...MORALE_MODIFIER_COLUMNS], ['+4', '+3', '+2', '+1', 'NO', '-1', '-2', '-3', '-4', 'SURR']);
  assert.equal(MORALE_CHART_17_4.length, 26);
  assert.deepEqual([...MORALE_CHART_ROW_LEVELS], [
    8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10, -11, -12, -13, -14, -15, -16, -17,
  ]);
  for (const row of MORALE_CHART_17_4) {
    assert.equal(row.cells.length, 10);
  }
  assert.ok(Object.isFrozen(MORALE_CHART_17_4));
  assert.ok(MORALE_CHART_17_4.every(row => Object.isFrozen(row) && Object.isFrozen(row.cells)));
});

test('chart [17.4] footnote is verbatim from S1 PDF 100', () => {
  assert.equal(
    MORALE_CHART_17_4_FOOTNOTE,
    "NO = No change to the unit's Basic Morale. SURR = All of the units Surrender. (exception: See case 17.26.) Number = Add (or subtract) that number to the unit's Basic Morale for that combat. Note limitations on maximum and minimum adjusted Basic Morale.",
  );
});

test('17.22 official example: Basic +1, Cohesion −4, roll 42 → −2 modifier → Adjusted −1', () => {
  assert.deepEqual(moraleChartResult(-4, 42), { kind: 'modifier', modifier: -2 });
  assert.deepEqual(
    resolveAssaultMorale({
      basicMorale: 1,
      cohesionLevel: -4,
      roll: 42,
      enemyResultIsSurrender: false,
      enemyStrengthAtLeast3x: false,
    }),
    { kind: 'assault', modifier: -2, adjustedMorale: -1 },
  );
});

test('chart [17.4] lookup across every printed cell boundary', () => {
  // Row +8: +4 on 11–26, +3 on 31–46, +2 on 51–65, +1 on 66 only.
  assert.deepEqual(moraleChartResult(8, 11), { kind: 'modifier', modifier: 4 });
  assert.deepEqual(moraleChartResult(8, 26), { kind: 'modifier', modifier: 4 });
  assert.deepEqual(moraleChartResult(8, 31), { kind: 'modifier', modifier: 3 });
  assert.deepEqual(moraleChartResult(8, 46), { kind: 'modifier', modifier: 3 });
  assert.deepEqual(moraleChartResult(8, 51), { kind: 'modifier', modifier: 2 });
  assert.deepEqual(moraleChartResult(8, 65), { kind: 'modifier', modifier: 2 });
  assert.deepEqual(moraleChartResult(8, 66), { kind: 'modifier', modifier: 1 });
  // Row 0: +1 on 11, NO on 12–65, −1 on 66.
  assert.deepEqual(moraleChartResult(0, 11), { kind: 'modifier', modifier: 1 });
  assert.deepEqual(moraleChartResult(0, 12), { kind: 'none' });
  assert.deepEqual(moraleChartResult(0, 65), { kind: 'none' });
  assert.deepEqual(moraleChartResult(0, 66), { kind: 'modifier', modifier: -1 });
  // Row −7: −4 on 52–63, SURR on 64–66.
  assert.deepEqual(moraleChartResult(-7, 52), { kind: 'modifier', modifier: -4 });
  assert.deepEqual(moraleChartResult(-7, 63), { kind: 'modifier', modifier: -4 });
  assert.deepEqual(moraleChartResult(-7, 64), { kind: 'surrender' });
  assert.deepEqual(moraleChartResult(-7, 65), { kind: 'surrender' });
  assert.deepEqual(moraleChartResult(-7, 66), { kind: 'surrender' });
  // Row −17−: SURR on every valid roll.
  assert.deepEqual(moraleChartResult(-17, 11), { kind: 'surrender' });
  assert.deepEqual(moraleChartResult(-17, 66), { kind: 'surrender' });
});

test('every valid roll resolves in every clamped row, except the printed row −4 gap at 56 (SI-018)', () => {
  const validRolls: number[] = [];
  for (let roll = 11; roll <= 66; roll += 1) {
    if (isValidMoraleDiceRoll(roll)) {
      validRolls.push(roll);
    }
  }
  assert.equal(validRolls.length, 36);
  for (let level = 8; level >= -17; level -= 1) {
    for (const roll of validRolls) {
      if (level === -4 && roll === 56) {
        assert.throws(() => moraleChartResult(level, roll), /SI-018/);
      } else {
        const result = moraleChartResult(level, roll);
        assert.ok(['modifier', 'none', 'surrender'].includes(result.kind), `row ${level} roll ${roll}`);
      }
    }
  }
});

test('invalid two-dice rolls are rejected', () => {
  for (const bad of [6, 10, 17, 20, 27, 60, 67, 70, 111]) {
    assert.equal(isValidMoraleDiceRoll(bad), false, `roll ${bad}`);
    assert.throws(() => moraleChartResult(0, bad), RangeError);
  }
  assert.throws(() => moraleChartResult(0, 42.5), TypeError);
  assert.throws(() => moraleChartResult(0, Number.NaN), TypeError);
});

test('17.24 edge clamping: cohesion ≥ +8 uses the +8+ row, ≤ −17 the −17− row', () => {
  assert.equal(moraleChartRowLevel(8), 8);
  assert.equal(moraleChartRowLevel(15), 8);
  assert.equal(moraleChartRowLevel(-17), -17);
  assert.equal(moraleChartRowLevel(-26), -17);
  assert.equal(moraleChartRowLevel(0), 0);
  assert.deepEqual(moraleChartResult(15, 66), { kind: 'modifier', modifier: 1 });
  assert.deepEqual(moraleChartResult(-20, 11), { kind: 'surrender' });
  assert.throws(() => moraleChartRowLevel(1.5), TypeError);
});

test('17.23 adjusted morale is clamped to +3/−3', () => {
  assert.equal(adjustedMoraleRating(3, 4), 3);
  assert.equal(adjustedMoraleRating(-3, -4), -3);
  assert.equal(adjustedMoraleRating(1, -2), -1);
  assert.equal(adjustedMoraleRating(0, 0), 0);
  assert.throws(() => adjustedMoraleRating(4, 0), RangeError);
  assert.throws(() => adjustedMoraleRating(-4, 0), RangeError);
  assert.throws(() => adjustedMoraleRating(1.5, 0), TypeError);
  assert.throws(() => adjustedMoraleRating(0, 5), RangeError);
});

test('17.25/17.26: surrender outcomes and the mutual-surrender rule', () => {
  // Own SURR, enemy not surrendering → all units surrender.
  assert.deepEqual(
    resolveAssaultMorale({
      basicMorale: 0,
      cohesionLevel: -17,
      roll: 33,
      enemyResultIsSurrender: false,
      enemyStrengthAtLeast3x: false,
    }),
    { kind: 'surrender' },
  );
  // Both sides SURR → ignored, no assault, both Engaged.
  assert.deepEqual(
    resolveAssaultMorale({
      basicMorale: 3,
      cohesionLevel: -17,
      roll: 11,
      enemyResultIsSurrender: true,
      enemyStrengthAtLeast3x: false,
    }),
    { kind: 'mutual-surrender-ignored' },
  );
});

test('17.26: Basic ≥ +1 ignores SURR as a −4 modifier unless cohesion ≤ −11 or enemy ≥ 3×', () => {
  const base = {
    cohesionLevel: -7,
    roll: 65, // SURR cell of row −7
    enemyResultIsSurrender: false,
    enemyStrengthAtLeast3x: false,
  };
  // Basic +1, cohesion −7 (> −11), enemy 2× → SURR ignored, treated as −4 → adjusted clamp(1−4) = −3.
  assert.deepEqual(resolveAssaultMorale({ ...base, basicMorale: 1 }), {
    kind: 'assault',
    modifier: -4,
    adjustedMorale: -3,
  });
  // Basic 0 (< +1) → SURR stands.
  assert.deepEqual(resolveAssaultMorale({ ...base, basicMorale: 0 }), { kind: 'surrender' });
  // Cohesion ≤ −11 (row −17 is ≤ −11): SURR stands even with Basic +1.
  assert.deepEqual(
    resolveAssaultMorale({ basicMorale: 1, cohesionLevel: -17, roll: 11, enemyResultIsSurrender: false, enemyStrengthAtLeast3x: false }),
    { kind: 'surrender' },
  );
  // Enemy at least 3× strength: SURR stands even with Basic +1 and cohesion −7.
  assert.deepEqual(
    resolveAssaultMorale({ ...base, basicMorale: 1, enemyStrengthAtLeast3x: true }),
    { kind: 'surrender' },
  );
});

test('17.27: mixed cohesion in an assault uses the battle cohesion (Largest Unit Rule 6.27)', () => {
  const level = assaultCohesionLevel([
    { id: 'a', stackingPoints: 2, cohesionLevel: -4 },
    { id: 'b', stackingPoints: 2, cohesionLevel: -2 },
  ]);
  assert.equal(level, -3); // equal largest stacking → average of the two largest
  // Row −3: NO on 11–42, −1 on 43–46, −2 on 51–66.
  assert.deepEqual(moraleChartResult(level, 42), { kind: 'none' });
  assert.deepEqual(moraleChartResult(level, 45), { kind: 'modifier', modifier: -1 });
  assert.deepEqual(moraleChartResult(level, 51), { kind: 'modifier', modifier: -2 });
});

test('17.28: Axis stacked with Rommel at the instant of assault adds +1 to adjusted morale', () => {
  assert.equal(ROMMEL_ADJUSTED_MORALE_BONUS, 1);
  // Row 0, roll 66 → −1 modifier; basic −1 → −2 without Rommel, −1 with.
  const args = { basicMorale: -1, cohesionLevel: 0, roll: 66, enemyResultIsSurrender: false, enemyStrengthAtLeast3x: false };
  assert.deepEqual(resolveAssaultMorale(args), { kind: 'assault', modifier: -1, adjustedMorale: -2 });
  assert.deepEqual(resolveAssaultMorale({ ...args, rommelStacked: true }), {
    kind: 'assault',
    modifier: -1,
    adjustedMorale: -1,
  });
  // Clamped at +3 even with Rommel: basic +3, row +8 roll 11 (+4 modifier, +1 Rommel) → 3.
  assert.deepEqual(
    resolveAssaultMorale({
      basicMorale: 3,
      cohesionLevel: 8,
      roll: 11,
      enemyResultIsSurrender: false,
      enemyStrengthAtLeast3x: false,
      rommelStacked: true,
    }),
    { kind: 'assault', modifier: 4, adjustedMorale: 3 },
  );
});

test('17.34: each completed training period raises Untrained +1, capped at designated Basic Morale', () => {
  assert.equal(raiseUntrainedMoraleRating(0, 2), 1);
  assert.equal(raiseUntrainedMoraleRating(1, 2), 2);
  assert.equal(raiseUntrainedMoraleRating(2, 2), 2); // never above designated Basic
  assert.equal(raiseUntrainedMoraleRating(-3, -1), -2);
  assert.throws(() => raiseUntrainedMoraleRating(4, 4), RangeError);
  assert.throws(() => raiseUntrainedMoraleRating(0, -4), RangeError);
});

test('17.33: no CP expenditure during the Operations Stage and no interruption', () => {
  assert.equal(trainingCountsThisOperationsStage({ cpExpendedDuringStage: 0, interrupted: false }), true);
  assert.equal(trainingCountsThisOperationsStage({ cpExpendedDuringStage: 1, interrupted: false }), false);
  assert.equal(trainingCountsThisOperationsStage({ cpExpendedDuringStage: 0, interrupted: true }), false);
  assert.throws(() => trainingCountsThisOperationsStage({ cpExpendedDuringStage: Number.NaN, interrupted: false }), TypeError);
  assert.throws(() => trainingCountsThisOperationsStage({ cpExpendedDuringStage: 0, interrupted: 1 as unknown as boolean }), TypeError);
});

test('17.35: combat battalion present each Operations Stage at ≥ ½ TOE', () => {
  assert.equal(combatBattalionPresentForTraining({ present: true, toeStrengthFraction: 0.5 }), true); // boundary
  assert.equal(combatBattalionPresentForTraining({ present: true, toeStrengthFraction: 0.51 }), true);
  assert.equal(combatBattalionPresentForTraining({ present: true, toeStrengthFraction: 0.49 }), false);
  assert.equal(combatBattalionPresentForTraining({ present: false, toeStrengthFraction: 1 }), false);
  assert.throws(() => combatBattalionPresentForTraining({ present: 1 as unknown as boolean, toeStrengthFraction: 1 }), TypeError);
});

test('chart [17.6] per-unit-type training stages fail loudly pending SI-019', () => {
  assert.throws(() => trainingStagesRequiredByChart17_6('Commando'), /SI-019/);
});

test('17.51–17.53: voluntary surrender conditions truth table', () => {
  const ok = {
    duringCombatSegmentStepsBtoF: false,
    allUnitsAndRpsInHexSurrendered: true,
    adjacentEnemyCombatUnitAbleToMoveIn: true,
  };
  assert.equal(canVoluntarilySurrender(ok), true);
  assert.equal(canVoluntarilySurrender({ ...ok, duringCombatSegmentStepsBtoF: true }), false);
  assert.equal(canVoluntarilySurrender({ ...ok, allUnitsAndRpsInHexSurrendered: false }), false);
  assert.equal(canVoluntarilySurrender({ ...ok, adjacentEnemyCombatUnitAbleToMoveIn: false }), false);
  assert.throws(
    () => canVoluntarilySurrender({ ...ok, adjacentEnemyCombatUnitAbleToMoveIn: 1 as unknown as boolean }),
    TypeError,
  );
});

test('17.54: the enemy must accept a voluntary surrender by expending 2 CPs', () => {
  assert.equal(VOLUNTARY_SURRENDER_ACCEPTANCE_COST_CP, 2);
});

test('17.56: destruction roll — die 4 destroys 30% of tanks+guns SP and 60% of trucks SP, rounded down', () => {
  assert.equal(VOLUNTARY_SURRENDER_TANKS_GUNS_PERCENT_PER_DIE, 10);
  assert.equal(VOLUNTARY_SURRENDER_TRUCKS_PERCENT_PER_DIE, 20);
  assert.deepEqual(voluntarySurrenderDestructionPercentages(4), { tanksAndGunsPercent: 30, trucksPercent: 60 });
  assert.deepEqual(voluntarySurrenderDestructionPercentages(1), { tanksAndGunsPercent: 0, trucksPercent: 0 });
  assert.deepEqual(voluntarySurrenderDestructionPercentages(6), { tanksAndGunsPercent: 50, trucksPercent: 100 });
  assert.throws(() => voluntarySurrenderDestructionPercentages(0), RangeError);
  assert.throws(() => voluntarySurrenderDestructionPercentages(7), RangeError);
  assert.throws(() => voluntarySurrenderDestructionPercentages(2.5), RangeError);
  // Fractions rounded DOWN (17.56).
  assert.equal(destroyedStrengthPoints(7, 30), 2); // floor(2.1)
  assert.equal(destroyedStrengthPoints(10, 60), 6);
  assert.equal(destroyedStrengthPoints(3, 30), 0); // floor(0.9)
  assert.equal(destroyedStrengthPoints(0, 60), 0);
  assert.throws(() => destroyedStrengthPoints(-1, 30), RangeError);
  assert.throws(() => destroyedStrengthPoints(10, -5), RangeError);
});

test('countValidRollsInRange matches the 36-roll dice space', () => {
  assert.equal(countValidRollsInRange(11, 66), 36);
  assert.equal(countValidRollsInRange(11, 16), 6);
  assert.equal(countValidRollsInRange(17, 20), 0); // impossible rolls
  assert.equal(countValidRollsInRange(11, 26), 12);
});

test('validateMoraleChartData reports the transcribed chart clean, pinning the SI-018 gap', () => {
  assert.deepEqual(validateMoraleChartData(), []);
  // Row −4 covers exactly 35 rolls with the gap at 56.
  const rowMinus4 = MORALE_CHART_17_4.find(entry => entry.level === -4);
  assert.ok(rowMinus4);
  const covered = new Set<number>();
  for (const cell of rowMinus4.cells) {
    for (const [lo, hi] of cell) {
      for (let roll = lo; roll <= hi; roll += 1) {
        if (isValidMoraleDiceRoll(roll)) {
          covered.add(roll);
        }
      }
    }
  }
  assert.equal(covered.size, 35);
  assert.equal(covered.has(56), false);
});
