import assert from 'node:assert/strict';
import test from 'node:test';

import { wilsonScoreInterval95 } from '../src/index.js';

test('Wilson 95 percent intervals handle empty and extreme samples without misleading bounds', () => {
  assert.equal(wilsonScoreInterval95(0, 0), null);
  const none = wilsonScoreInterval95(0, 10);
  assert.ok(none);
  assert.equal(none.proportion, 0);
  assert.equal(none.lowerBound, 0);
  assert.ok(Math.abs(none.upperBound - 0.2775327998628892) < 1e-12);
  assert.equal(none.confidenceLevel, 0.95);
  const all = wilsonScoreInterval95(10, 10);
  assert.ok(all);
  assert.equal(all.proportion, 1);
  assert.ok(Math.abs(all.lowerBound - 0.7224672001371107) < 1e-12);
  assert.equal(all.upperBound, 1);
});

test('Wilson 95 percent intervals match independent calculations and complementary symmetry', () => {
  const interval = wilsonScoreInterval95(5, 10);
  assert.ok(interval);
  assert.equal(interval.successes, 5);
  assert.equal(interval.sampleSize, 10);
  assert.equal(interval.proportion, 0.5);
  assert.ok(Math.abs(interval.lowerBound - 0.236593090512564) < 1e-12);
  assert.ok(Math.abs(interval.upperBound - 0.7634069094874361) < 1e-12);
  const symmetric = wilsonScoreInterval95(15, 20);
  assert.ok(symmetric);
  assert.ok(Math.abs(symmetric.lowerBound - (1 - wilsonScoreInterval95(5, 20)!.upperBound)) < 1e-12);
});

test('Wilson intervals reject invalid counts', () => {
  assert.throws(() => wilsonScoreInterval95(-1, 10), /successes/);
  assert.throws(() => wilsonScoreInterval95(1, -1), /sampleSize/);
  assert.throws(() => wilsonScoreInterval95(11, 10), /cannot exceed/);
  assert.throws(() => wilsonScoreInterval95(1.5, 10), /successes/);
  assert.throws(() => wilsonScoreInterval95(1, Number.NaN), /sampleSize/);
});
