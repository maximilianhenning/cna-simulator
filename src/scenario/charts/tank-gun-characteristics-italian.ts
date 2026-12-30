import type { SourceReference } from '../campaign.js';
import type { CharacteristicRating, PrintedNumericValue } from './tank-gun-characteristics-commonwealth.js';

export const ITALIAN_TANK_GUN_SOURCES = {
  chart: { sourceId: 'S1', pdfPage: 172, reference: 'chart 4.48 Italian Tank and Gun Characteristics Chart, upper page region, Tank Weapon Systems and Gun Weapon Systems rows' },
  duplicateChart: { sourceId: 'S6.6', pdfPage: 29, reference: 'chart 4.48 Italian Tank and Gun Characteristics Chart, Tank Weapon Systems and Gun Weapon Systems rows (duplicate printing; 150-DPI render byte-identical to S1 PDF 172, md5 fc531079bb43d6e49c6c7dcead8f998a)' },
  secondDuplicateChart: { sourceId: 'S6.5', pdfPage: 28, reference: 'chart 4.48 Italian Tank and Gun Characteristics Chart, Tank Weapon Systems and Gun Weapon Systems rows and footnote paragraph (duplicate printing, page rotated 180; cross-checked row by row, full agreement)' },
} as const satisfies Record<string, SourceReference>;

export type { CharacteristicRating, PrintedNumericValue };

export type ItalianTankGunSection = 'Tank Weapon Systems' | 'Gun Weapon Systems';

export interface ItalianTankGunCharacteristics {
  /** Type exactly as printed, preserving footnote markers ('75/18 Gun*', 'ParaArt***'). */
  type: string;
  section: ItalianTankGunSection;
  cpa: number;
  /** CPA exactly as printed. */
  printedCpa: string;
  antiAir: CharacteristicRating;
  barrage: CharacteristicRating;
  antiArmor: CharacteristicRating;
  /** Anti-Armor cell exactly as printed, including footnote markers ('2**' on 75/27 Gun); '–' when dashed. */
  printedAntiArmor: string;
  vulnerability: CharacteristicRating;
  armorProtection: CharacteristicRating;
  closeAssaultOffensive: CharacteristicRating;
  closeAssaultDefensive: CharacteristicRating;
  /** Close Assault cell exactly as printed, offensive/defensive joined with '/' ('3/3', '0/0'). */
  printedCloseAssault: string;
  fuelRate: number;
  /** BAR cell exactly as printed, including the R suffix where printed ('2R', '1R', '0', '–'); the BAR header prints no asterisk in this chart (unlike chart 4.47's 'BAR*'). */
  printedBar: string;
  source: SourceReference;
  corroboratingSource: SourceReference;
}

export interface ItalianTankGunSourceNote {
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
  section: ItalianTankGunSection;
  printedCpa: string;
  cpa: number;
  antiAir?: CharacteristicRating;
  barrage?: CharacteristicRating;
  antiArmor?: CharacteristicRating;
  printedAntiArmor?: string;
  vulnerability?: CharacteristicRating;
  armorProtection?: CharacteristicRating;
  closeAssaultOffensive?: CharacteristicRating;
  closeAssaultDefensive?: CharacteristicRating;
  printedCloseAssault?: string;
  fuelRate: number;
  printedBar?: string;
}

function row(input: RowInput): ItalianTankGunCharacteristics {
  const { type } = input;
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
    closeAssaultOffensive: input.closeAssaultOffensive ?? NA,
    closeAssaultDefensive: input.closeAssaultDefensive ?? NA,
    printedCloseAssault: input.printedCloseAssault ?? '–/–',
    fuelRate: input.fuelRate,
    printedBar: input.printedBar ?? '–',
    source: {
      sourceId: 'S1',
      pdfPage: 172,
      reference: `chart 4.48 Italian Tank and Gun Characteristics Chart, S1 PDF 172, row "${type}"`,
    },
    corroboratingSource: {
      sourceId: 'S6.6',
      pdfPage: 29,
      reference: `chart 4.48 Italian Tank and Gun Characteristics Chart, S6.6 PDF 29, row "${type}" (duplicate printing)`,
    },
  };
}

