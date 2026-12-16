import { Palmtree } from 'lucide-react';

/**
 * Urlaub switch (input_boolean.urlaub). A tap toggles it in Home Assistant.
 * on: true = on, false = off, null = helper missing or unavailable.
 */
export function VacationToggle({ on, disabled, onToggle }) {
  const active = on === true;
  const label = on == null ? '–' : active ? 'An' : 'Aus';
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`Urlaub ${on == null ? 'nicht verfügbar' : active ? 'an' : 'aus'}`}
      disabled={disabled || on == null}
      onClick={onToggle}
      className={`shrink-0 min-h-12 pl-2.5 pr-3 rounded-2xl border flex items-center gap-2 transition active:scale-[0.98] touch-manipulation disabled:opacity-40 disabled:active:scale-100 ${
        active
          ? 'bg-sky-300 text-slate-950 border-sky-200 hover:bg-sky-200'
          : 'bg-white/10 text-white border-white/10 hover:bg-white/15'
      }`}
    >
      <Palmtree className={`w-5 h-5 ${active ? 'text-slate-950' : 'text-emerald-300'}`} aria-hidden="true" />
      <span className="text-base font-semibold">Urlaub</span>
      <span
        className={`text-xs font-bold uppercase tracking-wider rounded-full px-2 py-0.5 ${
          active ? 'bg-slate-950/15 text-slate-950' : 'bg-black/25 text-slate-300'
        }`}
      >
        {label}
      </span>
    </button>
  );
}
