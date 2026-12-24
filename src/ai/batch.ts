import type { EngineState, Side } from '../engine/types.js';
import type { Policy } from './policies.js';
import { runAutonomousGame } from './runner.js';
import type { AutonomousRunOptions, AutonomousRunReport, UnfinishedReason } from './runner.js';
import { wilsonScoreInterval95 } from './statistics.js';
import type { WilsonScoreInterval } from './statistics.js';

export interface AutonomousBatchOptions<S extends EngineState> extends Omit<AutonomousRunOptions<S>, 'policy' | 'seed'> {
  readonly seeds: readonly string[];
  readonly policyFactory: (seed: string) => Policy<S>;
  readonly codeRevision: string;
  readonly command: string;
  readonly rulesCoverageStatus: string;
  readonly limitations: readonly string[];
}

export interface BatchTotals {
  readonly actionsApplied: number;
  readonly illegalActionAttempts: number;
  readonly policyStalls: number;
  readonly randomDraws: number;
  readonly maximumTurnReached: number;
  readonly maximumActionsInOneRun: number;
}

export interface AutonomousBatchReport<S extends EngineState> {
  readonly scenarioId: string;
  readonly rulesVersion: string;
  readonly codeRevision: string;
  readonly command: string;
  readonly rulesCoverageStatus: string;
  readonly limitations: readonly string[];
  readonly seeds: readonly string[];
  readonly policyIds: readonly string[];
  readonly limits: {
    readonly maxActions: number;
    readonly maxIllegalActionAttempts: number;
    readonly maxConsecutivePassActions: number;
    readonly passActionTypes: readonly string[];
  };
  readonly sampleSize: number;
  readonly concludedSampleSize: number;
  readonly wins: Record<Side, number>;
  readonly losses: Record<Side, number>;
  readonly draws: number;
  readonly unfinished: number;
  readonly unfinishedReasons: Readonly<Record<UnfinishedReason, number>>;
  readonly axisWinRate: WilsonScoreInterval | null;
  readonly commonwealthWinRate: WilsonScoreInterval | null;
  readonly drawRate: WilsonScoreInterval | null;
  readonly unfinishedRate: WilsonScoreInterval | null;
  readonly totals: BatchTotals;
  readonly runs: readonly AutonomousRunReport<S>[];
}

export function runAutonomousBatch<S extends EngineState>(
  options: AutonomousBatchOptions<S>,
): AutonomousBatchReport<S> {
  validateBatchOptions(options);
  const maxIllegalActionAttempts = options.maxIllegalActionAttempts ?? 3;
  const maxConsecutivePassActions = options.maxConsecutivePassActions ?? 100;
  const passActionTypes = options.passActionTypes ?? ['pass'];
  const runs = options.seeds.map(seed => runAutonomousGame({
    module: options.module,
    policy: options.policyFactory(seed),
    seed,
    maxActions: options.maxActions,
    ...(options.maxIllegalActionAttempts === undefined ? {} : { maxIllegalActionAttempts: options.maxIllegalActionAttempts }),
    ...(options.maxConsecutivePassActions === undefined ? {} : { maxConsecutivePassActions: options.maxConsecutivePassActions }),
    ...(options.passActionTypes === undefined ? {} : { passActionTypes: options.passActionTypes }),
  }).report);
  const first = runs[0];
  if (!first) {
    throw new TypeError('batch requires at least one run');
  }

  const wins: Record<Side, number> = { axis: 0, commonwealth: 0 };
  const unfinishedReasons: Record<UnfinishedReason, number> = {
    'action-limit': 0,
    'no-legal-actions': 0,
    'illegal-action-limit': 0,
    'pass-limit': 0,
    'policy-error': 0,
  };
  let draws = 0;
  let unfinished = 0;
  for (const run of runs) {
    if (run.status === 'unfinished') {
      unfinished += 1;
      if (run.unfinishedReason === null) {
        throw new TypeError(`unfinished seed ${run.seed} has no reason`);
      }
      unfinishedReasons[run.unfinishedReason] += 1;
      continue;
    }
    if (run.winner === 'axis' || run.winner === 'commonwealth') {
      wins[run.winner] += 1;
    } else if (run.winner === 'draw') {
      draws += 1;
    } else {
      throw new TypeError(`concluded seed ${run.seed} has no winner`);
    }
  }
  const concludedSampleSize = runs.length - unfinished;
  return {
    scenarioId: first.scenarioId,
    rulesVersion: first.rulesVersion,
    codeRevision: options.codeRevision,
    command: options.command,
    rulesCoverageStatus: options.rulesCoverageStatus,
    limitations: options.limitations.slice(),
    seeds: options.seeds.slice(),
    policyIds: [...new Set(runs.map(run => run.policyId))].sort(),
    limits: {
      maxActions: options.maxActions,
      maxIllegalActionAttempts,
      maxConsecutivePassActions,
      passActionTypes: passActionTypes.slice(),
    },
    sampleSize: runs.length,
    concludedSampleSize,
    wins,
    losses: { axis: wins.commonwealth, commonwealth: wins.axis },
    draws,
    unfinished,
    unfinishedReasons,
    axisWinRate: wilsonScoreInterval95(wins.axis, concludedSampleSize),
    commonwealthWinRate: wilsonScoreInterval95(wins.commonwealth, concludedSampleSize),
    drawRate: wilsonScoreInterval95(draws, concludedSampleSize),
    unfinishedRate: wilsonScoreInterval95(unfinished, runs.length),
    totals: {
      actionsApplied: runs.reduce((total, run) => total + run.actionsApplied, 0),
      illegalActionAttempts: runs.reduce((total, run) => total + run.illegalActionAttempts, 0),
      policyStalls: runs.reduce((total, run) => total + run.policyStallCount, 0),
      randomDraws: runs.reduce((total, run) => total + run.randomDrawCount, 0),
      maximumTurnReached: Math.max(...runs.map(run => run.turn)),
      maximumActionsInOneRun: Math.max(...runs.map(run => run.actionsApplied)),
    },
    runs,
  };
}

function validateBatchOptions<S extends EngineState>(options: AutonomousBatchOptions<S>): void {
  if (!Array.isArray(options.seeds) || options.seeds.length === 0) {
    throw new TypeError('batch seeds must be a non-empty array');
  }
  if (new Set(options.seeds).size !== options.seeds.length) {
    throw new TypeError('batch seeds must be unique');
  }
  for (const seed of options.seeds) {
    if (typeof seed !== 'string' || seed.length === 0) {
      throw new TypeError('batch seeds must be non-empty strings');
    }
  }
  for (const key of ['codeRevision', 'command', 'rulesCoverageStatus'] as const) {
    if (typeof options[key] !== 'string' || options[key].length === 0) {
      throw new TypeError(`batch ${key} must be a non-empty string`);
    }
  }
  if (!Array.isArray(options.limitations) || options.limitations.some(item => typeof item !== 'string' || item.length === 0)) {
    throw new TypeError('batch limitations must be an array of non-empty strings');
  }
  if (typeof options.policyFactory !== 'function') {
    throw new TypeError('batch policyFactory must be a function');
  }
}
