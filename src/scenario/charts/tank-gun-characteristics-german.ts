import type { SourceReference } from '../campaign.js';
import type { CharacteristicRating, PrintedNumericValue } from './tank-gun-characteristics-commonwealth.js';

export const GERMAN_TANK_GUN_SOURCES = {
  chart: { sourceId: 'S1', pdfPage: 173, reference: 'chart 4.49 German Tank and Gun Characteristics Chart, upper page region, Tank Weapon Systems and Gun Weapon Systems rows' },
  duplicateChart: { sourceId: 'S6.6', pdfPage: 30, reference: 'chart 4.49 German Tank and Gun Characteristics Chart, Tank Weapon Systems and Gun Weapon Systems rows (duplicate printing; cross-checked row by row, full agreement)' },
  secondDuplicateChart: { sourceId: 'S6.5', pdfPage: 29, reference: 'chart 4.49 German Tank and Gun Characteristics Chart, Tank Weapon Systems and Gun Weapon Systems rows and footnote paragraph (duplicate printing, page rotated 180; cross-checked row by row, full agreement)' },
  lowerRegion: { sourceId: 'S1', pdfPage: 173, reference: 'chart 4.49 German Tank and Gun Characteristics Chart, lower bounded page region, Anti-Tank (Gun) Weapon Systems (6 rows) and Anti-Air (Gun) Weapon Systems (2 rows) sections plus the key/notes block' },
  lowerRegionDuplicate: { sourceId: 'S6.6', pdfPage: 30, reference: 'chart 4.49 German Tank and Gun Characteristics Chart, lower bounded page region, Anti-Tank (Gun) and Anti-Air (Gun) Weapon Systems rows and key/notes block (duplicate printing; byte-identical to S1 PDF 173 over the lower-region clip at 300 DPI, XOR 0 across all 8 rows x 9 columns)' },
  lowerRegionSecondDuplicate: { sourceId: 'S6.5', pdfPage: 29, reference: 'chart 4.49 German Tank and Gun Characteristics Chart, lower bounded page region (duplicate printing, page rotated 180; glyph-level comparison inconclusive due to scan noise, but no conflicting reading of any cell in any printing)' },
} as const satisfies Record<string, SourceReference>;

export type { CharacteristicRating, PrintedNumericValue };

export type GermanTankGunSection = 'Tank Weapon Systems' | 'Gun Weapon Systems' | 'Anti-Tank (Gun) Weapon Systems' | 'Anti-Air (Gun) Weapon Systems';

export interface GermanTankGunCharacteristics {
  /** Type exactly as printed, preserving case, subscripts and footnote markers ('PZ I', 'Pz IV F₂ (Special)'). */
  type: string;
  section: GermanTankGunSection;
  cpa: number;
  /** CPA exactly as printed. */
  printedCpa: string;
  antiAir: CharacteristicRating;
  barrage: CharacteristicRating;
  antiArmor: CharacteristicRating;
  /** Anti-Armor cell exactly as printed, including footnote markers ('3**' on 7.5 cm(IG18) Light Infantry Gun); '–' when dashed. */
  printedAntiArmor: string;
  vulnerability: CharacteristicRating;
  armorProtection: CharacteristicRating;
  /** Armor Prtctn cell exactly as printed ('1', '4', '4/4' on the Pz III E anomaly row); '–' when dashed. */
  printedArmorProtection: string;
  closeAssaultOffensive: CharacteristicRating;
  closeAssaultDefensive: CharacteristicRating;
  /** Close Assault cell exactly as printed, offensive/defensive joined with '/' ('2/2', '7/5'); '3' on the Pz III E anomaly row. */
  printedCloseAssault: string;
  /** Fuel Rate as a number; null on the Pz III E row whose printed cell '4/4' does not parse to a single number. */
  fuelRate: number | null;
  /** Fuel Rate cell exactly as printed ('2', '4/4' on the Pz III E anomaly row). */
  printedFuelRate: string;
  /** BAR cell exactly as printed ('0', '3' on the Pz III E anomaly row, '–'); the BAR header prints an asterisk in this chart ('BAR*', unlike chart 4.48). */
  printedBar: string;
  source: SourceReference;
  corroboratingSource: SourceReference;
}

