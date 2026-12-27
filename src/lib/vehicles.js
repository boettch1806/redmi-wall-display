import { VEHICLES } from '../constants.js';
import { parseHaDate } from './datetime.js';
import { formatFixed, isMissingState, readNumber, readText } from './value.js';

const ZURICH = 'Europe/Zurich';
const LOCKED = new Set(['secured', 'locked']);
const CHARGE_ACTIVE = new Set(['chargingactive', 'charging']);
const CHARGE_LABEL = {
  chargingactive: 'Lädt',
  charging: 'Lädt',
  chargingpaused: 'Ladepause',
  chargingended: 'Geladen',
  chargingerror: 'Ladefehler',
  charginginterrupted: 'Laden unterbrochen',
  chargingdisrupted: 'Laden gestört',
  initialization: 'Laden startet',
};

function zurichParts(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZURICH,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const read = (type) => parts.find((part) => part.type === type)?.value;
  return {
    year: Number(read('year')),
    month: Number(read('month')),
    day: Number(read('day')),
    hour: read('hour'),
    minute: read('minute'),
  };
}

/** Instant of local midnight in Europe/Zurich for a YYYY-MM-DD calendar day. */
export function zurichMidnight(isoDay) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDay || '').trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  let utc = Date.UTC(year, month - 1, day, 0, 0, 0);
  for (let step = 0; step < 4; step += 1) {
    const parts = zurichParts(new Date(utc));
    const seen = Date.UTC(parts.year, parts.month - 1, parts.day, Number(parts.hour), Number(parts.minute));
    const wanted = Date.UTC(year, month - 1, day, 0, 0);
    const delta = wanted - seen;
    if (delta === 0) return new Date(utc);
    utc += delta;
  }
  return new Date(utc);
}

export function formatTripTime(value) {
  const date = parseHaDate(value);
  if (!date) return null;
  const parts = zurichParts(date);
  if (!parts.day || !parts.month || !parts.hour || !parts.minute) return null;
  const day = String(parts.day).padStart(2, '0');
  const month = String(parts.month).padStart(2, '0');
  return `${day}.${month}. ${parts.hour}:${parts.minute}`;
}

export function vehiclePlace(state) {
  if (isMissingState(state)) return null;
  const text = String(state).trim();
  const key = text.toLowerCase();
  if (key === 'home') return 'Zuhause';
  if (key === 'arbeit') return 'Arbeit';
  if (key === 'not_home') return 'Abwesend';
  return text;
}

export function doorView(state) {
  if (isMissingState(state)) return { label: null, ok: null };
  const key = String(state).trim().toLowerCase();
  if (LOCKED.has(key)) return { label: 'Verriegelt', ok: true };
  if (key === 'unlocked') return { label: 'Unverschlossen', ok: false };
  if (key === 'selective-locked' || key === 'selective_locked') return { label: 'Teilweise offen', ok: false };
  return { label: String(state).trim(), ok: false };
}

export function chargingView(state) {
  if (isMissingState(state)) return { active: false, label: null, tone: 'idle' };
  const key = String(state).trim().toLowerCase();
  if (key === 'nocharging' || key === 'not_charging' || key === 'disconnected') {
    return { active: false, label: null, tone: 'idle' };
  }
  const active = CHARGE_ACTIVE.has(key);
  const warn = key.includes('error') || key.includes('interrupt') || key.includes('disrupt');
  return {
    active,
    label: CHARGE_LABEL[key] || String(state).trim(),
    tone: warn ? 'warn' : active ? 'charge' : 'idle',
  };
}

export function formatKm(value, digits = 0) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const text = formatFixed(value, digits);
  return text == null ? null : `${text} km`;
}

export function formatKmAuto(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const digits = Number.isInteger(value) ? 0 : 1;
  return formatKm(value, digits);
}

