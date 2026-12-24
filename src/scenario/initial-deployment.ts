import { deepFreeze } from '../engine/json.js';
import type { Side } from '../engine/types.js';
import type { SourceReference } from './campaign.js';
import type { SetupLocation } from './initial-support.js';

export interface DeploymentUnit {
  label: string;
  modifiers: readonly string[];
  canonicalRef: string | null;
  additionalSources: readonly SourceReference[];
  parentUnitLabel: string | null;
}

export interface DeploymentGroup {
  id: string;
  side: Side;
  location: SetupLocation;
  printedLocation: string;
  locationRadius: number | null;
  units: readonly DeploymentUnit[];
  trucks: { light: number; medium: number; heavy: number };
  source: SourceReference;
  issueId?: string;
  resolution?: string;
  printedEntries?: readonly string[];
}

const AXIS_SOURCE: SourceReference = { sourceId: 'S1', pdfPage: 78, reference: '60.31' };
const CW_SOURCE: SourceReference = { sourceId: 'S1', pdfPage: 78, reference: '60.41' };
const ADDENDA_4_44B: SourceReference = { sourceId: 'S4', pdfPage: 1, reference: '4.44b' };
const UNASSIGNED_OA: SourceReference = { sourceId: 'S1', pdfPage: 158, reference: 'Unassigned Libyan battalions OA' };

function location(source: SourceReference, label: string, hexes: readonly string[] = [], mapSections: readonly string[] = [], offMap = false): SetupLocation {
  return { label, hexes, mapSections, offMap, source };
}

function unit(
  label: string,
  modifiers: readonly string[] = [],
  canonicalRef: string | null = null,
  additionalSources: readonly SourceReference[] = [],
  parentUnitLabel: string | null = null,
): DeploymentUnit {
  return { label, modifiers, canonicalRef, additionalSources, parentUnitLabel };
}

function group(
  id: string,
  side: Side,
  source: SourceReference,
  locationValue: SetupLocation,
  printedLocation: string,
  units: readonly DeploymentUnit[],
  light = 0,
  medium = 0,
  heavy = 0,
  locationRadius: number | null = null,
): DeploymentGroup {
  return {
    id,
    side,
    location: locationValue,
    printedLocation,
    locationRadius,
    units,
    trucks: { light, medium, heavy },
    source,
  };
}

