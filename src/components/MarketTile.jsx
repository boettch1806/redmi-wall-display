import { TrendingUp } from 'lucide-react';
import { DASH, show } from '../lib/value.js';
import { Panel } from './Panel.jsx';

const VIEW = {
  buy: 'bg-emerald-400/20 text-emerald-50 border-emerald-300/40',
  wait: 'bg-amber-400/15 text-amber-50 border-amber-300/40',
  neutral: 'bg-white/10 text-slate-200 border-white/10',
};

function Field({ label, children }) {
  return (
    <div className="rounded-2xl bg-black/20 px-4 py-3 min-w-0">
      <div className="text-xs uppercase tracking-wider text-slate-500">{label}</div>
      <div className="mt-1 text-base text-slate-100 leading-snug">{children}</div>
    </div>
  );
}

export function MarketTile({ market, className = '' }) {
  const signals = market?.signals;
  const tone = market?.tone || 'neutral';
  return (
    <Panel title="Markt" icon={TrendingUp} className={className}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="BTC">
          <span className="text-3xl font-semibold tabular-nums">{market?.btc ? `${market.btc} CHF` : DASH}</span>
        </Field>
        <Field label="Einschätzung">
          <span className={`inline-flex text-base font-semibold rounded-full border px-3 py-1 ${VIEW[tone] || VIEW.neutral}`}>
            {market?.view || DASH}
          </span>
        </Field>
        <Field label="Signale">
          {signals?.total ? (
            <span className="inline-flex items-center gap-2" aria-label={`Signale ${signals.raw}`}>
              <span className="inline-flex items-center gap-1.5">
                {Array.from({ length: signals.total }, (_, index) => (
                  <span
                    key={index}
                    className={`w-3 h-3 rounded-full ${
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
              <span className="tabular-nums text-slate-300">{signals.raw}</span>
            </span>
          ) : (
            show(signals?.raw)
          )}
        </Field>
        <Field label="Stand">{show(market?.updated)}</Field>
        <Field label="SpaceX">{show(market?.spacex)}</Field>
        <Field label="Anthropic">{show(market?.anthropic)}</Field>
      </div>
    </Panel>
  );
}
