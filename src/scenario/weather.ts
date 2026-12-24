import type { DieRoller } from '../engine/random.js';
import type { OperationsStage } from '../engine/types.js';
import type { SourceReference } from './campaign.js';

export type Season = 'spring' | 'summer' | 'fall' | 'winter';
export type Weather = 'normal' | 'hot' | 'sandstorm' | 'rainstorm';
export type MapSection = 'A' | 'B' | 'C' | 'D' | 'E';

export interface DieRange {
  first: number;
  last: number;
}

export interface WeatherTableRow {
  season: Season;
  printedGameTurnRanges: readonly (readonly [number, number])[];
  normal: DieRange;
  hot: DieRange | null;
  sandstorm: DieRange | null;
  rainstorm: DieRange | null;
  source: SourceReference;
}

export interface FoulWeatherLocation {
  die: number;
  mapSections: readonly MapSection[];
}

export interface WeatherDetermination {
  turn: number;
  operationStage: OperationsStage;
  season: Season;
  dice: readonly [number, number];
  weatherDie: number;
  weather: Weather;
  locationDie: number | null;
  foulWeatherMapSections: readonly MapSection[];
  mapWeather: Readonly<Record<MapSection, Weather>>;
  projectRulingIds: readonly string[];
}

export interface HexWeatherContext {
  mapSection: MapSection;
  nileDelta: boolean;
  mediterranean: boolean;
}

export const MAP_SECTIONS = ['A', 'B', 'C', 'D', 'E'] as const;

export const WEATHER_RULE_IDS = {
  determination: 'cna.29.1',
  table: 'cna.29.61',
  location: 'cna.29.7',
  hotAllMaps: 'cna.29.31',
  sandstormDelta: 'cna.29.41',
  sandstormMediterranean: 'cna.29.46',
  rainstormMediterranean: 'cna.29.52',
} as const;

export const WEATHER_SOURCES = {
  rules: { sourceId: 'S1', pdfPage: 41, reference: '29.1-29.7' },
  table: { sourceId: 'S1', pdfPage: 101, reference: '29.61' },
  locations: { sourceId: 'S1', pdfPage: 103, reference: '29.7' },
  addenda: { sourceId: 'S4', pdfPage: 2, reference: '29.1 and 29.61' },
} as const satisfies Record<string, SourceReference>;

export const WEATHER_TABLE: readonly WeatherTableRow[] = [
  {
    season: 'spring',
    printedGameTurnRanges: [[1, 12], [49, 60], [97, 108]],
    normal: { first: 11, last: 42 },
    hot: { first: 43, last: 55 },
    sandstorm: { first: 56, last: 64 },
    rainstorm: { first: 65, last: 66 },
    source: WEATHER_SOURCES.table,
  },
  {
    season: 'summer',
    printedGameTurnRanges: [[13, 24], [61, 72], [109, 110]],
    normal: { first: 11, last: 23 },
    hot: { first: 24, last: 55 },
    sandstorm: { first: 56, last: 66 },
    rainstorm: null,
    source: WEATHER_SOURCES.table,
  },
  {
    season: 'fall',
    printedGameTurnRanges: [[25, 36], [73, 84]],
    normal: { first: 11, last: 35 },
    hot: { first: 36, last: 54 },
    sandstorm: { first: 55, last: 61 },
    rainstorm: { first: 62, last: 66 },
    source: WEATHER_SOURCES.table,
  },
  {
    season: 'winter',
    printedGameTurnRanges: [[37, 48], [85, 96]],
    normal: { first: 11, last: 52 },
    hot: null,
    sandstorm: null,
    rainstorm: { first: 53, last: 66 },
    source: WEATHER_SOURCES.table,
  },
];

