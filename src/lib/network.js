import { NETWORK_CLIENTS, NEW_GUEST_DEVICES_ENTITY_ID, UNIFI_DEVICES } from '../constants.js';
import { unifiPhrase } from './attention.js';
import { readNumber } from './value.js';

const MISSING = new Set(['unavailable', 'unknown', 'none', '']);

function missing(state) {
  if (state == null) return true;
  return MISSING.has(String(state).trim().toLowerCase());
}

export function buildNetwork(entityMap) {
  const map = entityMap || {};
  const clients = NETWORK_CLIENTS.map((client) => ({
    id: client.entityId,
    label: client.label,
    count: readNumber(map[client.entityId]?.state),
  }));
  const devices = UNIFI_DEVICES.map((device) => {
    const entity = map[device.entityId];
    const state = entity?.state;
    const known = entity && !missing(state);
    const key = known ? String(state).trim().toLowerCase() : '';
    return {
      id: device.entityId,
      label: device.label,
      state: known ? key : null,
      phrase: known ? unifiPhrase(state) : null,
      ok: known ? key === 'connected' : null,
    };
  });
  return {
    clients,
    newGuests: readNumber(map[NEW_GUEST_DEVICES_ENTITY_ID]?.state),
    devices,
  };
}
