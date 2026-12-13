import { Newspaper } from 'lucide-react';
import { useNow } from '../hooks/useNow.js';
import { visibleNews } from '../lib/news.js';
import { Panel } from './Panel.jsx';

function badgeClass(source) {
  const key = source.toLowerCase();
  if (key === 'ft') return 'bg-amber-200/15 text-amber-100';
  if (key === 'bloomberg') return 'bg-sky-400/15 text-sky-100';
  return 'bg-white/10 text-slate-200';
}

export function NewsTile({ items, className = '', limit = 8 }) {
  const now = useNow(10_000);
  const visible = visibleNews(items, now, limit, 12_000);
  return (
    <Panel title="News" icon={Newspaper} className={className}>
      {visible.length === 0 ? (
        <p className="text-sm text-slate-400">Keine Meldungen</p>
      ) : (
        <ul className="space-y-1.5 overflow-y-auto min-h-0">
          {visible.map((item) => (
            <li key={item.id} className="flex items-center gap-2 min-w-0" title={item.title}>
              {item.source ? (
                <span className={`shrink-0 max-w-[6.5rem] truncate text-[10px] font-semibold uppercase tracking-wide rounded-md px-1.5 py-0.5 ${badgeClass(item.source)}`}>
                  {item.source}
                </span>
              ) : null}
              {item.time ? <span className="shrink-0 text-xs text-slate-400 tabular-nums">{item.time}</span> : null}
              <span className="truncate min-w-0 flex-1 text-sm text-slate-100">{item.title}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
