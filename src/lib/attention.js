import {
  AQUARIUM_OUTLETS,
  AQUARIUM_PUMP_FAULT,
  BATTERY_ENTITIES,
  BATTERY_EXCLUDE,
  BATTERY_THRESHOLD_ENTITY_ID,
  DEFAULT_BATTERY_THRESHOLD,
  DOOR_ENTITY_ID,
  SMOKE_ENTITY_ID,
  UNIFI_DEVICES,
} from '../constants.js';
import { friendlyName } from './names.js';
import { readNumber } from './value.js';

const UNIFI_OK = new Set(['connected']);
const UNIFI_DANGER = new Set([
  'disconnected',
  'heartbeat_missed',
  'isolated',
  'inform_error',
  'adoption_failed',
]);

const UNIFI_LABEL = {
  connected: 'verbunden',
  disconnected: 'getrennt',
  pending: 'ausstehend',
  firmware_mismatch: 'Firmware',
  upgrading: 'Update',
  provisioning: 'Einrichtung',
  heartbeat_missed: 'keine Antwort',
  adopting: 'Übernahme',
  deleting: 'wird gelöscht',
  inform_error: 'Inform-Fehler',
  adoption_failed: 'Übernahme fehlgeschlagen',
  isolated: 'isoliert',
};

const MISSING = new Set(['unavailable', 'unknown', 'none', '']);

function missing(state) {
  if (state == null) return true;
  return MISSING.has(String(state).trim().toLowerCase());
}

export function batteryCandidates(entityMap) {
  const ids = new Set(BATTERY_ENTITIES);
  const excluded = new Set(BATTERY_EXCLUDE);
  for (const [id, entity] of Object.entries(entityMap || {})) {
    if (!id.startsWith('sensor.')) continue;
    const attributes = entity?.attributes || {};
    if (attributes.device_class !== 'battery') continue;
    const unit = attributes.unit_of_measurement;
    if (unit && unit !== '%') continue;
    ids.add(id);
  }
  for (const id of excluded) ids.delete(id);
  return [...ids].sort();
}

export function batteryShortName(entity) {
  const name = friendlyName(entity);
  const short = name
    .replace(/\s+batterie(stand)?$/i, '')
    .replace(/^hue\s+dimmer(\s+switch)?\s+/i, '')
    .trim();
  return short || name;
}

export function unifiPhrase(state) {
  const key = String(state || '').trim().toLowerCase();
  const phrase = UNIFI_LABEL[key] || String(state || '').trim();
  if (!phrase) return phrase;
  return phrase.charAt(0).toUpperCase() + phrase.slice(1);
}

export function buildAttention(entityMap) {
  const map = entityMap || {};
  const chips = [];
  const door = map[DOOR_ENTITY_ID];
  const smoke = map[SMOKE_ENTITY_ID];
  const thresholdEntity = map[BATTERY_THRESHOLD_ENTITY_ID];
  const batteries = batteryCandidates(map);
  const faults = [
    ...AQUARIUM_OUTLETS.map((outlet) => ({ id: outlet.faultId, label: outlet.label })),
    { id: AQUARIUM_PUMP_FAULT, label: 'Pumpe' },
  ];

  const seen =
    Boolean(door) ||
    Boolean(smoke) ||
    faults.some((fault) => map[fault.id]) ||
    UNIFI_DEVICES.some((device) => map[device.entityId]) ||
    batteries.some((id) => map[id]);

  if (!seen) return { ready: false, ok: false, chips: [] };

  if (smoke && !missing(smoke.state) && smoke.state === 'on') {
    chips.push({ id: 'smoke', tone: 'danger', label: 'Rauch', detail: 'Rauchmelder' });
  }
  if (door && !missing(door.state) && door.state === 'on') {
    chips.push({ id: 'door', tone: 'warn', label: 'Tür offen', detail: 'Wohnungstür' });
  }

  const activeFaults = faults.filter((fault) => map[fault.id]?.state === 'on');
  if (activeFaults.length) {
    chips.push({
      id: 'aquarium',
      tone: 'danger',
      label: `Aquarium ${activeFaults.map((fault) => fault.label).join(' · ')}`,
      detail: 'Störung',
    });
  }

  for (const device of UNIFI_DEVICES) {
    const entity = map[device.entityId];
    if (!entity || missing(entity.state)) continue;
    const key = String(entity.state).trim().toLowerCase();
    if (UNIFI_OK.has(key)) continue;
    chips.push({
      id: device.entityId,
      tone: UNIFI_DANGER.has(key) ? 'danger' : 'warn',
      label: `${device.label} ${unifiPhrase(entity.state)}`,
      detail: device.label,
    });
  }

  const threshold = readNumber(thresholdEntity?.state);
  const limit = threshold == null ? DEFAULT_BATTERY_THRESHOLD : threshold;
  const lows = [];
  for (const id of batteries) {
    const entity = map[id];
    if (!entity) continue;
    const percent = readNumber(entity.state);
    if (percent == null || percent >= limit) continue;
    lows.push({ label: batteryShortName(entity), percent: Math.round(percent) });
  }
  lows.sort((a, b) => a.percent - b.percent || a.label.localeCompare(b.label, 'de'));
  if (lows.length) {
    const shown = lows.slice(0, 3).map((item) => `${item.label} ${item.percent} %`);
    const label = lows.length > 3 ? `${lows.length} Batterien unter ${Math.round(limit)} %` : shown.join(' · ');
    chips.push({
      id: 'batteries',
      tone: 'warn',
      label,
      detail: lows.map((item) => `${item.label} ${item.percent} %`).join(', '),
    });
  }

  return { ready: true, ok: chips.length === 0, chips };
}