export const ITALIAN_TANK_GUN_CHARACTERISTICS: readonly ItalianTankGunCharacteristics[] = [
  // Tank Weapon Systems (5 rows)
  row({ type: 'CV 33(L3/35)', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(0), antiArmor: rating(0), vulnerability: rating(1), fuelRate: 1, printedBar: '2R', ...ca(1, 2) }),
  row({ type: 'L 6/40', section: 'Tank Weapon Systems', printedCpa: '25', cpa: 25, antiAir: rating(0), antiArmor: rating(1), armorProtection: rating(2), fuelRate: 2, printedBar: '0', ...ca(2, 2) }),
  row({ type: 'M 11/39', section: 'Tank Weapon Systems', printedCpa: '20', cpa: 20, antiAir: rating(1), antiArmor: rating(2), armorProtection: rating(2), fuelRate: 2, printedBar: '1R', ...ca(3, 3) }),
  row({ type: 'M 13/40', section: 'Tank Weapon Systems', printedCpa: '20', cpa: 20, antiAir: rating(1), antiArmor: rating(3), armorProtection: rating(3), fuelRate: 2, printedBar: '1R', ...ca(3, 3) }),
  row({ type: 'M14/41', section: 'Tank Weapon Systems', printedCpa: '20', cpa: 20, antiAir: rating(1), antiArmor: rating(3), armorProtection: rating(3), fuelRate: 2, printedBar: '0', ...ca(3, 3) }),
  // Gun Weapon Systems (10 rows)
  row({ type: '65/17 Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(5), antiArmor: rating(0), vulnerability: rating(3), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '75/18 Gun-Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(6), antiArmor: rating(0), vulnerability: rating(5), fuelRate: 1, ...ca(1, 0) }),
  row({ type: '75/18 Gun*', section: 'Gun Weapon Systems', printedCpa: '20', cpa: 20, barrage: rating(6), antiArmor: rating(6), vulnerability: rating(4), armorProtection: rating(3), fuelRate: 2, printedBar: '1R', ...ca(3, 3) }),
  row({ type: '75/27 Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(6), antiArmor: rating(2), printedAntiArmor: '2**', vulnerability: rating(4), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '100/17 Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(8), antiArmor: rating(0), vulnerability: rating(5), fuelRate: 1, ...ca(1, 0) }),
  row({ type: '105/28 Gun', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(9), antiArmor: rating(1), vulnerability: rating(7), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '149/13 Howitzer', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(15), antiArmor: rating(0), vulnerability: rating(5), fuelRate: 1, ...ca(1, 0) }),
  row({ type: 'ParaArt***', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(2), antiArmor: rating(2), vulnerability: rating(1), fuelRate: 1, ...ca(1, 1) }),
  row({ type: '149mm Vichy French', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(10), antiArmor: rating(1), vulnerability: rating(5), fuelRate: 1, ...ca(0, 1) }),
  row({ type: '155mm Rimhailo(Fr.)', section: 'Gun Weapon Systems', printedCpa: '15', cpa: 15, barrage: rating(13), antiArmor: rating(0), vulnerability: rating(3), fuelRate: 1, ...ca(0, 0) }),
];

/**
 * Footnote paragraph printed below chart 4.48 on S1 PDF 172 (lower page region), transcribed verbatim
 * (including the printed '11942' and 'Semonvente' sic) and confirmed identical in S6.6 PDF 29 and S6.5 PDF 28.
 */
