import { useState } from 'react';
import { Plus, ShoppingCart } from 'lucide-react';
import { SHOPPING_LIST_ENTITY_ID } from '../constants.js';
import { openTodoItems } from '../lib/shopping.js';
import { Panel } from './Panel.jsx';

export function ShoppingList({ shopping, invoke, canCall, className = '' }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const items = openTodoItems(shopping?.items);
  const missing = shopping?.status === 'missing';

  const add = async (event) => {
    event.preventDefault();
    const summary = text.trim();
    if (!summary || !canCall || busy) return;
    setBusy(true);
    setNote('');
    try {
      await invoke('todo', 'add_item', { item: summary.slice(0, 200) }, { entity_id: SHOPPING_LIST_ENTITY_ID });
      setText('');
    } catch {
      setNote('Nicht gespeichert');
    } finally {
      setBusy(false);
    }
  };

  const complete = async (item) => {
    if (!canCall || busy) return;
    setBusy(true);
    setNote('');
    try {
      await invoke(
        'todo',
        'update_item',
        { item: item.uid, status: 'completed' },
        { entity_id: SHOPPING_LIST_ENTITY_ID }
      );
    } catch {
      setNote('Nicht gespeichert');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Einkauf" icon={ShoppingCart} className={className}>
      {missing ? <p className="text-sm text-slate-400 mb-2">Liste nicht verfügbar</p> : null}
      <form onSubmit={add} className="flex gap-2">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Eintragen…"
          aria-label="Neuer Eintrag"
          maxLength={200}
          disabled={!canCall || missing}
          className="flex-1 min-w-0 rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-base disabled:opacity-40"
        />
        <button
          type="submit"
          aria-label="Hinzufügen"
          disabled={!canCall || missing || busy || !text.trim()}
          className="shrink-0 min-h-11 min-w-11 rounded-xl bg-white text-black inline-flex items-center justify-center disabled:opacity-40"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
        </button>
      </form>
      {note ? (
        <p className="text-sm text-rose-100 mt-2" role="alert">
          {note}
        </p>
      ) : null}
      {shopping?.status === 'ready' && items.length === 0 ? (
        <p className="text-sm text-slate-400 mt-3">Nichts auf der Liste</p>
      ) : null}
      <ul className="mt-2 space-y-1 flex-1 min-h-0 overflow-y-auto">
        {items.map((item) => (
          <li key={item.uid}>
            <button
              type="button"
              role="checkbox"
              aria-checked="false"
              disabled={!canCall || busy}
              onClick={() => complete(item)}
              className="w-full min-h-11 flex items-center gap-3 text-left rounded-xl px-1 disabled:opacity-40"
            >
              <span className="w-6 h-6 rounded-md border border-white/30 shrink-0" aria-hidden="true" />
              <span className="truncate text-sm">{item.summary}</span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