export const INITIAL_DEPLOYMENT_GROUPS: readonly DeploymentGroup[] = deepFreeze([
  group('axis:c4218', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'C4218', ['C4218']), 'C4218', [
    unit('1 CCNN Div', ['I', 'Att: I(M) [T; Ar/LTC]']),
  ], 10, 25, 10),
  group('axis:c4120', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'C4120', ['C4120']), 'C4120', [
    unit('63 Cirene Div', ['I', 'Att: LXIII (L) [T; Ar/LTC]'], '63-cirene:division'),
  ], 0, 45, 5),
  group('axis:c4020', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'C4020', ['C4020']), 'C4020', [
    unit('1 Libyan Div', ['I']),
  ], 10, 15, 0),
  group('axis:c3920', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'C3920', ['C3920']), 'C3920', [
    unit('2 Libyan Div', ['I', 'Att: IX(L) [T; Tvl/LTC]']),
  ], 15, 15, 0),
  group('axis:c3919', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'C3919', ['C3919']), 'C3919', [
    unit('Aresca Regt', ['T', 'LTC', 'Det: all except XXI']),
  ], 0, 5, 5),
  group('axis:c3918', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'C3918', ['C3918']), 'C3918', [
    unit('62 Marmarcia Div', ['I', 'Att: LXII(L) [T; Ar/LTC]'], '62-marmarica:division'),
  ], 0, 40, 5),
  group('axis:c3617', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'C3617', ['C3617']), 'C3617', [
    unit('Maletti Div', ['I', 'Att: II(M) [T, Tvl/LTC]']),
  ], 5, 30, 5),
  group('axis:c4707', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'C4707', ['C4707']), 'C4707', [
    unit('64 Catanzaro Div', ['I']),
  ], 0, 30, 5),
  group('axis:c4507', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'C4507', ['C4507']), 'C4507', [
    unit('4 CCNN Div', ['I']),
  ], 10, 25, 10),
  group('axis:bardia', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Bardia', ['C4321']), 'Bardia (C4321)', [
    unit('Trivoli Regt', ['T', 'LTC', 'Det: II(M) and IX(L)']),
    unit('Bardia Garrison'),
  ], 0, 20, 0),
  group('axis:tobruk', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Tobruk', ['C4807']), 'Tobruk (C4807)', [
    unit('HQ: Libyan Tank Command'),
    unit('Tobruk Garrison'),
  ], 0, 5, 0),
  group('axis:benghazi', 'axis', AXIS_SOURCE, {
    ...location(AXIS_SOURCE, 'Benghazi', ['A4827']),
    resolution: 'user-directed project ruling SI-001; printed location is B4827; not official errata',
  }, 'Benghazi (B4827)', [
    unit('Benghazi Garrison'),
  ]),
  group('axis:barce', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Barce', ['B5504']), 'Barce (B5504)', [
    unit('Libyan Parachute Regt', ['I']),
  ], 0, 5, 0),
  group('axis:derna', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Derna', ['B5925']), 'Derna (B5925)', [
    unit('Derna Garrison'),
  ]),
  group('axis:mechili', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Mechili', ['B4921']), 'Mechili (B4921)', [
    unit('Mechili Garrison'),
  ]),
  group('axis:giarabub', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Giarabub', ['C1014']), 'Giaribub (C1014)', [
    unit('Giaribub Garrison'),
  ]),
  group('axis:bir-scheferzen', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Bir Scheferzen', ['C3419']), 'Bir Scheferzen (C3419)', [
    unit('Scheferzen Garrison'),
  ]),
  group('axis:fort-maddalena', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Fort Maddalena', ['C3019']), 'Fort Maddelena (C3019)', [
    unit('Fort Maddelena Garrison'),
  ]),
  group('axis:el-grein', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'el Grein', ['C1715']), 'el Grein (C1715)', [
    unit('el Grein Garrison'),
  ]),
  group('axis:benina', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Benina', ['A4829']), 'Benina (A4829)', [
    unit('Benina Garrison'),
  ]),
  group('axis:soluch', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Soluch', ['A4130']), 'Soluch (A4130)', [
    unit('Soluch Garrison'),
    unit('X Cp', ['Ar']),
  ]),
  {
    ...group('axis:anywhere-libya', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Anywhere in Libya'), 'Anywhere in Libya', [
      unit('1/1AR', ['Ar']),
      unit('2/1AR', ['Ar']),
      unit('3/1AR', ['Ar']),
      unit('4/1AR', ['Ar'], null, [], 'XXVI Cp'),
      unit('XXI Cp', ['Ar']),
      unit('XXVI Cp', ['Ar']),
    ]),
    issueId: 'SI-006',
    resolution: 'user-directed project ruling 2026-12-24: XXVI Cp is parent of one 4/1AR counter and XXI Cp is counted once; not official errata',
    printedEntries: ['1/1AR', '2/1AR', '3/1AR', '4/1AR', 'XXI Cp', 'XXVI Cp 4/1AR', 'XXI Cp (Ar)'],
  },
  group('axis:within-3-c0716', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Within 3 Hexes of C0716', ['C0716']), 'Within 3 Hexes of C0716', [
    unit('Saharan Det', ['I']),
  ], 5, 0, 0, 3),
  group('axis:maps-a-b', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Anywhere on Map A or B', [], ['A', 'B']), 'Anywhere on Map A or B', [
    unit('XVIII Lib', ['I', '*'], 'italian-unassigned:xviii-libyan-bn', [UNASSIGNED_OA]),
    unit('XXXII Lib', ['I', '*'], 'italian-unassigned:xxxii-libyan-bn', [UNASSIGNED_OA]),
    unit('147', ['Ar']),
    unit('131', ['Ar']),
    unit('2/24', ['Ar']),
    unit('5/1', ['Ar']),
    unit('6 GaF', ['Ar']),
    unit('16 GaF', ['Ar']),
    unit('22 GaF', ['Ar']),
    unit('42 GaF', ['Ar']),
    unit('350 GaF', ['Ar']),
  ]),
  group('axis:tripoli', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Tripoli', [], [], true), 'Tripoli', [
    unit('2 CCNN Div', ['I']),
    unit('3 CCNN Div', ['I']),
    unit('XXII Cp', ['Ar']),
    unit('XXIII Cp', ['Ar']),
  ]),
  group('axis:tripolitania', 'axis', AXIS_SOURCE, location(AXIS_SOURCE, 'Tripolitania', [], [], true), 'Tripolitania', [
    unit('4/10 Army', ['I']),
  ]),

  group('cw:c4131', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'C4131', ['C4131']), 'C4131', [
    unit('2nd Scots Guards', ['I']),
    unit('31st Field Arty Regt', ['4 In']),
  ], 0, 10, 0),
  group('cw:c3926', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'C3926', ['C3926']), 'C3926', [
    unit('1st Coy French Motor Marines', [], null, [ADDENDA_4_44B]),
  ], 0, 2, 0),
  group('cw:c3922', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'C3922', ['C3922']), 'C3922', [
    unit('3rd Coldstream Gds', ['I']),
    unit('1st Kings Royal Rifle Corps', ['I', '7Spt/7']),
    unit('4th RHA', ['7Spt/7']),
    unit('7th Medium Arty Regt'),
  ], 0, 15, 5),
  group('cw:c3721', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'C3721', ['C3721']), 'C3721', [
    unit('1st Royal Northumberland Fusiliers', ['I']),
    unit('3rd RHA', ['AT', '7Spt/7']),
  ], 5, 5, 0),
  group('cw:c3520', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'C3520', ['C3520']), 'C3520', [
    unit('1st RTR', ['7/7']),
  ], 0, 5, 0),
  group('cw:c3320', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'C3320', ['C3320']), 'C3320', [
    unit('2nd Rifle Bde', ['I', '7Spt/7']),
  ], 0, 10, 0),
  group('cw:c3020', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'C3020', ['C3020']), 'C3020', [
    unit('11th Hus', ['R', '7Spt/7']),
  ], 0, 3, 0),
  group('cw:d3714', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'Matruh Garrison', ['D3714']), 'D3714', [
    unit('Matruh Garrison', ['I', 'Att: 1 Essex 23/70; 1st Durham Lt Inf 23/70; 1st South Staffordshires']),
    unit('1st Buffs', ['Assigned to Matruh Garrison'], 'commonwealth:1st-buffs', [ADDENDA_4_44B]),
    unit('1st Hampshires', ['Assigned to Matruh Garrison'], 'commonwealth:1st-hampshires', [ADDENDA_4_44B]),
  ], 5, 15, 5),
  group('cw:d3612', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'D3612', ['D3612']), 'D3612', [
    unit('7th Armored Division', ['Det: all 7 Arm Div. units listed above']),
  ], 5, 5, 5),
  group('cw:d3615', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'D3615', ['D3615']), 'D3615', [
    unit('4th Indian Division', ['Det: 31st Field Arty and 7th In Bde']),
  ], 5, 20, 2),
  group('cw:e1829', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'E1829', ['E1829']), 'E1829', [
    unit('16th Inf Bde', ['70']),
  ], 0, 20, 0),
  group('cw:alexandria', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'Alexandria', ['E3613', 'E3714']), 'Alexandria (E3613 &/or 3714)', [
    unit('HQ: 2nd New Zealand Division'),
    unit('4th NZ Bde', ['2 NZ']),
    unit('27th NZ MG Bn', ['2 NZ']),
    unit('2nd NZ Cavalry', ['2 NZ']),
    unit('4th NZ Field Arty Regt', ['2 NZ']),
  ], 10, 15, 5),
  group('cw:cairo-helwan', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'Cairo and/or Helwan', ['E1430']), 'Cairo and/or Helwan (E1430)', [
    unit('6th Australian Division', ['In Training', 'Less: 19 Aus Bdg; 2/1AFld Arty; 2/2AFld Arty']),
  ]),
  group('cw:cairo', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'Cairo'), 'Cairo', [
    unit('8th Field Arty Regt'),
    unit('1st Welch', ['I']),
    unit('1st Cheshire MG Bn'),
    unit("2nd King's Own Ryl Regt", ['I']),
  ]),
  group('cw:maps-d-e', 'commonwealth', CW_SOURCE, location(CW_SOURCE, 'Anywhere on Map D or E', [], ['D', 'E']), 'Anywhere on Map D or E', [
    unit('8th Medium Arty Regt'),
    unit('65th Anti-tank Regt'),
    unit('149th Anti-Tank Regt'),
    unit('9th Heavy AA'),
    unit('15th Light AA'),
    unit('57th Light AA'),
  ]),
]);

