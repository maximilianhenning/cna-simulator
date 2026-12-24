export interface WilsonScoreInterval {
  readonly successes: number;
  readonly sampleSize: number;
  readonly proportion: number;
  readonly lowerBound: number;
  readonly upperBound: number;
  readonly confidenceLevel: 0.95;
}

const Z_95 = 1.959963984540054;

export function wilsonScoreInterval95(successes: number, sampleSize: number): WilsonScoreInterval | null {
  assertNonNegativeInteger(sampleSize, 'sampleSize');
  assertNonNegativeInteger(successes, 'successes');
  if (successes > sampleSize) {
    throw new RangeError(`successes ${successes} cannot exceed sampleSize ${sampleSize}`);
  }
  if (sampleSize === 0) {
    return null;
  }
  const proportion = successes / sampleSize;
  const zSquared = Z_95 * Z_95;
  const denominator = 1 + zSquared / sampleSize;
  const center = (proportion + zSquared / (2 * sampleSize)) / denominator;
  const margin = Z_95 * Math.sqrt(
    proportion * (1 - proportion) / sampleSize + zSquared / (4 * sampleSize * sampleSize),
  ) / denominator;
  return {
    successes,
    sampleSize,
    proportion,
    lowerBound: successes === 0 ? 0 : Math.max(0, center - margin),
    upperBound: successes === sampleSize ? 1 : Math.min(1, center + margin),
    confidenceLevel: 0.95,
  };
}

function assertNonNegativeInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative safe integer; received ${value}`);
  }
}
