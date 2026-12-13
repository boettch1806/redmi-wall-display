import { isMissingState } from './value.js';

export function normalizeTodoItems(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const list = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const summary = String(item.summary ?? item.item ?? '').trim();
    if (!summary || isMissingState(summary)) continue;
    const uid = String(item.uid || summary);
    if (seen.has(uid)) continue;
    seen.add(uid);
    const status = String(item.status || 'needs_action').toLowerCase() === 'completed' ? 'completed' : 'needs_action';
    list.push({ uid, summary, status });
  }
  return list;
}

export function openTodoItems(items) {
  return normalizeTodoItems(items).filter((item) => item.status !== 'completed');
}

export function itemsFromMessage(message) {
  if (Array.isArray(message)) return message;
  if (Array.isArray(message?.items)) return message.items;
  return null;
}
