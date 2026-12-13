import { CalendarDays, Leaf, Newspaper, Package, Recycle, Sofa, Trash2, TreePine } from 'lucide-react';
import { useNow } from '../hooks/useNow.js';
import { WASTE_LOOKAHEAD_DAYS } from '../constants.js';
import { DASH } from '../lib/value.js';
import { buildWasteView } from '../lib/waste.js';
import { Panel } from './Panel.jsx';

const ICONS = {
  trash: Trash2,
  newspaper: Newspaper,
  package: Package,
  leaf: Leaf,
  recycle: Recycle,
  sofa: Sofa,
  tree: TreePine,
  calendar: CalendarDays,
};

const BADGE = {
  today: 'bg-amber-300 text-black',
  tomorrow: 'bg-white text-black',
};

export function WasteTile({ calendar, hints, className = '' }) {
  const now = useNow();
  const view = buildWasteView({
    status: calendar?.status,
    events: calendar?.events,
    hints,
    now,
  });
  return (
    <Panel title="Abfuhr" icon={CalendarDays} className={className}>
      {view.mode === 'idle' ? <p className="text-slate-400">{DASH}</p> : null}
      {view.mode === 'missing' ? <p className="text-sm text-slate-400">Kalender nicht verfügbar</p> : null}
      {view.mode === 'sensors' ? (
        <p className="text-xs text-slate-500 mb-2">Nur die nächste Abfuhr, der Kalender fehlt</p>
      ) : null}
      {view.mode === 'calendar' && view.pickups.length === 0 ? (
        <p className="text-sm text-slate-400">Keine Abfuhr in den nächsten {WASTE_LOOKAHEAD_DAYS} Tagen</p>
      ) : null}
      <ul className="space-y-1.5">
        {view.pickups.map((pickup) => (
          <li key={pickup.key} className="flex items-center gap-3 min-w-0 rounded-xl bg-black/20 px-3 py-2">
            <span
              className={`shrink-0 min-w-[4.5rem] text-center text-xs font-semibold rounded-full px-2 py-1 ${
                BADGE[pickup.highlight] || 'text-slate-200'
              }`}
            >
              {pickup.badge}
            </span>
            {pickup.highlight ? (
              <span className="shrink-0 text-sm text-slate-300 tabular-nums">{pickup.dateLabel}</span>
            ) : null}
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
              {pickup.types.map((type) => {
                const Icon = ICONS[type.icon] || CalendarDays;
                return (
                  <span key={type.id} className="inline-flex items-center gap-1.5 text-sm text-slate-100">
                    <Icon className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
                    {type.label}
                  </span>
                );
              })}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
