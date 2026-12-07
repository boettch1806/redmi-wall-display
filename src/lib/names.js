export function friendlyName(entity) {
  const name = entity?.attributes?.friendly_name;
  if (typeof name === 'string' && name.trim()) return name.trim();
  if (typeof entity?.entity_id === 'string' && entity.entity_id) return entity.entity_id;
  return 'Unbekannt';
}

export function speakerLabel(entity) {
  const name = friendlyName(entity);
  const stripped = name.replace(/sonos/gi, '').replace(/\s+/g, ' ').trim();
  return stripped || name;
}

export function slugify(value) {
  return String(value || '')
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function namesEqual(a, b) {
  const left = slugify(a);
  const right = slugify(b);
  return left !== '' && left === right;
}

export function normalizeSpeakerName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/music\s*assistant/g, ' ')
    .replace(/\b(sonos|symfonisk)\b/g, ' ')
    .replace(/[^a-z0-9äöü]+/gi, ' ')
    .replace(/\b\d+\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
