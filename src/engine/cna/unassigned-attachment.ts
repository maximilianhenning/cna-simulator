/**
 * S1 case 19.42 — attachment of a NON-ASSIGNED unit to a Parent Formation in
 * the same hex, during the owning Player's Reorganization Segment only, at a
 * cost of two Capability Points for EACH of both units, subject to the chart
 * 19.5 Maximum Attachment limits.
 *
 * Rule text (S1 PDF 29, case 19.42): "A unit not assigned to a Parent
 * Formation in the same hex may be attached to that Parent Formation subject
 * to the restrictions of Cases 19.4 and 19.5 (if applicable) at a cost of
 * two Capability Points for both units during the owning Player's
 * Reorganization Segment, only." Case 19.4 (S1 PDF 29, intro): the chart 19.5
 * limits apply to non-assigned units attached "over and above" the 19.3
 * assignment limits — assigned units occupy 19.3 TOE space instead and do not
 * count against 19.5 here. Case 19.5 (S1 PDF 30; duplicate S6.1 PDF 30): the
 * Maximum Attachment Chart limits apply to all units of the indicated
 * size/type regardless of standard organization; the chart itself is
 * transcribed read-only in `src/scenario/charts/maximum-attachment.ts`
 * (S6.4 PDF 6). Case 19.46 (S1 PDF 30): units attached to a unit attached to
 * a larger Parent Formation count as attached to the larger one, so
 * attachment is counted by walking the `attachedToUnitId` chain.
 *
 * CP: chart 6.3 Capability Point Expenditure Summary (S1 PDF 96), row
 * 'Attach-unassigned' — 2 CP, paid by BOTH the Parent Formation and the
 * attaching unit (chart 6.3 row id 'attach-unassigned-unit' in
 * `src/scenario/cp-costs.ts`, expended via `expendCpForRowEach`).
 *
 * Chart 19.5 `printedMaximum` cells are free text (e.g. '2 units. 1 Infantry;
 * no Tank.', '1 Brigade and 1 unit or 4 units. No Tank.', 'No units.').
 * `parseMaximumAttachmentLimit` parses them strictly; the interpretations
 * (max total = max over printed 'or' alternatives; a Brigade counts as one
 * attached unit; per-class caps/prohibitions unioned; '1 Company.' /
 * '1 Artillery unit.' read as a required class with total 1) are PROJECT
 * ENCODING DECISIONS recorded in the PR body, not official errata. A cell
 * with no parseable unit count fails loudly with
 * MissingCanonicalDataError('maximum-attachment-limit'). The chart's
 * Modifications note (two free non-Shell company-equivalents) needs Shell
 * classification and is OUT of scope here.
 *
 * Data dependencies: the parent's chart 19.5 row (state field
 * `maximumAttachmentRowKey`, format `${side}/${unitType}`, e.g.
 * 'german/Armor Division') and each participating unit's attachment classes
 * (state field `attachmentClasses`, from the chart 19.5 definitions Unit /
 * Tank / Infantry plus the class words printed in the cells) are optional
 * because the counter→chart-row / counter→class mappings are not yet
 * transcribed for all counters. Generation is INERT for parents whose row key
 * is unset (no seeds, no throw); once a parent HAS a row key, every evaluation
 * that needs missing data fails loudly with MissingCanonicalDataError
 * ('maximum-attachment-row' / 'maximum-attachment-class').
 */
import type { SourceReference } from '../../scenario/campaign.js';
import {
  MAXIMUM_ATTACHMENT_ROWS,
  MAXIMUM_ATTACHMENT_SOURCES,
} from '../../scenario/charts/maximum-attachment.js';
import type {
  MaximumAttachmentRow,
  MaximumAttachmentSide,
} from '../../scenario/charts/maximum-attachment.js';
import type { Side } from '../types.js';
import { StateInvariantError } from '../types.js';
import type { CNAState, CNAUnitState } from './state.js';
import { effectiveHexId, MissingCanonicalDataError } from './state.js';
import type { CpExpenditureResult } from './cp-economy.js';
import { expendCpForRowEach } from './cp-economy.js';

export const UNASSIGNED_ATTACHMENT_RULE_IDS = {
  attachUnassigned: 'cna.19.42',
} as const;

