import { FORECAST_DAYS, FORECAST_HOURS } from '../constants.js';
import { dayDiff, formatDay, formatHour, parseHaDate } from './datetime.js';
import { readNumber } from './value.js';

function temperature(entry, key) {
  const value = entry?.[key];
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return readNumber(value);
}

export function selectHourly(forecast, now, limit = FORECAST_HOURS) {
  const rows = [];
  for (const entry of forecast || []) {
    const time = parseHaDate(entry?.datetime);
    if (!time) continue;
    if (time.getTime() < now.getTime() - 30 * 60 * 1000) continue;
    const temp = temperature(entry, 'temperature');
    const probability = temperature(entry, 'precipitation_probability');
    rows.push({
      key: time.toISOString(),
      hour: formatHour(time),
      condition: entry?.condition || '',
      temperature: temp,
      probability: probability == null ? null : Math.round(probability),
    });
    if (rows.length >= limit) break;
  }
  return rows;
}

export function selectDaily(forecast, now, limit = FORECAST_DAYS) {
  const rows = [];
  for (const entry of forecast || []) {
    const time = parseHaDate(entry?.datetime);
    if (!time || dayDiff(time, now) < 0) continue;
    const high = temperature(entry, 'temperature');
    const low = temperature(entry, 'templow');
    rows.push({
      key: time.toISOString(),
      label: dayDiff(time, now) === 0 ? 'Heute' : formatDay(time).split(' ')[0],
      condition: entry?.condition || '',
      high,
      low,
      frost: typeof low === 'number' && low <= 0,
    });
    if (rows.length >= limit) break;
  }
  return rows;
}

export function frostRisk(hourly, daily) {
  for (const day of daily || []) {
    if (typeof day.low === 'number' && day.low <= 0) return true;
  }
  for (const hour of hourly || []) {
    if (typeof hour.temperature === 'number' && hour.temperature <= 0) return true;
  }
  return false;
}

export function forecastFromEvent(event) {
  if (Array.isArray(event)) return event;
  if (Array.isArray(event?.forecast)) return event.forecast;
  return null;
}

export function forecastFromService(result, entityId) {
  const response = result?.response ?? result;
  const bucket = response?.[entityId];
  if (Array.isArray(bucket?.forecast)) return bucket.forecast;
  if (Array.isArray(bucket)) return bucket;
  return null;
}
