import { CloudSun, Snowflake } from 'lucide-react';
import { useNow } from '../hooks/useNow.js';
import { frostRisk, selectDaily, selectHourly } from '../lib/forecast.js';
import { DASH } from '../lib/value.js';
import { Panel } from './Panel.jsx';
import { WeatherIcon } from './WeatherCard.jsx';

function tempText(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DASH;
  return `${Math.round(value)}°`;
}

export function ForecastCard({ forecast, className = 'col-span-6' }) {
  const now = useNow();
  const ready = forecast?.status === 'ready';
  const hourly = ready ? selectHourly(forecast.hourly, now) : [];
  const daily = ready ? selectDaily(forecast.daily, now) : [];
  const frost = ready && frostRisk(hourly, daily);
  return (
    <Panel
      title="Vorhersage"
      icon={CloudSun}
      className={className}
      extra={
        frost ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-100 bg-sky-400/15 border border-sky-300/30 rounded-full px-2 py-1">
            <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />
            Frost möglich
          </span>
        ) : null
      }
    >
      {!ready ? (
        <p className="text-slate-400 text-sm">{DASH}</p>
      ) : (
        <div className="flex flex-col gap-2">
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${Math.max(hourly.length, 1)}, minmax(0, 1fr))` }}
          >
            {hourly.length === 0 ? (
              <p className="text-slate-400 text-sm">{DASH}</p>
            ) : (
              hourly.map((slot) => (
                <div key={slot.key} className="text-center min-w-0">
                  <div className="text-xs text-slate-400 tabular-nums">{slot.hour}</div>
                  <div className="flex justify-center my-0.5">
                    <WeatherIcon state={slot.condition} className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-semibold tabular-nums leading-none">{tempText(slot.temperature)}</div>
                  {slot.probability != null && slot.probability >= 30 ? (
                    <div className="text-[11px] text-sky-200 tabular-nums">{slot.probability}%</div>
                  ) : null}
                </div>
              ))
            )}
          </div>
          <div className="grid grid-cols-5 gap-1">
            {daily.map((day) => (
              <div key={day.key} className="text-center rounded-xl bg-black/20 px-1 py-1 min-w-0">
                <div className="text-xs text-slate-300 truncate">{day.label}</div>
                <div className="flex items-center justify-center gap-1 mt-0.5">
                  <WeatherIcon state={day.condition} className="w-4 h-4" />
                  <span className="text-sm font-semibold tabular-nums">{tempText(day.high)}</span>
                  <span className={`text-xs tabular-nums ${day.frost ? 'text-sky-200' : 'text-slate-400'}`}>
                    {tempText(day.low)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
