import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AIRDROP_ADDENDUM,
  applyAirdropCpConsideration,
  CP_COST_PROJECT_RULINGS,
  CP_COST_ROWS,
  CP_DEFENDING_REBATE,
  getCpCostRow,
  reacquireDefendingCp,
  supplyDumpBaseCp,
  validateCpCostData,
} from '../src/index.js';

test('S1 6.3 registry covers all 36 printed rows as 37 normalized rows', () => {
  assert.deepEqual(validateCpCostData(), []);
  assert.equal(CP_COST_ROWS.length, 37);
  assert.equal(new Set(CP_COST_ROWS.map(row => row.printedRowId)).size, 36);
  assert.equal(new Set(CP_COST_ROWS.map(row => row.ruleId)).size, 37);
  for (const row of CP_COST_ROWS) {
    assert.equal(row.source.pdfPage, 96);
    assert.equal(row.ruleId, `cna.6.3.${row.id}`);
  }
});

test('S1 6.3 every fixed-cost row matches the visually checked chart', () => {
  const expected: Readonly<Record<string, number>> = {
    'detach-unit': 1,
    'attach-assigned-unit': 1,
    'attach-unassigned-unit': 2,
    'absorb-replacement-toe': 1,
    'break-contact': 2,
    disengage: 4,
    'place-in-reserve': 0,
    'phasing-barrage-or-assault': 5,
    'phasing-undergo-barrage': 3,
    'phasing-probe': 2,
    'nonphasing-barrage-or-defend-assault': 3,
    'nonphasing-defend-probe': 2,
    patrol: 0,
    'desert-raider-raid': 5,
    'poison-water': 1,
    'sweeten-water': 5,
    'organization-draw-water-load-unload': 0,
    'draw-water-outside-organization': 1,
    'load-unload-outside-organization': 2,
    'construct-real-or-dummy-supply-dump': 3,
    'construct-non-dump-supply-dump': 2,
    'construct-demolish-other': 0,
    'railroad-interport-troops': 0,
    'air-transport-troops': 0,
    'paradrop-paratroops': 0,
    'paradrop-commandos': 5,
    'ready-airplanes': 10,
  };
  for (const [id, cp] of Object.entries(expected)) {
    assert.deepEqual(getCpCostRow(id).cost, { kind: 'fixed', cp }, id);
  }
  assert.equal(Object.keys(expected).length, 27);
});

test('S1 6.3 minefield and terrain rows preserve fixed-plus-TEC and CPA-plus-TEC costs', () => {
  const expected: Readonly<Record<string, number | 'CPA'>> = {
    'enter-non-minefield': 0,
    'enter-friendly-minefield-engineer': 0,
    'enter-friendly-minefield-nonmotorized-no-engineer': 1,
    'enter-friendly-minefield-motorized-no-engineer': 4,
    'enter-enemy-minefield-nonmotorized-engineer': 2,
    'enter-enemy-minefield-motorized-engineer': 4,
    'enter-enemy-minefield-nonmotorized-no-engineer': 4,
    'enter-enemy-minefield-motorized-no-engineer': 'CPA',
  };
  for (const [id, baseCp] of Object.entries(expected)) {
    assert.deepEqual(getCpCostRow(id).cost, { kind: 'plus-tec', baseCp }, id);
  }
});

test('S1 19.41-19.44 and 19.68 parent actions charge each listed unit', () => {
  for (const id of ['detach-unit', 'attach-assigned-unit', 'attach-unassigned-unit', 'absorb-replacement-toe']) {
    assert.equal(getCpCostRow(id).payer, 'parent-and-acting-unit-each', id);
    assert.equal(getCpCostRow(id).additionalSources.length, 1, id);
  }
  assert.equal(getCpCostRow('attach-assigned-unit').additionalSources[0]?.reference, '19.41');
  assert.equal(getCpCostRow('attach-unassigned-unit').additionalSources[0]?.reference, '19.42');
});

test('S1 6.3 non-phasing asterisks and defender payers are explicit', () => {
  for (const id of ['nonphasing-barrage-or-defend-assault', 'nonphasing-defend-probe']) {
    assert.equal(getCpCostRow(id).payer, 'defending-unit');
    assert.equal(getCpCostRow(id).asterisk, true);
  }
  assert.equal(getCpCostRow('phasing-probe').asterisk, false);
  assert.equal(CP_DEFENDING_REBATE.maximumFinalAdjustedDifferential, -4);
  assert.equal(CP_DEFENDING_REBATE.reacquiredCp, 2);
});

