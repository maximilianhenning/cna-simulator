import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findInitialSupportDataIssues,
  INITIAL_AIRCRAFT_STOCKS,
  INITIAL_AIR_METADATA,
  INITIAL_COASTAL_SHIPPING,
  INITIAL_FLEET,
  INITIAL_PILOT_POOLS,
  INITIAL_REPAIR_FACILITIES,
  INITIAL_SUPPLY_STOCKS,
  INITIAL_TRUCK_STOCKS,
  INITIAL_TRUCK_PLACEMENT_RULES,
  MALTA_AIRCRAFT_STOCKS,
  UNLIMITED_COMMONWEALTH_SUPPLY,
} from '../src/index.js';

function aircraft(side: 'axis' | 'commonwealth', plane: string) {
  const stock = INITIAL_AIRCRAFT_STOCKS.find(candidate => candidate.side === side && candidate.plane === plane);
  assert.ok(stock, `missing ${side} ${plane}`);
  return stock;
}

function supply(side: 'axis' | 'commonwealth', id: string) {
  const stock = INITIAL_SUPPLY_STOCKS.find(candidate => candidate.side === side && candidate.id === id);
  assert.ok(stock, `missing ${side} supply ${id}`);
  return stock;
}

test('S1 60.32/60.42 initial North African aircraft totals match the verified tables', () => {
  assert.equal(INITIAL_AIRCRAFT_STOCKS.length, 20);
  for (const [side, expected] of [['axis', [394, 127]], ['commonwealth', [143, 105]]] as const) {
    const stocks = INITIAL_AIRCRAFT_STOCKS.filter(stock => stock.side === side);
    assert.equal(stocks.reduce((sum, stock) => sum + stock.total, 0), expected[0]);
    assert.equal(stocks.reduce((sum, stock) => sum + stock.refitted, 0), expected[1]);
  }
  assert.deepEqual(aircraft('axis', 'CR 42'), {
    side: 'axis', theater: 'north-africa', plane: 'CR 42', total: 65, refitted: 25,
    source: { sourceId: 'S1', pdfPage: 78, reference: '60.3-60.4' }, additionalSources: [],
  });
  assert.equal(aircraft('commonwealth', 'Gladiators').total, 36);
  assert.equal(aircraft('commonwealth', 'Gladiators').refitted, 30);
});

test('S4 60.32 resolves the Italian flying boat as Z501 with audit references', () => {
  const stock = aircraft('axis', 'Z501');
  assert.equal(stock.total, 9);
  assert.equal(stock.refitted, 9);
  assert.deepEqual(stock.additionalSources, [{ sourceId: 'S4', pdfPage: 4, reference: '60.32' }]);
  assert.equal(INITIAL_AIRCRAFT_STOCKS.some(candidate => candidate.plane.includes('2S01')), false);
});

test('S1 60.46 Malta aircraft, readiness, SGSU, pilots, AA, and capacity agree', () => {
  assert.equal(MALTA_AIRCRAFT_STOCKS.reduce((sum, stock) => sum + stock.total, 0), 31);
  assert.equal(MALTA_AIRCRAFT_STOCKS.reduce((sum, stock) => sum + stock.ready, 0), 25);
  assert.equal(MALTA_AIRCRAFT_STOCKS.reduce((sum, stock) => sum + stock.sgsu, 0), 5);
  assert.equal(INITIAL_AIR_METADATA.malta.initialFacilityCapacitySgsu, 5);
  assert.equal(INITIAL_AIR_METADATA.malta.aaPoints, 17);
  assert.equal(INITIAL_AIR_METADATA.malta.capacityConstructionStart, '1940-10');
  const maltaPilots = INITIAL_PILOT_POOLS.filter(pool => pool.theater === 'malta');
  assert.equal(maltaPilots.reduce((sum, pool) => sum + pool.count, 0), 10);
});

test('S1 60.32/60.42 pilot pools and air metadata match the source', () => {
  for (const [side, theater, expected] of [
    ['axis', 'north-africa', 28],
    ['commonwealth', 'north-africa', 14],
    ['commonwealth', 'malta', 10],
  ] as const) {
    assert.equal(INITIAL_PILOT_POOLS
      .filter(pool => pool.side === side && pool.theater === theater)
      .reduce((sum, pool) => sum + pool.count, 0), expected);
  }
  assert.equal(INITIAL_AIR_METADATA.axis.sgsu, 39);
  assert.equal(INITIAL_AIR_METADATA.axis.italySicilyAircraft, 0);
  assert.equal(INITIAL_AIR_METADATA.axis.creteAvailable, false);
  assert.deepEqual(INITIAL_AIR_METADATA.axis.earliestRefit, { turn: 1, operationStage: 2 });
  assert.equal(INITIAL_AIR_METADATA.commonwealth.sgsu, 14);
  assert.deepEqual(INITIAL_AIR_METADATA.commonwealth.freeFrenchSquadronPlanes, ['Morane 406', 'Potez 63/11']);
});

