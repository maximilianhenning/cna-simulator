import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ALEXANDRIA_HEXES,
  calculateConvoyCapacity,
  calculateUnusedReplacementPoints,
  calculateWithdrawalPoints,
  CAMPAIGN_END,
  CAMPAIGN_RULES,
  CAMPAIGN_START,
  CANONICAL_CONVOY_RULES,
  CNA_RULES_VERSION,
  CNA_SCENARIO_ID,
  CONVOY_CAPACITY_TABLE,
  evaluateVictoryRatio,
  findCampaignDataIssues,
  getConvoyLevel,
  SECTION_60_CAMPAIGN_MODIFIERS,
  scoreEligibleGeographicalOccupations,
  VICTORY_LOCATIONS,
  WITHDRAWAL_RETURN_PENALTY,
  CAIRO_HEXES,
} from '../src/index.js';
import type { ConvoyLevel } from '../src/index.js';

test('S1 64.2-64.3 canonical campaign identity and boundaries are explicit', () => {
  assert.equal(CNA_SCENARIO_ID, 'cna-1979-overall-campaign');
  assert.equal(CNA_RULES_VERSION, 'spi-1979+errata-1979-09');
  assert.deepEqual(CAMPAIGN_START, { turn: 1, operationStage: 1 });
  assert.deepEqual(CAMPAIGN_END, { turn: 111, operationStage: 3 });
  assert.equal(CAMPAIGN_RULES.initialSetupCase, '60.0');
  assert.deepEqual(CAMPAIGN_RULES.games, ['land', 'air', 'logistics']);
  assert.equal(CAMPAIGN_RULES.abstractSupply, false);
  assert.equal(CAMPAIGN_RULES.abstractAir, false);
  assert.equal(CAMPAIGN_RULES.axisImmediateVictorySupplyMp, 90);
  assert.deepEqual(CAMPAIGN_RULES.axisSupplyCollapse, { turn: 35, operationStage: 1, maximumSupplyMp: 60 });
});

test('S1 64.73 geographical victory data matches the visually verified table', () => {
  assert.equal(VICTORY_LOCATIONS.length, 10);
  const totals = VICTORY_LOCATIONS.reduce((sum, location) => ({
    axis: sum.axis + location.axisPoints,
    commonwealth: sum.commonwealth + location.commonwealthPoints,
  }), { axis: 0, commonwealth: 0 });
  assert.deepEqual(totals, { axis: 620, commonwealth: 370 });
  assert.deepEqual(ALEXANDRIA_HEXES, ['E3613', 'E3714']);
  assert.deepEqual(CAIRO_HEXES, ['E1730', 'E1829', 'E1830', 'E1930', 'E1931']);
  for (const location of VICTORY_LOCATIONS) {
    assert.equal(location.pointSource.pdfPage, 88);
    assert.equal(location.pointSource.reference, '64.73');
    assert.equal(location.locationSource.pdfPage, 73);
  }
});

test('Benghazi uses the recorded user ruling and retains the conflict for audit', () => {
  assert.deepEqual(findCampaignDataIssues(), []);
  const benghazi = VICTORY_LOCATIONS.find(location => location.id === 'benghazi');
  assert.ok(benghazi);
  assert.deepEqual(benghazi.hexes, ['A4827']);
  assert.deepEqual(benghazi.conflictingHexes, ['B4827']);
  assert.equal(benghazi.conflictSource?.reference, '60.31');
  assert.match(benghazi.resolution ?? '', /user-directed/);
  assert.match(benghazi.resolution ?? '', /not official errata/);
});

test('S1 64.73 scores only eligible occupations and rejects invalid control', () => {
  assert.deepEqual(scoreEligibleGeographicalOccupations(['tobruk', 'bardia'], ['benghazi', 'derna']), {
    axis: 300,
    commonwealth: 150,
  });
  assert.deepEqual(scoreEligibleGeographicalOccupations(VICTORY_LOCATIONS.map(location => location.id), []), {
    axis: 620,
    commonwealth: 0,
  });
  assert.throws(() => scoreEligibleGeographicalOccupations(['tobruk'], ['tobruk']), /both sides/);
  assert.throws(() => scoreEligibleGeographicalOccupations(['unknown'], []), /unknown victory location/);
  assert.throws(() => scoreEligibleGeographicalOccupations(['tobruk', 'tobruk'], []), /unique/);
});

