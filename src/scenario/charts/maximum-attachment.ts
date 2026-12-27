import type { SourceReference } from '../campaign.js';

export const MAXIMUM_ATTACHMENT_SOURCES = {
  chart: { sourceId: 'S6.4', pdfPage: 6, reference: 'chart 19.5 Maximum Attachment Chart' },
  ruleContext: [
    { sourceId: 'S1', pdfPage: 30, reference: 'case 19.5' },
    { sourceId: 'S6.1', pdfPage: 30, reference: 'case 19.5' },
  ],
} as const satisfies { chart: SourceReference; ruleContext: readonly SourceReference[] };

export type MaximumAttachmentSide = 'allied' | 'german' | 'italian';

export interface MaximumAttachmentRow {
  side: MaximumAttachmentSide;
  unitType: string;
  printedMaximum: string;
  source: SourceReference;
}

export interface MaximumAttachmentDefinition {
  term: string;
  definition: string;
  source: SourceReference;
}

export interface MaximumAttachmentModification {
  text: string;
  source: SourceReference;
}

export interface MaximumAttachmentSourceNote {
  text: string;
  source: SourceReference;
}

const chartSource: SourceReference = MAXIMUM_ATTACHMENT_SOURCES.chart;

export const MAXIMUM_ATTACHMENT_ROWS: readonly MaximumAttachmentRow[] = [
  { side: 'allied', unitType: 'Armor Division (GT-1-67)', printedMaximum: '2 units. 1 Infantry; no Tank.', source: chartSource },
  { side: 'allied', unitType: 'Armor Division (GT 68+ )', printedMaximum: '3 units. 1 Infantry and/or 1 Tank.', source: chartSource },
  { side: 'allied', unitType: 'Infantry Division', printedMaximum: '2 units. 1 Infantry; no Tank.', source: chartSource },
  { side: 'allied', unitType: 'Tank Brigade (GT 1-67)', printedMaximum: '2 units. 1 Infantry; no Tank.', source: chartSource },
  { side: 'allied', unitType: 'Tank Brigade (GT 68+)', printedMaximum: '1 unit. No Tank.', source: chartSource },
  { side: 'allied', unitType: 'other Brigade', printedMaximum: '1 unit.', source: chartSource },
  { side: 'allied', unitType: 'any Battalion', printedMaximum: '1 Company.', source: chartSource },
  { side: 'allied', unitType: 'Matruh Garrison (GT 1-12)', printedMaximum: '6 units no tank, 1 gun class', source: chartSource },
  { side: 'allied', unitType: 'Selby Force (GT 13 +)', printedMaximum: '5 units no tank, no recce, 3 infantry', source: chartSource },
  { side: 'german', unitType: 'Armor Division', printedMaximum: '1 Brigade and 1 unit or 4 units. No Tank.', source: chartSource },
  { side: 'german', unitType: 'Infantry Division', printedMaximum: '1 Brigade or 3 units. No Tank.', source: chartSource },
  { side: 'german', unitType: 'Infantry or Armor Regiment', printedMaximum: '1 unit.', source: chartSource },
  { side: 'german', unitType: 'Battle Group', printedMaximum: '4 units.', source: chartSource },
  { side: 'german', unitType: 'Artillery Brigade HQ', printedMaximum: '1 Artillery unit.', source: chartSource },
  { side: 'german', unitType: 'any Battalion', printedMaximum: '1 Company.', source: chartSource },
  { side: 'italian', unitType: 'Armor Division/Tank Group', printedMaximum: '2 units.', source: chartSource },
  { side: 'italian', unitType: 'Infantry Division', printedMaximum: '2 units. 1 Infantry or 1 Tank.', source: chartSource },
  { side: 'italian', unitType: 'Brigade/Regiment', printedMaximum: '1 unit.', source: chartSource },
  { side: 'italian', unitType: 'Battle Group', printedMaximum: '3 units.', source: chartSource },
  { side: 'italian', unitType: 'any Battalion', printedMaximum: 'No units.', source: chartSource },
];

export const MAXIMUM_ATTACHMENT_DEFINITIONS: readonly MaximumAttachmentDefinition[] = [
  { term: 'Unit', definition: 'Refers to a counter which is at full strength, a Battalion—or Company-Equivalent.', source: chartSource },
  { term: 'Tank', definition: 'Specifically Bn-Eq units composed of tank TOE Strength Points.', source: chartSource },
  { term: 'Infantry', definition: 'All Infantry-type units with the exception of Machinegune and Heavy Weapons units (whether or not they are motorized).', source: chartSource },
];

export const MAXIMUM_ATTACHMENT_MODIFICATIONS: readonly MaximumAttachmentModification[] = [
  { text: 'Any nation’s Division- and Brigade-equivalent units may attach two non-Shell company-Equivalent units at no cost to the maximum attachments. Note that three company-eq are equal to one Bn-eq unit and that the company-equivalents must comply with any restrictions as to the type of units which may be attached to that Division or Brigade.', source: chartSource },
];

export const MAXIMUM_ATTACHMENT_SOURCE_NOTES: readonly MaximumAttachmentSourceNote[] = [
  { text: 'All rows, definitions, and the modification note transcribed from S6.4 PDF page 6 (printed page 6), chart [19.5] Maximum Attachment Chart, left column; rule context S1 PDF 30 and S6.1 PDF 30, case 19.5. Chart [39.5] (right column) and [29.61] (bottom) on the same page are out of scope.', source: chartSource },
  { text: 'The Infantry definition is printed with the spelling \'Machinegune\'; preserved as printed.', source: chartSource },
  { text: 'The row labels \'Armor Division (GT-1-67)\', \'Armor Division (GT 68+ )\', and \'Selby Force (GT 13 +)\' preserve the printed GT punctuation and spacing.', source: chartSource },
  { text: 'The Matruh Garrison and Selby Force maximum cells print no terminal period after the unit count (\'6 units\', \'5 units\'); preserved as printed.', source: chartSource },
  { text: 'Line-break hyphenations in the definitions and modification note (\'Company-Equivalent\', \'com-ply\') joined per whitespace normalization; all other values verified against the page image.', source: chartSource },
];

export function findMaximumAttachmentRows(side?: MaximumAttachmentSide): readonly MaximumAttachmentRow[] {
  return side === undefined
    ? MAXIMUM_ATTACHMENT_ROWS
    : MAXIMUM_ATTACHMENT_ROWS.filter(row => row.side === side);
}

export function getMaximumAttachmentRow(side: MaximumAttachmentSide, unitType: string): MaximumAttachmentRow {
  const row = MAXIMUM_ATTACHMENT_ROWS.find(entry => entry.side === side && entry.unitType === unitType);
  if (!row) throw new Error(`Unknown maximum-attachment row: ${side}/${unitType}`);
  return row;
}