test('S4 60.45 fleet uses only the corrected first paragraph', () => {
  assert.equal(INITIAL_FLEET.battleships, 1);
  assert.equal(INITIAL_FLEET.cruisers, 3);
  assert.equal(INITIAL_FLEET.destroyers, 7);
  assert.deepEqual(INITIAL_FLEET.earliestMovement, { turn: 2, operationStage: 1 });
  assert.equal(INITIAL_FLEET.combatRatingsUnaffected, true);
  assert.equal(INITIAL_FLEET.conflictingDeploymentListsIgnored, true);
  assert.deepEqual(INITIAL_FLEET.additionalSources, [{ sourceId: 'S4', pdfPage: 4, reference: '60.45' }]);
});

test('S1 60.33/60.43 truck values match and SI-005 uses the recorded A-E ruling', () => {
  assert.deepEqual(findInitialSupportDataIssues(), []);
  const axis = INITIAL_TRUCK_STOCKS.filter(stock => stock.side === 'axis');
  assert.deepEqual(axis.reduce((sum, stock) => ({ light: sum.light + stock.light, medium: sum.medium + stock.medium, heavy: sum.heavy + stock.heavy }), { light: 0, medium: 0, heavy: 0 }), { light: 65, medium: 290, heavy: 65 });
  const ambiguous = INITIAL_TRUCK_STOCKS.find(stock => stock.issueId === 'SI-005');
  assert.ok(ambiguous);
  assert.equal(ambiguous.location.label, 'Anywhere, maps');
  assert.deepEqual(ambiguous.location.mapSections, ['A', 'B', 'C', 'D', 'E']);
  assert.match(ambiguous.resolution ?? '', /user-directed/);
  assert.match(ambiguous.resolution ?? '', /not official errata/);
  assert.equal(ambiguous.light, 15);
  assert.equal(ambiguous.medium, 40);
  assert.equal(ambiguous.heavy, 5);
  assert.deepEqual(INITIAL_TRUCK_PLACEMENT_RULES.secondThirdLineSupply.allowedLocations, [
    'friendly-combat-unit', 'supply-dump', 'major-city-town-oasis',
  ]);
  assert.equal(INITIAL_TRUCK_PLACEMENT_RULES.secondThirdLineSupply.stackingRulesApply, true);
  assert.equal(INITIAL_TRUCK_PLACEMENT_RULES.airFacility.requirement, 'Place on an air facility.');
});

test('S1 60.34 Axis supplies preserve printed dashes as zero and placement rules', () => {
  assert.deepEqual(supply('axis', 'tobruk'), {
    side: 'axis', id: 'tobruk',
    location: { label: 'Tobruk', hexes: ['C4807'], mapSections: [], offMap: false, source: { sourceId: 'S1', pdfPage: 78, reference: '60.3-60.4' } },
    ammo: 200, fuel: 2000, stores: 500, water: 0, placement: null,
    source: { sourceId: 'S1', pdfPage: 78, reference: '60.3-60.4' },
  });
  assert.equal(supply('axis', 'derna').ammo, 0);
  assert.equal(supply('axis', 'derna').water, 0);
  assert.equal(supply('axis', 'dump-1').water, 200);
  assert.match(supply('axis', 'dump-1').placement ?? '', /not within four hexes/);
  assert.deepEqual(supply('axis', 'air-pool'), {
    ...supply('axis', 'air-pool'), ammo: 1200, fuel: 850, stores: 100, water: 100,
  });
});

test('S1 60.34 Benghazi supply uses the recorded A4827 project ruling', () => {
  const stock = supply('axis', 'benghazi');
  assert.deepEqual(stock.location.hexes, ['A4827']);
  assert.match(stock.location.resolution ?? '', /SI-001/);
  assert.equal(stock.ammo, 100);
  assert.equal(stock.fuel, 250);
  assert.equal(stock.stores, 100);
});

test('S1 60.44 Commonwealth absent water columns remain null, not zero', () => {
  for (const id of ['mersa-matruh', 'sidi-barrani', 'dump-1', 'air-pool']) {
    assert.equal(supply('commonwealth', id).water, null);
  }
  assert.equal(supply('commonwealth', 'mersa-matruh').ammo, 1000);
  assert.equal(supply('commonwealth', 'mersa-matruh').fuel, 3000);
  assert.equal(supply('commonwealth', 'mersa-matruh').stores, 4000);
  assert.equal(supply('commonwealth', 'air-pool').ammo, 200);
  assert.equal(supply('commonwealth', 'air-pool').fuel, 250);
  assert.equal(supply('commonwealth', 'air-pool').stores, 50);
  assert.deepEqual(UNLIMITED_COMMONWEALTH_SUPPLY.locations.map(location => location.name), ['Cairo', 'Alexandria']);
});

test('S1 60.33-60.35/60.44 repair and coastal shipping data are explicit', () => {
  assert.equal(INITIAL_REPAIR_FACILITIES.length, 5);
  assert.deepEqual(INITIAL_REPAIR_FACILITIES.map(facility => `${facility.side}:${facility.level}:${facility.location}`), [
    'axis:major:Tripoli',
    'axis:temporary:Tobruk',
    'axis:temporary:Benghazi',
    'commonwealth:major:Alexandria',
    'commonwealth:temporary:Mersa Matruh',
  ]);
  assert.equal(INITIAL_COASTAL_SHIPPING.counters, 'all');
  assert.equal(INITIAL_COASTAL_SHIPPING.startLocation, 'Tripoli');
  assert.equal(INITIAL_COASTAL_SHIPPING.loaded, false);
});
