/**
 * S1 case 19.21 — assignment of an independent unit to a Parent Formation
 * during the Reorganization Segment, bounded by the chart 19.3 Formation
 * Organization Chart limits (19.3) and the exclusivity rule 19.28.
 *
 * Rule text (S1 PDF 29, case 19.21): a Parent Formation with fewer units
 * than its 19.3 maximum may be assigned additional independent units up to
 * that limit, and "[i]n order to be assigned to a Parent Formation, an
 * independent unit must be currently attached to it." Case 19.28 (S1 PDF 29,
 * same page): only independent units may be assigned to a Parent Formation,
 * and an assigned unit occupies its allotted space in the parent's TOE
 * regardless of where it is ("Even if not attached, an assigned unit
 * occupies its allotted space"). Case 19.23 (S1 PDF 29): eliminated assigned
 * units do not count against the 19.3 limits.
 *
 * Capacity semantics: chart 19.3 lists, per formation row, the maximum
 * number of assigned units of each type. The engine computes capacity as the
 * sum of `quantity.value` over the composition entries of the parent's chart
 * row whose symbolId matches the candidate unit's symbol. The rule text
 * defines no notation for parenthesized quantities (e.g. '(2)'); SI-017
 * records the user-directed literal-sum ruling. The `parenthesized` flag is
 * preserved for audit but does not transform the printed quantity value. A composition entry printed with no quantity digit at all
 * (tick mark, chart 19.33 row 19.33-row-01 composition symbol 3) fails loudly
 * with MissingCanonicalDataError('formation-chart-quantity').
 *
 * CP: chart 6.3 Capability Point Expenditure Summary (S1 PDF 96) prints rows
 * for Detach (1), Attach-assigned (1), Attach-unassigned (2), Absorb (2) and
 * TOE RSP (1) — there is NO assignment row, and case 19.21 names no CP cost.
 * Assignment therefore expends 0 CP; this is a chart-absence observation
 * (S1 PDF 96), not an invented value.
 *
 * Data dependencies: the parent's chart row (state field `formationChartRowId`)
 * and each unit's composition symbol (state field `formationSymbolId`) are
 * optional because the counter→chart-row / counter→symbol mappings are not yet
 * transcribed for all counters. Generation is INERT for parents whose row is
 * unset (no seeds, no throw); once a parent HAS a row, every evaluation that
 * needs missing data fails loudly with MissingCanonicalDataError.
 */
import type { SourceReference } from '../../scenario/campaign.js';
import {
  getGermanFormationRow,
  getGermanFormationRows,
} from '../../scenario/charts/formation-organization-german.js';
import type { GermanFormationRow } from '../../scenario/charts/formation-organization-german.js';
import type { Side } from '../types.js';
import { StateInvariantError } from '../types.js';
import type { CNAState, CNAUnitState } from './state.js';
import { MissingCanonicalDataError } from './state.js';

export const FORMATION_ASSIGNMENT_RULE_IDS = {
  assignUnit: 'cna.19.21',
} as const;

export const FORMATION_ASSIGNMENT_PROJECT_RULINGS = {
  parenthesizedQuantityLiteralSum: 'SI-017',
} as const;

export const FORMATION_ASSIGNMENT_SOURCES = {
  rule: {
    sourceId: 'S1',
    pdfPage: 29,
    reference:
      'case 19.21 (assignment of independent units to a Parent Formation up to the 19.3 limit; must be currently attached), case 19.28 (only independent units; assigned units occupy TOE space even if not attached), case 19.3 (Formation Organization Chart limits), case 19.23 (eliminated assigned units do not count against 19.3 limits)',
  },
  ruleDuplicate: {
    sourceId: 'S6.1',
    pdfPage: 29,
    reference: 'duplicate printing of cases 19.21/19.28/19.3/19.23 (see chart 19.33 ruleContextDuplicate)',
  },
  cpAbsence: {
    sourceId: 'S1',
    pdfPage: 96,
    reference:
      'chart 6.3 CP Expenditure Summary prints no assignment row; case 19.21 names no CP cost, so assignment expends 0 CP (absence recorded, not invented)',
  },
  chart: {
    sourceId: 'S6.6',
    pdfPage: 32,
    reference: 'chart 19.33 German Formation Organization Chart (duplicate printing S1 PDF 175)',
  },
} as const satisfies Record<string, SourceReference>;

/** 19.22/19.23: eliminated units neither receive assignments nor count against 19.3 limits. */
function isEliminated(unit: Readonly<CNAUnitState>): boolean {
  return unit.status === 'destroyed' || unit.status === 'surrendered';
}

/**
 * Resolve the parent formation's chart 19.3 row. Loud when the parent has a
 * row id that is unset (mapping not transcribed) or unknown (this module
 * currently resolves only the German 19.33 main-table rows; Italian 19.32 and
 * Commonwealth 19.31 engine integration remains a follow-up).
 */
