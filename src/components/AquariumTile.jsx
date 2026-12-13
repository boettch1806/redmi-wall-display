import { useEffect, useState } from 'react';
import { Fish, Power } from 'lucide-react';
import { useNow } from '../hooks/useNow.js';
import { nextChangeLabel } from '../lib/aquarium.js';
import { DASH } from '../lib/value.js';
import { Modal } from './Modal.jsx';
import { Panel } from './Panel.jsx';

function Value({ label, value, tone = '' }) {
  return (
    <div className="min-w-0">
      <div className="text-sm text-slate-400 whitespace-nowrap">{label}</div>
      <div className={`text-lg font-semibold tabular-nums whitespace-nowrap ${tone}`}>{value}</div>
    </div>
  );
}

export function AquariumTile({ aquarium, invoke, canCall, className = '' }) {
  const now = useNow();
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const outlets = aquarium?.outlets || [];

  useEffect(() => {
    if (!pending) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setPending(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pending]);

  const confirm = async () => {
    if (!pending || busy) return;
    setBusy(true);
    setNote('');
    try {
      await invoke('switch', pending.on ? 'turn_off' : 'turn_on', { entity_id: pending.switchId });
      setPending(null);
    } catch {
      setNote('Nicht ausgeführt');
      setPending(null);
    } finally {
      setBusy(false);
    }
  };

  const pumpLabel = aquarium?.pumpFault === true ? 'Pumpe Störung' : aquarium?.pumpFault === false ? 'Pumpe ok' : `Pumpe ${DASH}`;

  return (
    <Panel
      title="Aquarium"
      icon={Fish}
      className={className}
      extra={<span className={`text-sm font-medium whitespace-nowrap ${aquarium?.pumpFault ? 'text-rose-200' : 'text-slate-400'}`}>{pumpLabel}</span>}
    >
      <div className="flex flex-col gap-3">
        {note ? (
          <p className="text-sm text-rose-100 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2" role="alert">
            {note}
          </p>
        ) : null}
        {outlets.map((outlet) => {
          const schedule = nextChangeLabel(outlet.scheduleOn, outlet.nextEvent, now);
          const plan = outlet.scheduleOn == null ? DASH : outlet.scheduleOn ? 'Aktiv' : 'Pause';
          const fault = outlet.fault == null ? DASH : outlet.fault ? 'Störung' : 'keine';
          const on = outlet.on === true;
          return (
            <div key={outlet.id} className="rounded-2xl bg-black/20 px-4 py-3 flex items-center gap-4">
              <div className="text-xl font-semibold w-24 shrink-0">{outlet.label}</div>
              <div className="flex-1 grid grid-cols-4 gap-4 min-w-0">
                <Value label="Leistung" value={outlet.powerText || DASH} />
                <Value label="Zeitplan" value={plan} />
                <Value label="Änderung" value={schedule || DASH} />
                <Value label="Störung" value={fault} tone={outlet.fault ? 'text-rose-100' : ''} />
              </div>
              <button
                type="button"
                disabled={!canCall || busy || outlet.on == null}
                onClick={() => setPending(outlet)}
                aria-pressed={on}
                aria-label={`${outlet.label} ${on ? 'ausschalten' : 'einschalten'}`}
                className={`shrink-0 w-12 h-12 rounded-full inline-flex items-center justify-center border transition disabled:opacity-40 ${
                  on
                    ? 'bg-emerald-400/25 text-emerald-300 border-emerald-300/60'
                    : 'bg-white/5 text-slate-500 border-white/15'
                }`}
              >
                <Power className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
      {pending ? (
        <Modal
          titleId="aquarium-confirm-title"
          title={`${pending.label} ${pending.on ? 'ausschalten' : 'einschalten'}?`}
          onClose={() => setPending(null)}
        >
          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={() => setPending(null)}
              className="flex-1 min-h-12 rounded-2xl bg-white/10 font-semibold"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={busy}
              className="flex-1 min-h-12 rounded-2xl bg-white text-black font-semibold disabled:opacity-40"
            >
              {pending.on ? 'Ausschalten' : 'Einschalten'}
            </button>
          </div>
        </Modal>
      ) : null}
    </Panel>
  );
}
