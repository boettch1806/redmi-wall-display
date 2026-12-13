import { ALARM_ENTITY_ID, WEATHER_ENTITY_ID } from '../constants.js';
import { readClimate } from './climate.js';
import { buildHousehold, householdSignature } from './household.js';
import { buildVacuum } from './vacuum.js';
import { buildLightBoard, EMPTY_BOARD } from './lights.js';
import { selectSonosPlayers } from './sonos.js';
import { annotateScenes } from './scenes.js';
import { EMPTY_REGISTRY } from './registries.js';

function fingerprintEntity(entity) {
  const attributes = entity?.attributes || {};
  return [
    entity?.entity_id || '',
    entity?.state || '',
    attributes.friendly_name || '',
    attributes.brightness ?? '',
    Array.isArray(attributes.rgb_color) ? attributes.rgb_color.join(',') : '',
    attributes.color_temp ?? '',
    attributes.temperature ?? '',
    attributes.media_title || '',
    attributes.media_artist || '',
    attributes.entity_picture || '',
    attributes.volume_level ?? '',
    attributes.is_volume_muted ? '1' : '0',
    Array.isArray(attributes.group_members) ? attributes.group_members.join(',') : '',
    Array.isArray(attributes.supported_color_modes) ? attributes.supported_color_modes.join(',') : '',
  ].join('\u001f');
}

export function boardSignature(board) {
  const parts = [];
  for (const chip of board?.chips || []) parts.push(chip.id, chip.name);
  const map = board?.lightsByChip || {};
  for (const key of Object.keys(map).sort()) {
    parts.push('@@', key);
    for (const item of map[key]) {
      parts.push(fingerprintEntity(item.entity), item.areaId || '', item.isRoomGroup ? '1' : '0');
    }
  }
  return parts.join('\u001e');
}

export function listSignature(entities) {
  return (entities || []).map(fingerprintEntity).join('\u001e');
}

export function sceneSignature(scenes) {
  return (scenes || [])
    .map((scene) => `${fingerprintEntity(scene.entity)}\u001f${scene.areaId || ''}\u001f${scene.areaName || ''}`)
    .join('\u001e');
}

export function weatherSignature(entity) {
  return entity ? fingerprintEntity(entity) : '';
}

export function snapshotAlarm(entity) {
  if (!entity) return null;
  const attributes = entity.attributes && typeof entity.attributes === 'object' ? entity.attributes : {};
  return {
    entity_id: entity.entity_id,
    state: entity.state,
    last_changed: entity.last_changed || '',
    last_updated: entity.last_updated || '',
    attributes: { ...attributes },
  };
}

export function alarmSignature(entity) {
  if (!entity) return '';
  const attributes = entity.attributes || {};
  return [
    entity.state || '',
    entity.last_changed || '',
    entity.last_updated || '',
    attributes.supported_features ?? '',
    attributes.code_format || '',
    attributes.code_arm_required ? '1' : '0',
    attributes.delay ?? '',
    attributes.friendly_name || '',
  ].join('\u001f');
}

export function climateSignature(places) {
  return (places || [])
    .map((place) =>
      [
        place.id,
        place.label,
        place.temperatureText ?? '',
        place.humidityText ?? '',
        place.temperatureUnavailable ? '1' : '0',
        place.humidityUnavailable ? '1' : '0',
        place.unit || '',
      ].join('\u001f')
    )
    .join('\u001e');
}

export function buildDashboardModel(entityMap, registry = EMPTY_REGISTRY) {
  const lights = [];
  const players = [];
  const scenes = [];
  let weather = null;
  let fallbackWeather = null;

  for (const entity of Object.values(entityMap || {})) {
    const id = entity?.entity_id || '';
    if (id.startsWith('light.')) lights.push(entity);
    else if (id.startsWith('media_player.')) players.push(entity);
    else if (id.startsWith('scene.')) scenes.push(entity);
    else if (id.startsWith('weather.')) {
      if (!fallbackWeather) fallbackWeather = entity;
      if (!weather && entity.state && entity.state !== 'unavailable' && entity.state !== 'unknown') {
        weather = entity;
      }
    }
  }

  const preferred = entityMap?.[WEATHER_ENTITY_ID] || null;

  return {
    board: lights.length ? buildLightBoard(lights, registry) : EMPTY_BOARD,
    sonos: selectSonosPlayers(players, registry),
    scenes: annotateScenes(scenes, registry),
    weather: preferred || weather || fallbackWeather,
    alarm: snapshotAlarm(entityMap?.[ALARM_ENTITY_ID]),
    climate: readClimate(entityMap),
    vacuum: buildVacuum(entityMap),
    household: buildHousehold(entityMap),
  };
}

export { EMPTY_BOARD, EMPTY_REGISTRY, householdSignature };
