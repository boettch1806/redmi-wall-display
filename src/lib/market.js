import { MARKET_ENTITIES } from '../constants.js';
import { readText } from './value.js';

export function marketTone(view) {
  const key = String(view || '').trim().toLowerCase();
  if (key === 'kaufen') return 'buy';
  if (key === 'abwarten') return 'wait';
  return 'neutral';
}

export function parseSignals(text) {
  if (!text) return null;
  const match = /^(\d+)\s*\/\s*(\d+)$/.exec(String(text).trim());
  if (!match) return { raw: String(text).trim(), filled: null, total: null };
  const filled = Number(match[1]);
  const total = Number(match[2]);
  if (!Number.isInteger(filled) || !Number.isInteger(total) || total < 1 || total > 12 || filled < 0 || filled > total) {
    return { raw: String(text).trim(), filled: null, total: null };
  }
  return { raw: `${filled}/${total}`, filled, total };
}

export function buildMarket(entityMap) {
  const map = entityMap || {};
  const view = readText(map[MARKET_ENTITIES.view]);
  const signalsText = readText(map[MARKET_ENTITIES.signals]);
  return {
    btc: readText(map[MARKET_ENTITIES.btc]),
    view,
    tone: view ? marketTone(view) : 'neutral',
    signals: parseSignals(signalsText),
    spacex: readText(map[MARKET_ENTITIES.spacex]),
    anthropic: readText(map[MARKET_ENTITIES.anthropic]),
    updated: readText(map[MARKET_ENTITIES.updated]),
  };
}
