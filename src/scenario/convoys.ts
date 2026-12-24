import type { SourceReference } from './campaign.js';

export type ConvoyLevel = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export interface ConvoyCapacity {
  level: ConvoyLevel;
  fixedTonnage: number;
  variableTonnagePerDie: number;
  source: SourceReference;
}

const capacitySource: SourceReference = { sourceId: 'S1', pdfPage: 179, reference: '56.5' };

export const CONVOY_CAPACITY_TABLE: Readonly<Record<ConvoyLevel, ConvoyCapacity>> = {
  A: { level: 'A', fixedTonnage: 6000, variableTonnagePerDie: 1000, source: capacitySource },
  B: { level: 'B', fixedTonnage: 7000, variableTonnagePerDie: 1500, source: capacitySource },
  C: { level: 'C', fixedTonnage: 10000, variableTonnagePerDie: 1500, source: capacitySource },
  D: { level: 'D', fixedTonnage: 11000, variableTonnagePerDie: 2000, source: capacitySource },
  E: { level: 'E', fixedTonnage: 11000, variableTonnagePerDie: 2500, source: capacitySource },
  F: { level: 'F', fixedTonnage: 15000, variableTonnagePerDie: 2000, source: capacitySource },
  G: { level: 'G', fixedTonnage: 32000, variableTonnagePerDie: 3000, source: capacitySource },
};

export const CONVOY_LEVEL_SOURCE: SourceReference = { sourceId: 'S1', pdfPage: 179, reference: '56.4' };

export const CONVOY_LEVELS_BY_MONTH: Readonly<Record<number, Readonly<Record<number, ConvoyLevel | null>>>> = {
  1940: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null, 8: null, 9: 'B', 10: 'B', 11: 'B', 12: 'B' },
  1941: { 1: 'B', 2: 'E', 3: 'F', 4: 'E', 5: 'D', 6: 'G', 7: 'C', 8: 'E', 9: 'C', 10: 'D', 11: 'E', 12: 'A' },
  1942: { 1: 'C', 2: 'B', 3: 'B', 4: 'G', 5: 'F', 6: 'A', 7: 'F', 8: 'B', 9: 'D', 10: 'A', 11: 'G', 12: 'C' },
};

export const CANONICAL_CONVOY_RULES = {
  useMandatedMonthlyLevel: true,
  historicalRerouteOptionalCase: '56.29',
  historicalRerouteEnabled: false,
  source: CONVOY_LEVEL_SOURCE,
} as const;

export function getConvoyLevel(year: number, month: number): ConvoyLevel | null {
  if (!Number.isSafeInteger(year) || !Number.isSafeInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`invalid convoy month ${year}-${month}`);
  }
  const yearEntry = CONVOY_LEVELS_BY_MONTH[year];
  if (!yearEntry) {
    throw new RangeError(`no official convoy level chart for year ${year}`);
  }
  const value = yearEntry[month];
  if (value === undefined) {
    throw new RangeError(`no official convoy level for ${year}-${month}`);
  }
  return value;
}

export function calculateConvoyCapacity(level: ConvoyLevel, dieRoll: number): number {
  if (!Number.isSafeInteger(dieRoll) || dieRoll < 1 || dieRoll > 6) {
    throw new RangeError(`convoy die roll must be from 1 to 6; received ${dieRoll}`);
  }
  const capacity = CONVOY_CAPACITY_TABLE[level];
  if (!capacity) {
    throw new TypeError(`unknown convoy level ${level}`);
  }
  const total = capacity.fixedTonnage + capacity.variableTonnagePerDie * dieRoll;
  return Math.ceil(total / 1000) * 1000;
}
