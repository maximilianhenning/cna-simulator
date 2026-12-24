import { deepFreeze } from '../engine/json.js';
import type { OperationsStage, Side } from '../engine/types.js';
import type { SourceReference } from './campaign.js';

export interface SetupLocation {
  label: string;
  hexes: readonly string[];
  mapSections: readonly string[];
  offMap: boolean;
  source: SourceReference;
  resolution?: string;
}

export interface AircraftStock {
  side: Side;
  theater: 'north-africa';
  plane: string;
  total: number;
  refitted: number;
  source: SourceReference;
  additionalSources: readonly SourceReference[];
}

export interface MaltaAircraftStock {
  plane: string;
  total: number;
  ready: number;
  sgsu: number;
  source: SourceReference;
}

export interface PilotPool {
  side: Side;
  theater: 'north-africa' | 'malta';
  rating: 1 | 2 | 3;
  count: number;
  source: SourceReference;
}

export interface TruckStock {
  side: Side;
  location: SetupLocation;
  light: number;
  medium: number;
  heavy: number;
  source: SourceReference;
  issueId?: string;
  resolution?: string;
}

export interface SupplyStock {
  side: Side;
  id: string;
  location: SetupLocation;
  ammo: number;
  fuel: number;
  stores: number;
  water: number | null;
  placement: string | null;
  source: SourceReference;
}

const SETUP_78: SourceReference = { sourceId: 'S1', pdfPage: 78, reference: '60.3-60.4' };
const SETUP_79: SourceReference = { sourceId: 'S1', pdfPage: 79, reference: '60.44-60.46' };
const LOCATION_SUMMARY: SourceReference = { sourceId: 'S1', pdfPage: 73, reference: 'Summary of Important Locations' };
const Z501_ERRATA: SourceReference = { sourceId: 'S4', pdfPage: 4, reference: '60.32' };
const FLEET_ERRATA: SourceReference = { sourceId: 'S4', pdfPage: 4, reference: '60.45' };
const SI_005_RESOLUTION = 'user-directed project ruling 2026-12-24: all game map regions A-E; not official errata';

function location(
  label: string,
  source: SourceReference,
  hexes: readonly string[] = [],
  mapSections: readonly string[] = [],
  offMap = false,
): SetupLocation {
  return { label, hexes, mapSections, offMap, source };
}

function aircraft(side: Side, plane: string, total: number, refitted: number, additionalSources: readonly SourceReference[] = []): AircraftStock {
  return { side, theater: 'north-africa', plane, total, refitted, source: SETUP_78, additionalSources };
}

export const INITIAL_AIRCRAFT_STOCKS: readonly AircraftStock[] = deepFreeze([
  aircraft('axis', 'CR 42', 65, 25),
  aircraft('axis', 'CR 32', 70, 28),
  aircraft('axis', 'Ba 65', 10, 2),
  aircraft('axis', 'Ba 88', 24, 6),
  aircraft('axis', 'SM 79', 133, 35),
  aircraft('axis', 'SM 81', 17, 4),
  aircraft('axis', 'Ca 309', 56, 12),
  aircraft('axis', 'Ro37Bis', 10, 6),
  aircraft('axis', 'Z501', 9, 9, [Z501_ERRATA]),
  aircraft('commonwealth', 'Lysanders', 12, 8),
  aircraft('commonwealth', 'Bombays', 15, 12),
  aircraft('commonwealth', 'Sunderlands', 18, 11),
  aircraft('commonwealth', 'Blenheim Mk. I', 26, 18),
  aircraft('commonwealth', 'Blenheim Mk. IV', 12, 12),
  aircraft('commonwealth', 'Blenheim Mk. IVF', 9, 5),
  aircraft('commonwealth', 'Gladiators', 36, 30),
  aircraft('commonwealth', 'Hurricane Mk. I', 6, 4),
  aircraft('commonwealth', 'Morane 406', 4, 2),
  aircraft('commonwealth', 'Potez 63/11', 2, 2),
  aircraft('commonwealth', 'Valentia', 3, 1),
]);

