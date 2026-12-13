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
      <div className="grid grid-cols-4 gap-3">
        {clients.map((client) => (
          <div key={client.id} className="rounded-2xl bg-black/20 px-3 py-3 min-w-0">
            <div className="text-xs uppercase tracking-wide text-slate-400 truncate">{client.label}</div>
            <div className="text-3xl font-semibold tabular-nums leading-none mt-2">{countText(client.count)}</div>
          </div>
        ))}
      </div>
      <div className={`mt-3 text-sm ${guests > 0 ? 'text-amber-200' : 'text-slate-300'}`}>
        Neue Geräte im Gastnetz <span className="tabular-nums font-semibold">{countText(guests)}</span>
      </div>
      <ul className="mt-3 divide-y divide-white/10">
        {devices.map((device) => (
          <li key={device.id} className="flex items-center gap-3 py-2.5 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                device.ok === true ? 'bg-emerald-400' : device.ok === false ? 'bg-rose-400' : 'bg-slate-500'
              }`}
              aria-hidden="true"
            />
            <span className="text-base text-slate-100">{device.label}</span>
            <span className={`ml-auto text-sm ${device.ok === false ? 'text-rose-200' : 'text-slate-300'}`}>
              {device.phrase || DASH}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
