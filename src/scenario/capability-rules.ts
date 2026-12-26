import type { SourceReference } from './campaign.js';

/**
 * Factual section 6 (Capability Point System) and section 7.1 rule data
 * transcribed from S1 PDF 12-13 on 2026-12-26. Every page of this scan uses a
 * three-column layout (gutters measured programmatically at ~0.35/~0.65 of the
 * page width; stored page rotations differ per page: PDF 12 = 180°, 13 = 0°,
 * 14 = 180°). All columns were read visually at 300 DPI. Every encoded value
 * was cross-checked against the duplicate printing S6.1 (Land Game Rules)
 * PDF 12-13, which agrees exactly; no ambiguity was found, so no new SI entry
 * was required. Existing cohesion.ts constants are referenced, not duplicated.
 */

export const CAPABILITY_RULE_SOURCES = {
  cpaSystem: { sourceId: 'S1', pdfPage: 12, reference: '6.0-6.17' },
  cohesion: { sourceId: 'S1', pdfPage: 13, reference: '6.2, 6.21-6.29' },
  initiative: { sourceId: 'S1', pdfPage: 13, reference: '7.0-7.13' },
  duplicatePrinting: { sourceId: 'S6.1', pdfPage: 13, reference: '6.21-6.29 cross-check' },
} as const satisfies Record<string, SourceReference>;

export const CAPABILITY_VERIFICATION = {
  date: '2026-12-26',
  method: 'visual read at 300 DPI of all three columns of S1 PDF 12-13; programmatic gutter detection (three-column layout); cross-checked against S6.1 PDF 12-13 duplicate printing',
  result: 'S1 and S6.1 agree on every encoded value; no ambiguity found',
} as const;

/** S1 6.16 (PDF 12): unused CPs do not carry over between Operations Stages. */
export const CP_CARRYOVER_RULE = {
  ruleId: 'cna.6.16',
  unusedCpCarryOver: false,
  cohesionLevelPersists: true,
  transferableBetweenUnits: false,
  transferException: 'motorization (6.17)',
  source: CAPABILITY_RULE_SOURCES.cpaSystem,
} as const;

/** S1 6.17 (PDF 12-13): motorization. */
export const MOTORIZATION_RULE = {
  ruleId: 'cna.6.17',
  infantryMaxBasicCpa: 10,
  assumesTruckCpa: true,
  antiAir: {
    minimumListedCpa: 10,
    truckPointsPerToeStrengthPoint: 1,
    truckTypes: ['Medium', 'Heavy'],
    note: 'Anti-air units with listed CPAs of 10+ may be motorized by assigning one Medium or one Heavy Truck Point per TOE Strength Point of Artillery. Full motorization mechanics additionally require Section 8.9/53 (not yet transcribed).',
  },
  source: CAPABILITY_RULE_SOURCES.cpaSystem,
} as const;

/**
 * S1 6.24.1 (PDF 13): idle-stage reorganization. The printed cross-reference
 * "see 18.3" is preserved verbatim; it appears identically in S1 and S6.1 and
 * has no mechanical impact on the encoded values (the exception itself is
 * "a unit undergoing Training or conducting Training").
 */
export const IDLE_REORGANIZATION_RULE = {
  ruleId: 'cna.6.24.1',
  reorganizationPoints: 5,
  maximumCohesionLevel: 0,
  trainingException: true,
  printedTrainingReference: '18.3 (as printed in S1 PDF 13 and S6.1 PDF 13)',
  evaluatedAt: 'end of the Operations Stage',
  source: CAPABILITY_RULE_SOURCES.cohesion,
} as const;

/** S1 6.24.2 (PDF 13): close-assault victory reorganization. */
export const CLOSE_ASSAULT_VICTORY_REORGANIZATION_RULE = {
  ruleId: 'cna.6.24.2',
  reorganizationPoints: 3,
  condition: 'defending unit vacates its hex completely as a direct result of the Close Assault (not Reaction or Retreat Before Assault)',
  source: CAPABILITY_RULE_SOURCES.cohesion,
} as const;

