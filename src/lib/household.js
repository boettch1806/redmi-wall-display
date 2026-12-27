import { buildAir } from './air.js';
import { buildAquarium } from './aquarium.js';
import { buildAttention } from './attention.js';
import { buildMarket } from './market.js';
import { buildNetwork } from './network.js';
import { buildNews } from './news.js';
import { buildPresence } from './presence.js';
import { buildVehicles } from './vehicles.js';
import { VACATION_MODE_ENTITY_ID } from '../constants.js';
import { readWasteHints } from './waste.js';

/** Urlaub switch: true/false, or null when the helper is missing or unavailable. */
export function readVacationMode(entityMap) {
  const state = entityMap?.[VACATION_MODE_ENTITY_ID]?.state;
  if (state === 'on') return true;
  if (state === 'off') return false;
  return null;
}

export function buildHousehold(entityMap) {
  return {
    vacationMode: readVacationMode(entityMap),
    attention: buildAttention(entityMap),
    presence: buildPresence(entityMap),
    aquarium: buildAquarium(entityMap),
    air: buildAir(entityMap),
    network: buildNetwork(entityMap),
    wasteHints: readWasteHints(entityMap),
    market: buildMarket(entityMap),
    news: buildNews(entityMap),
    vehicles: buildVehicles(entityMap),
  };
}

export function householdSignature(household) {
  return JSON.stringify(household ?? null);
}
