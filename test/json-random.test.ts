import assert from 'node:assert/strict';
import test from 'node:test';

import {
  canonicalJson,
  cloneJson,
  createAction,
  deepFreeze,
  hashJson,
  SeededRandom,
  validateAction,
} from '../src/index.js';

test('canonical JSON sorts object keys and preserves array order', () => {
  const value = { b: [true, null, { c: 'x', a: 1 }], a: 1 };
  assert.equal(canonicalJson(value), '{"a":1,"b":[true,null,{"a":1,"c":"x"}]}');
  assert.equal(hashJson(value), hashJson({ a: 1, b: [true, null, { a: 1, c: 'x' }] }));
});

test('canonical JSON rejects values that cannot be saved deterministically', () => {
  assert.throws(() => canonicalJson({ value: undefined }), /undefined/);
  assert.throws(() => canonicalJson({ value: Number.NaN }), /non-finite/);
  assert.throws(() => canonicalJson({ value: new Date(0) }), /plain JSON object/);
  assert.throws(() => canonicalJson(1n), /non-JSON type bigint/);
});

test('JSON clones are deep and frozen values reject mutation', () => {
  const original = { nested: { values: [1, 2, 3] } };
  const clone = cloneJson(original);
  assert.deepEqual(clone, original);
  assert.notEqual(clone.nested, original.nested);
  const frozen = deepFreeze(original);
  assert.throws(() => {
    frozen.nested.values.push(4);
  }, TypeError);
});

test('action IDs are stable across payload key order and detect tampering', () => {
  const first = createAction({
    ruleId: 'synthetic.increment',
    type: 'increment',
    actor: 'axis',
    payload: { amount: 2, unit: 'u1' },
  });
  const second = createAction({
    ruleId: 'synthetic.increment',
    type: 'increment',
    actor: 'axis',
    payload: { unit: 'u1', amount: 2 },
  });
  assert.equal(first.id, second.id);
  assert.equal(first.id.length, 64);
  assert.doesNotThrow(() => validateAction(first));
  assert.throws(() => validateAction({ ...first, payload: { amount: 3, unit: 'u1' } }), /ID does not match/);
  assert.notEqual(first.id, createAction({ ...first, actor: 'commonwealth' }).id);
});

test('seeded RNG matches the golden SHA-256 counter vector', () => {
  const random = new SeededRandom('golden-seed');
  const expected = [3639137275, 1432361227, 3356582966, 2595458413, 2981339582];
  assert.deepEqual(Array.from({ length: 5 }, () => random.nextUint32()), expected);
  assert.deepEqual(random.getState(), { seed: 'golden-seed', drawCount: 5 });
});

test('RNG save/restore and dice rolls are deterministic and bounded', () => {
  const random = new SeededRandom('repeatable');
  const first = random.dice(20);
  const checkpoint = random.getState();
  const expectedContinuation = random.dice(20);
  const restored = new SeededRandom(checkpoint);
  assert.deepEqual(restored.dice(20), expectedContinuation);
  assert.deepEqual(new SeededRandom('repeatable').dice(20), first);
  assert.ok([...first, ...expectedContinuation].every(value => value >= 1 && value <= 6));
  assert.notDeepEqual(new SeededRandom('different').dice(20), first);
});

test('RNG rejects invalid state and bounds', () => {
  assert.throws(() => new SeededRandom(''), /seed/);
  assert.throws(() => new SeededRandom({ seed: 'x', drawCount: -1 }), /drawCount/);
  const random = new SeededRandom('x');
  assert.throws(() => random.int(0), /sides/);
  assert.throws(() => random.dice(-1), /count/);
  assert.deepEqual(random.dice(0), []);
});
