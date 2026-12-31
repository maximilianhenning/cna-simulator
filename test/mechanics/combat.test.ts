import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COMBAT_RULE_IDS,
  COMBAT_SOURCES,
  OFFICIAL_EXAMPLE_11_35,
  RATING_POSSESSION_RULES,
  actualStrengthPoints,
  antiAircraftActualPoints,
  closeAssaultDefenseCp,
  combatSegmentCpCap,
  combinedActualStrength,
  hexMateBarrageCp,
  hexWideCpPerUnit,
  nonPhasingCombatCp,
  phasingCombatCp,
  phasingUndergoBarrageCp,
  possessesCombatRating,
  rawCombatPoints,
  splitToeStrengthPoints,
  strengthFormulaForCharacteristic,
} from '../../src/engine/cna/combat.js';

/**
 * Synthetic fixtures for S1 11.0: no maps, cursors, or unit states are needed —
 * every function under test is a pure arithmetic/CP predicate. Printed rules
 * and CP values are canonical (S1 PDF 18-19, chart [11.4] S1 PDF 97 /
 * duplicate S6.4 PDF 2, all visually checked). The only official rules
 * example in 11.x is case 11.35, which is encoded as the golden vector
 * OFFICIAL_EXAMPLE_11_35; all other cases have no official example.
 */

// ---------------------------------------------------------------------------
// 11.3 — strength calculations
// ---------------------------------------------------------------------------

test('11.32: rawCombatPoints = rating × TOE Strength Points', () => {
  assert.equal(rawCombatPoints(9, 3), 27);
  assert.equal(rawCombatPoints(18, 3), 54);
  assert.equal(rawCombatPoints(0, 5), 0);
});

test('11.32: actualStrengthPoints rounds raw ÷ 10 to the nearest whole point', () => {
  // Printed rounding examples: 11.4 → 11, 11.5 → 12 (i.e. raw 114 / 115).
  assert.equal(actualStrengthPoints(114), 11);
  assert.equal(actualStrengthPoints(115), 12);
  assert.equal(actualStrengthPoints(108), 11); // 10.8 → 11
  assert.equal(actualStrengthPoints(65), 7); // 6.5 → 7
  assert.equal(actualStrengthPoints(10), 1);
  assert.equal(actualStrengthPoints(15), 2); // 1.5 → 2
});

test('11.33: four or fewer Raw Points give Actual Strength zero', () => {
  assert.equal(actualStrengthPoints(0), 0);
  assert.equal(actualStrengthPoints(4), 0);
  assert.equal(actualStrengthPoints(5), 1); // boundary: 5 raw is the first nonzero
});

test('11.34: combinedActualStrength totals Raw BEFORE ÷ 10', () => {
  // Two 5-raw units: combined 10 raw → 1 actual, NOT 1 + 1 = 2.
  const entries = [
    { rating: 1, toeStrength: 5 },
    { rating: 1, toeStrength: 5 },
  ];
  assert.equal(combinedActualStrength(entries), 1);
  // Each alone would be 5 raw → 1 actual, so summing actuals would give 2.
  assert.equal(actualStrengthPoints(5) + actualStrengthPoints(5), 2);
  assert.equal(combinedActualStrength([]), 0);
});

test('11.35 golden: 90th Leichte Division official example (S1 PDF 19)', () => {
  const ex = OFFICIAL_EXAMPLE_11_35;
  assert.equal(ex.source.sourceId, 'S1');
  assert.equal(ex.source.pdfPage, 19);
  // Barrage: 27 + 54 + 27 = 108 Raw → 10.8 → 11 Actual.
  const barrageRaw = ex.barrage.entries.reduce(
    (sum, e) => sum + rawCombatPoints(e.rating, e.toeStrength),
    0,
  );
  assert.equal(barrageRaw, 108);
  assert.equal(barrageRaw, ex.barrage.rawPoints);
  assert.equal(combinedActualStrength(ex.barrage.entries), 11);
  assert.equal(actualStrengthPoints(ex.barrage.rawPoints), ex.barrage.actualPoints);
  assert.equal(ex.barrage.actualPoints, 11);
  for (const e of ex.barrage.entries) {
    assert.equal(rawCombatPoints(e.rating, e.toeStrength), e.rawPoints);
  }
  // Close Assault: 42 + 9 + 14 = 65 Raw → 6.5 → 7 Actual.
  const caRaw = ex.closeAssault.rawComponents.reduce((sum, c) => sum + c.rawPoints, 0);
  assert.equal(caRaw, 65);
  assert.equal(caRaw, ex.closeAssault.rawPoints);
  assert.equal(actualStrengthPoints(ex.closeAssault.rawPoints), 7);
  assert.equal(ex.closeAssault.actualPoints, 7);
});

