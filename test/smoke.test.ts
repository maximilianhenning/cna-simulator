import assert from 'node:assert/strict';
import test from 'node:test';

import { PROJECT_NAME } from '../src/index.js';

test('project scaffold loads', () => {
  assert.equal(PROJECT_NAME, 'cna-simulator');
});