export const FOUL_WEATHER_LOCATION_TABLE: readonly FoulWeatherLocation[] = [
  { die: 1, mapSections: ['A', 'B'] },
  { die: 2, mapSections: ['C', 'D'] },
  { die: 3, mapSections: ['D', 'E'] },
  { die: 4, mapSections: ['B', 'C'] },
  { die: 5, mapSections: ['B', 'D'] },
  { die: 6, mapSections: ['B', 'C', 'D'] },
];

export const WEATHER_EXEMPT_AREAS = ['malta', 'italy', 'sicily', 'crete', 'tunisia-tripoli'] as const;

export const WEATHER_PROJECT_RULINGS = {
  'SI-007': {
    turn: 111,
    season: 'winter',
    resolution: 'User-directed project ruling: apply the season-named rows using Case 29.1 under Addenda Case 29.61, ignore the backwards printed Game-Turn columns, and treat final Game-Turn 111 as Winter. This is not official errata.',
    source: WEATHER_SOURCES.addenda,
  },
} as const;

export function seasonForGameTurn(turn: number): Season {
  assertCampaignTurn(turn);
  const turnWithinCycle = ((turn - 1) % 48) + 1;
  if (turnWithinCycle <= 12) {
    return 'fall';
  }
  if (turnWithinCycle <= 24) {
    return 'winter';
  }
  if (turnWithinCycle <= 36) {
    return 'spring';
  }
  return 'summer';
}

export function weatherDieValue(dice: readonly number[]): number {
  if (dice.length !== 2) {
    throw new RangeError(`weather requires exactly two sequential dice; received ${dice.length}`);
  }
  const first = dice[0];
  const second = dice[1];
  if (first === undefined || second === undefined) {
    throw new RangeError('weather requires exactly two sequential dice');
  }
  assertD6(first);
  assertD6(second);
  return first * 10 + second;
}

export function weatherForDice(season: Season, dice: readonly number[]): Weather {
  const row = weatherRow(season);
  const value = weatherDieValue(dice);
  const matches = weatherMatches(row, value);
  if (matches.length !== 1) {
    throw new RangeError(`Weather table must classify ${season} die ${value} exactly once; received ${matches.length} matches`);
  }
  return matches[0] as Weather;
}

export function determineWeather(
  turn: number,
  operationStage: OperationsStage,
  random: DieRoller,
): WeatherDetermination {
  const season = seasonForGameTurn(turn);
  if (operationStage !== 1 && operationStage !== 2 && operationStage !== 3) {
    throw new RangeError(`invalid Operations Stage ${operationStage}`);
  }
  const dice = [rollD6(random), rollD6(random)] as const;
  const weatherDie = weatherDieValue(dice);
  const weather = weatherForDice(season, dice);
  const mapWeather: Record<MapSection, Weather> = {
    A: 'normal',
    B: 'normal',
    C: 'normal',
    D: 'normal',
    E: 'normal',
  };
  let locationDie: number | null = null;
  let foulWeatherMapSections: readonly MapSection[] = [];
  if (weather === 'hot') {
    for (const section of MAP_SECTIONS) {
      mapWeather[section] = 'hot';
    }
  } else if (weather === 'sandstorm' || weather === 'rainstorm') {
    locationDie = rollD6(random);
    const location = FOUL_WEATHER_LOCATION_TABLE.find(entry => entry.die === locationDie);
    if (!location) {
      throw new RangeError(`No foul-weather location for die ${locationDie}`);
    }
    foulWeatherMapSections = location.mapSections;
    for (const section of location.mapSections) {
      mapWeather[section] = weather;
    }
  }
  return {
    turn,
    operationStage,
    season,
    dice,
    weatherDie,
    weather,
    locationDie,
    foulWeatherMapSections,
    mapWeather,
    projectRulingIds: turn === WEATHER_PROJECT_RULINGS['SI-007'].turn ? ['SI-007'] : [],
  };
}

