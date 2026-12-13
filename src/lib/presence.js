import {
  ANYONE_HOME_ENTITY_ID,
  GUEST_DEVICE_ENTITY_ID,
  GUEST_MODE_ENTITY_ID,
  PEOPLE,
} from '../constants.js';
import { readNumber, readText } from './value.js';

const MISSING = new Set(['unavailable', 'unknown', 'none', '']);

function missing(state) {
  if (state == null) return true;
  return MISSING.has(String(state).trim().toLowerCase());
}

export function personInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function placeLabel(state) {
  if (missing(state)) return { label: null, home: null };
  const key = String(state).trim().toLowerCase();
  if (key === 'home') return { label: 'Zuhause', home: true };
  if (key === 'not_home') return { label: 'Abwesend', home: false };
  return { label: String(state).trim(), home: false };
}

export function buildPresence(entityMap) {
  const map = entityMap || {};
  const people = PEOPLE.map((person) => {
    const entity = map[person.entityId];
    const friendly = entity?.attributes?.friendly_name;
    const nameSource = typeof friendly === 'string' && friendly.trim() ? friendly.trim() : person.label;
    const place = placeLabel(entity?.state);
    const picture = entity?.attributes?.entity_picture;
    return {
      id: person.entityId,
      name: person.label,
      initials: personInitials(nameSource),
      label: place.label,
      home: place.home,
      picture: typeof picture === 'string' && picture.trim() ? picture.trim() : null,
    };
  });

  const anyone = map[ANYONE_HOME_ENTITY_ID];
  let anyoneHome = null;
  if (anyone && !missing(anyone.state)) anyoneHome = anyone.state === 'on';

  const guests = map[GUEST_MODE_ENTITY_ID];
  let guestMode = null;
  if (guests && !missing(guests.state)) guestMode = guests.state === 'on';

  return {
    people,
    anyoneHome,
    guestMode,
    guestDevices: readNumber(map[GUEST_DEVICE_ENTITY_ID]?.state),
    guestDevicesText: readText(map[GUEST_DEVICE_ENTITY_ID]),
  };
}
