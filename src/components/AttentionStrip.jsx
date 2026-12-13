import { BatteryWarning, Check, DoorOpen, Siren } from 'lucide-react';
import { DASH } from '../lib/value.js';

const TONE = {
  ok: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-50',
  warn: 'border-amber-300/40 bg-amber-400/15 text-amber-50',
  danger: 'border-rose-400/45 bg-rose-500/20 text-rose-50',
  idle: 'border-white/10 bg-white/[0.04] text-slate-300',
};

function ChipIcon({ id }) {
  if (id === 'smoke') return <Siren className="w-4 h-4 shrink-0" aria-hidden="true" />;
  if (id === 'door') return <DoorOpen className="w-4 h-4 shrink-0" aria-hidden="true" />;
  if (id === 'batteries') return <BatteryWarning className="w-4 h-4 shrink-0" aria-hidden="true" />;
  return null;
}

export function AttentionStrip({ attention }) {
  if (!attention?.ready) {
    return (
      <div className={`shrink-0 rounded-2xl border px-4 py-2 text-sm font-medium ${TONE.idle}`} role="status">
        Status {DASH}
      </div>
    );
  }

  if (attention.ok) {
    return (
      <div className={`shrink-0 rounded-2xl border px-4 py-2 flex items-center gap-2 text-sm font-semibold ${TONE.ok}`} role="status">
        <Check className="w-4 h-4" aria-hidden="true" />
        Alles ok
      </div>
    );
  }

  return (
    <div className="shrink-0 flex flex-wrap gap-2" role="status">
      {attention.chips.map((chip) => (
        <span
          key={chip.id}
          title={chip.detail || chip.label}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium ${TONE[chip.tone] || TONE.warn}`}
        >
          <ChipIcon id={chip.id} />
          {chip.label}
        </span>
      ))}
    </div>
  );
}
