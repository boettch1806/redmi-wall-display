import { CloudSun, Snowflake } from 'lucide-react';
import { useNow } from '../hooks/useNow.js';
import { everyNth, frostRisk, precipLabel, selectDaily, selectHourly } from '../lib/forecast.js';
import { DASH } from '../lib/value.js';
import { Panel } from './Panel.jsx';
import { WeatherIcon } from './WeatherCard.jsx';

function tempText(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DASH;
  return `${Math.round(value)}°`;
}

function TempSpan({ low, high, min, max, frost }) {
  if (typeof low !== 'number' || typeof high !== 'number') return null;
  const span = Math.max(max - min, 1);
  const start = ((Math.min(low, high) - min) / span) * 100;
  const width = (Math.abs(high - low) / span) * 100;
  return (
    <div className="relative h-2.5 rounded-full bg-white/10 mt-1.5" aria-hidden="true">
      <div
        className={`absolute inset-y-0 rounded-full ${frost ? 'bg-sky-300' : 'bg-amber-200'}`}
        style={{ left: `${start}%`, width: `${Math.max(width, 8)}%` }}
      />
    </div>
  );
}

export function ForecastCard({ forecast, className = '' }) {
  const now = useNow();
  const ready = forecast?.status === 'ready';
  const hourly = ready ? everyNth(selectHourly(forecast.hourly, now), 2) : [];
  const daily = ready ? selectDaily(forecast.daily, now) : [];
  const frost = ready && frostRisk(selectHourly(forecast.hourly, now), daily);
  const lows = daily.map((day) => day.low).filter((value) => typeof value === 'number');
  const highs = daily.map((day) => day.high).filter((value) => typeof value === 'number');
  const weekMin = lows.length ? Math.min(...lows) : 0;
  const weekMax = highs.length ? Math.max(...highs) : 1;

  return (
    <Panel
      title="Vorhersage"
      icon={CloudSun}
      className={className}
      extra={
        frost ? (
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-sky-100 bg-sky-400/15 border border-sky-300/30 rounded-full px-2.5 py-1 whitespace-nowrap">
            <Snowflake className="w-4 h-4" aria-hidden="true" />
            Frost möglich
          </span>
        ) : null
      }
    >
      {!ready ? (
        <p className="text-slate-400 text-base">{DASH}</p>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex gap-2">
            {hourly.length === 0 ? (
              <p className="text-slate-400 text-base">{DASH}</p>
            ) : (
              hourly.map((slot) => {
                const rain = precipLabel(slot);
                return (
                  <div key={slot.key} className="flex-1 rounded-2xl bg-black/20 px-2 py-3 text-center min-w-0">
                    <div className="text-base text-slate-300 tabular-nums whitespace-nowrap">{slot.hour}</div>
                    <div className="flex justify-center my-1.5">
                      <WeatherIcon state={slot.condition} className="w-8 h-8" />
                    </div>
                    <div className="text-2xl font-semibold tabular-nums whitespace-nowrap leading-none">
                      {tempText(slot.temperature)}
                    </div>
                    <div className="mt-1.5 h-6 text-base text-sky-200 tabular-nums whitespace-nowrap">
                      {rain || ''}
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <ul className="flex flex-col">
            {daily.map((day) => {
              const rain = typeof day.precipitation === 'number' && day.precipitation > 0 ? day.precipitationText : '';
              return (
                <li
                  key={day.key}
                  className="grid grid-cols-[5.75rem_2.5rem_minmax(8rem,1fr)_6.5rem_9.5rem] items-center gap-3 py-2 border-t border-white/10 first:border-t-0"
                >
                  <div className="text-lg font-medium whitespace-nowrap">{day.label}</div>
                  <WeatherIcon state={day.condition} className="w-8 h-8" />
                  <div className="min-w-0">
                    <div className="text-xl font-semibold tabular-nums whitespace-nowrap">
                      <span className={day.frost ? 'text-sky-200' : ''}>{tempText(day.low)}</span>
                      <span className="text-slate-500 font-normal"> / </span>
                      {tempText(day.high)}
                    </div>
                    <TempSpan low={day.low} high={day.high} min={weekMin} max={weekMax} frost={day.frost} />
                  </div>
                  <div className="text-base text-sky-200 tabular-nums whitespace-nowrap text-right">{rain}</div>
                  <div className="text-base text-slate-200 tabular-nums whitespace-nowrap text-right">
                    {day.windText || DASH}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Panel>
  );
}
