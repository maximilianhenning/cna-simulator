import { deepFreeze } from '../engine/json.js';
import type { SourceReference } from './campaign.js';
import type { SetupLocation } from './initial-support.js';

export type FacilityType = 'airfield' | 'landing-strip' | 'flying-boat-basin' | 'flying-boat-alighting-area';

export interface InitialAirFacility {
  id: string;
  name: string;
  type: FacilityType;
  location: SetupLocation;
  standardMaximumCapacity: number;
  capacitySource: SourceReference;
  source: SourceReference;
}

const FACILITY_SOURCE: SourceReference = { sourceId: 'S1', pdfPage: 79, reference: '60.5' };
const CAPACITY_SOURCES: Readonly<Record<FacilityType, SourceReference>> = {
  airfield: { sourceId: 'S1', pdfPage: 53, reference: '36.12' },
  'landing-strip': { sourceId: 'S1', pdfPage: 54, reference: '36.2' },
  'flying-boat-basin': { sourceId: 'S1', pdfPage: 54, reference: '36.3' },
  'flying-boat-alighting-area': { sourceId: 'S1', pdfPage: 54, reference: '36.4' },
};
const STANDARD_CAPACITY: Readonly<Record<FacilityType, number>> = {
  airfield: 6,
  'landing-strip': 1,
  'flying-boat-basin': 3,
  'flying-boat-alighting-area': 1,
};

function facilityLocation(label: string, hexes: readonly string[] = [], offMap = false): SetupLocation {
  return {
    label,
    hexes,
    mapSections: [...new Set(hexes.map(hex => hex.slice(0, 1)))],
    offMap,
    source: FACILITY_SOURCE,
  };
}

function facility(
  id: string,
  name: string,
  type: FacilityType,
  label: string,
  hexes: readonly string[] = [],
  offMap = false,
): InitialAirFacility {
  return {
    id,
    name,
    type,
    location: facilityLocation(label, hexes, offMap),
    standardMaximumCapacity: STANDARD_CAPACITY[type],
    capacitySource: CAPACITY_SOURCES[type],
    source: FACILITY_SOURCE,
  };
}

export const INITIAL_AIR_FACILITIES: readonly InitialAirFacility[] = deepFreeze([
  facility('airfield:abbassia', 'Abbassia', 'airfield', 'E2132', ['E2132']),
  facility('airfield:aboukir', 'Aboukir', 'airfield', 'E3815', ['E3815']),
  facility('airfield:abu-seier', 'Abu Seier', 'airfield', 'Off-Map E(3433)', ['E3433'], true),
  facility('airfield:alexandria-e3613', 'Alexandria', 'airfield', 'E3613', ['E3613']),
  facility('airfield:alexandria-e3714', 'Alexandria', 'airfield', 'E3714', ['E3714']),
  facility('airfield:almaza', 'Almaza', 'airfield', 'E2133', ['E2133']),
  facility('airfield:amiriya', 'Amiriya', 'airfield', 'E2212', ['E2212']),
  facility('airfield:barce', 'Barce', 'airfield', 'B5504', ['B5504']),
  facility('airfield:benina', 'Benina', 'airfield', 'A4829', ['A4829']),
  facility('airfield:dekheila', 'Dekheila', 'airfield', 'E3512', ['E3512']),
  facility('airfield:deversoir', 'Deversoir', 'airfield', 'Off-Map E(1833)', ['E1833'], true),
  facility('airfield:el-adem', 'El Adem', 'airfield', 'C4507', ['C4507']),
  facility('airfield:el-berca', 'El Berca', 'airfield', 'A4728', ['A4728']),
  facility('airfield:fayid', 'Fayid', 'airfield', 'Off-Map', [], true),
  facility('airfield:ft-maddalena', 'Ft. Maddalena', 'airfield', 'C3019', ['C3019']),
  facility('airfield:ismailia', 'Ismailia', 'airfield', 'Off-Map', [], true),
  facility('airfield:kabrit', 'Kabrit', 'airfield', 'Off-Map E(1833)', ['E1833'], true),
  facility('airfield:martuba', 'Martuba', 'airfield', 'B5526', ['B5526']),
  facility('airfield:mersa-matruh', 'Mersa Matruh', 'airfield', 'D3714', ['D3714']),
  facility('airfield:soluch', 'Soluch', 'airfield', 'A4130', ['A4130']),
  facility('airfield:b5825', 'Unnamed', 'airfield', 'B5825', ['B5825']),
  ...Array.from({ length: 4 }, (_, index) => facility(
    `airfield:tripoli-tunisia-box-${index + 1}`,
    `Tripoli/Tunisia box ${index + 1}`,
    'airfield',
    'Four Tripoli/Tunisia boxes (off-map)',
    [],
    true,
  )),

  facility('landing-strip:augila', 'Augila', 'landing-strip', 'B0707', ['B0707']),
  facility('landing-strip:bardia', 'Bardia', 'landing-strip', 'C4321', ['C4321']),
  facility('landing-strip:bir-el-gubi', 'Bir el Gubi', 'landing-strip', 'C4108', ['C4108']),
  facility('landing-strip:burg-el-arab', 'Burg el Arab', 'landing-strip', 'E3109', ['E3109']),
  facility('landing-strip:buq-buq', 'Buq Buq', 'landing-strip', 'C3926', ['C3926']),
  facility('landing-strip:el-agheila', 'El Agheila', 'landing-strip', 'A1816', ['A1816']),
  facility('landing-strip:el-hamman', 'El Hamman', 'landing-strip', 'E3007', ['E3007']),
  facility('landing-strip:ft-capuzzo', 'Ft. Capuzzo', 'landing-strip', 'C4020', ['C4020']),
  facility('landing-strip:fuka', 'Fuka', 'landing-strip', 'D3323', ['D3323']),
  facility('landing-strip:gambut', 'Gambut', 'landing-strip', 'C4414', ['C4414']),
  facility('landing-strip:gazala', 'Gazala', 'landing-strip', 'B4933', ['B4933']),
  facility('landing-strip:giarabub', 'Giarabub', 'landing-strip', 'C1014', ['C1014']),
  facility('landing-strip:maraua', 'Maraua', 'landing-strip', 'B5410', ['B5410']),
  facility('landing-strip:matten-baggush', 'Matten Baggush', 'landing-strip', 'D3520', ['D3520']),
  facility('landing-strip:mechili', 'Mechili', 'landing-strip', 'B4921', ['B4921']),
  facility('landing-strip:menastir', 'Menastir', 'landing-strip', 'C4419', ['C4419']),
  facility('landing-strip:qotifiya', 'Qotifiya', 'landing-strip', 'D3227', ['D3227']),
  facility('landing-strip:sidi-azeiz', 'Sidi Azeiz', 'landing-strip', 'C4218', ['C4218']),
  facility('landing-strip:sidi-barrani', 'Sidi Barrani', 'landing-strip', 'C4131', ['C4131']),
  facility('landing-strip:sidi-haneish', 'Sidi Haneish', 'landing-strip', 'D3418', ['D3418']),
  facility('landing-strip:sidi-omar', 'Sidi Omar', 'landing-strip', 'C3618', ['C3618']),
  facility('landing-strip:sollum', 'Sollum', 'landing-strip', 'C4021', ['C4021']),
  facility('landing-strip:siwa', 'Siwa', 'landing-strip', 'C0127', ['C0127']),
  facility('landing-strip:tmimi', 'Tmimi', 'landing-strip', 'B5229', ['B5229']),
  facility('landing-strip:tobruk', 'Tobruk', 'landing-strip', 'C4807', ['C4807']),
  facility('landing-strip:zert', 'Zert', 'landing-strip', 'B5917', ['B5917']),
  facility('landing-strip:c4119', 'Unnamed', 'landing-strip', 'C4119', ['C4119']),
  facility('landing-strip:d3231', 'Unnamed', 'landing-strip', 'D3231', ['D3231']),
  facility('landing-strip:d3416', 'Unnamed', 'landing-strip', 'D3416', ['D3416']),
  facility('landing-strip:d3516', 'Unnamed', 'landing-strip', 'D3516', ['D3516']),
  facility('landing-strip:d3903', 'Unnamed', 'landing-strip', 'D3903', ['D3903']),

  facility('flying-boat-basin:alexandria', 'Alexandria', 'flying-boat-basin', 'E3614', ['E3614']),
  facility('flying-boat-basin:bomba', 'Bomba', 'flying-boat-basin', 'B5331', ['B5331']),
  facility('flying-boat-basin:port-said', 'Port Said', 'flying-boat-basin', 'off-map E4033', ['E4033'], true),
  facility('flying-boat-alighting-area:derna', 'Derna', 'flying-boat-alighting-area', 'B5925', ['B5925']),
]);

