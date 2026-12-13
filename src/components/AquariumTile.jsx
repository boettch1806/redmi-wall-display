import { useEffect, useState } from 'react';
import { Fish } from 'lucide-react';
import { useNow } from '../hooks/useNow.js';
import { nextChangeLabel } from '../lib/aquarium.js';
import { DASH } from '../lib/value.js';
import { Modal } from './Modal.jsx';
import { Panel } from './Panel.jsx';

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
      extra={<span className={`text-xs font-medium ${aquarium?.pumpFault ? 'text-rose-200' : 'text-slate-400'}`}>{pumpLabel}</span>}
    >
      <div className="flex flex-col gap-3">
        {note ? (
          <p className="text-sm text-rose-100 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2" role="alert">
            {note}
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          {outlets.map((outlet) => {
            const schedule = nextChangeLabel(outlet.scheduleOn, outlet.nextEvent, now);
            const stateLabel = outlet.on == null ? DASH : outlet.on ? 'An' : 'Aus';
            const plan = outlet.scheduleOn == null ? DASH : outlet.scheduleOn ? 'Aktiv' : 'Pause';
            const fault = outlet.fault == null ? DASH : outlet.fault ? 'Störung' : 'keine';
            const rows = [
              ['Schalter', stateLabel],
              ['Leistung', outlet.powerText || DASH],
              ['Zeitplan', plan],
              ['Nächste Änderung', schedule || DASH],
              ['Störung', fault],
            ];
            return (
              <div key={outlet.id} className="rounded-2xl bg-black/20 px-4 py-3 min-w-0">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="text-lg font-semibold">{outlet.label}</span>
                  <button
                    type="button"
                    disabled={!canCall || busy || outlet.on == null}
                    onClick={() => setPending(outlet)}
                    className="shrink-0 min-h-11 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold disabled:opacity-40"
                    aria-label={`${outlet.label} ${outlet.on ? 'ausschalten' : 'einschalten'}`}
                  >
                    Schalten
                  </button>
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  {rows.map(([label, value]) => (
                    <div key={label} className="contents">
                      <dt className="text-slate-400">{label}</dt>
                      <dd className={`text-right font-medium ${value === 'Störung' ? 'text-rose-100' : ''}`}>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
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
