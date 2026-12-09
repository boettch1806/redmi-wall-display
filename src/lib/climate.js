import { CLIMATE_PLACES } from '../constants.js';

const MISSING = new Set(['unavailable', 'unknown', 'none', '']);

export function readMeasurement(entity) {
  const state = entity?.state;
  if (!entity || state == null || MISSING.has(String(state).trim().toLowerCase())) {
    return { value: null, unavailable: true };
  }
  const value = Number(String(state).trim());
  if (!Number.isFinite(value)) return { value: null, unavailable: true };
  return { value, unavailable: false };
}

export function formatTemperature(value) {
  if (value == null || !Number.isFinite(value)) return null;
  return value.toLocaleString('de-CH', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function formatHumidity(value) {
  if (value == null || !Number.isFinite(value)) return null;
  return Math.round(value).toLocaleString('de-CH', { maximumFractionDigits: 0 });
}

export function temperatureUnit(entity) {
  const unit = entity?.attributes?.unit_of_measurement;
  if (typeof unit !== 'string' || !unit.trim() || unit === '°C' || unit === 'C') return '°C';
  return unit.trim();
}

export function readClimate(entityMap, places = CLIMATE_PLACES) {
  return places.map((place) => {
    const temperatureEntity = entityMap?.[place.temperature] || null;
    const humidityEntity = entityMap?.[place.humidity] || null;
    const temperature = readMeasurement(temperatureEntity);
    const humidity = readMeasurement(humidityEntity);
    return {
      id: place.id,
      label: place.label,
      temperatureText: formatTemperature(temperature.value),
      humidityText: formatHumidity(humidity.value),
      temperatureUnavailable: temperature.unavailable,
      humidityUnavailable: humidity.unavailable,
      unit: temperatureUnit(temperatureEntity),
    };
  });
}
