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

const CRYPTO_SIGNAL = /\b(STRONG BUY|GATE OPEN|NEAR GATE)\b/gi;

export function cryptoScanTone(text) {
  const value = String(text || '');
  if (/\bSTRONG BUY\b/i.test(value) || /\bGATE OPEN\b/i.test(value)) return 'buy';
  if (/\bNEAR GATE\b/i.test(value)) return 'near';
  return 'neutral';
}

export function cryptoScanParts(text) {
  const source = String(text || '');
  if (!source) return [];
  const parts = [];
  const pattern = new RegExp(CRYPTO_SIGNAL.source, CRYPTO_SIGNAL.flags);
  let last = 0;
  let match = pattern.exec(source);
  while (match) {
    if (match.index > last) parts.push({ text: source.slice(last, match.index), tone: 'plain' });
    const key = match[1].toUpperCase();
    parts.push({ text: match[1], tone: key === 'NEAR GATE' ? 'near' : 'buy' });
    last = match.index + match[1].length;
    match = pattern.exec(source);
  }
  if (last < source.length) parts.push({ text: source.slice(last), tone: 'plain' });
  return parts;
}

export function parseCryptoScan(text) {
  if (!text) return null;
  const raw = String(text).trim();
  if (!raw) return null;
  return {
    raw,
    tone: cryptoScanTone(raw),
    parts: cryptoScanParts(raw),
  };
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
    cryptoScan: parseCryptoScan(readText(map[MARKET_ENTITIES.cryptoScan])),
  };
}
