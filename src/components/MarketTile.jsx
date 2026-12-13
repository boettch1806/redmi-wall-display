import { TrendingUp } from 'lucide-react';
import { DASH, show } from '../lib/value.js';
import { Panel } from './Panel.jsx';

const VIEW = {
  buy: 'bg-emerald-400/20 text-emerald-50 border-emerald-300/40',
  wait: 'bg-amber-400/15 text-amber-50 border-amber-300/40',
  neutral: 'bg-white/10 text-slate-200 border-white/10',
};

function Note({ label, text }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className="text-sm text-slate-100 truncate" title={text || ''}>
        {show(text)}
      </div>
    </div>
  );
}

export function MarketTile({ market, className = '' }) {
  const signals = market?.signals;
  const tone = market?.tone || 'neutral';
  return (
    <Panel title="Markt" icon={TrendingUp} className={className}>
      <div className="flex items-end justify-between gap-2">
        <div className="text-xs uppercase tracking-wider text-slate-400">BTC</div>
        <div className="text-2xl font-semibold tabular-nums leading-none truncate">
          {market?.btc ? `${market.btc} CHF` : DASH}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 min-w-0">
        <span className={`shrink-0 text-sm font-semibold rounded-full border px-2.5 py-1 ${VIEW[tone] || VIEW.neutral}`}>
          {market?.view || DASH}
        </span>
        {signals?.total ? (
          <span className="inline-flex items-center gap-1" aria-label={`Signale ${signals.raw}`}>
            {Array.from({ length: signals.total }, (_, index) => (
              <span
                key={index}
                className={`w-2.5 h-2.5 rounded-full ${
                  index < signals.filled
                    ? tone === 'buy'
                      ? 'bg-emerald-300'
                      : tone === 'wait'
                        ? 'bg-amber-300'
                        : 'bg-slate-200'
                    : 'bg-white/15'
                }`}
              />
            ))}
          </span>
        ) : (
          <span className="text-sm text-slate-400 truncate">{signals?.raw || DASH}</span>
        )}
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2">
        <Note label="SpaceX" text={market?.spacex} />
        <Note label="Anthropic" text={market?.anthropic} />
      </div>
      <div className="mt-2 text-[11px] text-slate-500 truncate">{market?.updated || DASH}</div>
    </Panel>
  );
}