export const UNASSIGNED_ATTACHMENT_SOURCES = {
  rule: {
    sourceId: 'S1',
    pdfPage: 29,
    reference:
      "case 19.42 (a unit not assigned to a Parent Formation in the same hex may be attached to that Parent Formation subject to 19.4/19.5, at a cost of 2 CP for both units, during the owning Player's Reorganization Segment, only)",
  },
  ruleDuplicate: {
    sourceId: 'S6.1',
    pdfPage: 29,
    reference: 'duplicate printing of case 19.42',
  },
  limitsIntro: {
    sourceId: 'S1',
    pdfPage: 29,
    reference:
      'case 19.4 intro: the chart 19.5 limits apply to non-assigned units attached over and above the assignment limits',
  },
  limitsRule: {
    sourceId: 'S1',
    pdfPage: 30,
    reference:
      'case 19.5 (Maximum Attachment Chart limits apply to all units of the indicated size/type regardless of standard organization)',
  },
  limitsRuleDuplicate: {
    sourceId: 'S6.1',
    pdfPage: 30,
    reference: 'duplicate printing of case 19.5',
  },
  chainCounting: {
    sourceId: 'S1',
    pdfPage: 30,
    reference:
      'case 19.46 (units attached to a unit attached to a larger Parent Formation count as attached to the larger one)',
  },
  chart: MAXIMUM_ATTACHMENT_SOURCES.chart,
  cpChart: {
    sourceId: 'S1',
    pdfPage: 96,
    reference:
      "chart 6.3 CP Expenditure Summary, row 'Attach-unassigned' (2 CP — Parent Formation and attaching unit)",
  },
} as const satisfies Record<string, SourceReference>;

/**
 * Chart 6.3 (S1 PDF 96) row id in `src/scenario/cp-costs.ts` for the 19.42
 * cost: 2 CP for EACH of both units (Parent Formation and attaching unit).
 */
const ATTACH_UNASSIGNED_CP_ROW_ID = 'attach-unassigned-unit';

/** 19.22/19.23 analog: eliminated units neither attach nor count against 19.5. */
function isEliminated(unit: Readonly<CNAUnitState>): boolean {
  return unit.status === 'destroyed' || unit.status === 'surrendered';
}

/**
 * Attachment classes named by the chart 19.5 cells and definitions
 * (S6.4 PDF 6): Unit = full-strength counter / Battalion / Company-Equivalent;
 * Tank and Infantry per the printed definitions. 'brigade', 'company',
 * 'artillery', 'gun' come from the printed cells ('1 Brigade', '1 Company.',
 * '1 Artillery unit.', '1 gun class').
 */
export type MaximumAttachmentClass =
  | 'brigade'
  | 'company'
  | 'artillery'
  | 'gun'
  | 'tank'
  | 'infantry'
  | 'recce';

export const KNOWN_ATTACHMENT_CLASSES: readonly MaximumAttachmentClass[] = [
  'brigade',
  'company',
  'artillery',
  'gun',
  'tank',
  'infantry',
  'recce',
];

const CLASS_FOR_WORD: Readonly<Record<string, MaximumAttachmentClass>> = {
  brigade: 'brigade',
  brigades: 'brigade',
  company: 'company',
  companies: 'company',
  artillery: 'artillery',
  gun: 'gun',
  guns: 'gun',
  tank: 'tank',
  tanks: 'tank',
  infantry: 'infantry',
  recce: 'recce',
  recces: 'recce',
};

function classForWord(word: string): MaximumAttachmentClass | null {
  const normalized = word.trim().toLowerCase();
  if (normalized === 'gun class') {
    return 'gun';
  }
  return CLASS_FOR_WORD[normalized] ?? null;
}

export interface ParsedMaximumAttachmentLimit {
  /**
   * Maximum number of non-assigned units that may be attached to the parent:
   * the max over the printed 'or' alternatives (a printed Brigade counts as
   * one attached unit — project encoding decision).
   */
  maxTotalUnits: number;
  /** Per-class caps: at most this many attached units carrying that class. */
  maxByClass: Partial<Record<MaximumAttachmentClass, number>>;
  /** Classes that may not be attached at all ('no Tank', 'no recce', ...). */
  prohibitedClasses: readonly MaximumAttachmentClass[];
  /**
   * Class that the attached unit must carry ('1 Company.', '1 Artillery
   * unit.' — project encoding decision: required class with total = printed
   * count).
   */
  requiredClass: MaximumAttachmentClass | null;
  /** The printed cell, preserved verbatim. */
  printedMaximum: string;
}

