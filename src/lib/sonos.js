import { friendlyName, normalizeSpeakerName } from './names.js';

function entityStem(entityId) {
  return String(entityId || '')
    .replace(/^media_player\./, '')
    .replace(/_\d+$/, '');
}

function isMusicAssistant(entity, platform, device) {
  if (platform === 'music_assistant') return true;
  if (device) {
    if (/music assistant/i.test(device.manufacturer || '')) return true;
    const identifiers = device.identifiers || [];
    if (
      identifiers.some(
        (identifier) =>
          Array.isArray(identifier) && /^(music_assistant|mass)$/i.test(String(identifier[0]))
      )
    ) {
      return true;
    }
  }
  const attributes = entity?.attributes || {};
  if (attributes.mass_player_type || attributes.mass_player_id) return true;
  if (typeof attributes.app_id === 'string' && /music_assistant|mass/i.test(attributes.app_id)) {
    return true;
  }
  return false;
}

function isSonosDevice(device) {
  if (!device) return false;
  if (/^sonos$/i.test(device.manufacturer || '')) return true;
  const identifiers = device.identifiers || [];
  return identifiers.some(
    (identifier) => Array.isArray(identifier) && String(identifier[0]).toLowerCase() === 'sonos'
  );
}

function classify(entity, registry) {
  const entry = registry?.entities?.[entity.entity_id];
  const device = entry?.device_id ? registry?.devices?.[entry.device_id] : undefined;
  const platform = entry?.platform || '';
  const members = entity.attributes?.group_members;
  return {
    entity,
    platform,
    device,
    ma: isMusicAssistant(entity, platform, device),
    sonos: platform === 'sonos' || isSonosDevice(device),
    nonEmptyGroup: Array.isArray(members) && members.length > 0,
  };
}

function isCandidate(item) {
  if (item.entity?.entity_id?.includes('browser_mod')) return false;
  if (item.sonos) return true;
  if (!item.nonEmptyGroup) return false;
  if (item.ma) return true;
  if (item.platform) return false;
  return true;
}

function sameSpeaker(a, b) {
  if (a.device?.id && a.device.id === b.device?.id) return true;
  if (a.device?.id && b.device?.via_device_id === a.device.id) return true;
  if (b.device?.id && a.device?.via_device_id === b.device.id) return true;

  const oneIsMusicAssistant = a.ma || b.ma;
  if (!oneIsMusicAssistant && a.sonos && b.sonos) return false;

  const nameA = normalizeSpeakerName(friendlyName(a.entity));
  const nameB = normalizeSpeakerName(friendlyName(b.entity));
  if (nameA && nameB && nameA === nameB) return true;

  const deviceA = normalizeSpeakerName(a.device?.name);
  const deviceB = normalizeSpeakerName(b.device?.name);
  if (oneIsMusicAssistant && deviceA && deviceB && deviceA === deviceB) return true;

  const stemA = entityStem(a.entity.entity_id);
  const stemB = entityStem(b.entity.entity_id);
  if (oneIsMusicAssistant && stemA && stemA === stemB) return true;
  return false;
}

function rank(item) {
  let score = 0;
  if (item.sonos && !item.ma) score += 100;
  else if (!item.ma) score += 50;
  else score += 10;
  if (!/_\d+$/.test(item.entity.entity_id)) score += 5;
  if (item.nonEmptyGroup) score += 1;
  return score;
}

/**
 * Sonos players are media_player entities with a non-empty group_members list,
 * or entities the device/entity registry marks as the sonos platform.
 * Music Assistant duplicates of the same speaker are dropped in favour of the
 * Sonos integration entity. Empty group_members (HomePod, Frame, set-top box
 * wrappers) are not Sonos.
 */
export function selectSonosPlayers(players, registry = { entities: {}, devices: {} }) {
  const candidates = [];
  for (const entity of players || []) {
    if (!entity?.entity_id?.startsWith('media_player.')) continue;
    const item = classify(entity, registry);
    if (isCandidate(item)) candidates.push(item);
  }

  candidates.sort(
    (a, b) => rank(b) - rank(a) || a.entity.entity_id.localeCompare(b.entity.entity_id)
  );

  const kept = [];
  for (const candidate of candidates) {
    if (kept.some((existing) => sameSpeaker(existing, candidate))) continue;
    kept.push(candidate);
  }

  return kept
    .map((item) => item.entity)
    .sort((a, b) => friendlyName(a).localeCompare(friendlyName(b), 'de'));
}