test('11.37: anti-aircraft raw equals actual, no ÷ 10', () => {
  // Printed example: rating 4 × strength 2 = 8 AA Points.
  assert.equal(antiAircraftActualPoints(4, 2), 8);
  assert.equal(antiAircraftActualPoints(4, 2), rawCombatPoints(4, 2));
});

test('strength arithmetic rejects invalid inputs', () => {
  assert.throws(() => rawCombatPoints(-1, 3), RangeError);
  assert.throws(() => rawCombatPoints(9, 2.5), RangeError); // TOE points are whole
  assert.throws(() => rawCombatPoints(NaN, 3), RangeError);
  assert.throws(() => actualStrengthPoints(-5), RangeError);
  assert.throws(() => actualStrengthPoints(NaN), RangeError);
  assert.throws(() => combinedActualStrength([{ rating: 9, toeStrength: -1 }]), RangeError);
});

test('11.0 procedure: TOE Strength Point split between Anti-Armor and Close Assault is whole points', () => {
  assert.deepEqual(splitToeStrengthPoints(3, 2), { antiArmor: 2, closeAssault: 1 });
  assert.deepEqual(splitToeStrengthPoints(3, 3), { antiArmor: 3, closeAssault: 0 });
  assert.deepEqual(splitToeStrengthPoints(3, 0), { antiArmor: 0, closeAssault: 3 });
  assert.throws(() => splitToeStrengthPoints(3, 4), RangeError); // more than the unit has
  assert.throws(() => splitToeStrengthPoints(2.5, 1), RangeError); // fractional TOE
  assert.throws(() => splitToeStrengthPoints(3, 1.5), RangeError); // an individual TOE point may never be divided
});

// ---------------------------------------------------------------------------
// 11.1 — possession predicates and printed possession rules
// ---------------------------------------------------------------------------

test('11.1: possession is data-driven — a rating is possessed iff it is a finite number (OA Sheets carry the ratings)', () => {
  assert.equal(possessesCombatRating(9), true);
  assert.equal(possessesCombatRating(0), true);
  assert.equal(possessesCombatRating(null), false);
  assert.equal(possessesCombatRating(undefined), false);
  assert.equal(possessesCombatRating(NaN), false);
});

test('11.11-11.16 possession rules carry rule ids and S1 PDF 19 sources', () => {
  assert.equal(RATING_POSSESSION_RULES.length, 6);
  assert.deepEqual(
    RATING_POSSESSION_RULES.map(r => r.ruleId),
    [
      'cna.11.11',
      'cna.11.12',
      'cna.11.13',
      'cna.11.14',
      'cna.11.15',
      'cna.11.16',
    ],
  );
  for (const rule of RATING_POSSESSION_RULES) {
    assert.equal(rule.source.sourceId, 'S1');
    assert.equal(rule.source.pdfPage, 19);
  }
});

test('11.32/11.37/11.38: strength formula per characteristic', () => {
  for (const id of [
    'barrage-rating',
    'anti-armor-strength',
    'offensive-close-assault-rating',
    'defensive-assault-rating',
  ]) {
    assert.equal(strengthFormulaForCharacteristic(id), 'rating-times-toe-over-10', id);
  }
  assert.equal(strengthFormulaForCharacteristic('anti-aircraft-rating'), 'raw-equals-actual'); // 11.37
  assert.equal(strengthFormulaForCharacteristic('vulnerability'), 'no-toe-multiplication'); // 11.38
  assert.equal(strengthFormulaForCharacteristic('armor-protection-rating'), 'no-toe-multiplication'); // 11.38
  // Non-combat characteristics have no 11.3 formula.
  assert.throws(() => strengthFormulaForCharacteristic('cpa'), TypeError);
  assert.throws(() => strengthFormulaForCharacteristic('maximum-toe-strength'), TypeError);
  assert.throws(() => strengthFormulaForCharacteristic('nonsense'), TypeError);
});

// ---------------------------------------------------------------------------
// 11.2 — CP expenditures for combat
// ---------------------------------------------------------------------------

test('11.22: Phasing attack other than a Probe costs 5 CP (barrage / anti-armor / close assault)', () => {
  for (const activity of ['barrage', 'anti-armor', 'close-assault'] as const) {
    const c = phasingCombatCp(activity);
    assert.equal(c.cp, 5, activity);
    assert.equal(c.rowId, 'phasing-barrage-or-assault');
    assert.equal(c.ruleId, 'cna.11.22');
  }
});