/**
 * Strictly parse one chart 19.5 `printedMaximum` cell. Covers exactly the
 * formats transcribed in `MAXIMUM_ATTACHMENT_ROWS`; anything without a
 * parseable unit count fails loudly with
 * MissingCanonicalDataError('maximum-attachment-limit').
 */
export function parseMaximumAttachmentLimit(
  row: Pick<MaximumAttachmentRow, 'printedMaximum'>,
): ParsedMaximumAttachmentLimit {
  const printedMaximum = row.printedMaximum;
  let text = printedMaximum.replace(/\s+/g, ' ').trim();

  // Whole-cell 'No units.' (italian any Battalion): nothing may be attached.
  if (/^no units\.?$/i.test(text)) {
    return { maxTotalUnits: 0, maxByClass: {}, prohibitedClasses: [], requiredClass: null, printedMaximum };
  }

  // Prohibitions: 'no Tank', 'no recce', 'no gun class', ... ('no units' in a
  // compound cell carries no class restriction).
  const prohibited = new Set<MaximumAttachmentClass>();
  text = text.replace(/no\s+([a-z]+(?:\s+class)?)\b/gi, (_match, word: string) => {
    const cls = classForWord(word);
    if (cls !== null) {
      prohibited.add(cls);
    }
    return ' ';
  });

  // Required class: '1 Company.' / '1 Artillery unit.' (the printed count is
  // also the total — project encoding decision).
  let requiredClass: MaximumAttachmentClass | null = null;
  let maxTotalUnits = 0;
  const companyMatch = /\b(\d+)\s+compan(?:y|ies)\b/i.exec(text);
  const artilleryMatch = /\b(\d+)\s+artillery\s+units?\b/i.exec(text);
  if (companyMatch) {
    requiredClass = 'company';
    maxTotalUnits = Math.max(maxTotalUnits, Number(companyMatch[1]));
    text = text.replace(companyMatch[0], ' ');
  } else if (artilleryMatch) {
    requiredClass = 'artillery';
    maxTotalUnits = Math.max(maxTotalUnits, Number(artilleryMatch[1]));
    text = text.replace(artilleryMatch[0], ' ');
  }

  // Per-class caps: '1 Infantry', '1 Tank', '3 infantry', '1 gun class', ...
  const caps: Partial<Record<MaximumAttachmentClass, number>> = {};
  text = text.replace(
    /\b(\d+)\s+(infantry|tanks?|recces?|guns?(?:\s+class)?)\b/gi,
    (match, count: string, word: string) => {
      const cls = classForWord(word);
      if (cls === null) {
        return match;
      }
      caps[cls] = Math.max(caps[cls] ?? 0, Number(count));
      return ' ';
    },
  );

  // Totals: max over the printed 'or' alternatives; a printed Brigade counts
  // as one attached unit (project encoding decision).
  for (const alternative of text.split(/\s+or\s+/i)) {
    let total = 0;
    for (const match of alternative.matchAll(/\b(\d+)\s+units?\b/gi)) {
      total += Number(match[1]);
    }
    for (const match of alternative.matchAll(/\b(\d+)\s+brigades?\b/gi)) {
      total += Number(match[1]);
    }
    maxTotalUnits = Math.max(maxTotalUnits, total);
  }

  if (maxTotalUnits === 0 && requiredClass === null) {
    throw new MissingCanonicalDataError(
      'maximum-attachment-limit',
      UNASSIGNED_ATTACHMENT_RULE_IDS.attachUnassigned,
      `chart 19.5 cell '${printedMaximum}' has no parseable unit count; the parser covers only the transcribed row formats; ` +
        `sources: ${UNASSIGNED_ATTACHMENT_SOURCES.chart.sourceId} PDF ${UNASSIGNED_ATTACHMENT_SOURCES.chart.pdfPage}`,
    );
  }

  return {
    maxTotalUnits,
    maxByClass: caps,
    prohibitedClasses: [...prohibited].sort(),
    requiredClass,
    printedMaximum,
  };
}

/**
 * Resolve the parent's chart 19.5 row from `maximumAttachmentRowKey`
 * (`${side}/${unitType}`). Loud when the key is unset (counter→row mapping
 * not transcribed) or unknown.
 */