export const MALTA_AIRCRAFT_STOCKS: readonly MaltaAircraftStock[] = deepFreeze([
  { plane: 'Hurricane Mk. I', total: 15, ready: 12, sgsu: 2, source: SETUP_79 },
  { plane: 'Swordfish', total: 12, ready: 9, sgsu: 1, source: SETUP_79 },
  { plane: 'Gladiators', total: 3, ready: 3, sgsu: 1, source: SETUP_79 },
  { plane: 'Sea Gladiator', total: 1, ready: 1, sgsu: 1, source: SETUP_79 },
]);

export const INITIAL_PILOT_POOLS: readonly PilotPool[] = deepFreeze([
  { side: 'axis', theater: 'north-africa', rating: 3, count: 3, source: SETUP_78 },
  { side: 'axis', theater: 'north-africa', rating: 2, count: 10, source: SETUP_78 },
  { side: 'axis', theater: 'north-africa', rating: 1, count: 15, source: SETUP_78 },
  { side: 'commonwealth', theater: 'north-africa', rating: 3, count: 1, source: SETUP_78 },
  { side: 'commonwealth', theater: 'north-africa', rating: 2, count: 5, source: SETUP_78 },
  { side: 'commonwealth', theater: 'north-africa', rating: 1, count: 8, source: SETUP_78 },
  { side: 'commonwealth', theater: 'malta', rating: 2, count: 4, source: SETUP_79 },
  { side: 'commonwealth', theater: 'malta', rating: 1, count: 6, source: SETUP_79 },
]);

export const INITIAL_AIR_METADATA = deepFreeze({
  axis: {
    sgsu: 39,
    italySicilyAircraft: 0,
    creteAvailable: false,
    earliestRefit: { turn: 1, operationStage: 2 as OperationsStage },
    source: { sourceId: 'S1', pdfPage: 78, reference: '60.32' },
  },
  commonwealth: {
    sgsu: 14,
    freeFrenchSquadronPlanes: ['Morane 406', 'Potez 63/11'],
    source: { sourceId: 'S1', pdfPage: 78, reference: '60.42' },
  },
  malta: {
    aaPoints: 17,
    initialFacilityCapacitySgsu: 5,
    capacityConstructionStart: '1940-10',
    source: { sourceId: 'S1', pdfPage: 79, reference: '60.46' },
  },
});

export const INITIAL_FLEET = deepFreeze({
  side: 'commonwealth' as Side,
  battleships: 1,
  cruisers: 3,
  destroyers: 7,
  deploymentScheduleCase: '30.0',
  earliestMovement: { turn: 2, operationStage: 1 as OperationsStage },
  combatRatingsUnaffected: true,
  conflictingDeploymentListsIgnored: true,
  source: SETUP_79,
  additionalSources: [FLEET_ERRATA],
});

export const INITIAL_TRUCK_STOCKS: readonly TruckStock[] = deepFreeze([
  { side: 'axis', location: location('Tripoli', SETUP_78, [], [], true), light: 25, medium: 140, heavy: 40, source: SETUP_78 },
  { side: 'axis', location: location('Anywhere in Libya', SETUP_78), light: 30, medium: 100, heavy: 25, source: SETUP_78 },
  { side: 'axis', location: location('Any Air Facility', SETUP_78), light: 10, medium: 50, heavy: 0, source: SETUP_78 },
  { side: 'commonwealth', location: location('Any hex in Cairo', SETUP_78), light: 0, medium: 40, heavy: 10, source: SETUP_78 },
  { side: 'commonwealth', location: location('Alexandria', SETUP_78), light: 10, medium: 20, heavy: 0, source: SETUP_78 },
  {
    side: 'commonwealth',
    location: {
      ...location('Anywhere, maps', SETUP_78, [], ['A', 'B', 'C', 'D', 'E']),
      resolution: SI_005_RESOLUTION,
    },
    light: 15,
    medium: 40,
    heavy: 5,
    source: SETUP_78,
    issueId: 'SI-005',
    resolution: SI_005_RESOLUTION,
  },
  { side: 'commonwealth', location: location('Any Air Facility', SETUP_78), light: 5, medium: 30, heavy: 20, source: SETUP_78 },
]);

