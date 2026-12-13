import { AQUARIUM_OUTLETS, AQUARIUM_PUMP_FAULT } from '../constants.js';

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

export function buildAquarium(entityMap) {
  const map = entityMap || {};
  return {
    outlets: AQUARIUM_OUTLETS.map((outlet) => ({
      id: outlet.id,
      label: outlet.label,
      switchId: outlet.switchId,
      on: onOff(map[outlet.switchId]),
    })),
    pumpFault: onOff(map[AQUARIUM_PUMP_FAULT]),
  };
}
