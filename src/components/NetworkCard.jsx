import { Router } from 'lucide-react';
import { DASH } from '../lib/value.js';
import { Panel } from './Panel.jsx';

function countText(value) {
  return value == null ? DASH : String(value);
}

export function NetworkCard({ network, className = '' }) {
  const clients = network?.clients || [];
  const devices = network?.devices || [];
  const guests = network?.newGuests;
  return (
    <Panel title="Netzwerk" icon={Router} className={className}>
      <div className="flex flex-col justify-center gap-2 h-full">
      <div className="grid grid-cols-4 gap-1.5">
        {clients.map((client) => (
          <div key={client.id} className="min-w-0 text-center">
            <div className="text-lg font-semibold tabular-nums leading-none">{countText(client.count)}</div>
            <div className="text-[10px] uppercase tracking-wide text-slate-400 truncate mt-1">{client.label}</div>
          </div>
        ))}
      </div>
      <div className={`text-xs ${guests > 0 ? 'text-amber-200' : 'text-slate-400'}`}>
        Neue Gastgeräte <span className="tabular-nums font-semibold">{countText(guests)}</span>
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1">
        {devices.map((device) => (
          <li key={device.id} className="flex items-center gap-1.5 text-xs min-w-0" title={device.phrase || DASH}>
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                device.ok === true ? 'bg-emerald-400' : device.ok === false ? 'bg-rose-400' : 'bg-slate-500'
              }`}
              aria-hidden="true"
            />
            <span className="truncate text-slate-200">{device.label}</span>
            {device.ok === false ? <span className="text-rose-200">{device.phrase}</span> : null}
          </li>
        ))}
      </ul>
      </div>
    </Panel>
  );
}