export const INITIAL_TRUCK_PLACEMENT_RULES = deepFreeze({
  firstLine: {
    requirement: 'Assign to units in the listed hex; distribution among those units is player-selected.',
    source: { sourceId: 'S1', pdfPage: 77, reference: '59.42' },
  },
  secondThirdLineSupply: {
    allowedLocations: ['friendly-combat-unit', 'supply-dump', 'major-city-town-oasis'],
    axisMayStartOffMap: true,
    stackingRulesApply: true,
    source: { sourceId: 'S1', pdfPage: 77, reference: '59.44' },
  },
  airFacility: {
    requirement: 'Place on an air facility.',
    source: { sourceId: 'S1', pdfPage: 77, reference: '59.43' },
  },
  initialLoads: {
    additionalSuppliesAllowed: true,
    source: { sourceId: 'S4', pdfPage: 4, reference: '59.45' },
  },
});

function supply(
  side: Side,
  id: string,
  locationValue: SetupLocation,
  ammo: number,
  fuel: number,
  stores: number,
  water: number | null,
  source: SourceReference,
  placement: string | null = null,
): SupplyStock {
  return { side, id, location: locationValue, ammo, fuel, stores, water, placement, source };
}

export const INITIAL_SUPPLY_STOCKS: readonly SupplyStock[] = deepFreeze([
  supply('axis', 'tobruk', location('Tobruk', SETUP_78, ['C4807']), 200, 2000, 500, 0, SETUP_78),
  supply('axis', 'bardia', location('Bardia', SETUP_78, ['C4321']), 100, 1000, 200, 0, SETUP_78),
  supply('axis', 'benghazi', {
    ...location('Benghazi', LOCATION_SUMMARY, ['A4827']),
    resolution: 'user-directed project ruling SI-001; not official errata',
  }, 100, 250, 100, 0, SETUP_78),
  supply('axis', 'derna', location('Derna', SETUP_78, ['B5925']), 0, 250, 50, 0, SETUP_78),
  supply('axis', 'tripoli-box', location('Tripoli box', SETUP_78, [], [], true), 250, 5000, 250, 0, SETUP_78),
  supply('axis', 'dump-1', location('Dump 1', SETUP_78, [], ['C']), 1000, 1500, 1500, 200, SETUP_78, 'With Dump 2 and two dummy dumps, place in any Map C Libya hex not within four hexes of a Commonwealth unit.'),
  supply('axis', 'dump-2', location('Dump 2', SETUP_78, [], ['C']), 1000, 1500, 1000, 200, SETUP_78, 'With Dump 1 and two dummy dumps, place in any Map C Libya hex not within four hexes of a Commonwealth unit.'),
  supply('axis', 'c0716', location('C0716', SETUP_78, ['C0716']), 100, 50, 50, 0, SETUP_78),
  supply('axis', 'air-pool', location('Axis airfields', SETUP_78), 1200, 850, 100, 100, SETUP_78, 'Distribute freely among Axis airfields.'),
  supply('commonwealth', 'mersa-matruh', location('Mersa Matruh', SETUP_79, ['D3714']), 1000, 3000, 4000, null, SETUP_79),
  supply('commonwealth', 'sidi-barrani', location('Sidi Barrani', SETUP_79, ['C4131']), 250, 500, 100, null, SETUP_79),
  supply('commonwealth', 'dump-1', location('Dump I', SETUP_79, [], ['C', 'D']), 500, 750, 500, null, SETUP_79, 'With one dummy dump, place anywhere in Egypt on Map C or D.'),
  supply('commonwealth', 'air-pool', location('Commonwealth air facilities', SETUP_79), 200, 250, 50, null, SETUP_79, 'Distribute among air facilities as desired.'),
]);