export const ITALIAN_TANK_GUN_FOOTNOTE_TEXT =
  "CPA = Capability Point Allowance. AA = Anti-air Rating, in points. Barrage = Barrage Rating, in points. Vul = Vulnerability Rating, in points. Armor Protection = Armor Protection Rating, in points. Close Assault Off/Def = Respectively, the Offensive and Defensive Close Assault Ratings in points. Fuel Rate = In Points. BAR = Breakdown Adjustment Rating in number of column shifts to the right ('R') or none ('0') when determining breakdown for these vehicles. – = Not applicable or zero. ( ) = May not use this rating if there are any units in the hex that possess Ammo and non-parenthesized numbers for this rating. Note that replacement points do not prevent the unit from using this rating. *Semonvente self-propelled 75/18 gun. These proved to be one of the best weapons the Italians had. **The 75/27 guns have an anti-armor rating of zero until the first Operations Stage in Jan of 11942 (Game-Turn 63). ***This is comprised of 81mm mortars and light (37mm, etc.) anti-tank guns. It is the only Italian Gun Weapons System that may be airdropped. ****These 0+ CPA anti-aircraft TOE Strength Points were without organic transport rather than being encased in cement bunkers. They may be moved if sufficient truck points are assigned to motorize the unit. Note, however, that those assigned to the Tobruk 1st thru 5th CD Artillery Groups are part of immobile units and may not be moved unless the artillery TOE Strength Points are entirely eliminated. The only 0+ CAP TOE Strength Points in the entire game of CNA are initially deployed at Tobruk, Benghazi and Benina.";

export const ITALIAN_TANK_GUN_SOURCE_NOTES: readonly ItalianTankGunSourceNote[] = [
  {
    text: 'All 15 rows (5 Tank Weapon Systems + 10 Gun Weapon Systems) transcribed from the upper bounded region of chart 4.48, S1 PDF 172, visually verified against the rendered page image (150-DPI strips plus 300/600-DPI zooms of type-name cells) and cross-checked row by row against the duplicate printing S6.6 PDF 29; every row carries its own S1/172 + S6.6/29 source references. The AntiTank section (1 row: 47/32 Mod. 37) and the Anti-Air section (5 rows: Light (20mm M/35 Breda), \'1\' Light****, Heavy (75/46 Mod. 34), \'1\' Heavy, Heavy (90/53)) further down the page are out of scope for this transcription (follow-up issue).',
    source: ITALIAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'The duplicate printing S6.6 PDF 29 was rendered at 150 DPI and is byte-identical to S1 PDF 172 over the raw pixel samples (md5 fc531079bb43d6e49c6c7dcead8f998a), so every cell of these rows agrees across both printings; per-row corroborating references therefore use S6.6/29.',
    source: ITALIAN_TANK_GUN_SOURCES.duplicateChart,
  },
  {
    text: 'A third printing, S6.5 PDF 28 (page rotated 180), was rendered and read in full: all 15 in-scope rows and the footnote paragraph agree cell for cell and word for word with S1 PDF 172 / S6.6 PDF 29, including the \'2**\' Anti-Armor cell of 75/27 Gun and the \'155mm Rimhailo(Fr.)\' type name; no ambiguities and no needs-human escalation required.',
    source: ITALIAN_TANK_GUN_SOURCES.secondDuplicateChart,
  },
  {
    text: 'Column headers as printed: Type, CPA, AA, Barrage, Anti-Armor, Vul, Armor Prtctn, Close Assault (Off/Def as a single n/n cell), Fuel Rate, BAR — the BAR header carries no asterisk in this chart (unlike chart 4.47\'s \'BAR*\'). Dash cells (–) are recorded as null ratings with printedAntiArmor/printedBar \'–\' where applicable; the Close Assault cell is preserved verbatim in printedCloseAssault (\'1/2\', \'3/3\', \'0/0\', …).',
    source: ITALIAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'Printed footnote markers are preserved verbatim: \'75/18 Gun*\' and \'ParaArt***\' print \'*\'/\'***\' on the type name; the 75/27 Gun Anti-Armor cell prints \'2**\' → antiArmor { value: 2, parenthesized: false } with printedAntiArmor \'2**\'. Per the footnote paragraph (ITALIAN_TANK_GUN_FOOTNOTE_TEXT): * = Semonvente self-propelled 75/18 gun; ** = the 75/27 guns have an anti-armor rating of zero until the first Operations Stage in Jan of 11942 (Game-Turn 63) — printed \'11942\' sic, preserved as printed; *** = comprised of 81mm mortars and light (37mm, etc.) anti-tank guns, the only Italian Gun Weapons System that may be airdropped. The **** marker belongs to the out-of-scope \'1\' Light anti-air row.',
    source: ITALIAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'BAR cells are preserved exactly as printed: \'2R\' on CV 33(L3/35); \'1R\' on M 11/39, M 13/40 and 75/18 Gun*; \'0\' on L 6/40 and M14/41; \'–\' on all remaining gun rows (towed guns print no BAR). Fuel Rate prints plain numbers (1–2). Per the footnote, BAR = number of column shifts to the right (\'R\') or none (\'0\') when determining breakdown.',
    source: ITALIAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'Type names glyph-verified at 600 DPI on S1 PDF 172 and confirmed in both duplicate printings, transcribed exactly as printed: \'CV 33(L3/35)\', \'L 6/40\', \'M 11/39\', \'M 13/40\', \'M14/41\' (no space between M and 14), \'75/18 Gun-Howitzer\', \'149mm Vichy French\', and \'155mm Rimhailo(Fr.)\' — the printed spelling \'Rimhailo\' is preserved as printed in all three printings.',
    source: ITALIAN_TANK_GUN_SOURCES.chart,
  },
  {
    text: 'The footnote paragraph below the chart on S1 PDF 172 (lower page region) is transcribed verbatim in ITALIAN_TANK_GUN_FOOTNOTE_TEXT, including the column-key definitions (CPA, AA, Barrage, Vul, Armor Protection, Close Assault Off/Def, Fuel Rate, BAR), the \'–\' = Not applicable or zero and \'( )\' = may not use this rating if any units in the hex possess Ammo and non-parenthesized numbers for this rating conventions, and the *, **, ***, **** marker definitions; \'Semonvente\' and \'11942\' are printed sic and preserved as printed. The paragraph is identical in S6.5 PDF 28.',
    source: ITALIAN_TANK_GUN_SOURCES.chart,
  },
];

