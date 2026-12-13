import { AIR_ENTITIES } from '../constants.js';
import { formatFixed, readNumber, readText } from './value.js';

export function metricTone(kind, value) {
  if (typeof value !== 'number') return 'muted';
  if (kind === 'pm25') {
    if (value <= 15) return 'good';
    if (value <= 35) return 'warn';
    return 'bad';
  }
  if (kind === 'eco2') {
    if (value <= 800) return 'good';
    if (value <= 1200) return 'warn';
    return 'bad';
  }
  if (kind === 'filter') {
    if (value >= 30) return 'good';
    if (value >= 15) return 'warn';
    return 'bad';
  }
  return 'muted';
}

export function dishwasherView(state) {
  if (state == null) return { label: null, tone: 'muted' };
  const key = String(state).trim().toLowerCase();
  if (key === 'disconnected' || key === 'offline') return { label: 'Getrennt', tone: 'muted' };
  if (key === 'connected' || key === 'online') return { label: 'Verbunden', tone: 'good' };
  return { label: String(state).trim(), tone: 'muted' };
}

function measurement(entity, digits, unit) {
  const value = readNumber(entity?.state);
  const ownUnit = entity?.attributes?.unit_of_measurement;
  const suffix = typeof ownUnit === 'string' && ownUnit.trim() ? ownUnit.trim() : unit;
  const text = formatFixed(value, digits);
  return {
    value,
    text: text == null ? null : suffix ? `${text} ${suffix}` : text,
    tone: 'muted',
  };
}

export function buildAir(entityMap) {
  const map = entityMap || {};
  const pm25 = measurement(map[AIR_ENTITIES.pm25], 0, 'μg/m³');
  const eco2 = measurement(map[AIR_ENTITIES.eco2], 0, 'ppm');
  const filter = measurement(map[AIR_ENTITIES.filter], 0, '%');
  pm25.tone = metricTone('pm25', pm25.value);
  eco2.tone = metricTone('eco2', eco2.value);
  filter.tone = metricTone('filter', filter.value);
  const dish = dishwasherView(readText(map[AIR_ENTITIES.dishwasher]));
  return { pm25, eco2, filter, dishwasher: dish };
}
