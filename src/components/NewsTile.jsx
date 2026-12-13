import { Newspaper } from 'lucide-react';
import { Panel } from './Panel.jsx';

function badgeClass(source) {
  const key = source.toLowerCase();
  if (key === 'ft') return 'bg-amber-200/15 text-amber-100';
  if (key === 'bloomberg') return 'bg-sky-400/15 text-sky-100';
  return 'bg-white/10 text-slate-200';
}

export function NewsTile({ items, className = '' }) {
  const list = items || [];
  return (
    <Panel title="News" icon={Newspaper} className={className}>
      {list.length === 0 ? (
        <p className="text-sm text-slate-400">Keine Meldungen</p>
      ) : (
        <ul className="space-y-2">
          {list.map((item) => (
            <li key={item.id} className="flex items-start gap-3 min-w-0">
              {item.source ? (
                <span className={`shrink-0 mt-0.5 text-[10px] font-semibold uppercase tracking-wide rounded-md px-1.5 py-0.5 ${badgeClass(item.source)}`}>
                  {item.source}
                </span>
              ) : null}
              {item.time ? <span className="shrink-0 mt-0.5 text-xs text-slate-400 tabular-nums">{item.time}</span> : null}
              <span className="min-w-0 flex-1 text-sm text-slate-100 leading-snug line-clamp-2">{item.title}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