export function resolveMaximumAttachmentRow(parent: Readonly<CNAUnitState>): MaximumAttachmentRow {
  const key = parent.maximumAttachmentRowKey;
  const chartSource = UNASSIGNED_ATTACHMENT_SOURCES.chart;
  if (key === undefined || key === null) {
    throw new MissingCanonicalDataError(
      'maximum-attachment-row',
      UNASSIGNED_ATTACHMENT_RULE_IDS.attachUnassigned,
      `parent unit ${parent.id} has no chart 19.5 row transcribed (maximumAttachmentRowKey unset); ` +
        `sources: ${chartSource.sourceId} PDF ${chartSource.pdfPage}`,
    );
  }
  const separator = key.indexOf('/');
  const sideText = separator === -1 ? key : key.slice(0, separator);
  const unitType = separator === -1 ? '' : key.slice(separator + 1);
  if (sideText !== 'allied' && sideText !== 'german' && sideText !== 'italian') {
    throw new MissingCanonicalDataError(
      'maximum-attachment-row',
      UNASSIGNED_ATTACHMENT_RULE_IDS.attachUnassigned,
      `parent unit ${parent.id} has maximumAttachmentRowKey '${key}' with unknown chart side '${sideText}' ` +
        `(expected 'allied/...', 'german/...', or 'italian/...'); sources: ${chartSource.sourceId} PDF ${chartSource.pdfPage}`,
    );
  }
  const side: MaximumAttachmentSide = sideText;
  const row = MAXIMUM_ATTACHMENT_ROWS.find(entry => entry.side === side && entry.unitType === unitType);
  if (!row) {
    throw new MissingCanonicalDataError(
      'maximum-attachment-row',
      UNASSIGNED_ATTACHMENT_RULE_IDS.attachUnassigned,
      `parent unit ${parent.id} references unknown chart 19.5 row key '${key}'; ` +
        `sources: ${chartSource.sourceId} PDF ${chartSource.pdfPage}`,
    );
  }
  return row;
}

/**
 * Resolve a unit's attachment classes (state field `attachmentClasses`).
 * Loud when unset or carrying an unknown class word, but only called when the
 * parent's 19.5 row actually constrains classes.
 */
function resolveAttachmentClasses(unit: Readonly<CNAUnitState>): readonly MaximumAttachmentClass[] {
  const classes = unit.attachmentClasses;
  const chartSource = UNASSIGNED_ATTACHMENT_SOURCES.chart;
  if (classes === undefined || classes === null) {
    throw new MissingCanonicalDataError(
      'maximum-attachment-class',
      UNASSIGNED_ATTACHMENT_RULE_IDS.attachUnassigned,
      `unit ${unit.id} has no attachment classes transcribed (attachmentClasses unset) but the chart 19.5 row constrains unit classes; ` +
        `sources: ${chartSource.sourceId} PDF ${chartSource.pdfPage} (chart definitions)`,
    );
  }
  return classes.map(entry => {
    const cls = classForWord(entry);
    if (cls === null) {
      throw new MissingCanonicalDataError(
        'maximum-attachment-class',
        UNASSIGNED_ATTACHMENT_RULE_IDS.attachUnassigned,
        `unit ${unit.id} has unknown attachment class '${entry}'; known classes: ${KNOWN_ATTACHMENT_CLASSES.join(', ')}; ` +
          `sources: ${chartSource.sourceId} PDF ${chartSource.pdfPage}`,
      );
    }
    return cls;
  });
}

/**
 * 19.46: does the `attachedToUnitId` chain from `unitId` reach `targetId`?
 * A cycle fails loudly with StateInvariantError (same guard as
 * `effectiveHexId`).
 */
function attachmentChainReaches(state: Readonly<CNAState>, unitId: string, targetId: string): boolean {
  const visited = new Set<string>();
  let current: string | null = unitId;
  while (current !== null) {
    if (current === targetId) {
      return true;
    }
    if (visited.has(current)) {
      throw new StateInvariantError(`attachment cycle detected at unit ${current} (19.46 chain walk)`);
    }
    visited.add(current);
    const unit: CNAUnitState | undefined = state.units[current];
    if (!unit) {
      throw new StateInvariantError(`attachment chain references unknown unit ${current}`);
    }
    current = unit.attachedToUnitId;
  }
  return false;
}

/**
 * 19.4/19.5/19.46: the non-assigned, non-eliminated units whose attachment
 * chain reaches the parent — these count against the parent's chart 19.5
 * maximum. Assigned units occupy 19.3 TOE space instead and do not count here
 * (19.4 "over and above" the assignment limits); units attached to an
 * attached unit count via the chain (19.46).
 */