function resolveFormationRow(parent: Readonly<CNAUnitState>): GermanFormationRow {
  const rowId = parent.formationChartRowId;
  if (rowId === undefined || rowId === null) {
    throw new MissingCanonicalDataError(
      'formation-chart-row',
      FORMATION_ASSIGNMENT_RULE_IDS.assignUnit,
      `parent unit ${parent.id} has no chart 19.3 formation row transcribed (formationChartRowId unset); ` +
        `sources: ${FORMATION_ASSIGNMENT_SOURCES.chart.sourceId} PDF ${FORMATION_ASSIGNMENT_SOURCES.chart.pdfPage}`,
    );
  }
  if (!getGermanFormationRows().some(row => row.rowId === rowId)) {
    throw new MissingCanonicalDataError(
      'formation-chart-row',
      FORMATION_ASSIGNMENT_RULE_IDS.assignUnit,
      `parent unit ${parent.id} references chart row '${rowId}' which this module does not resolve (currently only chart 19.33 German rows; Italian 19.32 / Commonwealth 19.31 integration pending); ` +
        `sources: ${FORMATION_ASSIGNMENT_SOURCES.chart.sourceId} PDF ${FORMATION_ASSIGNMENT_SOURCES.chart.pdfPage}`,
    );
  }
  return getGermanFormationRow(rowId);
}

/** Resolve a unit's chart 19.3 composition symbol; loud when unset (mapping not transcribed). */
function resolveFormationSymbol(unit: Readonly<CNAUnitState>): string {
  const symbolId = unit.formationSymbolId;
  if (symbolId === undefined || symbolId === null) {
    throw new MissingCanonicalDataError(
      'formation-symbol',
      FORMATION_ASSIGNMENT_RULE_IDS.assignUnit,
      `unit ${unit.id} has no chart 19.3 composition symbol transcribed (formationSymbolId unset); ` +
        `sources: ${FORMATION_ASSIGNMENT_SOURCES.chart.sourceId} PDF ${FORMATION_ASSIGNMENT_SOURCES.chart.pdfPage}`,
    );
  }
  return symbolId;
}

/**
 * 19.3 capacity for one symbol in a chart row: the sum of `quantity.value`
 * over composition entries with that symbolId. A matching entry printed with
 * no quantity digit (null quantity, tick mark) makes the capacity
 * incomputable and fails loudly. The `parenthesized` flag is recorded on the
 * chart data but not transformed (SI-017 literal-sum ruling).
 */
export function formationCapacityForSymbol(row: GermanFormationRow, symbolId: string): number {
  let capacity = 0;
  for (const entry of row.composition) {
    if (entry.symbolId !== symbolId) {
      continue;
    }
    if (entry.quantity === null) {
      throw new MissingCanonicalDataError(
        'formation-chart-quantity',
        FORMATION_ASSIGNMENT_RULE_IDS.assignUnit,
        `chart 19.33 row ${row.rowId} prints composition symbol '${symbolId}' with no quantity digit (tick mark, printedQuantity '${entry.printedQuantity}'); 19.3 capacity cannot be computed; ` +
          `sources: ${FORMATION_ASSIGNMENT_SOURCES.chart.sourceId} PDF ${FORMATION_ASSIGNMENT_SOURCES.chart.pdfPage}`,
      );
    }
    capacity += entry.quantity.value;
  }
  return capacity;
}

/**
 * 19.23/19.28: count currently-assigned, non-eliminated units per composition
 * symbol for a parent. Assigned units occupy their TOE space regardless of
 * attachment (19.28), so attachment is not consulted here. Each counted unit
 * needs its symbol transcribed — loud MissingCanonicalDataError otherwise.
 */
export function assignedSymbolCounts(
  state: Readonly<CNAState>,
  parentUnitId: string,
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const unit of Object.values(state.units)) {
    if (unit.assignedToUnitId !== parentUnitId || isEliminated(unit)) {
      continue;
    }
    const symbolId = resolveFormationSymbol(unit);
    counts.set(symbolId, (counts.get(symbolId) ?? 0) + 1);
  }
  return counts;
}

export type AssignmentIneligibility =
  | 'unit-unknown'
  | 'parent-unknown'
  | 'unit-eliminated'
  | 'parent-eliminated'
  | 'not-independent' // 19.28: only independent units may be assigned
  | 'not-attached-to-parent' // 19.21: must be currently attached to the parent
  | 'side-mismatch'
  | 'at-capacity'; // 19.3/19.21: parent already at its chart limit for the symbol

export interface FormationAssignmentEvaluation {
  unitId: string;
  parentUnitId: string;
  symbolId: string;
  /** 19.3 maximum assigned units of the unit's symbol for this parent row. */
  capacity: number;
  /** Non-eliminated assigned units of this symbol already under the parent (19.23/19.28). */
  assignedCount: number;
}

