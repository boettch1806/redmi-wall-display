import { buildAir } from './air.js';
import { buildAquarium } from './aquarium.js';
import { buildAttention } from './attention.js';
import { buildMarket } from './market.js';
import { buildNetwork } from './network.js';
import { buildNews } from './news.js';
import { buildPresence } from './presence.js';
import { readWasteHints } from './waste.js';

export function buildHousehold(entityMap) {
  return {
    attention: buildAttention(entityMap),
    presence: buildPresence(entityMap),
    aquarium: buildAquarium(entityMap),
    air: buildAir(entityMap),
    network: buildNetwork(entityMap),
    wasteHints: readWasteHints(entityMap),
    market: buildMarket(entityMap),
    news: buildNews(entityMap),
  };
}

export function householdSignature(household) {
  return JSON.stringify(household ?? null);
}