test('11.23.1: Phasing Probe costs 2 CP; 11.23.2: Phasing unit undergoing a Barrage costs 3 CP', () => {
  const probe = phasingCombatCp('probe');
  assert.equal(probe.cp, 2);
  assert.equal(probe.rowId, 'phasing-probe');
  const barraged = phasingUndergoBarrageCp();
  assert.equal(barraged.cp, 3);
  assert.equal(barraged.rowId, 'phasing-undergo-barrage');
  assert.throws(() => phasingCombatCp('nonsense' as never), TypeError);
});

test('11.21: non-Phasing barrage / undergo barrage / defend non-Probe assault costs 3 CP; vs a Probe 2 CP', () => {
  for (const activity of ['barrage', 'undergo-barrage', 'defend-assault'] as const) {
    const c = nonPhasingCombatCp(activity);
    assert.equal(c.cp, 3, activity);
    assert.equal(c.rowId, 'nonphasing-barrage-or-defend-assault');
    assert.equal(c.ruleId, 'cna.11.21');
  }
  const probe = nonPhasingCombatCp('defend-probe');
  assert.equal(probe.cp, 2);
  assert.equal(probe.rowId, 'nonphasing-defend-probe');
  assert.throws(() => nonPhasingCombatCp('nonsense' as never), TypeError);
});

test('11.27: defender vs full Close Assault with final differential ≤ −4 expends only 1 CP', () => {
  const atMinus4 = closeAssaultDefenseCp(-4, false);
  assert.equal(atMinus4.cp, 1);
  assert.equal(atMinus4.ruleId, 'cna.11.27');
  assert.equal(closeAssaultDefenseCp(-5, false).cp, 1);
  // Boundary: −3 does not qualify.
  assert.equal(closeAssaultDefenseCp(-3, false).cp, 3);
  assert.equal(closeAssaultDefenseCp(0, false).cp, 3);
  // A Probe never qualifies for 11.27 — the 2 CP probe charge applies.
  assert.equal(closeAssaultDefenseCp(-4, true).cp, 2);
  assert.throws(() => closeAssaultDefenseCp(NaN, false), RangeError);
});

test('11.24: per-Combat-Segment caps — Phasing 5 CP, non-Phasing 3 CP', () => {
  assert.equal(combatSegmentCpCap('phasing'), 5);
  assert.equal(combatSegmentCpCap('non-phasing'), 3);
  assert.throws(() => combatSegmentCpCap('nonsense' as never), TypeError);
});

test('11.25 official example: every unit in the hex expends the CP, even non-participating ones', () => {
  // 7th Armored Div Close Assaults withholding the 1st KRRC: the whole
  // division, including the 1st KRRC, expends 5 CP each.
  const attack = phasingCombatCp('close-assault');
  const spread = hexWideCpPerUnit(attack, 3);
  assert.equal(spread.perUnitCp, 5);
  assert.equal(spread.totalCp, 15);
  assert.equal(spread.ruleId, 'cna.11.25');
  assert.throws(() => hexWideCpPerUnit(attack, -1), RangeError);
  assert.throws(() => hexWideCpPerUnit(attack, 2.5), RangeError);
});

test('11.26: units hexed with Probing units that Barrage the Enemy pay the full barrage charge', () => {
  assert.equal(hexMateBarrageCp('phasing').cp, 5); // printed "5 CP"
  assert.equal(hexMateBarrageCp('non-phasing').cp, 3);
  assert.throws(() => hexMateBarrageCp('nonsense' as never), TypeError);
});

// ---------------------------------------------------------------------------
// rule ids and sources
// ---------------------------------------------------------------------------

test('COMBAT_RULE_IDS spot checks', () => {
  assert.equal(COMBAT_RULE_IDS.section, 'cna.11.0');
  assert.equal(COMBAT_RULE_IDS.officialExample, 'cna.11.35');
  assert.equal(COMBAT_RULE_IDS.defenderRebate, 'cna.11.27');
  assert.equal(COMBAT_RULE_IDS.antiAircraftRawEqualsActual, 'cna.11.37');
});

test('COMBAT_SOURCES cite S1 PDF 18-19 and 97 plus S6.4 PDF 2', () => {
  assert.deepEqual(
    COMBAT_SOURCES.map(s => `${s.sourceId}:${s.pdfPage}`),
    ['S1:18', 'S1:19', 'S1:97', 'S6.4:2'],
  );
});
