import { Wind } from 'lucide-react';
import { show } from '../lib/value.js';
import { Panel } from './Panel.jsx';

const TONE = {
  good: 'text-emerald-200',
  warn: 'text-amber-200',
  bad: 'text-rose-200',
  muted: 'text-slate-100',
};

function Metric({ label, text, tone }) {
  return (
    <div className="rounded-xl bg-black/20 px-2 py-1.5 min-w-0">
      <div className="text-[10px] uppercase tracking-wider text-slate-400 truncate">{label}</div>
      <div className={`text-sm font-semibold tabular-nums truncate ${TONE[tone] || TONE.muted}`}>{show(text)}</div>
    </div>
  );
}

export function AirCard({ air, className = '' }) {
  const dish = air?.dishwasher;
  return (
    <Panel title="Luft" icon={Wind} className={className}>
      <div className="grid grid-cols-2 gap-1.5 content-center h-full">
        <Metric label="PM2.5" text={air?.pm25?.text} tone={air?.pm25?.tone} />
        <Metric label="eCO₂" text={air?.eco2?.text} tone={air?.eco2?.tone} />
        <Metric label="Filter" text={air?.filter?.text} tone={air?.filter?.tone} />
        <Metric label="Geschirrspüler" text={dish?.label} tone={dish?.tone === 'good' ? 'good' : 'muted'} />
      </div>
    </Panel>
  );
}
