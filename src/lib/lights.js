import { friendlyName, namesEqual, slugify } from './names.js';
import { lookupEntityMeta } from './registries.js';

const GROUP_MODEL = /\b(room|zone|grouped(?:[\s_-]?light)?)\b/i;

export function isGroupModel(model) {
  return GROUP_MODEL.test(model || '');
}

export function isUsefulLight(entity, registry) {
  if (!entity?.entity_id?.startsWith('light.')) return false;
  if (entity.entity_id.includes('browser_mod')) return false;
  if (entity.state === 'unavailable') return false;
  const entry = registry?.entities?.[entity.entity_id];
  if (entry?.hidden) return false;
  if (entry?.entity_category === 'diagnostic' || entry?.entity_category === 'config') return false;
  return true;
}

export function isRoomGroupLight({ entity, platform, device, areaName, siblingCount }) {
  if (isGroupModel(device?.model)) return true;
  if (!areaName || !siblingCount || siblingCount < 2) return false;
  if (!namesEqual(friendlyName(entity), areaName)) return false;
  if (entity?.entity_id !== `light.${slugify(areaName)}`) return false;
  if (platform && platform !== 'hue') return false;
  return true;
}

function byFriendlyName(a, b) {
  return friendlyName(a.entity).localeCompare(friendlyName(b.entity), 'de');
}

function legacyBoard(annotated) {
  const counts = {};
  for (const light of annotated) {
    const word = friendlyName(light.entity).split(/\s+/)[0] || '';
    if (word.length > 2) counts[word] = (counts[word] || 0) + 1;
  }
  const chips = Object.keys(counts)
    .filter((word) => counts[word] >= 2)
    .sort((a, b) => a.localeCompare(b, 'de'))
    .map((word) => ({ id: `prefix:${word}`, name: word }));

  const lightsByChip = { ALL: annotated.slice().sort(byFriendlyName) };
  for (const chip of chips) {
    lightsByChip[chip.id] = annotated
      .filter((light) => friendlyName(light.entity).startsWith(chip.name))
      .sort(byFriendlyName);
  }
  return { chips, lightsByChip };
}

function areaBoard(annotated) {
  const byArea = new Map();
  for (const light of annotated) {
    const key = light.areaId || '__none__';
    if (!byArea.has(key)) byArea.set(key, []);
    byArea.get(key).push(light);
  }

  const areaIds = [...byArea.keys()]
    .filter((key) => key !== '__none__')
    .sort((a, b) => {
      const nameA = byArea.get(a)[0]?.areaName || a;
      const nameB = byArea.get(b)[0]?.areaName || b;
      return String(nameA).localeCompare(String(nameB), 'de');
    });

  const chips = [];
  const lightsByChip = {};
  const all = [];

  for (const areaId of areaIds) {
    const items = byArea.get(areaId).slice().sort(byFriendlyName);
    const groups = items.filter((light) => light.isRoomGroup);
    const bulbs = items.filter((light) => !light.isRoomGroup);
    chips.push({ id: areaId, name: items[0]?.areaName || areaId });
    if (groups.length > 0 && bulbs.length > 0) {
      lightsByChip[areaId] = bulbs;
      all.push(...groups);
    } else {
      lightsByChip[areaId] = items;
      all.push(...items);
    }
  }

  if (byArea.has('__none__')) {
    const items = byArea.get('__none__').slice().sort(byFriendlyName);
    chips.push({ id: '__none__', name: 'Ohne Bereich' });
    lightsByChip.__none__ = items;
    all.push(...items);
  }

  lightsByChip.ALL = all.sort(byFriendlyName);
  return { chips, lightsByChip };
}

export function buildLightBoard(lightEntities, registry) {
  const lights = (lightEntities || []).filter((entity) => isUsefulLight(entity, registry));
  const areas = Object.values(registry?.areas || {});
  const preliminary = lights.map((entity) => {
    const meta = lookupEntityMeta(entity, registry);
    return { entity, ...meta };
  });

  for (const item of preliminary) {
    if (item.areaId || areas.length === 0) continue;
    const match = areas.find((area) => namesEqual(area.name, friendlyName(item.entity)));
    if (!match) continue;
    if (item.platform === 'hue' || isGroupModel(item.device?.model)) {
      item.areaId = match.area_id;
      item.areaName = match.name;
    }
  }

  const siblingCount = {};
  for (const item of preliminary) {
    if (!item.areaId) continue;
    siblingCount[item.areaId] = (siblingCount[item.areaId] || 0) + 1;
  }

  const annotated = preliminary.map((item) => ({
    entity: item.entity,
    areaId: item.areaId,
    areaName: item.areaName,
    isRoomGroup: isRoomGroupLight({
      entity: item.entity,
      platform: item.platform,
      device: item.device,
      areaName: item.areaName,
      siblingCount: item.areaId ? siblingCount[item.areaId] || 0 : 0,
    }),
  }));

  if (!annotated.some((light) => light.areaName)) return legacyBoard(annotated);
  return areaBoard(annotated);
}

export function shownLightIds(items) {
  const ids = [];
  for (const item of items || []) {
    const id = item?.entity?.entity_id || item?.entity_id;
    if (typeof id === 'string' && id.startsWith('light.')) ids.push(id);
  }
  return ids;
}

export function findLight(board, entityId) {
  const map = board?.lightsByChip || {};
  for (const key of Object.keys(map)) {
    for (const item of map[key]) {
      if (item.entity?.entity_id === entityId) return item;
    }
  }
  return null;
}

export const EMPTY_BOARD = { chips: [], lightsByChip: { ALL: [] } };