export function attachedUnassignedUnitIds(state: Readonly<CNAState>, parentUnitId: string): string[] {
  const ids: string[] = [];
  for (const unit of Object.values(state.units)) {
    if (unit.id === parentUnitId || isEliminated(unit) || unit.assignedToUnitId !== null) {
      continue;
    }
    if (attachmentChainReaches(state, unit.id, parentUnitId)) {
      ids.push(unit.id);
    }
  }
  return ids;
}

export type UnassignedAttachmentIneligibility =
  | 'unit-unknown'
  | 'parent-unknown'
  | 'same-unit' // a unit can never attach to itself
  | 'unit-eliminated'
  | 'parent-eliminated'
  | 'not-unassigned' // 19.42: the unit must not already be assigned to a Parent Formation
  | 'already-attached' // 19.41/19.42: only a unit not already attached may attach
  | 'side-mismatch'
  | 'not-same-hex' // 19.42: both units must be in the same hex
  | 'at-capacity' // 19.5: parent already at its printed maximum
  | 'prohibited-class' // 19.5: candidate carries a prohibited class ('no Tank', 'no recce', ...)
  | 'missing-required-class' // 19.5: candidate lacks the required class ('1 Company.', '1 Artillery unit.')
  | 'class-cap-exceeded'; // 19.5: a per-class cap ('1 Infantry', '1 gun class', '3 infantry') would be exceeded

export interface UnassignedAttachmentEvaluation {
  unitId: string;
  parentUnitId: string;
  /** Chart 19.5 row key `${side}/${unitType}` of the parent. */
  rowKey: string;
  /** The parent row's printed maximum cell, verbatim. */
  printedMaximum: string;
  /** Parsed chart 19.5 limit of the parent row. */
  maximum: ParsedMaximumAttachmentLimit;
  /** Non-assigned, non-eliminated units currently attached (via the 19.46 chain) to the parent. */
  attachedCount: number;
  attachedIds: readonly string[];
}

export type UnassignedAttachmentCheck =
  | (UnassignedAttachmentEvaluation & { eligible: true })
  | { eligible: false; reason: UnassignedAttachmentIneligibility };

/**
 * Evaluate one (unit, parent) pair against 19.42/19.4/19.5/19.46. Pure (no
 * state mutation). Non-data preconditions are checked BEFORE any chart data
 * lookup so irrelevant pairs never trigger loud data failures; once the pair
 * passes them, missing chart data throws MissingCanonicalDataError.
 */
export function evaluateUnassignedAttachment(
  state: Readonly<CNAState>,
  unitId: string,
  parentUnitId: string,
): UnassignedAttachmentCheck {
  const unit = state.units[unitId];
  const parent = state.units[parentUnitId];
  if (!unit) {
    return { eligible: false, reason: 'unit-unknown' };
  }
  if (!parent) {
    return { eligible: false, reason: 'parent-unknown' };
  }
  if (unitId === parentUnitId) {
    return { eligible: false, reason: 'same-unit' };
  }
  if (isEliminated(unit)) {
    return { eligible: false, reason: 'unit-eliminated' };
  }
  if (isEliminated(parent)) {
    return { eligible: false, reason: 'parent-eliminated' };
  }
  if (unit.assignedToUnitId !== null) {
    return { eligible: false, reason: 'not-unassigned' };
  }
  if (unit.attachedToUnitId !== null) {
    return { eligible: false, reason: 'already-attached' };
  }
  if (unit.side !== parent.side) {
    return { eligible: false, reason: 'side-mismatch' };
  }
  const unitHex = effectiveHexId(state, unitId);
  const parentHex = effectiveHexId(state, parentUnitId);
  if (unitHex === null || parentHex === null || unitHex !== parentHex) {
    return { eligible: false, reason: 'not-same-hex' };
  }
  const row = resolveMaximumAttachmentRow(parent);
  const rowKey = parent.maximumAttachmentRowKey as string;
  const maximum = parseMaximumAttachmentLimit(row);
  const attachedIds = attachedUnassignedUnitIds(state, parentUnitId);
  const attachedCount = attachedIds.length;
  if (attachedCount + 1 > maximum.maxTotalUnits) {
    return { eligible: false, reason: 'at-capacity' };
  }
  const classConstrained =
    maximum.prohibitedClasses.length > 0 ||
    Object.keys(maximum.maxByClass).length > 0 ||
    maximum.requiredClass !== null;
  if (classConstrained) {
    const candidateClasses = resolveAttachmentClasses(unit);
    for (const cls of candidateClasses) {
      if (maximum.prohibitedClasses.includes(cls)) {
        return { eligible: false, reason: 'prohibited-class' };
      }
    }
    if (maximum.requiredClass !== null && !candidateClasses.includes(maximum.requiredClass)) {
      return { eligible: false, reason: 'missing-required-class' };
    }
    const capClasses = Object.keys(maximum.maxByClass) as MaximumAttachmentClass[];
    if (capClasses.length > 0) {
      // Per-class caps count the already-attached units carrying the class
      // (19.46 chain); those units need their classes transcribed too.
      const attachedClassCounts = new Map<MaximumAttachmentClass, number>();
      for (const attachedId of attachedIds) {
        const attachedUnit = state.units[attachedId] as CNAUnitState;
        for (const cls of resolveAttachmentClasses(attachedUnit)) {
          attachedClassCounts.set(cls, (attachedClassCounts.get(cls) ?? 0) + 1);
        }
      }
      for (const cls of candidateClasses) {
        const cap = maximum.maxByClass[cls];
        if (cap !== undefined && (attachedClassCounts.get(cls) ?? 0) + 1 > cap) {
          return { eligible: false, reason: 'class-cap-exceeded' };
        }
      }
    }
  }
  return {
    eligible: true,
    unitId,
    parentUnitId,
    rowKey,
    printedMaximum: row.printedMaximum,
    maximum,
    attachedCount,
    attachedIds,
  };
}

