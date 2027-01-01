// The device retry delays editor and the retry status text (I66).
import { test } from './support/node-test.mjs';
import { createRequire } from 'node:module';

const cjs = createRequire(import.meta.url);
const assert = cjs('node:assert/strict');
const { loadSource } = cjs('./source-loader.cjs');

test('retry delays are edited in minutes', () => {
  const r = loadSource('src/composables/deviceRecovery.ts');

  // Spread: the loaded source's arrays come from another realm.
  assert.deepEqual([...r.parseRetryMinutes('1, 2, 0.5')], [60, 120, 30]);
  assert.equal(r.parseRetryMinutes('  '), null, 'empty is the node default');
  for (const invalid of ['0', '1,,2', 'x', '1441', Array(21).fill('1').join(',')])
    assert.equal(r.parseRetryMinutes(invalid), undefined, invalid);
  assert.equal(r.formatRetryMinutes([60, 30, 1800]), '1, 0.5, 30');
});

test('the retry status says what happens next', () => {
  const r = loadSource('src/composables/deviceRecovery.ts');

  assert.equal(r.recoveryText(null), '');
  assert.match(r.recoveryText({ attempt: 1, maxAttempts: 5, nextAttemptAt: 1798797600, gaveUp: false }), /^retry 2 of 5 at /);
  assert.equal(r.recoveryText({ attempt: 2, maxAttempts: 5, gaveUp: false }), 'retry 2 of 5 in progress');
  assert.equal(r.recoveryText({ attempt: 5, maxAttempts: 5, gaveUp: true }), 'gave up after 5 retries');
});
