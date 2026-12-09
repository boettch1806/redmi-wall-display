import {
  VACUUM_ENTITY_ID,
  VACUUM_ROOMS,
  VACUUM_SENSORS,
  VACUUM_SHORTCUTS,
} from '../constants.js';

const MISSING = new Set(['', 'unknown', 'unavailable', 'none', 'null']);
const OK_ERRORS = new Set(['', 'none', 'no_error', 'ok', 'unknown', 'unavailable', 'null']);

const STATUS = {
  docked: { label: 'Station', tone: 'docked' },
  charging: { label: 'Station', tone: 'docked' },
  cleaning: { label: 'Reinigt', tone: 'cleaning' },
  paused: { label: 'Pausiert', tone: 'paused' },
  returning: { label: 'Fährt zurück', tone: 'returning' },
  error: { label: 'Fehler', tone: 'error' },
  idle: { label: 'Bereit', tone: 'idle' },
  unavailable: { label: 'Nicht verfügbar', tone: 'unknown' },
  unknown: { label: 'Unbekannt', tone: 'unknown' },
};

function cleanName(value) {
  return String(value || '').trim();
}

function percent(value) {
  if (value == null) return null;
  const text = String(value).trim().toLowerCase();
  if (MISSING.has(text)) return null;
  const number = Number(text);
  if (!Number.isFinite(number)) return null;
  return Math.max(0, Math.min(100, Math.round(number)));
}

export function parseVacuumRooms(roomsAttribute, fallback = VACUUM_ROOMS) {
  const parsed = [];
  const seen = new Set();
  const push = (room) => {
    const id = Number(room?.id);
    const name = cleanName(room?.name);
    if (!Number.isInteger(id) || !name || seen.has(id)) return;
    seen.add(id);
    parsed.push({ id, name });
  };

  let source = roomsAttribute;
  if (typeof source === 'string') {
    try {
      source = JSON.parse(source);
    } catch {
      source = null;
    }
  }

  const maps = source && typeof source === 'object' ? (Array.isArray(source) ? source : Object.values(source)) : [];
  for (const map of maps) {
    const list = Array.isArray(map) ? map : map?.rooms || map?.segments;
    if (!Array.isArray(list)) continue;
    for (const room of list) push(room);
  }

  if (parsed.length) return parsed;
  return fallback.map((room) => ({ id: room.id, name: room.name }));
}

export function orderedSegmentIds(selectedIds, rooms) {
  const known = new Set(rooms.map((room) => room.id));
  const segments = [];
  for (const id of selectedIds || []) {
    const numeric = Number(id);
    if (!known.has(numeric) || segments.includes(numeric)) continue;
    segments.push(numeric);
  }
  return segments;
}

export function shortcutLabel(entity, fallback) {
  const named = cleanName(entity?.attributes?.name);
  if (named) return named;
  const friendly = cleanName(entity?.attributes?.friendly_name);
  if (friendly) return friendly;
  return fallback;
}

export function errorDetail(entity) {
  const raw = cleanName(entity?.state);
  if (OK_ERRORS.has(raw.toLowerCase())) return '';
  return raw.replace(/_/g, ' ');
}

export function maintenanceDue(entity) {
  return String(entity?.state || '').toLowerCase() === 'on';
}

export function vacuumStatus(state, errorSensor) {
  const detail = errorDetail(errorSensor);
  const key = String(state || '').toLowerCase();
  if (key === 'error' || detail) {
    return { label: 'Fehler', tone: 'error', detail };
  }
  const known = STATUS[key];
  if (known) return { ...known, detail: '' };
  if (!key) return { label: 'Kein Saugroboter', tone: 'unknown', detail: '' };
  return { label: key, tone: 'unknown', detail: '' };
}

export function vacuumActions(state) {
  const key = String(state || '').toLowerCase();
  const cleaning = key === 'cleaning';
  const paused = key === 'paused';
  const returning = key === 'returning';
  const docked = key === 'docked' || key === 'charging';
  const unavailable = key === 'unavailable' || key === '';
  return {
    start: !unavailable && !cleaning && !returning,
    startLabel: paused ? 'Weiter' : 'Start',
    pause: !unavailable && (cleaning || returning),
    returnToBase: !unavailable && !docked && !returning,
  };
}

export function currentRoomLabel(state, roomSensor, vacuum, rooms) {
  if (String(state || '').toLowerCase() !== 'cleaning') return '';
  const raw = cleanName(roomSensor?.state);
  if (raw && !MISSING.has(raw.toLowerCase())) return raw;
  const segment = Number(vacuum?.attributes?.current_segment);
  const match = rooms.find((room) => room.id === segment);
  return match ? match.name : '';
}

export function readBattery(sensor, vacuum) {
  const fromSensor = percent(sensor?.state);
  if (fromSensor != null) return fromSensor;
  const attributes = vacuum?.attributes || {};
  return percent(attributes.battery_level ?? attributes.battery);
}

export function readProgress(state, vacuum) {
  if (String(state || '').toLowerCase() !== 'cleaning') return null;
  const value = percent(vacuum?.attributes?.cleaning_progress);
  if (value == null || value <= 0) return null;
  return value;
}

export function segmentCleanRequest(segmentIds) {
  return {
    domain: 'dreame_vacuum',
    service: 'vacuum_clean_segment',
    data: { segments: segmentIds.map((id) => Number(id)) },
    target: { entity_id: VACUUM_ENTITY_ID },
  };
}

export function vacuumCommandRequest(command) {
  const service = { start: 'start', pause: 'pause', return: 'return_to_base' }[command];
  return {
    domain: 'vacuum',
    service,
    data: { entity_id: VACUUM_ENTITY_ID },
  };
}

export function shortcutPressRequest(entityId) {
  return {
    domain: 'button',
    service: 'press',
    data: { entity_id: entityId },
  };
}

export function buildVacuum(entityMap = {}) {
  const vacuum = entityMap?.[VACUUM_ENTITY_ID] || null;
  const batterySensor = entityMap?.[VACUUM_SENSORS.battery] || null;
  const roomSensor = entityMap?.[VACUUM_SENSORS.currentRoom] || null;
  const errorSensor = entityMap?.[VACUUM_SENSORS.error] || null;
  const maintenance = entityMap?.[VACUUM_SENSORS.maintenance] || null;
  const state = vacuum?.state || '';
  const rooms = parseVacuumRooms(vacuum?.attributes?.rooms);
  const status = vacuumStatus(state, errorSensor);
  const shortcuts = VACUUM_SHORTCUTS.map((shortcut) => ({
    entityId: shortcut.entityId,
    label: shortcutLabel(entityMap?.[shortcut.entityId], shortcut.label),
  }));
  return {
    state,
    statusLabel: status.label,
    tone: status.tone,
    errorText: status.detail,
    battery: readBattery(batterySensor, vacuum),
    currentRoom: currentRoomLabel(state, roomSensor, vacuum, rooms),
    progress: readProgress(state, vacuum),
    maintenanceDue: maintenanceDue(maintenance),
    rooms,
    shortcuts,
    actions: vacuumActions(state),
  };
}

export function vacuumSignature(model) {
  if (!model) return '';
  return [
    model.state || '',
    model.statusLabel || '',
    model.tone || '',
    model.errorText || '',
    model.battery ?? '',
    model.currentRoom || '',
    model.progress ?? '',
    model.maintenanceDue ? '1' : '0',
    (model.rooms || []).map((room) => `${room.id}:${room.name}`).join(','),
    (model.shortcuts || []).map((shortcut) => `${shortcut.entityId}:${shortcut.label}`).join(','),
  ].join('\u001f');
}
