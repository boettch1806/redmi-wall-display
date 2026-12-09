import { useState } from 'react';
import { Battery, Home, MapPin, Pause, Play, Wrench } from 'lucide-react';
import {
  segmentCleanRequest,
  shortcutPressRequest,
  vacuumCommandRequest,
  orderedSegmentIds,
} from '../lib/vacuum.js';

const CARD = {
  docked: 'border-emerald-400/30 bg-emerald-500/[0.08]',
  cleaning: 'border-sky-400/35 bg-sky-500/[0.10]',
  paused: 'border-amber-300/40 bg-amber-400/[0.10]',
  returning: 'border-indigo-300/35 bg-indigo-400/[0.10]',
  error: 'border-rose-400/50 bg-rose-600/[0.14]',
  idle: 'border-white/10 bg-white/[0.05]',
  unknown: 'border-white/10 bg-white/[0.05]',
};

const TITLE = {
  docked: 'text-emerald-100',
  cleaning: 'text-sky-100',
  paused: 'text-amber-100',
  returning: 'text-indigo-100',
  error: 'text-rose-50',
  idle: 'text-slate-100',
  unknown: 'text-slate-100',
};

function ActionButton({ children, onClick, disabled, tone = 'quiet', wide = false }) {
  const className = `${wide ? 'col-span-2' : ''} ${
    tone === 'primary' ? 'bg-white text-slate-950 hover:bg-slate-200' : 'bg-white/10 text-white hover:bg-white/15'
  }`;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`min-h-[4.25rem] rounded-2xl px-4 text-lg font-semibold transition active:scale-[0.98] touch-manipulation disabled:opacity-40 disabled:active:scale-100 inline-flex items-center justify-center gap-2 ${className}`}
    >
      {children}
    </button>
  );
}

export function VacuumTile({ model, invoke, canCall }) {
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const rooms = model?.rooms || [];
  const actions = model?.actions || {};
  const segments = orderedSegmentIds(selected, rooms);
  const blocked = !canCall || busy;

  const toggleRoom = (id) => {
    setNote('');
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const run = async (request) => {
    if (blocked || !request?.service) return;
    setBusy(true);
    setNote('');
    try {
      await invoke(request.domain, request.service, request.data, request.target);
      if (request.service === 'vacuum_clean_segment') setSelected([]);
    } catch {
      setNote('Befehl nicht ausgeführt');
    } finally {
      setBusy(false);
    }
  };

  const detail = [model?.currentRoom, model?.progress != null ? `${model.progress} %` : '']
    .filter(Boolean)
    .join(' · ');

  return (
    <section
      aria-label="Saugroboter"
      className={`rounded-3xl border p-4 flex flex-col gap-3 ${CARD[model?.tone] || CARD.unknown}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm uppercase tracking-wider text-slate-400">Saugroboter</div>
          <div className={`text-4xl font-semibold tracking-tight leading-none mt-2 ${TITLE[model?.tone] || TITLE.unknown}`}>
            {model?.statusLabel || 'Kein Saugroboter'}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-slate-300">
            {detail ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" aria-hidden="true" />
                {detail}
              </span>
            ) : null}
            {model?.errorText ? <span className="text-rose-100">{model.errorText}</span> : null}
            {model?.maintenanceDue ? (
              <span className="inline-flex items-center gap-1.5 text-amber-200">
                <Wrench className="w-4 h-4" aria-hidden="true" />
                Wartung fällig
              </span>
            ) : null}
          </div>
        </div>
        <div className="shrink-0 rounded-2xl bg-black/20 px-3 py-2 flex items-center gap-2">
          <Battery className="w-5 h-5 text-slate-300" aria-hidden="true" />
          <span className="text-2xl font-semibold tabular-nums">
            {model?.battery != null ? `${model.battery} %` : '—'}
          </span>
        </div>
      </div>

      {note ? (
        <div className="text-sm text-rose-100 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2" role="alert">
          {note}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        {actions.start ? (
          <ActionButton
            tone="primary"
            disabled={blocked}
            onClick={() => run(vacuumCommandRequest('start'))}
            wide={!actions.pause && !actions.returnToBase}
          >
            <Play className="w-5 h-5" aria-hidden="true" />
            {actions.startLabel || 'Start'}
          </ActionButton>
        ) : null}
        {actions.pause ? (
          <ActionButton
            tone="primary"
            disabled={blocked}
            onClick={() => run(vacuumCommandRequest('pause'))}
            wide={!actions.returnToBase}
          >
            <Pause className="w-5 h-5" aria-hidden="true" />
            Pause
          </ActionButton>
        ) : null}
        {actions.returnToBase ? (
          <ActionButton disabled={blocked} onClick={() => run(vacuumCommandRequest('return'))} wide={!actions.start && !actions.pause}>
            <Home className="w-5 h-5" aria-hidden="true" />
            Zurück zur Station
          </ActionButton>
        ) : null}
      </div>

      <div>
        <div className="text-sm uppercase tracking-wider text-slate-400 mb-2">Räume</div>
        <div className="flex flex-wrap gap-2">
          {rooms.map((room) => {
            const index = segments.indexOf(room.id);
            const active = index !== -1;
            return (
              <button
                key={room.id}
                type="button"
                aria-pressed={active}
                disabled={blocked}
                onClick={() => toggleRoom(room.id)}
                className={`min-h-12 px-4 rounded-full text-base font-medium transition touch-manipulation disabled:opacity-40 ${
                  active ? 'bg-white text-slate-950' : 'bg-white/10 text-slate-100 hover:bg-white/15'
                }`}
              >
                {active ? <span className="tabular-nums mr-1">{index + 1}</span> : null}
                {room.name}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        disabled={blocked || segments.length === 0}
        onClick={() => run(segmentCleanRequest(segments))}
        className="min-h-[4.25rem] rounded-2xl bg-sky-400 text-slate-950 text-lg font-semibold hover:bg-sky-300 active:scale-[0.99] transition touch-manipulation disabled:opacity-40 disabled:active:scale-100"
      >
        Ausgewählte Räume reinigen{segments.length ? ` (${segments.length})` : ''}
      </button>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {(model?.shortcuts || []).map((shortcut) => (
          <button
            key={shortcut.entityId}
            type="button"
            disabled={blocked}
            onClick={() => run(shortcutPressRequest(shortcut.entityId))}
            className="min-h-[4.25rem] rounded-2xl bg-white/10 hover:bg-white/15 text-base font-semibold px-4 transition active:scale-[0.98] touch-manipulation disabled:opacity-40"
          >
            {shortcut.label}
          </button>
        ))}
      </div>
    </section>
  );
}