export const INITIAL_FACILITY_CONTROL_RULE = deepFreeze({
  egypt: 'commonwealth',
  libya: 'axis',
  facilitiesMayBeUsedByController: true,
  source: FACILITY_SOURCE,
});

export const INITIAL_CONSTRUCTION_STATE = deepFreeze({
  minefields: 0,
  fortifications: 0,
  pipelinesOtherThanRailroad: 0,
  railroadTerminus: 'D3714',
  portEfficiency: 'listed',
  tobrukEfficiency: 7,
  sanGiorgio: 'partially-sunk-blocking-harbor',
  source: { sourceId: 'S1', pdfPage: 79, reference: '60.7' },
});

export function getInitialFacility(id: string): InitialAirFacility {
  const facility = INITIAL_AIR_FACILITIES.find(candidate => candidate.id === id);
  if (!facility) {
    throw new TypeError(`unknown initial air facility ${id}`);
  }
  return facility;
}

export function findInitialFacilityDataIssues(): string[] {
  const issues: string[] = [];
  const expectedCounts: Readonly<Record<FacilityType, number>> = {
    airfield: 25,
    'landing-strip': 31,
    'flying-boat-basin': 3,
    'flying-boat-alighting-area': 1,
  };
  const ids = new Set<string>();
  for (const type of Object.keys(expectedCounts) as FacilityType[]) {
    const count = INITIAL_AIR_FACILITIES.filter(facility => facility.type === type).length;
    if (count !== expectedCounts[type]) {
      issues.push(`${type}: expected ${expectedCounts[type]} facilities, found ${count}`);
    }
  }
  for (const facility of INITIAL_AIR_FACILITIES) {
    if (ids.has(facility.id)) {
      issues.push(`duplicate facility ID ${facility.id}`);
    }
    ids.add(facility.id);
    if (facility.standardMaximumCapacity !== STANDARD_CAPACITY[facility.type]) {
      issues.push(`${facility.id}: incorrect standard capacity`);
    }
    for (const hex of facility.location.hexes) {
      if (!/^[A-E][0-9]{4}$/.test(hex)) {
        issues.push(`${facility.id}: invalid hex identifier ${hex}`);
      }
    }
  }
  return issues;
}
