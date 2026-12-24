import { createHash } from 'node:crypto';

export interface RandomState {
  seed: string;
  drawCount: number;
}

export interface DieRoller {
  die(sides?: number): number;
}

export class SeededRandom implements DieRoller {
  private state: RandomState;

  constructor(state: RandomState | string) {
    this.state = typeof state === 'string' ? { seed: state, drawCount: 0 } : { ...state };
    validateRandomState(this.state);
  }

  getState(): RandomState {
    return { ...this.state };
  }

  nextUint32(): number {
    const digest = createHash('sha256')
      .update(`cna-simulator-rng-v1\0${this.state.seed}\0${this.state.drawCount}`, 'utf8')
      .digest();
    this.state.drawCount += 1;
    return digest.readUInt32BE(0);
  }

  int(sides: number): number {
    if (!Number.isSafeInteger(sides) || sides < 1 || sides > 0x1_0000_0000) {
      throw new RangeError(`sides must be an integer from 1 to 2^32; received ${sides}`);
    }
    if (sides === 1) {
      return 0;
    }
    const range = 0x1_0000_0000;
    const limit = range - (range % sides);
    let value: number;
    do {
      value = this.nextUint32();
    } while (value >= limit);
    return value % sides;
  }

  die(sides = 6): number {
    return this.int(sides) + 1;
  }

  dice(count: number, sides = 6): number[] {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError(`dice count must be a non-negative safe integer; received ${count}`);
    }
    return Array.from({ length: count }, () => this.die(sides));
  }
}

export function validateRandomState(state: RandomState): void {
  if (typeof state.seed !== 'string' || state.seed.length === 0) {
    throw new TypeError('RNG seed must be a non-empty string');
  }
  if (!Number.isSafeInteger(state.drawCount) || state.drawCount < 0) {
    throw new TypeError('RNG drawCount must be a non-negative safe integer');
  }
}