export function weatherForHex(weather: Weather, context: HexWeatherContext): Weather {
  assertMapSection(context.mapSection);
  if (typeof context.nileDelta !== 'boolean' || typeof context.mediterranean !== 'boolean') {
    throw new TypeError('Hex weather context flags must be boolean');
  }
  if (context.nileDelta && context.mapSection !== 'E') {
    throw new RangeError('Nile Delta hexes must be on Game-Map E');
  }
  if (!['normal', 'hot', 'sandstorm', 'rainstorm'].includes(weather)) {
    throw new RangeError(`invalid weather ${weather}`);
  }
  if (weather === 'sandstorm' && ((context.nileDelta && context.mapSection === 'E') || context.mediterranean)) {
    return 'normal';
  }
  return weather;
}

export function findWeatherDataIssues(): string[] {
  const issues: string[] = [];
  for (const season of ['spring', 'summer', 'fall', 'winter'] as const) {
    const row = weatherRow(season);
    for (let first = 1; first <= 6; first += 1) {
      for (let second = 1; second <= 6; second += 1) {
        const value = first * 10 + second;
        const matches = weatherMatches(row, value);
        if (matches.length !== 1) {
          issues.push(`${season} die ${value} has ${matches.length} weather matches`);
        }
      }
    }
  }
  const locationDice = new Set<number>();
  for (const location of FOUL_WEATHER_LOCATION_TABLE) {
    if (locationDice.has(location.die)) {
      issues.push(`duplicate foul-weather location die ${location.die}`);
    }
    locationDice.add(location.die);
    if (location.mapSections.length === 0 || new Set(location.mapSections).size !== location.mapSections.length) {
      issues.push(`foul-weather location die ${location.die} has empty or duplicate map sections`);
    }
    for (const section of location.mapSections) {
      if (!MAP_SECTIONS.includes(section)) {
        issues.push(`foul-weather location die ${location.die} has invalid map section ${section}`);
      }
    }
  }
  for (let die = 1; die <= 6; die += 1) {
    if (!locationDice.has(die)) {
      issues.push(`missing foul-weather location die ${die}`);
    }
  }
  const expectedSeasons: Readonly<Record<number, Season>> = {
    1: 'fall',
    12: 'fall',
    13: 'winter',
    24: 'winter',
    25: 'spring',
    36: 'spring',
    37: 'summer',
    48: 'summer',
    49: 'fall',
    97: 'fall',
    108: 'fall',
    109: 'winter',
    110: 'winter',
    111: 'winter',
  };
  for (const [turnText, expected] of Object.entries(expectedSeasons)) {
    const turn = Number(turnText);
    const actual = seasonForGameTurn(turn);
    if (actual !== expected) {
      issues.push(`turn ${turn} season ${actual} does not match ${expected}`);
    }
  }
  return issues;
}

function weatherRow(season: Season): WeatherTableRow {
  const row = WEATHER_TABLE.find(entry => entry.season === season);
  if (!row) {
    throw new RangeError(`No weather table row for season ${season}`);
  }
  return row;
}

function weatherMatches(row: WeatherTableRow, value: number): Weather[] {
  const matches: Weather[] = [];
  for (const weather of ['normal', 'hot', 'sandstorm', 'rainstorm'] as const) {
    const range = row[weather];
    if (range !== null && value >= range.first && value <= range.last) {
      matches.push(weather);
    }
  }
  return matches;
}

function rollD6(random: DieRoller): number {
  const value = random.die(6);
  assertD6(value);
  return value;
}

function assertD6(value: number): void {
  if (!Number.isSafeInteger(value) || value < 1 || value > 6) {
    throw new RangeError(`D6 roll must be an integer from 1 to 6; received ${value}`);
  }
}

function assertCampaignTurn(turn: number): void {
  if (!Number.isSafeInteger(turn) || turn < 1 || turn > 111) {
    throw new RangeError(`turn must be an integer from 1 to 111; received ${turn}`);
  }
}

function assertMapSection(section: MapSection): void {
  if (!MAP_SECTIONS.includes(section)) {
    throw new RangeError(`invalid map section ${section}`);
  }
}