export interface GermanTankGunSourceNote {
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
  section: GermanTankGunSection;
  /** 'lower' for rows from the lower bounded page region (Anti-Tank / Anti-Air sections); the source references then say 'lower bounded page region'. */
  region?: 'upper' | 'lower';
  printedCpa: string;
  cpa: number;
  antiAir?: CharacteristicRating;
  barrage?: CharacteristicRating;
  antiArmor?: CharacteristicRating;
  printedAntiArmor?: string;
  vulnerability?: CharacteristicRating;
  armorProtection?: CharacteristicRating;
  printedArmorProtection?: string;
  closeAssaultOffensive?: CharacteristicRating;
  closeAssaultDefensive?: CharacteristicRating;
  printedCloseAssault?: string;
  fuelRate?: number | null;
  printedFuelRate?: string;
  printedBar?: string;
}

function row(input: RowInput): GermanTankGunCharacteristics {
  const { type } = input;
  const regionLabel = input.region === 'lower' ? 'lower bounded page region, ' : '';
  return {
    type,
    section: input.section,
    cpa: input.cpa,
    printedCpa: input.printedCpa,
    antiAir: input.antiAir ?? NA,
    barrage: input.barrage ?? NA,
    antiArmor: input.antiArmor ?? NA,
    printedAntiArmor: input.printedAntiArmor ?? (input.antiArmor ? String(input.antiArmor.value) : '–'),
    vulnerability: input.vulnerability ?? NA,
    armorProtection: input.armorProtection ?? NA,
    printedArmorProtection: input.printedArmorProtection
      ?? (input.armorProtection ? (input.armorProtection.parenthesized ? `(${input.armorProtection.value})` : String(input.armorProtection.value)) : '–'),
    closeAssaultOffensive: input.closeAssaultOffensive ?? NA,
    closeAssaultDefensive: input.closeAssaultDefensive ?? NA,
    printedCloseAssault: input.printedCloseAssault ?? '–/–',
    fuelRate: input.fuelRate ?? null,
    printedFuelRate: input.printedFuelRate ?? (input.fuelRate != null ? String(input.fuelRate) : '–'),
    printedBar: input.printedBar ?? '–',
    source: {
      sourceId: 'S1',
      pdfPage: 173,
      reference: `chart 4.49 German Tank and Gun Characteristics Chart, ${regionLabel}S1 PDF 173, row "${type}"`,
    },
    corroboratingSource: {
      sourceId: 'S6.6',
      pdfPage: 30,
      reference: `chart 4.49 German Tank and Gun Characteristics Chart, ${regionLabel}S6.6 PDF 30, row "${type}" (duplicate printing)`,
    },
  };
}