export const AXIS_AUTOBLINDA_CHOICE = deepFreeze({
  points: 2,
  weapon: 'Autoblinda 40',
  idCode: 'ww',
  choices: ['attach-one-point-to-each-of-two-different-units', 'deploy-in-tobruk-as-regular-replacement-points'],
  attachmentIgnoresCompositionRestrictions: true,
  replacementsTrainedAndFueled: true,
  source: AXIS_SOURCE,
});

export const CW_BROKEN_DOWN_VEHICLES = deepFreeze({
  location: 'Alexandria',
  vehicles: [
    { type: 'A9 Cruiser', toePoints: 2 },
    { type: 'A10 Cruiser', toePoints: 1 },
  ],
  source: CW_SOURCE,
});

export function getDeploymentGroup(id: string): DeploymentGroup {
  const group = INITIAL_DEPLOYMENT_GROUPS.find(candidate => candidate.id === id);
  if (!group) {
    throw new TypeError(`unknown deployment group ${id}`);
  }
  return group;
}

export function getDeploymentUnitId(groupId: string, label: string): string {
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!groupId || !slug) {
    throw new TypeError('deployment unit ID requires a group ID and label');
  }
  return `${groupId}:${slug}`;
}

export function findInitialDeploymentDataIssues(): string[] {
  const issues: string[] = [];
  const groupIds = new Set<string>();
  for (const group of INITIAL_DEPLOYMENT_GROUPS) {
    if (groupIds.has(group.id)) {
      issues.push(`duplicate deployment group ID ${group.id}`);
    }
    groupIds.add(group.id);
    const unitIds = new Set<string>();
    for (const unit of group.units) {
      const id = getDeploymentUnitId(group.id, unit.label);
      if (unitIds.has(id)) {
        issues.push(`duplicate deployment unit ID ${id}`);
      }
      unitIds.add(id);
      if (unit.parentUnitLabel !== null && !group.units.some(candidate => candidate.label === unit.parentUnitLabel)) {
        issues.push(`${id}: parent unit ${unit.parentUnitLabel} is missing`);
      }
    }
    for (const [kind, value] of Object.entries(group.trucks)) {
      if (!Number.isSafeInteger(value) || value < 0) {
        issues.push(`${group.id}: invalid ${kind} truck value`);
      }
    }
    if (group.issueId && group.resolution === undefined) {
      issues.push(`${group.issueId}: ${group.id} requires interpretation of ${group.units.map(unit => unit.label).join('; ')}`);
    }
  }
  return issues;
}
