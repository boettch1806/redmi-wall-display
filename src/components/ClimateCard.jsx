import { Droplets, Thermometer } from 'lucide-react';

function missingLabel(place) {
  if (place.temperatureUnavailable && place.humidityUnavailable) return 'Nicht verfügbar';
  if (place.temperatureUnavailable) return 'Temperatur nicht verfügbar';
  if (place.humidityUnavailable) return 'Feuchtigkeit nicht verfügbar';
  return '';
}

export function ClimateCard({ place }) {
  const note = missingLabel(place);
  const temperature = place.temperatureText ? `${place.temperatureText} ${place.unit || '°C'}` : '—';
  const humidity = place.humidityText ? `${place.humidityText} %` : '—';
  return (
    <article
      aria-label={note ? `${place.label}, ${note}` : `${place.label}, ${temperature}, ${humidity} Luftfeuchtigkeit`}
      className="bg-white/[0.05] border border-white/10 rounded-3xl p-4 flex flex-col justify-between min-h-[11.5rem] min-w-0 h-full"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm uppercase tracking-wider text-slate-400 truncate">{place.label}</div>
        <Thermometer className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
      </div>
      <div>
        <div className="text-4xl font-semibold tabular-nums tracking-tight leading-none">
          {place.temperatureText ? (
            <>
              {place.temperatureText}
              <span className="text-2xl text-slate-300 ml-1">{place.unit || '°C'}</span>
            </>
          ) : (
            '—'
          )}
        </div>
        <div className="mt-3 flex items-center gap-2 text-xl text-slate-200">
          <Droplets className="w-5 h-5 text-sky-300 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">{humidity}</span>
        </div>
        {note ? <div className="text-sm text-amber-200/90 mt-2 leading-snug">{note}</div> : null}
      </div>
    </article>
  );
}
