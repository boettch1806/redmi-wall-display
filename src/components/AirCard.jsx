import { Wind } from 'lucide-react';
import { DASH, show } from '../lib/value.js';
import { Panel } from './Panel.jsx';

const TONE = {
  good: 'text-emerald-200',
  warn: 'text-amber-200',
  bad: 'text-rose-200',
  muted: 'text-slate-100',
};

export function AirCard({ air, className = '' }) {
  const readings = air?.readings || [];
  const dish = air?.dishwasher;
  return (
    <Panel title="Luft" icon={Wind} className={className}>
      <div className="grid grid-cols-2 gap-x-8 gap-y-2">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500 mb-2">Luftreiniger</div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
            {readings.map((reading) => (
              <div key={reading.id} className="contents">
                <dt className="text-sm text-slate-400">{reading.label}</dt>
                <dd className={`text-sm text-right font-semibold tabular-nums ${TONE[reading.tone] || TONE.muted}`}>
                  {show(reading.text)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500 mb-2">Geschirrspüler</div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4">
            <dt className="text-sm text-slate-400">Verbindung</dt>
            <dd className={`text-sm text-right font-semibold ${dish?.tone === 'good' ? TONE.good : 'text-slate-200'}`}>
              {dish?.label || DASH}
            </dd>
          </dl>
        </div>
      </div>
    </Panel>
  );
}
