import { AQUARIUM_OUTLETS, AQUARIUM_PUMP_FAULT } from '../constants.js';
import { dayDiff, formatDay, formatHour, parseHaDate } from './datetime.js';
import { formatFixed, readNumber } from './value.js';

const MISSING = new Set(['unavailable', 'unknown', 'none', '']);

function missing(state) {
  if (state == null) return true;
  return MISSING.has(String(state).trim().toLowerCase());
}

function onOff(entity) {
  if (!entity || missing(entity.state)) return null;
  if (entity.state === 'on') return true;
  if (entity.state === 'off') return false;
  return null;
}

export function formatPower(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const digits = Math.abs(value) > 0 && Math.abs(value) < 10 ? 1 : 0;
  const text = formatFixed(value, digits);
  return text == null ? null : `${text} W`;
}

export function nextChangeLabel(on, nextEvent, now) {
  const when = parseHaDate(nextEvent);
  if (!when || when.getTime() < now.getTime() - 60_000) return null;
  const prefix = on === true ? 'bis' : on === false ? 'ab' : 'um';
  const clock = formatHour(when);
  const diff = dayDiff(when, now);
  if (diff === 0) return `${prefix} ${clock}`;
  if (diff === 1) return `${prefix} morgen ${clock}`;
  if (diff > 1 && diff < 8) return `${prefix} ${formatDay(when)} ${clock}`;
  return `${prefix} ${clock}`;
}

export function buildAquarium(entityMap) {
  const map = entityMap || {};
  const outlets = AQUARIUM_OUTLETS.map((outlet) => {
    const power = readNumber(map[outlet.powerId]?.state);
    const schedule = map[outlet.scheduleId];
    const nextEvent = schedule?.attributes?.next_event;
    return {
      id: outlet.id,
      label: outlet.label,
      switchId: outlet.switchId,
      on: onOff(map[outlet.switchId]),
      powerText: formatPower(power),
      scheduleOn: onOff(schedule),
      nextEvent: nextEvent == null ? null : String(nextEvent),
      fault: onOff(map[outlet.faultId]),
    };
  });
  return {
    outlets,
    pumpFault: onOff(map[AQUARIUM_PUMP_FAULT]),
  };
}