/**
 * Generation for the Reorganization Segment (19.42): every eligible
 * (non-assigned, non-attached, same-side, same-hex, under the 19.5 limit)
 * unit/parent pair. Parents whose chart row key is not transcribed
 * (`maximumAttachmentRowKey` unset) are SKIPPED silently — generation stays
 * inert until the data track populates the mapping; parents that HAVE a row
 * key make every needed datum mandatory (loud failures).
 */
export function attachableUnassignedPairs(
  state: Readonly<CNAState>,
  actor: Side,
): readonly UnassignedAttachmentEvaluation[] {
  const pairs: UnassignedAttachmentEvaluation[] = [];
  for (const parent of Object.values(state.units)) {
    if (parent.maximumAttachmentRowKey === undefined || parent.maximumAttachmentRowKey === null) {
      continue;
    }
    if (parent.side !== actor || isEliminated(parent)) {
      continue;
    }
    for (const unit of Object.values(state.units)) {
      if (unit.assignedToUnitId !== null || unit.attachedToUnitId !== null) {
        continue;
      }
      if (unit.side !== actor || isEliminated(unit)) {
        continue;
      }
      const check = evaluateUnassignedAttachment(state, unit.id, parent.id);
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
export function validateUnassignedAttachment(
  state: Readonly<CNAState>,
  unitId: string,
  parentUnitId: string,
): UnassignedAttachmentEvaluation {
  const check = evaluateUnassignedAttachment(state, unitId, parentUnitId);
  if (!check.eligible) {
    throw new StateInvariantError(
      `attach-unassigned preconditions (S1 19.42/19.4/19.5, PDF 29-30) not met: ${check.reason} ` +
        `for unit '${unitId}' -> parent '${parentUnitId}'`,
    );
  }
  return check;
}

/**
 * Apply 19.42: expend 2 CP for EACH of both units (chart 6.3 row
 * 'attach-unassigned-unit', S1 PDF 96) and set the attaching unit's
 * `attachedToUnitId` to the parent with `hexId: null` (19.41 counter removed
 * from the map; `effectiveHexId` still resolves it through the parent).
 * 19.5 limits are enforced by validateUnassignedAttachment. Returns the new
 * units record, the evaluation, and the CP expenditure (for event data).
 */
export function applyUnassignedAttachment(
  state: Readonly<CNAState>,
  unitId: string,
  parentUnitId: string,
): {
  units: Record<string, CNAUnitState>;
  evaluation: UnassignedAttachmentEvaluation;
  expenditure: { units: Record<string, CNAUnitState>; results: readonly CpExpenditureResult[] };
} {
  const evaluation = validateUnassignedAttachment(state, unitId, parentUnitId);
  const expenditure = expendCpForRowEach(state.units, [unitId, parentUnitId], ATTACH_UNASSIGNED_CP_ROW_ID);
  const units = { ...expenditure.units };
  units[unitId] = { ...(units[unitId] as CNAUnitState), attachedToUnitId: parentUnitId, hexId: null };
  return { units, evaluation, expenditure };
}
