import { Layers, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { friendlyName, speakerLabel } from '../lib/names.js';
import { CommitSlider } from './CommitSlider.jsx';
import { CoverArt } from './CoverArt.jsx';

export function SonosFooter({
  players,
  active,
  haUrl,
  haToken,
  onSelect,
  onControl,
  onOpenGroup,
}) {
  if (!active) {
    return (
      <div className="text-base text-slate-300">Keine Sonos-Player in Home Assistant gefunden.</div>
    );
  }

  const name = friendlyName(active);
  const title = active.attributes?.media_title || 'Bereit zur Wiedergabe';
  const artist = active.attributes?.media_artist || 'Sonos Multiroom';
  const playing = active.state === 'playing';
  const muted = Boolean(active.attributes?.is_volume_muted);
  const volume = active.attributes?.volume_level ?? 0.3;

  return (
    <>
      <div className="flex items-center gap-4 min-w-[280px] max-w-[380px]">
        <CoverArt
          haUrl={haUrl}
          haToken={haToken}
          entityPicture={active.attributes?.entity_picture}
          title={title}
        />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-amber-300 uppercase tracking-wider truncate">
            {name}
          </div>
          <div className="text-lg font-semibold text-white truncate">{title}</div>
          <div className="text-sm text-slate-300 truncate">{artist}</div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onControl(active.entity_id, 'media_previous_track')}
          className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 transition"
          aria-label="Vorheriger Titel"
          title="Vorheriger Titel"
        >
          <SkipBack className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={() => onControl(active.entity_id, 'media_play_pause')}
          className="w-14 h-14 rounded-2xl bg-white text-black hover:bg-slate-200 active:scale-95 transition flex items-center justify-center shadow-lg"
          aria-label={playing ? 'Pause' : 'Wiedergabe'}
          title={playing ? 'Pause' : 'Wiedergabe'}
        >
          {playing ? (
            <Pause className="w-6 h-6 fill-current" />
          ) : (
            <Play className="w-6 h-6 fill-current ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => onControl(active.entity_id, 'media_next_track')}
          className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 transition"
          aria-label="Nächster Titel"
          title="Nächster Titel"
        >
          <SkipForward className="w-6 h-6" />
        </button>
      </div>

      <div className="flex items-center gap-4 flex-1 justify-end min-w-0">
        <div className="flex items-center gap-3 w-52">
          <button
            type="button"
            onClick={() =>
              onControl(active.entity_id, 'volume_mute', { is_volume_muted: !muted })
            }
            className="text-slate-200 hover:text-white"
            aria-label={muted ? 'Stummschaltung aufheben' : 'Stummschalten'}
            title={muted ? 'Stummschaltung aufheben' : 'Stummschalten'}
          >
            {muted ? <VolumeX className="w-6 h-6 text-rose-400" /> : <Volume2 className="w-6 h-6" />}
          </button>
          <CommitSlider
            min={0}
            max={1}
            step={0.02}
            value={volume}
            ariaLabel={`Lautstärke ${name}`}
            onCommit={(next) =>
              onControl(active.entity_id, 'volume_set', { volume_level: Number(next) })
            }
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto max-w-[420px]">
          {players.map((player) => {
            const selected = player.entity_id === active.entity_id;
            const label = speakerLabel(player);
            return (
              <button
                key={player.entity_id}
                type="button"
                onClick={() => onSelect(player.entity_id)}
                aria-pressed={selected}
                className={`px-3.5 py-2.5 rounded-xl text-sm font-medium transition shrink-0 flex items-center gap-2 ${
                  selected ? 'bg-white text-black' : 'bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    player.state === 'playing' ? 'bg-emerald-400' : 'bg-slate-500'
                  }`}
                  aria-hidden="true"
                />
                {label}
              </button>
            );
          })}
        </div>

        {players.length > 1 ? (
          <button
            type="button"
            onClick={onOpenGroup}
            className="p-3.5 rounded-2xl bg-white/10 hover:bg-white/20 transition shrink-0"
            aria-label="Multiroom-Gruppen verwalten"
            title="Multiroom-Gruppen verwalten"
          >
            <Layers className="w-6 h-6" />
          </button>
        ) : null}
      </div>
    </>
  );
}
