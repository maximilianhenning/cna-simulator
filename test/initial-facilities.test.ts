import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findInitialFacilityDataIssues,
  getInitialFacility,
  INITIAL_AIR_FACILITIES,
  INITIAL_CONSTRUCTION_STATE,
  INITIAL_FACILITY_CONTROL_RULE,
} from '../src/index.js';

test('S1 60.5 facility registry contains all 60 expanded facilities without validation issues', () => {
  assert.deepEqual(findInitialFacilityDataIssues(), []);
  assert.equal(INITIAL_AIR_FACILITIES.length, 60);
  assert.equal(new Set(INITIAL_AIR_FACILITIES.map(facility => facility.id)).size, 60);
  for (const [type, count] of [
    ['airfield', 25],
    ['landing-strip', 31],
    ['flying-boat-basin', 3],
    ['flying-boat-alighting-area', 1],
  ] as const) {
    assert.equal(INITIAL_AIR_FACILITIES.filter(facility => facility.type === type).length, count);
  }
  for (const facility of INITIAL_AIR_FACILITIES) {
    assert.equal(facility.source.pdfPage, 79);
    assert.equal(facility.source.reference, '60.5');
  }
});

test('S1 60.5 with 36.11 expands Alexandria and all four Tripoli/Tunisia boxes', () => {
  const alexandria = INITIAL_AIR_FACILITIES.filter(facility => facility.name === 'Alexandria' && facility.type === 'airfield');
  assert.deepEqual(alexandria.map(facility => facility.location.hexes), [['E3613'], ['E3714']]);
  const boxes = INITIAL_AIR_FACILITIES.filter(facility => facility.id.startsWith('airfield:tripoli-tunisia-box-'));
  assert.equal(boxes.length, 4);
  assert.deepEqual(boxes.map(facility => facility.id), [
    'airfield:tripoli-tunisia-box-1',
    'airfield:tripoli-tunisia-box-2',
    'airfield:tripoli-tunisia-box-3',
    'airfield:tripoli-tunisia-box-4',
  ]);
  assert.ok(boxes.every(facility => facility.location.offMap));
});

test('S1 36.1-36.4 standard facility capacities are linked to their rule cases', () => {
  assert.equal(getInitialFacility('airfield:abbassia').standardMaximumCapacity, 6);
  assert.equal(getInitialFacility('airfield:abbassia').capacitySource.reference, '36.12');
  assert.equal(getInitialFacility('landing-strip:bardia').standardMaximumCapacity, 1);
  assert.equal(getInitialFacility('landing-strip:bardia').capacitySource.reference, '36.2');
  assert.equal(getInitialFacility('flying-boat-basin:bomba').standardMaximumCapacity, 3);
  assert.equal(getInitialFacility('flying-boat-basin:bomba').capacitySource.reference, '36.3');
  assert.equal(getInitialFacility('flying-boat-alighting-area:derna').standardMaximumCapacity, 1);
  assert.equal(getInitialFacility('flying-boat-alighting-area:derna').capacitySource.reference, '36.4');
});

test('S1 60.5 off-map identifiers and unnamed facilities are preserved', () => {
  assert.deepEqual(getInitialFacility('airfield:deversoir').location.hexes, ['E1833']);
  assert.deepEqual(getInitialFacility('airfield:kabrit').location.hexes, ['E1833']);
  assert.equal(getInitialFacility('airfield:deversoir').location.offMap, true);
  assert.equal(getInitialFacility('airfield:kabrit').location.offMap, true);
  assert.deepEqual(getInitialFacility('airfield:fayid').location.hexes, []);
  assert.deepEqual(getInitialFacility('airfield:ismailia').location.hexes, []);
  assert.equal(getInitialFacility('flying-boat-basin:port-said').location.offMap, true);
  assert.equal(INITIAL_AIR_FACILITIES.filter(facility => facility.name === 'Unnamed').length, 6);
  assert.equal(getInitialFacility('landing-strip:tmimi').location.hexes[0], 'B5229');
  assert.equal(getInitialFacility('landing-strip:zert').location.hexes[0], 'B5917');
});

test('S1 60.5/60.7 initial control and construction state are explicit', () => {
  assert.equal(INITIAL_FACILITY_CONTROL_RULE.egypt, 'commonwealth');
  assert.equal(INITIAL_FACILITY_CONTROL_RULE.libya, 'axis');
  assert.equal(INITIAL_FACILITY_CONTROL_RULE.facilitiesMayBeUsedByController, true);
  assert.equal(INITIAL_CONSTRUCTION_STATE.minefields, 0);
  assert.equal(INITIAL_CONSTRUCTION_STATE.fortifications, 0);
  assert.equal(INITIAL_CONSTRUCTION_STATE.pipelinesOtherThanRailroad, 0);
  assert.equal(INITIAL_CONSTRUCTION_STATE.railroadTerminus, 'D3714');
  assert.equal(INITIAL_CONSTRUCTION_STATE.tobrukEfficiency, 7);
  assert.equal(INITIAL_CONSTRUCTION_STATE.sanGiorgio, 'partially-sunk-blocking-harbor');
});

test('facility lookups fail clearly and registry data is immutable', () => {
  assert.throws(() => getInitialFacility('unknown'), /unknown initial air facility/);
  assert.throws(() => {
    const facility = getInitialFacility('airfield:abbassia') as { name: string };
    facility.name = 'Changed';
  }, TypeError);
});