export const INITIAL_REPAIR_FACILITIES = deepFreeze([
  { side: 'axis' as Side, level: 'major', location: 'Tripoli', source: SETUP_78 },
  { side: 'axis' as Side, level: 'temporary', location: 'Tobruk', source: SETUP_78 },
  { side: 'axis' as Side, level: 'temporary', location: 'Benghazi', source: SETUP_78 },
  { side: 'commonwealth' as Side, level: 'major', location: 'Alexandria', source: SETUP_79 },
  { side: 'commonwealth' as Side, level: 'temporary', location: 'Mersa Matruh', source: SETUP_79 },
]);

export const INITIAL_COASTAL_SHIPPING = deepFreeze({
  side: 'axis' as Side,
  counters: 'all',
  startLocation: 'Tripoli',
  loaded: false,
  source: SETUP_78,
  unloadedSource: { sourceId: 'S1', pdfPage: 77, reference: '59.54' },
});

export const UNLIMITED_COMMONWEALTH_SUPPLY = deepFreeze({
  locations: [
    { name: 'Cairo', hexes: ['E1730', 'E1829', 'E1830', 'E1930', 'E1931'] },
    { name: 'Alexandria', hexes: ['E3613', 'E3714'] },
  ],
  source: SETUP_79,
  additionalSource: { sourceId: 'S1', pdfPage: 76, reference: '57.1' },
});

export function findInitialSupportDataIssues(): string[] {
  const issues: string[] = [];
  const aircraftIds = new Set<string>();
  for (const stock of INITIAL_AIRCRAFT_STOCKS) {
    const id = `${stock.side}:${stock.theater}:${stock.plane}`;
    if (aircraftIds.has(id)) {
      issues.push(`duplicate aircraft stock ${id}`);
    }
    aircraftIds.add(id);
    if (!validCount(stock.total) || !validCount(stock.refitted) || stock.refitted > stock.total) {
      issues.push(`${id}: invalid total/refitted values`);
    }
  }
  for (const stock of MALTA_AIRCRAFT_STOCKS) {
    if (!validCount(stock.total) || !validCount(stock.ready) || !validCount(stock.sgsu) || stock.ready > stock.total) {
      issues.push(`malta:${stock.plane}: invalid total/ready/SGSU values`);
    }
  }
  const pilotIds = new Set<string>();
  for (const pool of INITIAL_PILOT_POOLS) {
    const id = `${pool.side}:${pool.theater}:${pool.rating}`;
    if (pilotIds.has(id) || !validCount(pool.count) || pool.count === 0) {
      issues.push(`${id}: duplicate or invalid pilot pool`);
    }
    pilotIds.add(id);
  }
  for (const stock of INITIAL_TRUCK_STOCKS) {
    if (!validCount(stock.light) || !validCount(stock.medium) || !validCount(stock.heavy)) {
      issues.push(`${stock.side}:${stock.location.label}: invalid truck values`);
    }
    if (stock.issueId && stock.resolution === undefined) {
      issues.push(`${stock.issueId}: ${stock.side} truck location ${stock.location.label} does not identify the intended map sections`);
    }
  }
  const supplyIds = new Set<string>();
  for (const stock of INITIAL_SUPPLY_STOCKS) {
    const id = `${stock.side}:${stock.id}`;
    if (supplyIds.has(id)) {
      issues.push(`duplicate supply stock ${id}`);
    }
    supplyIds.add(id);
    if (!validCount(stock.ammo) || !validCount(stock.fuel) || !validCount(stock.stores) ||
      (stock.water !== null && !validCount(stock.water))) {
      issues.push(`${id}: invalid supply values`);
    }
  }
  return issues;
}

function validCount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}
