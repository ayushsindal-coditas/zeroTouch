import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPrices } from '../src/core/config.js';
import { estimateCostUsd } from '../src/factory/pricing.js';

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('estimateCostUsd: cache reads are billed at the cache rate, not the input rate', () => {
  const p = loadPrices({});
  // 1M input of which 900k cache reads, 100k output, at $3 / $15 / $0.30
  near(estimateCostUsd({ input: 1_000_000, output: 100_000, cacheRead: 900_000 }, undefined, p), 0.3 + 0.27 + 1.5);
  near(estimateCostUsd({ input: 1_000_000, output: 0 }, undefined, p), 3);
  assert.equal(estimateCostUsd(undefined, undefined, p), 0);
});

test('loadPrices: default rates, per-model overrides, bad values fall back', () => {
  const p = loadPrices({ COST_ESTIMATE_RATES: '1,2', MODEL_PRICES: '{"x/m":[10,20,1],"bad":["a"]}' });
  assert.deepEqual(p.default, { input: 1, output: 2, cacheRead: 0.1 });
  assert.deepEqual(p.models, { 'x/m': { input: 10, output: 20, cacheRead: 1 } });
  near(estimateCostUsd({ input: 1_000_000, output: 0 }, 'x/m', p), 10);
  near(estimateCostUsd({ input: 1_000_000, output: 0 }, 'other', p), 1);
  assert.deepEqual(loadPrices({ COST_ESTIMATE_RATES: 'nope', MODEL_PRICES: '{' }).default, { input: 3, output: 15, cacheRead: 0.3 });
});
