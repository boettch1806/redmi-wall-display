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

function Detail({ children }) {
  return <div className="text-[11px] leading-tight text-slate-400 tabular-nums truncate">{children || DASH}</div>;
}

export function ForecastCard({ forecast, className = '' }) {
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
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-6 gap-2">
            {hourly.length === 0 ? (
              <p className="text-slate-400 text-sm col-span-6">{DASH}</p>
            ) : (
              hourly.map((slot) => (
                <div key={slot.key} className="rounded-xl bg-black/20 px-1.5 py-2 text-center min-w-0">
                  <div className="text-xs text-slate-400 tabular-nums">{slot.hour}</div>
                  <div className="flex items-center justify-center gap-1 my-1">
                    <WeatherIcon state={slot.condition} className="w-4 h-4" />
                    <span className="text-sm font-semibold tabular-nums">{tempText(slot.temperature)}</span>
                  </div>
                  <Detail>
                    {slot.probability != null ? `${slot.probability}%` : DASH}
                    {slot.precipitationText ? ` · ${slot.precipitationText}` : ''}
                  </Detail>
                  <Detail>{slot.windText}</Detail>
                </div>
              ))
            )}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {daily.map((day) => (
              <div key={day.key} className="rounded-xl bg-black/20 px-1.5 py-2 text-center min-w-0">
                <div className="text-xs font-medium text-slate-200 truncate">{day.label}</div>
                <div className="text-[11px] text-slate-500 truncate">{day.dateLabel}</div>
                <div className="flex justify-center my-1">
                  <WeatherIcon state={day.condition} className="w-4 h-4" />
                </div>
                <div className="text-sm font-semibold tabular-nums leading-none">{tempText(day.high)}</div>
                <div className={`text-xs tabular-nums mt-1 ${day.frost ? 'text-sky-200' : 'text-slate-400'}`}>
                  {tempText(day.low)}
                </div>
                <Detail>{day.precipitationText}</Detail>
                <Detail>{day.windText}</Detail>
              </div>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
