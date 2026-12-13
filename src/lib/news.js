import { NEWS_ENTITIES } from '../constants.js';
import { readText } from './value.js';

const SEPARATOR = ' · ';

export function parseNewsItem(raw) {
  if (raw == null) return null;
  const text = String(raw).trim();
  if (!text || text === '–' || text === '—' || text === '-') return null;
  const lower = text.toLowerCase();
  if (lower === 'unavailable' || lower === 'unknown' || lower === 'none') return null;
  const parts = text.split(SEPARATOR);
  if (parts.length < 3) return { source: '', time: '', title: text };
  const source = parts[0].trim();
  const time = parts[1].trim();
  const title = parts.slice(2).join(SEPARATOR).trim();
  if (!title) return null;
  return { source, time, title };
}

export function buildNews(entityMap) {
  const map = entityMap || {};
  const items = [];
  NEWS_ENTITIES.forEach((id, index) => {
    const parsed = parseNewsItem(readText(map[id]));
    if (!parsed) return;
    items.push({ ...parsed, id: `${index}:${parsed.source}:${parsed.time}:${parsed.title}` });
  });
  return items;
}

export function visibleNews(items, now, windowSize = 4, stepMs = 10_000) {
  const list = items || [];
  if (list.length <= windowSize) return list;
  const offset = Math.floor(now.getTime() / stepMs) % list.length;
  const visible = [];
  for (let i = 0; i < windowSize; i += 1) visible.push(list[(offset + i) % list.length]);
  return visible;
}
