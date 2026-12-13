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
      <div className="flex flex-col gap-1.5 justify-center h-full">
        {note ? (
          <p className="text-sm text-rose-100 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2" role="alert">
            {note}
          </p>
        ) : null}
        {outlets.map((outlet) => {
          const schedule = nextChangeLabel(outlet.scheduleOn, outlet.nextEvent, now);
          const stateLabel = outlet.on == null ? DASH : outlet.on ? 'An' : 'Aus';
          return (
            <div key={outlet.id} className="rounded-2xl bg-black/20 px-3 py-1.5 flex items-center gap-2 min-h-11">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-semibold shrink-0">{outlet.label}</span>
                  <span className="text-sm font-semibold tabular-nums">{stateLabel}</span>
                  {outlet.fault ? (
                    <span className="text-[11px] uppercase tracking-wide text-rose-100">Störung</span>
                  ) : null}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {outlet.powerText || DASH}
                  {schedule ? ` · ${schedule}` : ''}
                </div>
              </div>
              <button
                type="button"
                disabled={!canCall || busy || outlet.on == null}
                onClick={() => setPending(outlet)}
                className="shrink-0 h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold disabled:opacity-40"
                aria-label={`${outlet.label} ${outlet.on ? 'ausschalten' : 'einschalten'}`}
              >
                Schalten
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
