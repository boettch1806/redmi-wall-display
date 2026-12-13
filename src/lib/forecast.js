import { FORECAST_DAYS, FORECAST_HOURS } from '../constants.js';
import { dayDiff, formatDay, formatHour, parseHaDate } from './datetime.js';
import { formatFixed, readNumber } from './value.js';

const WIND_DIRECTIONS = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];

function temperature(entry, key) {
  const value = entry?.[key];
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return readNumber(value);
}

export function windDirection(bearing) {
  if (typeof bearing !== 'number' || !Number.isFinite(bearing)) return null;
  const turns = ((bearing % 360) + 360) % 360;
  return WIND_DIRECTIONS[Math.round(turns / 45) % 8];
}

export function formatWind(speed, bearing) {
  if (typeof speed !== 'number' || !Number.isFinite(speed)) return null;
  const direction = windDirection(bearing);
  const text = `${Math.round(speed)} km/h`;
  return direction ? `${text} ${direction}` : text;
}

export function formatPrecipitation(mm) {
  if (typeof mm !== 'number' || !Number.isFinite(mm)) return null;
  const digits = mm > 0 && mm < 10 ? 1 : 0;
  const text = formatFixed(mm, digits);
  return text == null ? null : `${text} mm`;
}

export function selectHourly(forecast, now, limit = FORECAST_HOURS) {
  const rows = [];
  for (const entry of forecast || []) {
    const time = parseHaDate(entry?.datetime);
    if (!time) continue;
    if (time.getTime() < now.getTime() - 30 * 60 * 1000) continue;
    const temp = temperature(entry, 'temperature');
    const probability = temperature(entry, 'precipitation_probability');
    const rain = temperature(entry, 'precipitation');
    const wind = temperature(entry, 'wind_speed');
    const bearing = temperature(entry, 'wind_bearing');
    rows.push({
      key: time.toISOString(),
      hour: formatHour(time),
      condition: entry?.condition || '',
      temperature: temp,
      probability: probability == null ? null : Math.round(probability),
      precipitation: rain,
      precipitationText: formatPrecipitation(rain),
      windText: formatWind(wind, bearing),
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
    const rain = temperature(entry, 'precipitation');
    const wind = temperature(entry, 'wind_speed');
    const bearing = temperature(entry, 'wind_bearing');
    rows.push({
      key: time.toISOString(),
      label: dayDiff(time, now) === 0 ? 'Heute' : formatDay(time).split(' ')[0],
      dateLabel: formatDay(time),
      condition: entry?.condition || '',
      high,
      low,
      frost: typeof low === 'number' && low <= 0,
      precipitation: rain,
      precipitationText: formatPrecipitation(rain),
      windText: formatWind(wind, bearing),
    });
    if (rows.length >= limit) break;
  }
  return rows;
}

export function everyNth(rows, step = 2) {
  const list = Array.isArray(rows) ? rows : [];
  const n = Number(step);
  if (!Number.isInteger(n) || n <= 1) return list;
  return list.filter((_, index) => index % n === 0);
}

/** Millimetres when it is actually raining, otherwise a percent, otherwise nothing. */
export function precipLabel(slot) {
  if (!slot) return null;
  if (typeof slot.precipitation === 'number' && slot.precipitation > 0) return formatPrecipitation(slot.precipitation);
  if (typeof slot.probability === 'number' && slot.probability > 0) return `${slot.probability} %`;
  return null;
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
