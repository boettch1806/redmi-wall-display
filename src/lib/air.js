import { AIR_ENTITIES, AIR_SENSORS } from '../constants.js';
import { formatFixed, readNumber, readText } from './value.js';

export function metricTone(kind, value) {
  if (typeof value !== 'number') return 'muted';
  if (kind === 'pm' || kind === 'pm25') {
    if (value <= 15) return 'good';
    if (value <= 35) return 'warn';
    return 'bad';
  }
  if (kind === 'eco2') {
    if (value <= 800) return 'good';
    if (value <= 1200) return 'warn';
    return 'bad';
  }
  if (kind === 'tvoc') {
    if (value <= 220) return 'good';
    if (value <= 660) return 'warn';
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

function sensorReading(spec, entity) {
  if (spec.text) {
    return { id: spec.id, label: spec.label, text: readText(entity), value: null, tone: 'muted' };
  }
  const measured = measurement(entity, spec.digits ?? 0, spec.unit);
  return {
    id: spec.id,
    label: spec.label,
    ...measured,
    tone: spec.tone ? metricTone(spec.tone, measured.value) : 'muted',
  };
}

export function buildAir(entityMap) {
  const map = entityMap || {};
  const readings = AIR_SENSORS.map((spec) => sensorReading(spec, map[AIR_ENTITIES[spec.id]]));
  const byId = Object.fromEntries(readings.map((reading) => [reading.id, reading]));
  const dish = dishwasherView(readText(map[AIR_ENTITIES.dishwasher]));
  return {
    readings,
    pm25: byId.pm25,
    eco2: byId.eco2,
    filter: byId.filter,
    dishwasher: dish,
  };
}
