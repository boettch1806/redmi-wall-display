import { Cloud, CloudRain, Moon, Snowflake, Sun } from 'lucide-react';
import { friendlyName } from '../lib/names.js';
import { weatherIconKind, weatherLabel } from '../lib/weather.js';

const ICONS = {
  sun: Sun,
  'clear-night': Moon,
  rain: CloudRain,
  snow: Snowflake,
  cloud: Cloud,
};

const ICON_CLASS = {
  sun: 'text-amber-300',
  'clear-night': 'text-indigo-200',
  rain: 'text-sky-300',
  snow: 'text-cyan-100',
  cloud: 'text-slate-200',
};

export function WeatherIcon({ state, className }) {
  const kind = weatherIconKind(state);
  const Icon = ICONS[kind] || Sun;
  return <Icon className={`${ICON_CLASS[kind] || ICON_CLASS.sun} ${className || 'w-6 h-6'}`} aria-hidden="true" />;
}

export function WeatherCard({ entity }) {
  const kind = weatherIconKind(entity?.state);
  const Icon = ICONS[kind] || Sun;
  const temperature = entity?.attributes?.temperature;
  return (
    <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-4 mb-4 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-sm uppercase tracking-wider text-slate-400 truncate">
          {entity ? friendlyName(entity) : 'Wetter'}
        </div>
        <div className="text-5xl font-semibold mt-1 tabular-nums leading-none">
          {temperature !== undefined && temperature !== null ? `${Math.round(Number(temperature))}°` : '--°'}
        </div>
        <div className="text-base text-slate-300 mt-2">{weatherLabel(entity?.state)}</div>
      </div>
      <div className="p-3 rounded-2xl bg-white/5 shrink-0" aria-hidden="true">
        <Icon className={`w-12 h-12 ${ICON_CLASS[kind] || ICON_CLASS.sun}`} />
      </div>
    </div>
  );
}
