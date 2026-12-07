import { memo } from 'react';
import { Lightbulb, Palette } from 'lucide-react';
import { friendlyName } from '../lib/names.js';
import { CommitSlider } from './CommitSlider.jsx';

function supportsColor(entity) {
  const modes = entity?.attributes?.supported_color_modes;
  if (!Array.isArray(modes)) return false;
  return modes.some((mode) => ['rgb', 'rgbw', 'rgbww', 'hs', 'xy'].includes(mode));
}

function LightCardComponent({ entity, isRoomGroup, onToggle, onBrightness, onOpenColor }) {
  const name = friendlyName(entity);
  const isOn = entity.state === 'on';
  const brightnessPct = isOn ? Math.round(((entity.attributes?.brightness || 255) / 255) * 100) : 0;
  const rgb = entity.attributes?.rgb_color;
  const glow =
    isOn && Array.isArray(rgb)
      ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.22)`
      : isOn
        ? 'rgba(251, 191, 36, 0.20)'
        : 'rgba(255, 255, 255, 0.04)';
  const iconBg =
    isOn && Array.isArray(rgb)
      ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
      : isOn
        ? '#fbbf24'
        : 'rgba(255, 255, 255, 0.1)';
  const colored = supportsColor(entity);

  return (
    <div
      style={{ backgroundColor: glow }}
      className={`rounded-3xl p-4 border transition-colors flex flex-col justify-between min-h-[11rem] ${
        isOn ? 'border-white/25 shadow-lg' : 'border-white/10'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onToggle(entity.entity_id)}
          aria-pressed={isOn}
          aria-label={isOn ? `${name} ausschalten` : `${name} einschalten`}
          title={isOn ? `${name} ausschalten` : `${name} einschalten`}
          style={{ backgroundColor: iconBg }}
          className="w-12 h-12 rounded-2xl flex items-center justify-center transition active:scale-90 shrink-0"
        >
          <Lightbulb className={`w-6 h-6 ${isOn ? 'text-slate-950' : 'text-slate-400'}`} />
        </button>
        {colored ? (
          <button
            type="button"
            onClick={() => onOpenColor(entity.entity_id)}
            className="p-2.5 rounded-xl bg-black/25 hover:bg-black/40 text-slate-200 transition"
            aria-label={`Farbe für ${name} wählen`}
            title="Farbe wählen"
          >
            <Palette className="w-5 h-5" />
          </button>
        ) : null}
      </div>

      <div>
        <button
          type="button"
          onClick={() => onToggle(entity.entity_id)}
          className="text-left mb-2 w-full"
          aria-label={`${name} umschalten`}
        >
          <div className="text-base font-semibold text-white truncate">{name}</div>
          <div className="text-sm text-slate-300/90">
            {isRoomGroup ? 'Raum · ' : ''}
            {isOn ? `${brightnessPct} %` : 'Aus'}
          </div>
        </button>
        <CommitSlider
          min={1}
          max={100}
          step={1}
          value={brightnessPct || 1}
          ariaLabel={`Helligkeit ${name}`}
          onCommit={(next) => onBrightness(entity.entity_id, next)}
        />
      </div>
    </div>
  );
}

function sameLight(prev, next) {
  return (
    prev.entity === next.entity &&
    prev.isRoomGroup === next.isRoomGroup &&
    prev.onToggle === next.onToggle &&
    prev.onBrightness === next.onBrightness &&
    prev.onOpenColor === next.onOpenColor
  );
}

export const LightCard = memo(LightCardComponent, sameLight);
