function asList(value) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') return Object.values(value);
  return [];
}

export const EMPTY_REGISTRY = {
  loaded: false,
  areas: {},
  entities: {},
  devices: {},
};

export function normalizeRegistries({ areas, entities, devices } = {}) {
  const areaMap = {};
  for (const area of asList(areas)) {
    const id = area?.area_id || area?.id;
    if (!id) continue;
    areaMap[id] = { area_id: id, name: area.name || String(id) };
  }

  const entityMap = {};
  for (const raw of asList(entities)) {
    const entityId = raw?.entity_id || raw?.ei;
    if (!entityId) continue;
    entityMap[entityId] = {
      entity_id: entityId,
      platform: raw.platform || raw.pl || '',
      device_id: raw.device_id || raw.di || null,
      area_id: raw.area_id || raw.ai || null,
      entity_category: raw.entity_category || raw.ec || null,
      hidden: Boolean(raw.hidden_by || raw.hn),
    };
  }

  const deviceMap = {};
  for (const raw of asList(devices)) {
    if (!raw?.id) continue;
    deviceMap[raw.id] = {
      id: raw.id,
      name: raw.name_by_user || raw.name || '',
      model: raw.model || '',
      manufacturer: raw.manufacturer || '',
      area_id: raw.area_id || null,
      identifiers: Array.isArray(raw.identifiers) ? raw.identifiers : [],
      via_device_id: raw.via_device_id || null,
    };
  }

  const loaded =
    Object.keys(areaMap).length > 0 ||
    Object.keys(entityMap).length > 0 ||
    Object.keys(deviceMap).length > 0;

  return { loaded, areas: areaMap, entities: entityMap, devices: deviceMap };
}

export function lookupEntityMeta(entity, registry) {
  const entry = registry?.entities?.[entity?.entity_id] || null;
  const device = entry?.device_id ? registry?.devices?.[entry.device_id] || null : null;
  const areaId = entry?.area_id || device?.area_id || null;
  const areaName = areaId ? registry?.areas?.[areaId]?.name || null : null;
  return {
    entry,
    device,
    platform: entry?.platform || '',
    areaId,
    areaName,
  };
}

export async function loadRegistrySnapshot(send) {
  const areas = await send({ type: 'config/area_registry/list' });
  let entities = await send({ type: 'config/entity_registry/list_for_display' });
  if (!entities) {
    entities = await send({ type: 'config/entity_registry/list' });
  }
  const devices = await send({ type: 'config/device_registry/list' });
  return normalizeRegistries({ areas, entities, devices });
}