test('S1 54.14 supply-dump base cost is one-third CPA rounded up', () => {
  assert.deepEqual(getCpCostRow('blow-supply-dump').cost, {
    kind: 'cpa-fraction',
    numerator: 1,
    denominator: 3,
    rounding: 'ceiling',
  });
  assert.equal(supplyDumpBaseCp(0), 0);
  assert.equal(supplyDumpBaseCp(1), 1);
  assert.equal(supplyDumpBaseCp(8), 3);
  assert.equal(supplyDumpBaseCp(15), 5);
  assert.equal(supplyDumpBaseCp(16), 6);
  assert.throws(() => supplyDumpBaseCp(-1), /non-negative/);
});

test('SI-009 supply-dump grouping is a documented project decision, not a fraction', () => {
  const real = getCpCostRow('construct-real-or-dummy-supply-dump');
  const nonDump = getCpCostRow('construct-non-dump-supply-dump');
  assert.equal(real.printedRowId, nonDump.printedRowId);
  assert.equal(real.variant, 'real-or-dummy');
  assert.equal(nonDump.variant, 'non-dump');
  assert.deepEqual(real.cost, { kind: 'fixed', cp: 3 });
  assert.deepEqual(nonDump.cost, { kind: 'fixed', cp: 2 });
  assert.deepEqual(real.projectRulingIds, ['SI-009']);
  assert.deepEqual(nonDump.projectRulingIds, ['SI-009']);
  assert.equal(real.additionalSources[0]?.reference, '24.9');
  assert.equal(CP_COST_PROJECT_RULINGS['SI-009'].communityConsensus, 'none-found');
  assert.match(CP_COST_PROJECT_RULINGS['SI-009'].resolution, /not official errata/);
});

test('SI-010 airdrop overlay preserves chart values and applies a minimum total of five CP', () => {
  assert.deepEqual(getCpCostRow('paradrop-paratroops').cost, { kind: 'fixed', cp: 0 });
  assert.deepEqual(getCpCostRow('paradrop-commandos').cost, { kind: 'fixed', cp: 5 });
  assert.equal(AIRDROP_ADDENDUM.minimumTotalExpendedCp, 5);
  assert.equal(applyAirdropCpConsideration(0), 5);
  assert.equal(applyAirdropCpConsideration(5), 5);
  assert.equal(applyAirdropCpConsideration(8), 8);
  assert.throws(() => applyAirdropCpConsideration(-1), /non-negative/);
  assert.equal(CP_COST_PROJECT_RULINGS['SI-010'].communityConsensus, 'none-found');
  assert.match(CP_COST_PROJECT_RULINGS['SI-010'].resolution, /not official errata/);
});

test('S1 6.3 commando landing preserves both alternatives and ready-airplane cost', () => {
  assert.deepEqual(getCpCostRow('commando-amphibious-landing').cost, {
    kind: 'choice',
    options: [{ kind: 'fixed', cp: 5 }, { kind: 'plus-tec', baseCp: 10 }],
  });
  assert.equal(getCpCostRow('commando-amphibious-landing').additionalSources[0]?.reference, '27.83');
  assert.deepEqual(getCpCostRow('ready-airplanes').cost, { kind: 'fixed', cp: 10 });
});

test('S1 6.3 defender rebate applies at -4 or worse only without barrage', () => {
  assert.equal(reacquireDefendingCp(3, -4, false, false), 2);
  assert.equal(reacquireDefendingCp(3, -5, false, false), 2);
  assert.equal(reacquireDefendingCp(3, -3, false, false), 0);
  assert.equal(reacquireDefendingCp(3, -4, true, false), 0);
  assert.equal(reacquireDefendingCp(3, -4, false, true), 0);
  assert.equal(reacquireDefendingCp(1, -4, false, false), 1);
  assert.equal(2 - reacquireDefendingCp(2, -4, false, false), 0);
  assert.equal(3 - reacquireDefendingCp(3, -4, false, false), 1);
  assert.throws(() => reacquireDefendingCp(-1, -4, false, false), /non-negative/);
  assert.throws(() => reacquireDefendingCp(3, 0.5, false, false), /safe integer/);
});

test('CP cost lookups fail clearly and registry data is immutable', () => {
  assert.throws(() => getCpCostRow('unknown'), /unknown CP cost row/);
  assert.throws(() => {
    const row = getCpCostRow('patrol') as { printedAction: string };
    row.printedAction = 'changed';
  }, TypeError);
});
