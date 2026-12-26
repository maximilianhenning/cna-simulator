import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CnaModule,
  MissingMapDataError,
  ProhibitedTerrainError,
  evaluateHexEntryCp,
  requireMap,
  validateCNAMap,
} from '../src/index.js';
import type { CNAHexState, CNAMapState } from '../src/index.js';
import { StateInvariantError } from '../src/index.js';
import { makeCnaState } from './cna-fixtures.js';

/**
 * Map state and TEC movement-cost tests. All maps are explicitly synthetic
 * fixtures; canonical map data remains blocked (CNA_SETUP_BLOCKERS). Cost
 * values are canonical TEC (S1 8.37 PDF 70 + S4 addenda) numbers.
 */

const module_ = new CnaModule();

function hex(overrides: Partial<CNAHexState> = {}): CNAHexState {
  return {
    hexId: 'C0101',
    baseTerrain: 'clear',
    surface: null,
    hexsides: {},
    neighbors: {},
    minefield: null,
    fortificationLevel: null,
    ...overrides,
  };
}

/** Two adjacent hexes: A (C0101) —N→ B (C0201) and B —S→ A. */
function twoHexMap(a: Partial<CNAHexState> = {}, b: Partial<CNAHexState> = {}): CNAMapState {
  const hexA = hex({ hexId: 'C0101', neighbors: { N: 'C0201' }, ...a });
  const hexB = hex({ hexId: 'C0201', neighbors: { S: 'C0101' }, ...b });
  return { hexes: { C0101: hexA, C0201: hexB } };
}

const foot = { motorized: false, engineer: false };
const vehicle = { motorized: true, engineer: false };

test('map validation accepts a well-formed synthetic map and rejects malformed ones', () => {
  assert.doesNotThrow(() => validateCNAMap(twoHexMap()));
  assert.throws(() => validateCNAMap({ hexes: { bad: hex({ hexId: 'bad' }) } }), /invalid hex ID/);
  assert.throws(
    () => validateCNAMap({ hexes: { C0101: hex({ neighbors: { N: 'C0201' } }) } }),
    /does not exist/,
  );
  assert.throws(
    () => validateCNAMap({
      hexes: {
        C0101: hex({ neighbors: { N: 'C0201' } }),
        C0201: hex({ hexId: 'C0201', neighbors: {} }),
      },
    }),
    /not reciprocal/,
  );
  assert.throws(() => validateCNAMap(twoHexMap({ baseTerrain: 'road' })), /not a hex-category/);
  assert.throws(() => validateCNAMap(twoHexMap({ surface: 'clear' })), /not a surface-category/);
  assert.throws(() => validateCNAMap(twoHexMap({ hexsides: { N: 'clear' } })), /not a hexside-category/);
  assert.throws(() => validateCNAMap(twoHexMap({ hexsides: { Q: 'ridge' } as never })), /invalid direction/);
  assert.throws(() => validateCNAMap(twoHexMap({ fortificationLevel: 4 })), /fortification level/);
});

test('requireMap fails loudly with the exact missing datasets when the map is null', () => {
  const state = makeCnaState(module_);
  assert.equal(state.map, null);
  assert.throws(() => requireMap(state, 'cna.8.31'), (error: unknown) => {
    assert.ok(error instanceof MissingMapDataError);
    assert.match(error.message, /map-terrain/);
    assert.match(error.message, /map-adjacency/);
    assert.match(error.message, /cna\.8\.31/);
    return true;
  });
  const withMap = makeCnaState(module_, { map: twoHexMap() });
  assert.equal(requireMap(withMap, 'cna.8.31').hexes.C0101?.baseTerrain, 'clear');
  assert.doesNotThrow(() => module_.validateState(withMap));
});

test('TEC base terrain costs by motorization (8.31)', () => {
  const map = twoHexMap({}, { baseTerrain: 'rough' });
  assert.equal(evaluateHexEntryCp(map, 'C0101', 'N', foot, 8), 3);
  assert.equal(evaluateHexEntryCp(map, 'C0101', 'N', vehicle, 8), 4);
  const mountain = twoHexMap({}, { baseTerrain: 'mountain' });
  assert.equal(evaluateHexEntryCp(mountain, 'C0101', 'N', foot, 8), 4);
  assert.equal(evaluateHexEntryCp(mountain, 'C0101', 'N', vehicle, 8), 6);
  const desert = twoHexMap({}, { baseTerrain: 'desert' });
  assert.equal(evaluateHexEntryCp(desert, 'C0101', 'N', foot, 8), 3);
  assert.equal(evaluateHexEntryCp(desert, 'C0101', 'N', vehicle, 8), 4);
});

test('road surface: 1/0.5 CP, hexsides negated, vehicle escarpments excepted (8.33, 8.42, note 6)', () => {
  const road = twoHexMap({}, { surface: 'road' });
  assert.equal(evaluateHexEntryCp(road, 'C0101', 'N', foot, 8), 1);
  assert.equal(evaluateHexEntryCp(road, 'C0101', 'N', vehicle, 8), 0.5);
  const roadWithRidge = twoHexMap({ hexsides: { N: 'ridge' } }, { surface: 'road' });
  assert.equal(evaluateHexEntryCp(roadWithRidge, 'C0101', 'N', foot, 8), 1);
  assert.equal(evaluateHexEntryCp(roadWithRidge, 'C0101', 'N', vehicle, 8), 0.5);
  const roadDownEscarpment = twoHexMap({ hexsides: { N: 'down-escarpment' } }, { surface: 'road' });
  assert.equal(evaluateHexEntryCp(roadDownEscarpment, 'C0101', 'N', foot, 8), 1);
  assert.equal(evaluateHexEntryCp(roadDownEscarpment, 'C0101', 'N', vehicle, 8), 8.5);
  const roadUpEscarpment = twoHexMap({ hexsides: { N: 'up-escarpment' } }, { surface: 'road' });
  assert.equal(evaluateHexEntryCp(roadUpEscarpment, 'C0101', 'N', foot, 8), 1);
  assert.throws(() => evaluateHexEntryCp(roadUpEscarpment, 'C0101', 'N', vehicle, 8), ProhibitedTerrainError);
});