test('S1 64.76 victory ratios include every exact boundary', () => {
  assert.deepEqual(evaluateVictoryRatio(100, 100), { winner: 'draw', level: 'draw', ratio: 1 });
  assert.deepEqual(evaluateVictoryRatio(150, 100), { winner: 'axis', level: 'marginal-victory', ratio: 1.5 });
  assert.deepEqual(evaluateVictoryRatio(151, 100), { winner: 'axis', level: 'decisive-victory', ratio: 1.51 });
  assert.deepEqual(evaluateVictoryRatio(250, 100), { winner: 'axis', level: 'decisive-victory', ratio: 2.5 });
  assert.deepEqual(evaluateVictoryRatio(251, 100), { winner: 'axis', level: 'smashing-victory', ratio: 2.51 });
  assert.deepEqual(evaluateVictoryRatio(100, 150), { winner: 'commonwealth', level: 'marginal-victory', ratio: 1.5 });
  assert.deepEqual(evaluateVictoryRatio(0, 1), { winner: 'commonwealth', level: 'smashing-victory', ratio: null });
  assert.deepEqual(evaluateVictoryRatio(0, 0), { winner: 'draw', level: 'draw', ratio: 1 });
  assert.throws(() => evaluateVictoryRatio(-1, 0), /non-negative/);
  assert.throws(() => evaluateVictoryRatio(Number.POSITIVE_INFINITY, 0), /finite/);
});

test('S1 64.74-64.75 replacement and withdrawal calculations enforce their limits', () => {
  assert.equal(calculateUnusedReplacementPoints(35, 18), 17);
  assert.equal(calculateUnusedReplacementPoints(0, 0), 0);
  assert.throws(() => calculateUnusedReplacementPoints(1, 2), /cannot exceed/);
  assert.equal(calculateWithdrawalPoints(0), 0);
  assert.equal(calculateWithdrawalPoints(1), 0.5);
  assert.equal(calculateWithdrawalPoints(6), 3);
  assert.equal(calculateWithdrawalPoints(20), 3);
  assert.equal(WITHDRAWAL_RETURN_PENALTY, 2);
  assert.throws(() => calculateWithdrawalPoints(-1), /non-negative/);
  assert.throws(() => calculateWithdrawalPoints(1.5), /safe integer/);
});

test('S1 60.6-60.7 initial campaign modifiers are data-driven', () => {
  assert.equal(SECTION_60_CAMPAIGN_MODIFIERS.firstTurnInitiative, 'axis');
  assert.equal(SECTION_60_CAMPAIGN_MODIFIERS.initialMaltaAvailabilityLevel, 'I');
  assert.deepEqual(SECTION_60_CAMPAIGN_MODIFIERS.initialConvoyLanes, [2, 3, 6]);
  assert.equal(SECTION_60_CAMPAIGN_MODIFIERS.tobrukInitialEfficiency, 7);
  assert.equal(SECTION_60_CAMPAIGN_MODIFIERS.railwayTerminus, 'D3714');
});

test('S1 56.4 convoy level chart matches every printed month', () => {
  const expected: Record<number, readonly (ConvoyLevel | null)[]> = {
    1940: [null, null, null, null, null, null, null, null, 'B', 'B', 'B', 'B'],
    1941: ['B', 'E', 'F', 'E', 'D', 'G', 'C', 'E', 'C', 'D', 'E', 'A'],
    1942: ['C', 'B', 'B', 'G', 'F', 'A', 'F', 'B', 'D', 'A', 'G', 'C'],
  };
  for (const [yearText, levels] of Object.entries(expected)) {
    const year = Number(yearText);
    levels.forEach((level, index) => assert.equal(getConvoyLevel(year, index + 1), level, `${year}-${index + 1}`));
  }
  assert.equal(getConvoyLevel(1940, 1), null);
  assert.throws(() => getConvoyLevel(1943, 1), /no official convoy level chart/);
  assert.throws(() => getConvoyLevel(1941, 13), /invalid convoy month/);
  assert.equal(CANONICAL_CONVOY_RULES.historicalRerouteEnabled, false);
});

test('S1 56.5 convoy capacity matches fixed plus variable tonnage', () => {
  const expected: Record<ConvoyLevel, readonly [number, number]> = {
    A: [7000, 12000],
    B: [9000, 16000],
    C: [12000, 19000],
    D: [13000, 23000],
    E: [14000, 26000],
    F: [17000, 27000],
    G: [35000, 50000],
  };
  for (const level of Object.keys(expected) as ConvoyLevel[]) {
    assert.equal(calculateConvoyCapacity(level, 1), expected[level][0]);
    assert.equal(calculateConvoyCapacity(level, 6), expected[level][1]);
    assert.equal(CONVOY_CAPACITY_TABLE[level].source.pdfPage, 179);
  }
  assert.throws(() => calculateConvoyCapacity('A', 0), /1 to 6/);
  assert.throws(() => calculateConvoyCapacity('A', 7), /1 to 6/);
  assert.throws(() => calculateConvoyCapacity('Z' as ConvoyLevel, 1), /unknown convoy level/);
});
