import type { DieRoller } from '../engine/random.js';
import { otherSide } from '../engine/types.js';
import type { Side } from '../engine/types.js';
import { SECTION_60_CAMPAIGN_MODIFIERS } from './campaign.js';
import type { SourceReference } from './campaign.js';

export interface InitiativeRatings {
  axis: number;
  commonwealth: number;
}

export interface AxisInitiativeSituation {
  rommelOnGameMaps: boolean;
  germanLandCombatUnitsOnGameMaps: boolean;
  rommelInGermanyThisTurn: boolean;
}

export interface InitiativeRound {
  axisDie: number;
  commonwealthDie: number;
  axisTotal: number;
  commonwealthTotal: number;
}

export interface InitiativeDetermination {
  turn: number;
  winner: Side;
  ratings: InitiativeRatings;
  rounds: readonly InitiativeRound[];
  predetermined: boolean;
}

export interface RommelInitiativeCheck {
  presentAtStart: boolean;
  dice: readonly number[];
  inGermany: boolean;
  axisRatingOverride: number | null;
}

export interface OperationStageOrder {
  playerA: Side;
  playerB: Side;
}

export const INITIATIVE_SOURCES = {
  rules: { sourceId: 'S1', pdfPage: 13, reference: '7.11-7.16' },
  ratings: { sourceId: 'S1', pdfPage: 97, reference: '7.2' },
  firstTurn: { sourceId: 'S1', pdfPage: 79, reference: '60.6' },
  rommel: { sourceId: 'S1', pdfPage: 42, reference: '31.0, Rommel beginning-of-Game-Turn check' },
} as const satisfies Record<string, SourceReference>;

export const INITIATIVE_DETERMINISTIC_DRAW_ORDER = ['axis', 'commonwealth'] as const;

export const INITIATIVE_RULE_IDS = {
  ratings: 'cna.7.2',
  determine: 'cna.7.14',
  declaration: 'cna.7.11',
  rommelCheck: 'cna.31.0.initiative',
} as const;

export function commonwealthInitiativeRating(turn: number): number {
  assertCampaignTurn(turn);
  if (turn <= 42) {
    return 3;
  }
  if (turn <= 90) {
    return 4;
  }
  return 5;
}

export function axisInitiativeRating(situation: AxisInitiativeSituation): number {
  if (typeof situation.rommelOnGameMaps !== 'boolean' ||
      typeof situation.germanLandCombatUnitsOnGameMaps !== 'boolean' ||
      typeof situation.rommelInGermanyThisTurn !== 'boolean') {
    throw new TypeError('Axis initiative situation flags must be boolean');
  }
  if (situation.rommelOnGameMaps && situation.rommelInGermanyThisTurn) {
    throw new RangeError('Rommel cannot be on the Game-Maps and in Germany for the same initiative determination');
  }
  if (situation.rommelInGermanyThisTurn) {
    return 3;
  }
  if (situation.rommelOnGameMaps) {
    return 6;
  }
  return situation.germanLandCombatUnitsOnGameMaps ? 3 : 1;
}

export function initiativeRatings(turn: number, axisSituation: AxisInitiativeSituation): InitiativeRatings {
  return {
    axis: axisInitiativeRating(axisSituation),
    commonwealth: commonwealthInitiativeRating(turn),
  };
}

export function checkRommelInitiative(presentAtStart: boolean, random: DieRoller): RommelInitiativeCheck {
  if (typeof presentAtStart !== 'boolean') {
    throw new TypeError('Rommel presentAtStart must be boolean');
  }
  if (!presentAtStart) {
    return { presentAtStart, dice: [], inGermany: false, axisRatingOverride: null };
  }
  const dice = [rollD6(random), rollD6(random)] as const;
  const inGermany = dice[0] + dice[1] === 12;
  return {
    presentAtStart,
    dice,
    inGermany,
    axisRatingOverride: inGermany ? 3 : null,
  };
}

export function determineInitiative(
  turn: number,
  ratings: InitiativeRatings,
  random: DieRoller,
): InitiativeDetermination {
  assertCampaignTurn(turn);
  assertInitiativeRating(ratings.axis, 'Axis');
  assertInitiativeRating(ratings.commonwealth, 'Commonwealth');
  if (turn === 1) {
    return {
      turn,
      winner: SECTION_60_CAMPAIGN_MODIFIERS.firstTurnInitiative,
      ratings: { ...ratings },
      rounds: [],
      predetermined: true,
    };
  }
  const rounds: InitiativeRound[] = [];
  for (;;) {
    const axisDie = rollD6(random);
    const commonwealthDie = rollD6(random);
    const axisTotal = axisDie + ratings.axis;
    const commonwealthTotal = commonwealthDie + ratings.commonwealth;
    rounds.push({ axisDie, commonwealthDie, axisTotal, commonwealthTotal });
    if (axisTotal !== commonwealthTotal) {
      return {
        turn,
        winner: axisTotal > commonwealthTotal ? 'axis' : 'commonwealth',
        ratings: { ...ratings },
        rounds,
        predetermined: false,
      };
    }
  }
}

export function declareOperationStageOrder(
  initiative: Side,
  choice: 'first' | 'last',
): OperationStageOrder {
  assertSide(initiative);
  if (choice !== 'first' && choice !== 'last') {
    throw new RangeError(`initiative choice must be 'first' or 'last'; received ${choice}`);
  }
  const other = otherSide(initiative);
  return choice === 'first'
    ? { playerA: initiative, playerB: other }
    : { playerA: other, playerB: initiative };
}

function rollD6(random: DieRoller): number {
  const value = random.die(6);
  if (!Number.isSafeInteger(value) || value < 1 || value > 6) {
    throw new RangeError(`D6 roll must be an integer from 1 to 6; received ${value}`);
  }
  return value;
}

function assertCampaignTurn(turn: number): void {
  if (!Number.isSafeInteger(turn) || turn < 1 || turn > 111) {
    throw new RangeError(`turn must be an integer from 1 to 111; received ${turn}`);
  }
}

function assertInitiativeRating(value: number, side: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${side} initiative rating must be a positive safe integer; received ${value}`);
  }
}

function assertSide(side: Side): void {
  if (side !== 'axis' && side !== 'commonwealth') {
    throw new RangeError(`invalid side ${side}`);
  }
}
