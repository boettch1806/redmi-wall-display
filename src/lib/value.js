export const DASH = '\u2013';

const MISSING = new Set(['unavailable', 'unknown', 'none', 'null', '']);

export function isMissingState(state) {
  if (state == null) return true;
  const text = String(state).trim();
  if (!text || MISSING.has(text.toLowerCase())) return true;
  if (text === '-' || text === DASH || text === '\u2014' || text === '\u2212') return true;
  return false;
}

export function readText(entity) {
  if (!entity || isMissingState(entity.state)) return null;
  return String(entity.state).trim();
}

export function readNumber(state) {
  if (isMissingState(state)) return null;
  const value = Number(String(state).trim().replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

export function formatFixed(value, digits = 0) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return value.toLocaleString('de-CH', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function show(value) {
  if (value == null || value === '') return DASH;
  return value;
}