export function getItalianTankGunCharacteristics(type: string): ItalianTankGunCharacteristics {
  const entry = ITALIAN_TANK_GUN_CHARACTERISTICS.find(candidate => candidate.type === type);
  if (!entry) {
    throw new TypeError(`unknown or not yet transcribed Italian tank/gun type ${type}`);
  }
  return entry;
}

export function findItalianTankGunsBySection(section: ItalianTankGunSection): readonly ItalianTankGunCharacteristics[] {
  return ITALIAN_TANK_GUN_CHARACTERISTICS.filter(entry => entry.section === section);
}

export function validateItalianTankGunData(): string[] {
  const issues: string[] = [];
  const types = new Set<string>();
  for (const entry of ITALIAN_TANK_GUN_CHARACTERISTICS) {
    if (types.has(entry.type)) {
      issues.push(`duplicate Italian tank/gun type ${entry.type}`);
    }
    types.add(entry.type);
    if (!Number.isSafeInteger(entry.cpa) || entry.cpa <= 0) {
      issues.push(`${entry.type}: invalid CPA`);
    }
    if (!Number.isSafeInteger(entry.fuelRate) || entry.fuelRate < 0) {
      issues.push(`${entry.type}: invalid fuel rate`);
    }
    const sourcePairOk = entry.source.sourceId === 'S1' && entry.source.pdfPage === 172
      && entry.corroboratingSource.sourceId === 'S6.6' && entry.corroboratingSource.pdfPage === 29;
    if (!sourcePairOk) {
      issues.push(`${entry.type}: missing S1/172 + S6.6/29 source reference pair`);
    }
    if (!entry.source.reference.includes(`row "${entry.type}"`)) {
      issues.push(`${entry.type}: source reference missing row name`);
    }
  }
  const expectedTypes = [
    'CV 33(L3/35)', 'L 6/40', 'M 11/39', 'M 13/40', 'M14/41',
    '65/17 Gun', '75/18 Gun-Howitzer', '75/18 Gun*', '75/27 Gun', '100/17 Howitzer',
    '105/28 Gun', '149/13 Howitzer', 'ParaArt***', '149mm Vichy French', '155mm Rimhailo(Fr.)',
  ];
  for (const type of expectedTypes) {
    if (!types.has(type)) {
      issues.push(`missing required Italian tank/gun type ${type}`);
    }
  }
  return issues;
}