export type FormationAssignmentCheck =
  | (FormationAssignmentEvaluation & { eligible: true })
  | { eligible: false; reason: AssignmentIneligibility };

/**
 * Evaluate one (unit, parent) pair against 19.21/19.28/19.3/19.23. Pure
 * (no state mutation). Non-data preconditions are checked BEFORE any chart
 * data lookup so irrelevant pairs never trigger loud data failures; once the
 * pair passes them, missing chart data throws MissingCanonicalDataError.
 */
export function evaluateFormationAssignment(
  state: Readonly<CNAState>,
  unitId: string,
  parentUnitId: string,
): FormationAssignmentCheck {
  const unit = state.units[unitId];
  const parent = state.units[parentUnitId];
  if (!unit) {
    return { eligible: false, reason: 'unit-unknown' };
  }
  if (!parent) {
    return { eligible: false, reason: 'parent-unknown' };
  }
  if (isEliminated(unit)) {
    return { eligible: false, reason: 'unit-eliminated' };
  }
  if (isEliminated(parent)) {
    return { eligible: false, reason: 'parent-eliminated' };
  }
  if (unit.assignedToUnitId !== null) {
    return { eligible: false, reason: 'not-independent' };
  }
  if (unit.attachedToUnitId !== parentUnitId) {
    return { eligible: false, reason: 'not-attached-to-parent' };
  }
  if (unit.side !== parent.side) {
    return { eligible: false, reason: 'side-mismatch' };
  }
  const row = resolveFormationRow(parent);
  const symbolId = resolveFormationSymbol(unit);
  const capacity = formationCapacityForSymbol(row, symbolId);
  const assignedCount = assignedSymbolCounts(state, parentUnitId).get(symbolId) ?? 0;
  if (assignedCount >= capacity) {
    return { eligible: false, reason: 'at-capacity' };
  }
  return { eligible: true, unitId, parentUnitId, symbolId, capacity, assignedCount };
}

/**
 * Generation for the Reorganization Segment (19.21): every eligible
 * (independent, currently-attached, same-side, under-capacity) unit/parent
 * pair. Parents whose chart row is not transcribed (formationChartRowId
 * unset) are SKIPPED silently — generation stays inert until the data track
 * populates the mapping, which keeps pre-chart states working; parents that
 * HAVE a row make every needed datum mandatory (loud failures).
 */
export function assignableFormationPairs(
  state: Readonly<CNAState>,
  actor: Side,
): readonly FormationAssignmentEvaluation[] {
  const pairs: FormationAssignmentEvaluation[] = [];
  for (const parent of Object.values(state.units)) {
    if (parent.formationChartRowId === undefined || parent.formationChartRowId === null) {
      continue;
    }
    if (parent.side !== actor || isEliminated(parent)) {
      continue;
    }
    for (const unit of Object.values(state.units)) {
      if (unit.attachedToUnitId !== parent.id || unit.assignedToUnitId !== null) {
        continue;
      }
      if (unit.side !== actor || isEliminated(unit)) {
        continue;
      }
      const check = evaluateFormationAssignment(state, unit.id, parent.id);
      if (check.eligible) {
        pairs.push(check);
      }
    }
  }
  return pairs;
}

/**
 * Strict validator for the apply path: returns the evaluation when eligible,
 * throws StateInvariantError with the ineligibility reason otherwise. Chart
 * data errors propagate as MissingCanonicalDataError (loud, not swallowed).
 */
export function validateFormationAssignment(
  state: Readonly<CNAState>,
  unitId: string,
  parentUnitId: string,
): FormationAssignmentEvaluation {
  const check = evaluateFormationAssignment(state, unitId, parentUnitId);
  if (!check.eligible) {
    throw new StateInvariantError(
      `assign-unit preconditions (S1 19.21/19.28/19.3, PDF 29) not met: ${check.reason} ` +
        `for unit '${unitId}' -> parent '${parentUnitId}'`,
    );
  }
  return check;
}

/**
 * Apply 19.21: set the independent unit's `assignedToUnitId` to the parent.
 * Attachment and hex are untouched (19.1.3: a unit may hold assignment and
 * attachment simultaneously; the counter stays with the attached parent).
 * Expends 0 CP (chart 6.3 has no assignment row, S1 PDF 96). Returns the new
 * units record plus the evaluation (for event data).
 */
export function applyFormationAssignment(
  state: Readonly<CNAState>,
  unitId: string,
  parentUnitId: string,
): { units: Record<string, CNAUnitState>; evaluation: FormationAssignmentEvaluation } {
  const evaluation = validateFormationAssignment(state, unitId, parentUnitId);
  const units = { ...state.units };
  units[unitId] = { ...(units[unitId] as CNAUnitState), assignedToUnitId: parentUnitId };
  return { units, evaluation };
}
