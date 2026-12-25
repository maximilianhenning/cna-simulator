import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findImportantLocation,
  findLocationDataIssues,
  IMPORTANT_LOCATIONS,
  INITIAL_AIR_FACILITIES,
  isValidHexId,
  VICTORY_LOCATIONS,
} from '../src/index.js';

test('locations: Summary of Important Locations transcribes all 31 rows', () => {
  assert.equal(IMPORTANT_LOCATIONS.length, 31);
  assert.deepEqual(findLocationDataIssues(), []);
  for (const location of IMPORTANT_LOCATIONS) {
    assert.equal(location.source.sourceId, 'S1');
    assert.equal(location.source.pdfPage, 73);
    for (const hex of location.hexes) {
      assert.ok(isValidHexId(hex), `${location.id} ${hex}`);
    }
  }
});

test('locations: multi-hex and off-map rows match the printed table', () => {
  assert.deepEqual(findImportantLocation('alexandria')?.hexes, ['E3613', 'E3714']);
  assert.deepEqual(findImportantLocation('cairo')?.hexes, ['E1730', 'E1829', 'E1830', 'E1930', 'E1931']);
  assert.deepEqual(findImportantLocation('halfaya-pass')?.hexes, ['C3922', 'C3821']);
  assert.equal(findImportantLocation('bizerta')?.offMap, true);
  assert.deepEqual(findImportantLocation('bizerta')?.hexes, []);
  assert.equal(findImportantLocation('bizerta')?.port, true);
});

test('locations: column flags match the visually verified table', () => {
  const tobruk = findImportantLocation('tobruk');
  assert.deepEqual(
    [tobruk?.majorCity, tobruk?.port, tobruk?.assignedGarrison, tobruk?.victoryCondition],
    [true, true, true, true],
  );
  const benghazi = findImportantLocation('benghazi');
  assert.deepEqual(
    [benghazi?.majorCity, benghazi?.port, benghazi?.assignedGarrison, benghazi?.victoryCondition],
    [true, true, false, true],
  );
  assert.deepEqual(findImportantLocation('benghazi')?.hexes, ['A4827']);
  assert.match(findImportantLocation('benghazi')?.notes ?? '', /SI-001/);
  const helwan = findImportantLocation('helwan');
  assert.deepEqual(
    [helwan?.majorCity, helwan?.port, helwan?.assignedGarrison, helwan?.victoryCondition],
    [true, false, false, false],
  );
  const aboukir = findImportantLocation('aboukir');
  assert.deepEqual(
    [aboukir?.majorCity, aboukir?.port, aboukir?.assignedGarrison, aboukir?.victoryCondition],
    [false, true, false, false],
  );
});

test('locations: Agedabia spelling variants are preserved (SI-014)', () => {
  const agedabia = findImportantLocation('agedabia');
  assert.equal(agedabia?.name, 'Agedabia');
  assert.deepEqual(agedabia?.nameVariants, ['Agadabia']);
  assert.deepEqual(agedabia?.hexes, ['A2629']);
  assert.match(agedabia?.notes ?? '', /SI-014/);
});

test('locations: all ten Case 64.73 campaign victory cities appear with matching hexes', () => {
  assert.equal(VICTORY_LOCATIONS.length, 10);
  for (const victory of VICTORY_LOCATIONS) {
    const location = findImportantLocation(victory.id);
    assert.ok(location, victory.id);
    assert.deepEqual(location.hexes, victory.hexes, victory.id);
    assert.equal(location.victoryCondition, true, victory.id);
  }
});

test('locations: every initial air facility hex reference is a valid hex ID', () => {
  for (const facility of INITIAL_AIR_FACILITIES) {
    for (const hex of facility.location.hexes) {
      assert.ok(isValidHexId(hex), `${facility.id} ${hex}`);
    }
  }
});
