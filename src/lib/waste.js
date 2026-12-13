import { WASTE_CALENDAR_ENTITY_ID, WASTE_LOOKAHEAD_DAYS, WASTE_SENSORS } from '../constants.js';
import { dayDiff, formatDay, parseHaDate } from './datetime.js';
import { isMissingState, readText } from './value.js';

const TYPES = [
  { id: 'christbaum', label: 'Christbaum', icon: 'tree', pattern: /christbaum|tannenbaum/i },
  { id: 'gruengut', label: 'Grüngut', icon: 'leaf', pattern: /gr[uü]ngut|gruengut/i },
  { id: 'kehricht', label: 'Kehricht', icon: 'trash', pattern: /kehricht|restm[uü]ll|hausm[uü]ll/i },
  { id: 'papier', label: 'Papier', icon: 'newspaper', pattern: /papier/i },
  { id: 'karton', label: 'Karton', icon: 'package', pattern: /karton/i },
  { id: 'metall', label: 'Metall', icon: 'recycle', pattern: /metall/i },
  { id: 'sperrgut', label: 'Sperrgut', icon: 'sofa', pattern: /sperrgut/i },
];

export function classifyWaste(summary) {
  const text = String(summary || '').trim();
  if (!text || isMissingState(text)) return null;
  for (const type of TYPES) {
    if (type.pattern.test(text)) return { id: type.id, label: type.label, icon: type.icon };
  }
  return { id: `other:${text.toLowerCase()}`, label: text, icon: 'calendar' };
}

export function splitWasteTypes(value) {
  if (isMissingState(value)) return [];
  const text = String(value).trim();
  if (/^keine$/i.test(text)) return [];
  return text
    .split(',')
    .map((part) => classifyWaste(part))
    .filter(Boolean);
}

function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function badgeFor(date, now) {
  const diff = dayDiff(date, now);
  const dateLabel = formatDay(date);
  if (diff === 0) return { highlight: 'today', badge: 'Heute', dateLabel };
  if (diff === 1) return { highlight: 'tomorrow', badge: 'Morgen', dateLabel };
  return { highlight: null, badge: dateLabel, dateLabel };
}

function pushType(pickup, type) {
  if (!type || pickup.types.some((item) => item.id === type.id)) return;
  pickup.types.push(type);
}

export function pickupsFromEvents(events, now, days = WASTE_LOOKAHEAD_DAYS) {
  const grouped = new Map();
  for (const event of events || []) {
    const when = parseHaDate(event?.start);
    if (!when) continue;
    const diff = dayDiff(when, now);
    if (diff < 0 || diff >= days) continue;
    const key = dateKey(when);
    let pickup = grouped.get(key);
    if (!pickup) {
      const badge = badgeFor(when, now);
      pickup = { key, ...badge, types: [] };
      grouped.set(key, pickup);
    }
    pushType(pickup, classifyWaste(event?.summary || event?.message || ''));
  }
  return [...grouped.values()].filter((pickup) => pickup.types.length);
}

export function readWasteHints(entityMap) {
  const map = entityMap || {};
  return {
    calendarSeen: Boolean(map[WASTE_CALENDAR_ENTITY_ID]),
    nextDate: readText(map[WASTE_SENSORS.nextDate]),
    nextTypes: readText(map[WASTE_SENSORS.nextTypes]),
    tomorrow: readText(map[WASTE_SENSORS.tomorrow]),
  };
}

export function pickupsFromSensors(hints, now) {
  if (!hints) return [];
  const grouped = new Map();
  const ensure = (date) => {
    const key = dateKey(date);
    let pickup = grouped.get(key);
    if (!pickup) {
      pickup = { key, ...badgeFor(date, now), types: [] };
      grouped.set(key, pickup);
    }
    return pickup;
  };

  const tomorrowText = hints.tomorrow;
  const tomorrowTypes = /^keine$/i.test(String(tomorrowText || '').trim()) ? [] : splitWasteTypes(tomorrowText);
  if (tomorrowTypes.length) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const pickup = ensure(tomorrow);
    for (const type of tomorrowTypes) pushType(pickup, type);
  }

  const next = parseHaDate(hints.nextDate);
  if (next && dayDiff(next, now) >= 0) {
    const pickup = ensure(next);
    for (const type of splitWasteTypes(hints.nextTypes)) pushType(pickup, type);
  }

  return [...grouped.values()].filter((pickup) => pickup.types.length).sort((a, b) => a.key.localeCompare(b.key));
}

export function buildWasteView({ status, events, hints, now }) {
  if (status === 'ready') {
    return { mode: 'calendar', pickups: pickupsFromEvents(events, now) };
  }
  if (status === 'missing' || status === 'error') {
    const pickups = pickupsFromSensors(hints, now);
    if (pickups.length) return { mode: 'sensors', pickups };
    return { mode: 'missing', pickups: [] };
  }
  return { mode: 'idle', pickups: [] };
}

export function eventsFromMessage(message) {
  if (Array.isArray(message)) return message;
  if (Array.isArray(message?.events)) return message.events;
  return null;
}

export function eventsFromService(result, entityId) {
  const response = result?.response ?? result;
  const bucket = response?.[entityId];
  if (Array.isArray(bucket?.events)) return bucket.events;
  if (Array.isArray(bucket)) return bucket;
  return null;
}
