import { friendlyName } from './names.js';
import { lookupEntityMeta } from './registries.js';

export function annotateScenes(sceneEntities, registry) {
  const items = [];
  for (const entity of sceneEntities || []) {
    if (!entity?.entity_id?.startsWith('scene.')) continue;
    if (entity.state === 'unavailable') continue;
    const meta = lookupEntityMeta(entity, registry);
    if (meta.entry?.hidden) continue;
    items.push({
      entity,
      areaId: meta.areaId,
      areaName: meta.areaName,
    });
  }
  items.sort((a, b) => friendlyName(a.entity).localeCompare(friendlyName(b.entity), 'de'));
  return items;
}

export function groupScenesByArea(scenes) {
  const groups = new Map();
  for (const scene of scenes || []) {
    const key = scene.areaName || 'Ohne Bereich';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(scene);
  }
  return [...groups.entries()].sort((a, b) => {
    if (a[0] === 'Ohne Bereich') return 1;
    if (b[0] === 'Ohne Bereich') return -1;
    return a[0].localeCompare(b[0], 'de');
  });
}

export function pinnedScenes(scenes, pins) {
  const byId = new Map((scenes || []).map((scene) => [scene.entity.entity_id, scene]));
  const result = [];
  for (const id of pins || []) {
    const scene = byId.get(id);
    if (scene) result.push(scene);
  }
  return result;
}

export function loadPinnedSceneIds() {
  try {
    const raw = JSON.parse(localStorage.getItem('pinned_scenes') || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((id) => typeof id === 'string' && id.startsWith('scene.'));
  } catch {
    return [];
  }
}

export function savePinnedSceneIds(ids) {
  localStorage.setItem('pinned_scenes', JSON.stringify(ids));
}
