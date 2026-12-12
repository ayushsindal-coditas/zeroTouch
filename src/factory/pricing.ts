import type { Prices } from '../core/config.js';

/**
 * What a call would cost at paid rates. Used when the provider reports no cost (free models), so the run still
 * shows a meaningful figure. `input` includes `cacheRead`, which is billed at the cache rate instead.
 */
export function estimateCostUsd(
  tokens: { input: number; output: number; cacheRead?: number } | undefined,
  model: string | undefined,
  prices: Prices,
): number {
  if (!tokens) return 0;
  const rate = (model && prices.models[model]) || prices.default;
  const cache = Math.min(tokens.cacheRead ?? 0, tokens.input);
  return ((tokens.input - cache) * rate.input + cache * rate.cacheRead + tokens.output * rate.output) / 1e6;
}