export function formatPercent(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const text = formatFixed(value, 0);
  return text == null ? null : `${text} %`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Linear lease budget from start date through the inclusive end date.
 * `deltaKm` is planned minus driven: positive means under plan.
 */
export function leaseStatus(lease, odometerKm, now = new Date()) {
  if (!lease || typeof odometerKm !== 'number' || !Number.isFinite(odometerKm)) return null;
  const start = zurichMidnight(lease.start);
  const endDay = zurichMidnight(lease.end);
  if (!start || !endDay) return null;
  const endParts = zurichParts(endDay);
  const nextDay = new Date(Date.UTC(endParts.year, endParts.month - 1, endParts.day + 1));
  const endExclusive = zurichMidnight(
    `${nextDay.getUTCFullYear()}-${String(nextDay.getUTCMonth() + 1).padStart(2, '0')}-${String(nextDay.getUTCDate()).padStart(2, '0')}`
  );
  if (!endExclusive) return null;
  const startMs = start.getTime();
  const endMs = endExclusive.getTime();
  const duration = endMs - startMs;
  if (duration <= 0) return null;

  const elapsed = clamp(now.getTime() - startMs, 0, duration);
  const fraction = elapsed / duration;
  const plannedKm = lease.startKm + lease.totalKm * fraction;
  const drivenKm = odometerKm - lease.startKm;
  const deltaKm = plannedKm - drivenKm;
  const rounded = Math.round(deltaKm);
  let tone = 'ok';
  let label;
  if (rounded > 0) {
    label = `${formatFixed(rounded, 0)} km unter Plan`;
    tone = 'ok';
  } else if (rounded < 0) {
    label = `${formatFixed(Math.abs(rounded), 0)} km über Plan`;
    tone = 'warn';
  } else {
    label = 'im Plan';
    tone = 'ok';
  }

  return {
    plannedKm,
    drivenKm,
    deltaKm,
    label,
    tone,
    progress: clamp(drivenKm / lease.totalKm, 0, 1),
    plannedProgress: clamp((plannedKm - lease.startKm) / lease.totalKm, 0, 1),
    budgetText: `${formatFixed(lease.kmPerYear, 0)} km/Jahr`,
  };
}

/** Join a configured Home Assistant origin with a relative dashboard path. */
export function haDashboardUrl(haUrl, path) {
  const base = String(haUrl || '').trim();
  const suffix = String(path || '').trim();
  if (!base || !suffix.startsWith('/')) return null;
  try {
    const url = new URL(base);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return `${url.origin}${suffix}`;
  } catch {
    return null;
  }
}

function tripActive(entity) {
  if (!entity || isMissingState(entity.state)) return null;
  return entity.state === 'on';
}

function buildVehicle(spec, entityMap) {
  const map = entityMap || {};
  const odometer = readNumber(map[spec.odometer]?.state);
  const monthKm = readNumber(map[spec.monthKm]?.state);
  const range = readNumber(map[spec.range]?.state);
  const fuel = spec.fuel ? readNumber(map[spec.fuel]?.state) : null;
  const battery = spec.battery ? readNumber(map[spec.battery]?.state) : null;
  const doors = doorView(readText(map[spec.doors]) || map[spec.doors]?.state);
  const charging = spec.charging ? chargingView(map[spec.charging]?.state) : { active: false, label: null, tone: 'idle' };
  const driving = tripActive(map[spec.tripActive]);

  return {
    id: spec.id,
    label: spec.label,
    name: spec.name,
    kind: spec.kind,
    place: vehiclePlace(map[spec.tracker]?.state),
    driving,
    odometer,
    odometerText: formatKm(odometer, 0),
    monthKm,
    monthText: formatKmAuto(monthKm),
    lastTrip: formatTripTime(readText(map[spec.lastTrip])),
    fuel,
    fuelText: formatPercent(fuel),
    battery,
    batteryText: formatPercent(battery),
    range,
    rangeText: formatKm(range, 0),
    doors,
    charging,
    lease: spec.lease,
    logbookPath: spec.logbookPath,
  };
}

export function buildVehicles(entityMap) {
  return VEHICLES.map((spec) => buildVehicle(spec, entityMap));
}
