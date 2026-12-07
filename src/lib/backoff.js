/** Exponential backoff capped at 30s: 1s, 2s, 4s, 8s, 16s, 30s, 30s… */
export function retryDelayMs(attempt) {
  const n = Math.max(1, Math.floor(Number(attempt) || 1));
  return Math.min(30_000, 1000 * 2 ** Math.min(n - 1, 5));
}
