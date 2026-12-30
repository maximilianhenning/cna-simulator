import type { SourceReference } from '../campaign.js';

export const COMMONWEALTH_TANK_GUN_SOURCES = {
  chart: { sourceId: 'S1', pdfPage: 179, reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, upper page region, Tank Weapon Systems and Artillery rows' },
  duplicateChart: { sourceId: 'S6.5', pdfPage: 27, reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, Tank Weapon Systems and Artillery rows (duplicate printing)' },
  secondDuplicateChart: { sourceId: 'S6.6', pdfPage: 36, reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, Tank Weapon Systems and Artillery rows (duplicate printing; 150-DPI render pixel-identical to S1 PDF 179, md5 dff70794996537a65a0cdaec2778114e)' },
  lowerRegion: { sourceId: 'S1', pdfPage: 179, reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, lower bounded page region, Anti-tank (4 rows) and Anti-air (2 rows) sections' },
  chartKeyAndNotes: { sourceId: 'S6.5', pdfPage: 27, reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, chart key and footnote-marker (*, †, ‡) definitions printed in the notes block below the chart — printed only on S6.5 PDF 27; S1 PDF 179 and S6.6 PDF 36 print nothing below the chart (108-DPI grayscale full-page renders of S1/179 and S6.6/36 pixel-identical, md5 3e51b01441a0b5bbc47e8bd4ec9170ac)' },
} as const satisfies Record<string, SourceReference>;

export interface PrintedNumericValue {
  value: number;
  parenthesized: boolean;
}

export type CharacteristicRating = PrintedNumericValue | null;

export type CommonwealthTankGunSection = 'Tank Weapon Systems' | 'Artillery' | 'Anti-tank' | 'Anti-air';

export interface CommonwealthTankGunCharacteristics {
  /** Type exactly as printed, preserving footnote markers ('Grant M3*', 'Scorpion†', 'SP 25-pounder Gun‡'). */
  type: string;
  section: CommonwealthTankGunSection;
  cpa: number;
  /** CPA exactly as printed. */
  printedCpa: string;
  antiAir: CharacteristicRating;
  barrage: CharacteristicRating;
  antiArmor: CharacteristicRating;
  vulnerability: CharacteristicRating;
  armorProtection: CharacteristicRating;
  closeAssaultOffensive: CharacteristicRating;
  closeAssaultDefensive: CharacteristicRating;
  /** Close Assault cell exactly as printed, offensive/defensive joined with '/' ('3/3', '0/(2)'). */
  printedCloseAssault: string;
  fuelRate: number;
  /** BAR cell exactly as printed, including the R/L suffix where printed ('1R', '1L', '2R', '0', '–'); the column header prints 'BAR*'. */
  printedBar: string;
  source: SourceReference;
  corroboratingSource: SourceReference;
}

export interface CommonwealthTankGunSourceNote {
  text: string;
  source: SourceReference;
}

const NA: CharacteristicRating = null;

const rating = (value: number, parenthesized = false): CharacteristicRating => ({ value, parenthesized });

const ca = (offensive: number, defensive: number, defensiveParenthesized = false) => ({
  closeAssaultOffensive: rating(offensive) as PrintedNumericValue,
  closeAssaultDefensive: rating(defensive, defensiveParenthesized) as PrintedNumericValue,
  printedCloseAssault: defensiveParenthesized ? `${offensive}/(${defensive})` : `${offensive}/${defensive}`,
});

interface RowInput {
  type: string;
  section: CommonwealthTankGunSection;
  printedCpa: string;
  cpa: number;
  antiAir?: CharacteristicRating;
  barrage?: CharacteristicRating;
  antiArmor?: CharacteristicRating;
  vulnerability?: CharacteristicRating;
  armorProtection?: CharacteristicRating;
  closeAssaultOffensive?: CharacteristicRating;
  closeAssaultDefensive?: CharacteristicRating;
  printedCloseAssault?: string;
  fuelRate: number;
  printedBar?: string;
}

function row(input: RowInput): CommonwealthTankGunCharacteristics {
  const { type } = input;
  return {
    type,
    section: input.section,
    cpa: input.cpa,
    printedCpa: input.printedCpa,
    antiAir: input.antiAir ?? NA,
    barrage: input.barrage ?? NA,
    antiArmor: input.antiArmor ?? NA,
    vulnerability: input.vulnerability ?? NA,
    armorProtection: input.armorProtection ?? NA,
    closeAssaultOffensive: input.closeAssaultOffensive ?? NA,
    closeAssaultDefensive: input.closeAssaultDefensive ?? NA,
    printedCloseAssault: input.printedCloseAssault ?? '–/–',
    fuelRate: input.fuelRate,
    printedBar: input.printedBar ?? '–',
    source: {
      sourceId: 'S1',
      pdfPage: 179,
      reference: `chart 4.47 Commonwealth Tank and Gun Characteristics Chart, S1 PDF 179, row "${type}"`,
    },
    corroboratingSource: {
      sourceId: 'S6.5',
      pdfPage: 27,
      reference: `chart 4.47 Commonwealth Tank and Gun Characteristics Chart, S6.5 PDF 27, row "${type}" (duplicate printing)`,
    },
  };
}

export const COMMONWEALTH_TANK_GUN_CHARACTERISTICS: readonly CommonwealthTankGunCharacteristics[] = [
  // Tank Weapon Systems (14 rows)
  row({ type: 'A9 Cruiser', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(1), antiArmor: rating(3), fuelRate: 2, printedBar: '1R', ...ca(3, 3) }),
  row({ type: 'A10 Cruiser', section: 'Tank Weapon Systems', printedCpa: '15', cpa: 15, antiAir: rating(1), antiArmor: rating(3), armorProtection: rating(2), fuelRate: 2, printedBar: '1R', ...ca(3, 3) }),
  row({ type: 'A13 Cruiser', section: 'Tank Weapon Systems', printedCpa: '30', cpa: 30, antiAir: rating(0), antiArmor: rating(3), armorProtection: rating(2), fuelRate: 2, printedBar: '1R', ...ca(2, 3) }),
  row({ type: 'Churchill II', section: 'Tank Weapon Systems', printedCpa: '15', cpa: 15, antiAir: rating(1), antiArmor: rating(6), armorProtection: rating(7), fuelRate: 7, printedBar: '0', ...ca(5, 6) }),
  row({ type: 'Crusader Mk.I', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(1), antiArmor: rating(3), armorProtection: rating(3), fuelRate: 3, printedBar: '1R', ...ca(3, 4) }),
  row({ type: 'Crusader Mk.II', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(1), antiArmor: rating(3), armorProtection: rating(4), fuelRate: 3, printedBar: '1R', ...ca(4, 4) }),
  row({ type: 'Crusader Mk.III', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(1), antiArmor: rating(6), armorProtection: rating(4), fuelRate: 3, printedBar: '1R', ...ca(4, 5) }),
  row({ type: 'Grant M3*', section: 'Tank Weapon Systems', printedCpa: '20', cpa: 20, antiAir: rating(1), antiArmor: rating(7), armorProtection: rating(4), fuelRate: 7, printedBar: '0', ...ca(6, 5) }),
  row({ type: 'Mark VI Light', section: 'Tank Weapon Systems', printedCpa: '35', cpa: 35, antiAir: rating(1), antiArmor: rating(0), armorProtection: rating(1), fuelRate: 1, printedBar: '0', ...ca(2, 2) }),
  row({ type: 'Matilda Mk.II', section: 'Tank Weapon Systems', printedCpa: '15', cpa: 15, antiAir: rating(0), antiArmor: rating(3), armorProtection: rating(6), fuelRate: 3, printedBar: '1R', ...ca(3, 4) }),
  row({ type: 'Sherman*', section: 'Tank Weapon Systems', printedCpa: '20', cpa: 20, antiAir: rating(1), antiArmor: rating(6), armorProtection: rating(6), fuelRate: 6, printedBar: '0', ...ca(5, 5) }),
  row({ type: 'Stuart M3*', section: 'Tank Weapon Systems', printedCpa: '35', cpa: 35, antiAir: rating(1), antiArmor: rating(4), armorProtection: rating(3), fuelRate: 4, printedBar: '0', ...ca(4, 4) }),
  row({ type: 'Valentine Mk.II', section: 'Tank Weapon Systems', printedCpa: '15', cpa: 15, antiAir: rating(0), antiArmor: rating(3), armorProtection: rating(5), fuelRate: 3, printedBar: '0', ...ca(3, 4) }),
  row({ type: 'Scorpion†', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(0), antiArmor: rating(0), armorProtection: rating(7), fuelRate: 3, printedBar: '1L', ...ca(0, 2, true) }),
  // Artillery (12 rows)
  row({ type: '18-pounder Gun', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(7), antiArmor: rating(2, true), vulnerability: rating(4), fuelRate: 1, ...ca(0, 1) }),
  row({ type: '18/25-pounder Gun', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(8), antiArmor: rating(2), vulnerability: rating(5), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '25-pounder Gun', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(8), antiArmor: rating(5), vulnerability: rating(6), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '4.5″ Gun', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(11), antiArmor: rating(1), vulnerability: rating(9), fuelRate: 1, ...ca(1, 0) }),
  row({ type: '5.5″ Gun/Howitzer', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(15), antiArmor: rating(1), vulnerability: rating(7), fuelRate: 1, ...ca(1, 0) }),
  row({ type: '60-pounder Gun', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(12), antiArmor: rating(1), vulnerability: rating(7), fuelRate: 1, ...ca(1, 0) }),
  row({ type: 'SP 25-pounder Gun‡', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(8), antiArmor: rating(4), vulnerability: rating(3), armorProtection: rating(5), fuelRate: 3, printedBar: '2R', ...ca(2, 1) }),
  row({ type: '3.7″ Howitzer', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(7), antiArmor: rating(0), vulnerability: rating(3), fuelRate: 1, ...ca(0, 0) }),
  row({ type: '4.5″ Howitzer', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(9), antiArmor: rating(0), vulnerability: rating(3), fuelRate: 1, ...ca(1, 0) }),
  row({ type: '6″ Howitzer', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(15), antiArmor: rating(1), vulnerability: rating(5), fuelRate: 1, ...ca(1, 0) }),
  row({ type: '155mm Howitzer', section: 'Artillery', printedCpa: '15', cpa: 15, barrage: rating(15), antiArmor: rating(1), vulnerability: rating(6), fuelRate: 1, ...ca(1, 0) }),
  row({ type: '105mm SP Howitzer‡', section: 'Artillery', printedCpa: '20', cpa: 20, antiAir: rating(1), barrage: rating(9), antiArmor: rating(2), vulnerability: rating(4), armorProtection: rating(4), fuelRate: 3, printedBar: '0', ...ca(2, 3) }),
  // Anti-tank (4 rows)
  row({ type: '2-pounder', section: 'Anti-tank', printedCpa: '15', cpa: 15, antiArmor: rating(4), vulnerability: rating(2), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '6-pounder', section: 'Anti-tank', printedCpa: '15', cpa: 15, antiArmor: rating(7), vulnerability: rating(2), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '17-pounder', section: 'Anti-tank', printedCpa: '15', cpa: 15, antiArmor: rating(13), vulnerability: rating(2), fuelRate: 1, ...ca(1, 1) }),
  row({ type: 'SP 6-pounder‡', section: 'Anti-tank', printedCpa: '20', cpa: 20, antiArmor: rating(7), vulnerability: rating(2), armorProtection: rating(1), fuelRate: 1, printedBar: '1L', ...ca(2, 2) }),
  // Anti-air (2 rows)
  row({
    type: 'Light AA (Bofors 40mm)', section: 'Anti-air', printedCpa: '15', cpa: 15,
    antiAir: rating(1), antiArmor: rating(1, true), vulnerability: rating(2),
    closeAssaultOffensive: rating(1, true), closeAssaultDefensive: rating(1, true), printedCloseAssault: '(1)/(1)',
    fuelRate: 1,
  }),
  row({
    type: 'Heavy AA (3.7″)', section: 'Anti-air', printedCpa: '15', cpa: 15,
    antiAir: rating(4), antiArmor: rating(7, true), vulnerability: rating(2),
    closeAssaultOffensive: rating(1, true), closeAssaultDefensive: rating(1, true), printedCloseAssault: '(1)/(1)',
    fuelRate: 1,
  }),
];

export interface CommonwealthTankGunChartKeyEntry {
  /** Column header or symbol exactly as printed in the chart key (e.g. 'CPA', 'Anti-Armor', '–', '( )'). */
  column: string;
  /** Key definition exactly as printed. */
  definition: string;
  source: SourceReference;
}

/**
 * Chart 4.47 key, printed only in the notes block below the chart on S6.5 PDF 27
 * (S1 PDF 179 and S6.6 PDF 36 print nothing below the chart — verified by full-page pixel comparison).
 * Column-header row as printed: Type | CPA | AA | Barrage | Anti-Armor | Vul | Armor Prtctn |
 * Close Assault Off/Def | Fuel Rate | BAR*.
 */
export const COMMONWEALTH_TANK_GUN_CHART_KEY: readonly CommonwealthTankGunChartKeyEntry[] = [
  { column: 'CPA', definition: 'Capability Point Allowance.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
  { column: 'AA', definition: 'Anti-air Rating in points.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
  { column: 'Barrage', definition: 'Barrage Rating in points.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
  { column: 'Anti-armor', definition: 'Anti-armor Rating in points.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
  { column: 'Vul', definition: 'Vulnerability Rating in points.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
  { column: 'Armor Protection', definition: 'Armor Protection Rating in points.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
  { column: 'Close Assault Off/Def', definition: 'Respectively, the Offensive and Defensive Close Assault Ratings in points.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
  { column: 'Fuel Rate', definition: 'In points.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
  { column: 'BAR', definition: 'Breakdown Adjustment Rating in number of column shifts to the left (L) or right (R) or none (0) when determining breakdown for these vehicles.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
  { column: '–', definition: 'Not applicable or zero.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
  { column: '( )', definition: 'May not use this rating if there are any units in the hex that possess Ammo and non-parenthesized numbers for that rating. Note that replacement points do not prevent the unit from using this rating.', source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes },
];

export interface CommonwealthTankGunFootnoteDefinition {
  /** Printed footnote marker as it appears on the type names and the BAR header ('*', '†', '‡'). */
  marker: string;
  /** Footnote definition exactly as printed. */
  definition: string;
  source: SourceReference;
}

/**
 * Footnote-marker definitions of chart 4.47, printed only in the notes block below the chart on
 * S6.5 PDF 27 (S1 PDF 179 and S6.6 PDF 36 print nothing below the chart).
 */
export const COMMONWEALTH_TANK_GUN_FOOTNOTE_DEFINITIONS: readonly CommonwealthTankGunFootnoteDefinition[] = [
  {
    marker: '*',
    definition: 'US tank. This affects solely the number of tanks that may be contained by a Commonwealth tank battalion-equivalent. They do not arrive via the Commonwealth Production schedule but rather as the complement of two tank battalions returning (from refitting) in October of 1942 (the tanks start with these units in the El Alamein scenarios. Section 63.0).',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes,
  },
  {
    marker: '†',
    definition: 'These are mineclearing tanks based on a modified Valentine chassis. They are treated as engineer units for all entering and clearing of minefields purposes. (see Section 26.0).',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes,
  },
  {
    marker: '‡',
    definition: 'This self-propelled 25-pounder was also known as the "Bishop" (the British fielded a later design for a self-propelled 25-pounder that was known as the "Sexton"). The self-propelled 105mm Howitzer was also known as the "Priest" (the term apparently stemming from its pulpit-shaped anti-aircraft machinegun mount). The self-propelled 6-pounder was also known as the "Deacon".',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes,
  },
];

export const COMMONWEALTH_TANK_GUN_SOURCE_NOTES: readonly CommonwealthTankGunSourceNote[] = [
  {
    text: 'All 32 rows (14 Tank Weapon Systems + 12 Artillery + 4 Anti-tank + 2 Anti-air) transcribed from chart 4.47, S1 PDF 179 — the upper bounded region (Tank Weapon Systems and Artillery, issue #44) and the lower bounded region (Anti-tank and Anti-air, issue #45) — visually verified against the rendered page image and cross-checked row by row against the duplicate printing S6.5 PDF 27; every row carries its own S1/179 + S6.5/27 source references.',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'A second duplicate printing, S6.6 PDF 36, was rendered at 150 DPI and is pixel-identical to S1 PDF 179 over the raw pixel samples (md5 dff70794996537a65a0cdaec2778114e), so every cell of these rows agrees across all three printings; no ambiguities and no needs-human escalation required.',
    source: COMMONWEALTH_TANK_GUN_SOURCES.secondDuplicateChart,
  },
  {
    text: 'Column headers as printed: Type, CPA, AA, Barrage, Anti-Armor, Vul, Armor Prtctn, Close Assault (Off/Def as a single n/n cell), Fuel Rate, BAR* (the BAR header carries a printed asterisk). Dash cells (–) are recorded as null ratings and printedBar \'–\'; the Close Assault cell is preserved verbatim in printedCloseAssault (\'3/3\', \'0/(2)\', …).',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'Printed footnote markers are preserved verbatim in the type names: \'Grant M3*\', \'Sherman*\', \'Stuart M3*\' print \'*\'; \'Scorpion†\' prints \'†\'; \'SP 25-pounder Gun‡\', \'105mm SP Howitzer‡\' and \'SP 6-pounder‡\' print \'‡\'. The definitions of *, †, ‡ and the BAR* header marker are not printed on S1 PDF 179 or S6.6 PDF 36 (nothing is printed below the chart on those pages); they are printed only in the notes block below the chart on S6.5 PDF 27 and are transcribed in COMMONWEALTH_TANK_GUN_FOOTNOTE_DEFINITIONS.',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes,
  },
  {
    text: 'Parenthesized cells: 18-pounder Gun Anti-Armor prints \'(2)\' → antiArmor { value: 2, parenthesized: true }; Scorpion† Close Assault prints \'0/(2)\' → closeAssaultOffensive 0, closeAssaultDefensive { value: 2, parenthesized: true }, printedCloseAssault \'0/(2)\'.',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'BAR cells are preserved exactly as printed: \'1R\' on A9/A10/A13 Cruiser, Crusader Mk.I/II/III and Matilda Mk.II; \'1L\' on Scorpion†; \'2R\' on SP 25-pounder Gun‡; \'0\' on Churchill II, Grant M3*, Mark VI Light, Sherman*, Stuart M3*, Valentine Mk.II and 105mm SP Howitzer‡; \'–\' on all towed artillery rows. Fuel Rate prints plain numbers (1–7).',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'Roman-numeral suffixes resolved by glyph/stroke analysis on S1 PDF 179 and confirmed by S6.5 PDF 27 OCR (conf 0.94): \'Churchill II\' (two serif-I components; S1 OCR had misread the suffix as a single \'I\'), \'Crusader Mk.II\' / \'Crusader Mk.III\' (two/three serif-I strokes), \'Matilda Mk.II\' and \'Valentine Mk.II\'. Type names use the printed capitalization and punctuation (\'Mk.I\' with a period, \'4.5″\'/\'3.7″\'/\'6″\' with the double-prime glyph ″).',
    source: COMMONWEALTH_TANK_GUN_SOURCES.duplicateChart,
  },
  {
    text: 'The 6 lower-region rows (Anti-tank: 2-pounder, 6-pounder, 17-pounder, SP 6-pounder‡; Anti-air: Light AA (Bofors 40mm), Heavy AA (3.7″)) were transcribed from the lower bounded region of S1 PDF 179 (issue #45), visually verified against the rendered page image at 250 DPI. S6.6 PDF 36 is pixel-identical to S1 PDF 179 as a full page (150-DPI md5 dff70794996537a65a0cdaec2778114e; 108-DPI grayscale md5 3e51b01441a0b5bbc47e8bd4ec9170ac), so these rows agree on all three printings; on S6.5 PDF 27 the Heavy AA (3.7″) row (15 / 4 / – / (7) / 2 / – / (1)/(1) / 1 / –) and the Light AA (Bofors 40mm) row’s parenthesized (1) cells were visually confirmed in the renders of the chart bottom just above the notes block.',
    source: COMMONWEALTH_TANK_GUN_SOURCES.lowerRegion,
  },
  {
    text: 'The chart key (column definitions CPA…BAR plus the – and ( ) symbol definitions, transcribed in COMMONWEALTH_TANK_GUN_CHART_KEY) and the footnote-marker definitions *, †, ‡ (COMMONWEALTH_TANK_GUN_FOOTNOTE_DEFINITIONS) are printed ONLY in the notes block below the chart on S6.5 PDF 27. S1 PDF 179 and S6.6 PDF 36 print nothing below the chart (the bottom of those pages is blank — verified by full-page pixel comparison, md5 3e51b01441a0b5bbc47e8bd4ec9170ac at 108-DPI grayscale for S1/179 ≡ S6.6/36).',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes,
  },
  {
    text: 'New parenthesized cells in the lower region: Light AA (Bofors 40mm) Anti-Armor prints \'(1)\' and Close Assault prints \'(1)/(1)\' (both ratings parenthesized); Heavy AA (3.7″) Anti-Armor prints \'(7)\' and Close Assault prints \'(1)/(1)\'. Per the chart key, ( ) = may not use this rating if any units in the hex possess Ammo and non-parenthesized numbers for that rating.',
    source: COMMONWEALTH_TANK_GUN_SOURCES.lowerRegion,
  },
  {
    text: '\'SP 6-pounder‡\' is the only lower-region row with a non-dash BAR cell: it prints \'1L\' (one column shift left). All other Anti-tank and Anti-air rows print \'–\' in BAR. Anti-tank rows print dashes in the AA and Barrage columns; Anti-air rows print dashes in the Barrage and Armor Prtctn columns.',
    source: COMMONWEALTH_TANK_GUN_SOURCES.lowerRegion,
  },
  {
    text: 'Chart-key wording read two ways across verification passes (both readings preserved, not guessed): the AA key line was read as \'AA = Anti-air Rating in points\' (216-DPI render of S6.5 PDF 27) and as \'AA = Anti-aircraft Rating in points\' (earlier pass); the Anti-armor key line was read as \'Anti-armor = Anti-armor Rating in points\' and as \'Anti-Armor = Anti-tank Rating in points\'. The transcribed key uses the first reading of each; the row data itself is unambiguous, so no needs-human escalation is raised — flagged here for human review only.',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chartKeyAndNotes,
  },
];

export function getCommonwealthTankGunCharacteristics(type: string): CommonwealthTankGunCharacteristics {
  const entry = COMMONWEALTH_TANK_GUN_CHARACTERISTICS.find(candidate => candidate.type === type);
  if (!entry) {
    throw new TypeError(`unknown or not yet transcribed Commonwealth tank/gun type ${type}`);
  }
  return entry;
}

export function findCommonwealthTankGunsBySection(section: CommonwealthTankGunSection): readonly CommonwealthTankGunCharacteristics[] {
  return COMMONWEALTH_TANK_GUN_CHARACTERISTICS.filter(entry => entry.section === section);
}

export function validateCommonwealthTankGunData(): string[] {
  const issues: string[] = [];
  const types = new Set<string>();
  for (const entry of COMMONWEALTH_TANK_GUN_CHARACTERISTICS) {
    if (types.has(entry.type)) {
      issues.push(`duplicate Commonwealth tank/gun type ${entry.type}`);
    }
    types.add(entry.type);
    if (!Number.isSafeInteger(entry.cpa) || entry.cpa <= 0) {
      issues.push(`${entry.type}: invalid CPA`);
    }
    if (!Number.isSafeInteger(entry.fuelRate) || entry.fuelRate < 0) {
      issues.push(`${entry.type}: invalid fuel rate`);
    }
    const sourcePairOk = entry.source.sourceId === 'S1' && entry.source.pdfPage === 179
      && entry.corroboratingSource.sourceId === 'S6.5' && entry.corroboratingSource.pdfPage === 27;
    if (!sourcePairOk) {
      issues.push(`${entry.type}: missing S1/179 + S6.5/27 source reference pair`);
    }
    if (!entry.source.reference.includes(`row "${entry.type}"`)) {
      issues.push(`${entry.type}: source reference missing row name`);
    }
  }
  const expectedTypes = [
    'A9 Cruiser', 'A10 Cruiser', 'A13 Cruiser', 'Churchill II', 'Crusader Mk.I', 'Crusader Mk.II', 'Crusader Mk.III',
    'Grant M3*', 'Mark VI Light', 'Matilda Mk.II', 'Sherman*', 'Stuart M3*', 'Valentine Mk.II', 'Scorpion†',
    '18-pounder Gun', '18/25-pounder Gun', '25-pounder Gun', '4.5″ Gun', '5.5″ Gun/Howitzer', '60-pounder Gun',
    'SP 25-pounder Gun‡', '3.7″ Howitzer', '4.5″ Howitzer', '6″ Howitzer', '155mm Howitzer', '105mm SP Howitzer‡',
    '2-pounder', '6-pounder', '17-pounder', 'SP 6-pounder‡', 'Light AA (Bofors 40mm)', 'Heavy AA (3.7″)',
  ];
  for (const type of expectedTypes) {
    if (!types.has(type)) {
      issues.push(`missing required Commonwealth tank/gun type ${type}`);
    }
  }
  return issues;
}
