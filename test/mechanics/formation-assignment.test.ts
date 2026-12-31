import assert from 'node:assert/strict';
import test from 'node:test';

import {
  assignedSymbolCounts,
  FORMATION_ASSIGNMENT_PROJECT_RULINGS,
  formationCapacityForSymbol,
} from '../../src/engine/cna/formation-assignment.js';
import type { CNAState, CNAUnitState } from '../../src/engine/cna/state.js';
import { MissingCanonicalDataError } from '../../src/engine/cna/state.js';
import { getGermanFormationRow } from '../../src/scenario/charts/formation-organization-german.js';

function unit(overrides: Partial<CNAUnitState>): CNAUnitState {
  return {
    id: 'synthetic-unit',
    side: 'axis',
    label: 'Synthetic unit (synthetic fixture)',
    hexId: 'C0101',
    assignedToUnitId: null,
    attachedToUnitId: null,
    capability: { cpa: 8, expendedCp: 0, cohesionLevel: 0 },
    stackingPoints: 2,
    motorized: false,
    engineer: false,
    conductingTraining: false,
    rawDefensiveCaPoints: 10,
    combatUnit: true,
    haltedByZocThisSegment: false,
    status: 'active',
    ...overrides,
  };
}

test('19.3 capacity reads the transcribed chart and fails loudly for an unquantified tick', () => {
  assert.equal(FORMATION_ASSIGNMENT_PROJECT_RULINGS.parenthesizedQuantityLiteralSum, 'SI-017');
  assert.equal(
    formationCapacityForSymbol(getGermanFormationRow('19.33-row-08'), 'II-crossed-rectangle'),
    5,
  );
  assert.equal(
    formationCapacityForSymbol(getGermanFormationRow('19.33-row-06'), 'II-armor-rectangle'),
    2,
  );
  assert.throws(
    () => formationCapacityForSymbol(getGermanFormationRow('19.33-row-01'), 'II-crossed-rectangle'),
    MissingCanonicalDataError,
  );
});

test('19.23/19.28 assigned counts include unattached units and exclude eliminated units', () => {
  const units = [
    unit({ id: 'attached', assignedToUnitId: 'parent', attachedToUnitId: 'parent', formationSymbolId: 'II-crossed-rectangle', hexId: null }),
    unit({ id: 'unattached', assignedToUnitId: 'parent', formationSymbolId: 'II-crossed-rectangle', hexId: 'C0102' }),
    unit({ id: 'armor', assignedToUnitId: 'parent', formationSymbolId: 'II-armor-rectangle', hexId: 'C0103' }),
    unit({ id: 'destroyed', assignedToUnitId: 'parent', formationSymbolId: 'II-crossed-rectangle', status: 'destroyed' }),
    unit({ id: 'surrendered', assignedToUnitId: 'parent', formationSymbolId: 'II-crossed-rectangle', status: 'surrendered' }),
    unit({ id: 'other-parent', assignedToUnitId: 'other', formationSymbolId: 'II-crossed-rectangle' }),
  ];
  const state = { units: Object.fromEntries(units.map(entry => [entry.id, entry])) } as CNAState;

  assert.deepEqual(
    assignedSymbolCounts(state, 'parent'),
    new Map([
      ['II-crossed-rectangle', 2],
      ['II-armor-rectangle', 1],
    ]),
  );
});
