import type { SourceReference } from '../campaign.js';

export const COMMONWEALTH_TANK_GUN_SOURCES = {
  chart: { sourceId: 'S1', pdfPage: 179, reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, upper page region, Tank Weapon Systems and Artillery rows' },
  duplicateChart: { sourceId: 'S6.5', pdfPage: 27, reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, Tank Weapon Systems and Artillery rows (duplicate printing)' },
  secondDuplicateChart: { sourceId: 'S6.6', pdfPage: 36, reference: 'chart 4.47 Commonwealth Tank and Gun Characteristics Chart, Tank Weapon Systems and Artillery rows (duplicate printing; 150-DPI render pixel-identical to S1 PDF 179, md5 dff70794996537a65a0cdaec2778114e)' },
} as const satisfies Record<string, SourceReference>;

export interface PrintedNumericValue {
  value: number;
  parenthesized: boolean;
}

export type CharacteristicRating = PrintedNumericValue | null;

export type CommonwealthTankGunSection = 'Tank Weapon Systems' | 'Artillery';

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
];

export const COMMONWEALTH_TANK_GUN_SOURCE_NOTES: readonly CommonwealthTankGunSourceNote[] = [
  {
    text: 'All 26 rows (14 Tank Weapon Systems + 12 Artillery) transcribed from the upper bounded region of chart 4.47, S1 PDF 179, visually verified against the rendered page image and cross-checked row by row against the duplicate printing S6.5 PDF 27; every row carries its own S1/179 + S6.5/27 source references. The Anti-tank section (4 rows: 2-pounder, 6-pounder, 17-pounder, SP 6-pounder‡) and the Anti-air section (2 rows: Light AA (Bofors 40mm), Heavy AA (3.7″)) further down the chart are out of scope for this transcription (follow-up issue).',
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
    text: 'Printed footnote markers are preserved verbatim in the type names: \'Grant M3*\', \'Sherman*\', \'Stuart M3*\' print \'*\'; \'Scorpion†\' prints \'†\'; \'SP 25-pounder Gun‡\' and \'105mm SP Howitzer‡\' print \'‡\'. The definitions of *, †, ‡ and the BAR* header marker are NOT printed on S1 PDF 179 (the chart region ends with the last row); their definitions were not transcribed and remain a follow-up.',
    source: COMMONWEALTH_TANK_GUN_SOURCES.chart,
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
  ];
  for (const type of expectedTypes) {
    if (!types.has(type)) {
      issues.push(`missing required Commonwealth tank/gun type ${type}`);
    }
  }
  return issues;
}