test('track surface: 1 CP per hex, hexsides halved except down-escarpment (8.46, S4 addenda)', () => {
  const track = twoHexMap({}, { surface: 'track' });
  assert.equal(evaluateHexEntryCp(track, 'C0101', 'N', foot, 8), 1);
  assert.equal(evaluateHexEntryCp(track, 'C0101', 'N', vehicle, 8), 1);
  const trackRidge = twoHexMap({ hexsides: { N: 'ridge' } }, { surface: 'track' });
  assert.equal(evaluateHexEntryCp(trackRidge, 'C0101', 'N', foot, 8), 2);
  assert.equal(evaluateHexEntryCp(trackRidge, 'C0101', 'N', vehicle, 8), 3);
  const trackWadi = twoHexMap({ hexsides: { N: 'wadi' } }, { surface: 'track' });
  assert.equal(evaluateHexEntryCp(trackWadi, 'C0101', 'N', foot, 8), 1.5);
  assert.equal(evaluateHexEntryCp(trackWadi, 'C0101', 'N', vehicle, 8), 3);
  const trackDownEscarpment = twoHexMap({ hexsides: { N: 'down-escarpment' } }, { surface: 'track' });
  assert.equal(evaluateHexEntryCp(trackDownEscarpment, 'C0101', 'N', foot, 8), 5);
  assert.equal(evaluateHexEntryCp(trackDownEscarpment, 'C0101', 'N', vehicle, 8), 9);
  const trackUpEscarpment = twoHexMap({ hexsides: { N: 'up-escarpment' } }, { surface: 'track' });
  assert.equal(evaluateHexEntryCp(trackUpEscarpment, 'C0101', 'N', foot, 8), 4);
  assert.throws(() => evaluateHexEntryCp(trackUpEscarpment, 'C0101', 'N', vehicle, 8), ProhibitedTerrainError);
});

test('railroad and village surfaces use the base terrain cost (same-as-terrain)', () => {
  const railroad = twoHexMap({}, { baseTerrain: 'rough', surface: 'railroad' });
  assert.equal(evaluateHexEntryCp(railroad, 'C0101', 'N', foot, 8), 3);
  const village = twoHexMap({}, { baseTerrain: 'clear', surface: 'village-bir-oasis' });
  assert.equal(evaluateHexEntryCp(village, 'C0101', 'N', vehicle, 8), 2);
});

test('directed hexsides add their TEC cost without a surface (8.35)', () => {
  const ridge = twoHexMap({ hexsides: { N: 'ridge' } }, {});
  assert.equal(evaluateHexEntryCp(ridge, 'C0101', 'N', foot, 8), 4);
  assert.equal(evaluateHexEntryCp(ridge, 'C0101', 'N', vehicle, 8), 6);
  const minorRiver = twoHexMap({ hexsides: { N: 'minor-river' } }, {});
  assert.equal(evaluateHexEntryCp(minorRiver, 'C0101', 'N', foot, 8), 5);
  assert.equal(evaluateHexEntryCp(minorRiver, 'C0101', 'N', vehicle, 8), 8);
  const majorRiver = twoHexMap({ hexsides: { N: 'major-river' } }, {});
  assert.equal(evaluateHexEntryCp(majorRiver, 'C0101', 'N', foot, 8), 10);
  assert.throws(() => evaluateHexEntryCp(majorRiver, 'C0101', 'N', vehicle, 8), ProhibitedTerrainError);
});

test('minefield additional CP follows SI-012 rates on top of terrain cost', () => {
  const friendly = twoHexMap({}, { minefield: 'friendly' });
  assert.equal(evaluateHexEntryCp(friendly, 'C0101', 'N', foot, 8), 3);
  assert.equal(evaluateHexEntryCp(friendly, 'C0101', 'N', vehicle, 8), 6);
  assert.equal(evaluateHexEntryCp(friendly, 'C0101', 'N', { motorized: false, engineer: true }, 8), 2);
  const enemy = twoHexMap({}, { minefield: 'enemy' });
  assert.equal(evaluateHexEntryCp(enemy, 'C0101', 'N', foot, 8), 6);
  assert.equal(evaluateHexEntryCp(enemy, 'C0101', 'N', vehicle, 8), 10);
  assert.equal(evaluateHexEntryCp(enemy, 'C0101', 'N', { motorized: true, engineer: true }, 8), 6);
  assert.equal(evaluateHexEntryCp(enemy, 'C0101', 'N', { motorized: false, engineer: true }, 8), 6);
});

test('structural failures are loud: missing neighbor, unknown hex, swamp encoding', () => {
  const map = twoHexMap();
  assert.throws(() => evaluateHexEntryCp(map, 'C0101', 'S', foot, 8), StateInvariantError);
  assert.throws(() => evaluateHexEntryCp(map, 'C9999', 'N', foot, 8), /unknown hex/);
  const swamp = twoHexMap({}, { surface: 'swamp' });
  assert.throws(() => evaluateHexEntryCp(swamp, 'C0101', 'N', foot, 8), (error: unknown) => {
    assert.ok(error instanceof ProhibitedTerrainError);
    assert.match(error.message, /swamp/);
    return true;
  });
});