export const GERMAN_TANK_GUN_CHARACTERISTICS: readonly GermanTankGunCharacteristics[] = [
  // Tank Weapon Systems (8 rows)
  row({ type: 'PZ I', section: 'Tank Weapon Systems', printedCpa: '24', cpa: 24, antiAir: rating(1), antiArmor: rating(0), armorProtection: rating(1), fuelRate: 2, printedBar: '0', ...ca(2, 2) }),
  row({ type: 'Pz II', section: 'Tank Weapon Systems', printedCpa: '35', cpa: 35, antiAir: rating(0), antiArmor: rating(1), armorProtection: rating(2), fuelRate: 2, printedBar: '0', ...ca(2, 3) }),
  // Pz III E prints Armor Prtctn '4/4', Close Assault '3', Fuel Rate '4/4', BAR '3' — identical in S1 PDF 173, S6.6 PDF 30 and S6.5 PDF 29; transcribed as printed (parsed ratings null), NOT corrected.
  row({ type: 'Pz III E', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(1), antiArmor: rating(4), vulnerability: rating(3), printedArmorProtection: '4/4', printedCloseAssault: '3', fuelRate: null, printedFuelRate: '4/4', printedBar: '3' }),
  row({ type: 'Pz III H', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(1), antiArmor: rating(4), armorProtection: rating(4), fuelRate: 3, printedBar: '0', ...ca(4, 4) }),
  row({ type: 'Pz III J(Special)', section: 'Tank Weapon Systems', printedCpa: '26', cpa: 26, antiAir: rating(1), antiArmor: rating(6), armorProtection: rating(4), fuelRate: 3, printedBar: '0', ...ca(7, 5) }),
  row({ type: 'Pz IV D', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(1), antiArmor: rating(6), armorProtection: rating(3), fuelRate: 4, printedBar: '0', ...ca(5, 4) }),
  row({ type: 'Pz IV E', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(1), antiArmor: rating(6), armorProtection: rating(3), fuelRate: 4, printedBar: '0', ...ca(5, 5) }),
  row({ type: 'Pz IV F₂ (Special)', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(1), antiArmor: rating(8), armorProtection: rating(4), fuelRate: 4, printedBar: '0', ...ca(6, 5) }),
  // Gun Weapon Systems (12 rows)
  row({ type: '7.5 cm(IG18) Light Infantry Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(6), antiArmor: rating(3), printedAntiArmor: '3**', vulnerability: rating(2), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '10.5cm(K18) Medium Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(9), antiArmor: rating(1), vulnerability: rating(9), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '10.5cm(leFH18) Light Field Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(9), antiArmor: rating(2), vulnerability: rating(5), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '10.5cm SP K18 Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(9), antiArmor: rating(2), vulnerability: rating(4), armorProtection: rating(2), fuelRate: 2, printedBar: '0', ...ca(2, 2) }),
  row({ type: '149mm Vichy French', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(10), antiArmor: rating(1), vulnerability: rating(5), fuelRate: 1, ...ca(0, 1) }),
  row({ type: '15cm (sIG33) Medium Infantry Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(14), antiArmor: rating(1), vulnerability: rating(2), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '15cm(sFH18) Medium Field Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(15), antiArmor: rating(1), vulnerability: rating(7), fuelRate: 1, ...ca(0, 1) }),
  row({ type: '15cm(K18) Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(15), antiArmor: rating(1), vulnerability: rating(11), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '15cm SP Gun', section: 'Gun Weapon Systems', printedCpa: '25', cpa: 25, barrage: rating(14), antiArmor: rating(1), vulnerability: rating(2), armorProtection: rating(2), fuelRate: 2, printedBar: '0', ...ca(2, 2) }),
  row({ type: '155mm (french) 1915 short', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(13), antiArmor: rating(0), vulnerability: rating(5), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '17cm (K18) Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(15), antiArmor: rating(0), vulnerability: rating(13), fuelRate: 1, ...ca(1, 0) }),
  row({ type: '21cm (mrs18) Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(18), antiArmor: rating(0), vulnerability: rating(8), fuelRate: 1, ...ca(1, 0) }),
  // Anti-Tank (Gun) Weapon Systems (6 rows, lower bounded page region)
  // Type name prints a trailing three-dot ellipsis, glyph-verified.
  row({ type: '2.8cm s.Pz.B.41…', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '15', cpa: 15, antiArmor: rating(4), vulnerability: rating(2), fuelRate: 1, ...ca(1, 1), region: 'lower' }),
  row({ type: '3.7cm Pak 35/36', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '15', cpa: 15, antiArmor: rating(2), vulnerability: rating(1), fuelRate: 1, ...ca(1, 1), region: 'lower' }),
  // 5cm Pak 38 Close Assault cell prints '1½/1' (offensive 1½, defensive 1) — transcribed as printed.
  row({ type: '5cm Pak 38', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '15', cpa: 15, antiArmor: rating(5), vulnerability: rating(2), closeAssaultOffensive: rating(1.5), closeAssaultDefensive: rating(1), printedCloseAssault: '1½/1', fuelRate: 1, region: 'lower' }),
  // 7.62cm Pak(R)*** row (exactly three asterisks): CPA prints '–' (recorded cpa 0 + printedCpa '–'), Armor Prtctn prints '1/1', Close Assault prints a single '1' (same convention as the Pz III E '3'), BAR cell is blank (not a dash) — all transcribed as printed, flagged in source notes, NOT corrected.
  row({ type: '7.62cm Pak(R)***', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '–', cpa: 0, barrage: rating(9), antiArmor: rating(2), printedArmorProtection: '1/1', printedCloseAssault: '1', printedBar: '', region: 'lower' }),
  row({ type: 'Pzjg 1 (SP)****', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '30', cpa: 30, antiArmor: rating(4), vulnerability: rating(2), armorProtection: rating(1), fuelRate: 1, printedBar: '0', ...ca(2, 2), region: 'lower' }),
  // Marder III (SP) row (no trailing markers): CPA prints '–', Armor Prtctn prints '2/2', Close Assault prints a single '2', BAR cell blank — transcribed as printed, NOT corrected.
  row({ type: 'Marder III (SP)', section: 'Anti-Tank (Gun) Weapon Systems', printedCpa: '–', cpa: 0, barrage: rating(9), antiArmor: rating(2), vulnerability: rating(2), printedArmorProtection: '2/2', printedCloseAssault: '2', printedBar: '', region: 'lower' }),
  // Anti-Air (Gun) Weapon Systems (2 rows, lower bounded page region)
  // Light AA row: Anti-Armor (1), Vul (1) and Close Assault (1)/(1) cells are parenthesized.
  row({ type: 'Light (20mm & 37mm Flak)', section: 'Anti-Air (Gun) Weapon Systems', printedCpa: '15', cpa: 15, antiAir: rating(1), antiArmor: rating(1, true), printedAntiArmor: '(1)', vulnerability: rating(1, true), closeAssaultOffensive: rating(1, true), closeAssaultDefensive: rating(1, true), printedCloseAssault: '(1)/(1)', fuelRate: 1, region: 'lower' }),
  row({ type: 'Heavy (88mm Flak)', section: 'Anti-Air (Gun) Weapon Systems', printedCpa: '15', cpa: 15, antiAir: rating(3), antiArmor: rating(13), vulnerability: rating(2), fuelRate: 1, ...ca(2, 1), region: 'lower' }),
];

/**
 * Footnote paragraph printed below chart 4.49 on S1 PDF 173 (lower page region), transcribed verbatim
 * (including the printed 'thee', '1/31 Game-Turn' and 'PzI' sic) and confirmed identical in S6.6 PDF 30 and S6.5 PDF 29.
 */
export const GERMAN_TANK_GUN_FOOTNOTE_TEXT =
  "Key: CPA=Capability Point Allowance. AA=Anti-air Rating, in points. Barrage=Barrage Rating, in points. Anti-armor=Anti-armor Rating, in points. Vul=Vulnerability Rating, in points. Armor Prtctn=Armor Protection Rating, in points. Close Assault Off/Def=Respectively, the Offensive and Defensive Close Assault Ratings, in points. Fuel Rate=In points. BAR=Breakdown Adjustment Rating in number of column shifts to the Right ('R') or none ('0') when determining breakdown for these vehicles. –=Not applicable or zero. ( )=May not use this rating if there are any units in the hex that possess Ammo and non-parenthesized numbers for this rating. *All German tanks possess a BAR of 1R until thee beginning of the 1/31 Game-Turn. **The 7.5cm guns have an anti-armor rating of zero until the first Operations Stage in Jan of 1942 (Game-Turn 63). ***These are captured Russian anti-tank guns. ****The Pzjg is the German PzI tank chassis with the Czech 47mm gun mounting. Notes: 1) The German 7.5cm Light Infantry Gun and 2.8cm Anti-tank gun are air transportable and airdropable.";

export interface GermanTankGunChartKeyEntry {
  /** Column header or symbol exactly as printed in the chart key (e.g. 'CPA', 'Armor Prtctn', '–', '( )'). */
  column: string;
  /** Key definition exactly as printed. */
  definition: string;
  source: SourceReference;
}

/**
 * Chart 4.49 key, printed in the notes block below the chart on S1 PDF 173 (lower page region),
 * identical in S6.6 PDF 30 and S6.5 PDF 29. Column-header row as printed: Type | CPA | AA | Barrage |
 * Anti-Armor | Vul | Armor Prtctn | Close Assault Off/Def | Fuel Rate | BAR*.
 * Definitions split verbatim out of GERMAN_TANK_GUN_FOOTNOTE_TEXT.
 */
export const GERMAN_TANK_GUN_CHART_KEY: readonly GermanTankGunChartKeyEntry[] = [
  { column: 'CPA', definition: 'Capability Point Allowance.', source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
  { column: 'AA', definition: 'Anti-air Rating, in points.', source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
  { column: 'Barrage', definition: 'Barrage Rating, in points.', source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
  { column: 'Anti-armor', definition: 'Anti-armor Rating, in points.', source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
  { column: 'Vul', definition: 'Vulnerability Rating, in points.', source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
  { column: 'Armor Prtctn', definition: 'Armor Protection Rating, in points.', source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
  { column: 'Close Assault Off/Def', definition: 'Respectively, the Offensive and Defensive Close Assault Ratings, in points.', source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
  { column: 'Fuel Rate', definition: 'In points.', source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
  { column: 'BAR', definition: "Breakdown Adjustment Rating in number of column shifts to the Right ('R') or none ('0') when determining breakdown for these vehicles.", source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
  { column: '–', definition: 'Not applicable or zero.', source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
  { column: '( )', definition: 'May not use this rating if there are any units in the hex that possess Ammo and non-parenthesized numbers for this rating.', source: GERMAN_TANK_GUN_SOURCES.lowerRegion },
];

export interface GermanTankGunFootnoteDefinition {
  /** Printed footnote marker as it appears on the type names and the BAR header ('*', '**', '***', '****'). */
  marker: string;
  /** Footnote definition exactly as printed. */
  definition: string;
  source: SourceReference;
}

/**
 * Footnote-marker definitions of chart 4.49, printed in the notes block below the chart on
 * S1 PDF 173 (lower page region), identical in S6.6 PDF 30 and S6.5 PDF 29.
 * Definitions split verbatim out of GERMAN_TANK_GUN_FOOTNOTE_TEXT ('thee', '1/31 Game-Turn', 'PzI' sic).
 */
export const GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS: readonly GermanTankGunFootnoteDefinition[] = [
  {
    marker: '*',
    definition: 'All German tanks possess a BAR of 1R until thee beginning of the 1/31 Game-Turn.',
    source: GERMAN_TANK_GUN_SOURCES.lowerRegion,
  },
  {
    marker: '**',
    definition: 'The 7.5cm guns have an anti-armor rating of zero until the first Operations Stage in Jan of 1942 (Game-Turn 63).',
    source: GERMAN_TANK_GUN_SOURCES.lowerRegion,
  },
  {
    marker: '***',
    definition: 'These are captured Russian anti-tank guns.',
    source: GERMAN_TANK_GUN_SOURCES.lowerRegion,
  },
  {
    marker: '****',
    definition: 'The Pzjg is the German PzI tank chassis with the Czech 47mm gun mounting.',
    source: GERMAN_TANK_GUN_SOURCES.lowerRegion,
  },
];

export const GERMAN_TANK_GUN_SOURCE_NOTES: readonly GermanTankGunSourceNote[] = [
  {
    text: 'All 28 rows (8 Tank Weapon Systems + 12 Gun Weapon Systems + 6 Anti-Tank (Gun) Weapon Systems + 2 Anti-Air (Gun) Weapon Systems) transcribed from chart 4.49, S1 PDF 173 — the upper bounded region (Tank and Gun Weapon Systems, issue #48) and the lower bounded region (Anti-Tank and Anti-Air sections plus the key/notes block, issue #49) — visually verified against the rendered page image (150-DPI strips plus 300/600-DPI zooms of type-name cells, glyph-segmented) and cross-checked row by row against the duplicate printing S6.6 PDF 30; every row carries its own S1/173 + S6.6/30 source references.',
    source: GERMAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'The duplicate printing S6.6 PDF 30 was rendered and read row by row over the Tank Weapon Systems and Gun Weapon Systems sections: all 20 in-scope rows agree cell for cell with S1 PDF 173, so per-row corroborating references use S6.6/30.',
    source: GERMAN_TANK_GUN_SOURCES.duplicateChart,
  },
  {
    text: 'A third printing, S6.5 PDF 29 (page rotated 180), was rendered and read in full: all 20 in-scope rows and the footnote paragraph agree cell for cell and word for word with S1 PDF 173 / S6.6 PDF 30 — including the anomalous Pz III E cells and the \'3**\' Anti-Armor cell of 7.5 cm(IG18) Light Infantry Gun; S6.5 prints the type \'155mm (french 1915short)\' across two lines where S1 prints \'155mm (french) 1915 short\'. No ambiguities and no needs-human escalation required.',
    source: GERMAN_TANK_GUN_SOURCES.secondDuplicateChart,
  },
  {
    text: 'Column headers as printed: Type, CPA, AA, Barrage, Anti-Armor, Vul, Armor Prtctn, Close Assault (Off/Def as a single n/n cell), Fuel Rate, BAR* — the BAR header carries an asterisk in this chart (unlike chart 4.48\'s \'BAR\'), defined by footnote * (all German tanks possess a BAR of 1R until the beginning of the 1/31 Game-Turn). Dash cells (–) are recorded as null ratings with printedAntiArmor/printedBar \'–\' where applicable; the Close Assault cell is preserved verbatim in printedCloseAssault (\'2/2\', \'7/5\', \'0/1\', …).',
    source: GERMAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'Printed anomaly on the Pz III E row, transcribed exactly as printed and NOT corrected: the Armor Prtctn cell prints \'4/4\', the Close Assault cell prints \'3\', the Fuel Rate cell prints \'4/4\', and the BAR cell prints \'3\' — identical in all three printings (S1 PDF 173, S6.6 PDF 30, S6.5 PDF 29). Parsed armorProtection, closeAssaultOffensive/Defensive and fuelRate are null for this row; the printed cells are preserved in printedArmorProtection \'4/4\', printedCloseAssault \'3\', printedFuelRate \'4/4\', printedBar \'3\'. Flagged here for human review rather than silently resolved.',
    source: GERMAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'Printed footnote marker preserved verbatim: the 7.5 cm(IG18) Light Infantry Gun Anti-Armor cell prints \'3**\' → antiArmor { value: 3, parenthesized: false } with printedAntiArmor \'3**\'. Per the footnote paragraph (GERMAN_TANK_GUN_FOOTNOTE_TEXT): ** = the 7.5cm guns have an anti-armor rating of zero until the first Operations Stage in Jan of 1942 (Game-Turn 63). The ***, **** markers belong to the Anti-Tank (Gun) Weapon Systems rows (7.62cm Pak(R)*** and Pzjg 1 (SP)****), transcribed with the lower bounded region in issue #49 — see GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS.',
    source: GERMAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'BAR cells are preserved exactly as printed: \'0\' on all seven normal tank rows; \'3\' on the anomalous Pz III E row; \'0\' on the two SP guns (10.5cm SP K18 Gun, 15cm SP Gun); \'–\' on all remaining towed gun rows. Per footnote *, all German tanks possess a BAR of 1R until the beginning of the 1/31 Game-Turn (printed \'thee\' sic), so the printed \'0\' cells are transcribed as printed. Fuel Rate prints plain numbers (1–4) except the Pz III E anomaly.',
    source: GERMAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'Type names glyph-verified at 300/600 DPI on S1 PDF 173 and confirmed in both duplicate printings, transcribed exactly as printed: row 1 prints \'PZ I\' in all caps (P and Z glyph-verified full-height capitals, unlike every other row), then \'Pz II\', \'Pz III E\', \'Pz III H\', \'Pz III J(Special)\' (no space before the parenthesis), \'Pz IV D\', \'Pz IV E\', \'Pz IV F₂ (Special)\' (subscript-2 glyph verified, small and low, followed by a space before \'(Special)\'); gun names include \'7.5 cm(IG18) Light Infantry Gun\' (space after 7.5), \'15cm (sIG33) Medium Infantry Gun\' and \'17cm (K18) Gun\' / \'21cm (mrs18) Howitzer\' (space before the parenthesis) vs \'10.5cm(K18)\', \'10.5cm(leFH18)\', \'15cm(sFH18)\', \'15cm(K18)\' (no space), \'155mm (french) 1915 short\', \'149mm Vichy French\'.',
    source: GERMAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'The footnote paragraph below the chart on S1 PDF 173 (lower page region) is transcribed verbatim in GERMAN_TANK_GUN_FOOTNOTE_TEXT, beginning \'Key:\', with the column-key definitions (CPA, AA, Barrage, Anti-armor, Vul, Armor Prtctn, Close Assault Off/Def, Fuel Rate, BAR), the \'–\' = Not applicable or zero and \'( )\' conventions, and the *, **, ***, **** marker definitions plus Notes 1 (air transportable/airdropable 7.5cm Light Infantry Gun and 2.8cm Anti-tank gun); \'thee\', \'1/31 Game-Turn\' and \'PzI\' are printed sic and preserved as printed. The paragraph is identical in S6.6 PDF 30 and S6.5 PDF 29.',
    source: GERMAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'Lower bounded page region (issue #49): the 6 Anti-Tank (Gun) Weapon Systems rows and 2 Anti-Air (Gun) Weapon Systems rows were transcribed from the lower bounded region of S1 PDF 173, glyph-verified at 300/600 DPI — type names exactly as printed: \'2.8cm s.Pz.B.41…\' (trailing three-dot ellipsis), \'3.7cm Pak 35/36\', \'5cm Pak 38\', \'7.62cm Pak(R)***\' (exactly three asterisks), \'Pzjg 1 (SP)****\' (real space between \'1\' and \'(SP)\', exactly four asterisks), \'Marder III (SP)\' (no trailing markers), \'Light (20mm & 37mm Flak)\', \'Heavy (88mm Flak)\' (space between the words). S6.6 PDF 30 is byte-identical to S1 PDF 173 over the lower-region clip at 300 DPI (XOR 0 across all 8 rows x 9 columns), so every lower-region row carries the S6.6/30 corroborating reference; S6.5 PDF 29 (page rotated 180) was inconclusive at glyph level due to scan noise but showed no conflicting reading of any cell in any printing, so no needs-human escalation was required — recorded honestly here.',
    source: GERMAN_TANK_GUN_SOURCES.lowerRegion,
  },
  {
    text: 'Dash-CPA convention (issue #49): the 7.62cm Pak(R)*** and Marder III (SP) rows print a dash (–) in the CPA cell; these are recorded as cpa 0 with printedCpa \'–\' (the validator allows cpa 0 only when printedCpa is \'–\'). All other rows print positive integer CPA values (15/30).',
    source: GERMAN_TANK_GUN_SOURCES.lowerRegion,
  },
  {
    text: 'Lower-region printed anomalies transcribed exactly as printed and NOT corrected (issue #49), flagged for human review: on the 7.62cm Pak(R)*** row the Armor Prtctn cell prints \'1/1\' and the Close Assault cell prints a single \'1\' (same single-value convention as the Pz III E \'3\'), and the BAR cell is blank (empty, not a dash) → printedBar \'\'; on the Marder III (SP) row the Armor Prtctn cell prints \'2/2\', the Close Assault cell prints a single \'2\', and the BAR cell is likewise blank → printedBar \'\'. Parsed armorProtection and closeAssaultOffensive/Defensive are null on both rows, with the printed cells preserved in printedArmorProtection / printedCloseAssault.',
    source: GERMAN_TANK_GUN_SOURCES.lowerRegion,
  },
  {
    text: 'Lower-region fractional and parenthesized cells (issue #49): the 5cm Pak 38 Close Assault cell prints \'1½/1\' → closeAssaultOffensive { value: 1.5, parenthesized: false }, closeAssaultDefensive { value: 1, parenthesized: false }, printedCloseAssault \'1½/1\'. On the Light (20mm & 37mm Flak) Anti-Air row the Anti-Armor, Vul and Close Assault cells are parenthesized: Anti-Armor \'(1)\' → rating(1, true) with printedAntiArmor \'(1)\', Vul (1) → rating(1, true), Close Assault \'(1)/(1)\' → closeAssaultOffensive/Defensive both rating(1, true) with printedCloseAssault \'(1)/(1)\'.',
    source: GERMAN_TANK_GUN_SOURCES.lowerRegion,
  },
  {
    text: 'Chart key and footnote-marker definitions (issue #49): the 11-entry chart key (CPA, AA, Barrage, Anti-armor, Vul, Armor Prtctn, Close Assault Off/Def, Fuel Rate, BAR, –, ( )) and the *, **, ***, **** marker definitions are printed in the key/notes block below the chart on S1 PDF 173 (lower page region), identical in S6.6 PDF 30 and S6.5 PDF 29; they are exported as GERMAN_TANK_GUN_CHART_KEY and GERMAN_TANK_GUN_FOOTNOTE_DEFINITIONS, split verbatim out of GERMAN_TANK_GUN_FOOTNOTE_TEXT (sic \'thee\', \'1/31 Game-Turn\', \'PzI\' preserved). Unlike chart 4.47, the German key prints on all three printings, so the key entries are sourced to the S1/173 lowerRegion entry.',
    source: GERMAN_TANK_GUN_SOURCES.lowerRegion,
  },
];

export function getGermanTankGunCharacteristics(type: string): GermanTankGunCharacteristics {
  const entry = GERMAN_TANK_GUN_CHARACTERISTICS.find(candidate => candidate.type === type);
  if (!entry) {
    throw new TypeError(`unknown or not yet transcribed German tank/gun type ${type}`);
  }
  return entry;
}

export function findGermanTankGunsBySection(section: GermanTankGunSection): readonly GermanTankGunCharacteristics[] {
  return GERMAN_TANK_GUN_CHARACTERISTICS.filter(entry => entry.section === section);
}

export function validateGermanTankGunData(): string[] {
  const issues: string[] = [];
  const types = new Set<string>();
  for (const entry of GERMAN_TANK_GUN_CHARACTERISTICS) {
    if (types.has(entry.type)) {
      issues.push(`duplicate German tank/gun type ${entry.type}`);
    }
    types.add(entry.type);
    // A printed dash CPA cell (–) is recorded as cpa 0 + printedCpa '–' (7.62cm Pak(R)***, Marder III (SP)).
    if (!Number.isSafeInteger(entry.cpa) || entry.cpa < 0 || (entry.cpa === 0 && entry.printedCpa !== '–')) {
      issues.push(`${entry.type}: invalid CPA`);
    }
    if (entry.fuelRate !== null && (!Number.isSafeInteger(entry.fuelRate) || entry.fuelRate < 0)) {
      issues.push(`${entry.type}: invalid fuel rate`);
    }
    const sourcePairOk = entry.source.sourceId === 'S1' && entry.source.pdfPage === 173
      && entry.corroboratingSource.sourceId === 'S6.6' && entry.corroboratingSource.pdfPage === 30;
    if (!sourcePairOk) {
      issues.push(`${entry.type}: missing S1/173 + S6.6/30 source reference pair`);
    }
    if (!entry.source.reference.includes(`row "${entry.type}"`)) {
      issues.push(`${entry.type}: source reference missing row name`);
    }
  }
  const expectedTypes = [
    'PZ I', 'Pz II', 'Pz III E', 'Pz III H', 'Pz III J(Special)', 'Pz IV D', 'Pz IV E', 'Pz IV F₂ (Special)',
    '7.5 cm(IG18) Light Infantry Gun', '10.5cm(K18) Medium Gun', '10.5cm(leFH18) Light Field Howitzer', '10.5cm SP K18 Gun',
    '149mm Vichy French', '15cm (sIG33) Medium Infantry Gun', '15cm(sFH18) Medium Field Howitzer', '15cm(K18) Gun',
    '15cm SP Gun', '155mm (french) 1915 short', '17cm (K18) Gun', '21cm (mrs18) Howitzer',
    '2.8cm s.Pz.B.41…', '3.7cm Pak 35/36', '5cm Pak 38', '7.62cm Pak(R)***', 'Pzjg 1 (SP)****', 'Marder III (SP)',
    'Light (20mm & 37mm Flak)', 'Heavy (88mm Flak)',
  ];
  for (const type of expectedTypes) {
    if (!types.has(type)) {
      issues.push(`missing required German tank/gun type ${type}`);
    }
  }
  return issues;
}