/** S1 6.21 (PDF 13): disorganization from exceeding CPA and from close-assault losses. */
export const DISORGANIZATION_RULE = {
  ruleId: 'cna.6.21',
  disorganizationPointsPerCpOverCpa: 1,
  closeAssaultLossFractionThreshold: '30% or greater in any one Close Assault',
  closeAssaultLossDisorganizationPoints: 3,
  creditedImmediately: true,
  source: CAPABILITY_RULE_SOURCES.cohesion,
} as const;

/** S1 6.28-6.29 (PDF 13): nested formation cohesion and individual tracking. */
export const NESTED_COHESION_RULE = {
  ruleId: 'cna.6.28',
  largestUnitPrevails: 'as per Case 6.27, applied recursively within parent formations',
  individualTracking: 'cna.6.29: each unit\'s Cohesion Level is kept track of individually notwithstanding 6.27/6.28',
  source: CAPABILITY_RULE_SOURCES.cohesion,
} as const;

/** S1 7.12 (PDF 13): initiative is determined per Game-Turn and held for all three Operations Stages. */
export const INITIATIVE_TIMING_RULE = {
  ruleId: 'cna.7.12',
  determinedPer: 'Game-Turn',
  heldForAllThreeOperationStages: true,
  firstOrLastChosenPerOperationStage: true,
  source: CAPABILITY_RULE_SOURCES.initiative,
} as const;

/**
 * Official S1 examples, encoded as golden test data. These are factual
 * example values with page references, not rule text.
 */
export const CAPABILITY_OFFICIAL_EXAMPLES = {
  '6.14': {
    caseId: 'cna.6.14',
    source: CAPABILITY_RULE_SOURCES.cpaSystem,
    unit: '1st Royal Northumberland Fusiliers (non-motorized Machinegun battalion)',
    gameTurn: 1,
    cpa: 8,
    retreatBeforeAssaultHexes: 3,
    retreatBeforeAssaultCp: 6,
    cpRemainingAfter: 2,
    note: 'Retreat CP costs themselves are Section 13 mechanics (not yet implemented); the example fixes the CP arithmetic.',
  },
  '6.17': {
    caseId: 'cna.6.17',
    source: CAPABILITY_RULE_SOURCES.cpaSystem,
    unit: '1st RNF',
    basicCpa: 8,
    truck: 'Medium Trucks',
    motorizedCpa: 20,
  },
  '6.22': {
    caseId: 'cna.6.22',
    source: CAPABILITY_RULE_SOURCES.cohesion,
    unit: '1st RNF',
    cpa: 8,
    initialCohesionLevel: -2,
    movementSegmentCp: 5,
    closeAssaultCp: 5,
    disorganizationPointsEarned: 2,
    resultingCohesionLevel: -4,
    appliedBefore: 'Close Assault resolution',
  },
  '6.23': {
    caseId: 'cna.6.23',
    source: CAPABILITY_RULE_SOURCES.cohesion,
    initialCohesionLevel: -3,
    reorganizationPoints: 5,
    resultingCohesionLevel: 2,
  },
  '6.24.1': {
    caseId: 'cna.6.24.1',
    source: CAPABILITY_RULE_SOURCES.cohesion,
    initialCohesionLevel: -1,
    expendedCpDuringStage: 0,
    resultingCohesionLevel: 0,
    notResultingCohesionLevel: 4,
  },
  '6.27': {
    caseId: 'cna.6.27',
    source: CAPABILITY_RULE_SOURCES.cohesion,
    brigadeCohesionLevels: [-4, -1, 3],
    sum: -2,
    contributingCounters: 3,
    resultingCohesionLevel: -1,
    rounding: 'nearest whole number',
  },
} as const;
