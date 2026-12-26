import type { SourceReference } from './campaign.js';

/**
 * Factual section 19 (Organization and Reorganization) rule data transcribed
 * from S1 PDF 28-30 on 2026-12-26 (three-column scan layout; all columns read
 * visually at 300 DPI). Cases 19.4-19.44 were cross-checked against the S6.1
 * Land Rules duplicate printing PDF 29, which agrees exactly; no ambiguity was
 * found, so no new SI entry was required. Bonus transcription on PDF 28:
 * section 17.33-17.37 (Training) and section 18.0-18.26 (Reserve Status).
 *
 * Scope note: the Formation Organization Chart (19.3) and Maximum Attachment
 * Chart (19.5) live in Charts and Tables (PDF 173-175) and are NOT yet
 * transcribed, so assignment-limit checks (19.21) and unassigned-attachment
 * limit checks (19.42) remain blocked. Replacement-point inventories
 * (19.68 absorb) require section 20.4, also not yet transcribed.
 */

export const ORGANIZATION_RULE_SOURCES = {
  training: { sourceId: 'S1', pdfPage: 28, reference: '17.33-17.37' },
  reserve: { sourceId: 'S1', pdfPage: 28, reference: '18.0-18.26' },
  organization: { sourceId: 'S1', pdfPage: 29, reference: '19.0-19.3' },
  attachmentDetachment: { sourceId: 'S1', pdfPage: 29, reference: '19.4-19.44' },
  rebuilding: { sourceId: 'S1', pdfPage: 30, reference: '19.45-19.68' },
  battleGroups: { sourceId: 'S1', pdfPage: 30, reference: '19.7-19.9' },
  duplicatePrinting: { sourceId: 'S6.1', pdfPage: 29, reference: '19.4-19.44 cross-check' },
} as const satisfies Record<string, SourceReference>;

export const ORGANIZATION_VERIFICATION = {
  date: '2026-12-26',
  method: 'visual read at 300 DPI of all three columns of S1 PDF 28-30; programmatic gutter detection; 19.4-19.44 cross-checked against S6.1 PDF 29 duplicate printing',
  result: 'S1 and S6.1 agree on every encoded value; no ambiguity found',
} as const;

/** S1 19.1.1-19.1.4: assigned vs attached parent formations. */
export const ASSIGNMENT_MODEL_RULE = {
  ruleId: 'cna.19.1',
  assignedDefinition: 'unit is part of the Parent Formation organization (OA Chart); need not share a hex',
  attachedDefinition: 'functionally combined with the Parent Formation; same hex; attached counter removed from the map (19.41)',
  maxAssignedParents: 1,
  maxAttachedParents: 1,
  assignedAndAttachedSimultaneously: true,
  unitCanBeParentAndChild: true,
  source: ORGANIZATION_RULE_SOURCES.organization,
} as const;

/** S1 19.41: attach an assigned-but-not-attached unit. */
export const ATTACH_ASSIGNED_RULE = {
  ruleId: 'cna.19.41',
  cpCostRowId: 'attach-assigned-unit',
  cpEachPayer: 1,
  payers: ['subsidiary unit', 'Parent Formation'],
  timing: 'at any time both units are in the same hex',
  requiresSameHex: true,
  counterRemovedFromMap: true,
  stackingNote: 'attaching has no effect on the Parent Formation Stacking Point value (unless Shell, 9.26)',
  source: ORGANIZATION_RULE_SOURCES.attachmentDetachment,
} as const;

/** S1 19.42: attach a non-assigned unit. BLOCKED on the 19.5 Maximum Attachment Chart. */
export const ATTACH_UNASSIGNED_RULE = {
  ruleId: 'cna.19.42',
  cpCostRowId: 'attach-unassigned-unit',
  cpEachPayer: 2,
  timing: "owning Player's Reorganization Segment only",
  requiresSameHex: true,
  blockedOn: 'Maximum Attachment Chart (19.5, Charts and Tables PDF 173-175) not yet transcribed; limit checks cannot be evaluated',
  source: ORGANIZATION_RULE_SOURCES.attachmentDetachment,
} as const;

/** S1 19.43: detach an assigned-and-attached unit. */
export const DETACH_ASSIGNED_RULE = {
  ruleId: 'cna.19.43',
  cpCostRowId: 'detach-unit',
  cpEachPayer: 1,
  timing: 'at any time',
  source: ORGANIZATION_RULE_SOURCES.attachmentDetachment,
} as const;

/** S1 19.44: detach an attached-but-not-assigned unit. */
export const DETACH_UNASSIGNED_RULE = {
  ruleId: 'cna.19.44',
  cpCostRowId: 'detach-unit',
  cpEachPayer: 1,
  timing: "owning Player's Reorganization Segment or Movement Segment only",
  movementSegmentNote: 'if detached during a Movement Segment, movement of either unit must cease unless moved on as a stack',
  source: ORGANIZATION_RULE_SOURCES.attachmentDetachment,
} as const;

/** S1 19.68: absorbing replacement TOE strength. BLOCKED on section 20.4 replacement inventories. */
export const ABSORB_REPLACEMENTS_RULE = {
  ruleId: 'cna.19.68',
  cpCostRowId: 'absorb-replacement-toe',
  toeStrengthPointsPerCp: 2,
  cpEachPayer: 1,
  payers: ['absorbing unit', 'parent if such is the situation'],
  timing: 'Organization Phase only',
  blockedOn: 'section 20.4 Replacement Point inventories not yet transcribed',
  source: ORGANIZATION_RULE_SOURCES.rebuilding,
} as const;

/** S1 17.33-17.34: Training (relevant to the 6.24.1 idle-RP exception). */
export const TRAINING_RULE = {
  ruleId: 'cna.17.33',
  requiresZeroCpExpenditure: true,
  interruptionOnAnyCpExpenditure: true,
  operationStagesPerMoralePoint: 6,
  neverExceedsDesignatedBasicMorale: true,
  printedCrossReferenceNote: '6.24.1 prints "see 18.3" for the training exception in both S1 and S6.1; the training rules themselves are 17.33-17.37',
  source: ORGANIZATION_RULE_SOURCES.training,
} as const;

/** S1 18.26: reserve placement/release costs no CP (chart row 'place-in-reserve' = 0). */
export const RESERVE_CP_RULE = {
  ruleId: 'cna.18.26',
  cpCost: 0,
  source: ORGANIZATION_RULE_SOURCES.reserve,
} as const;
