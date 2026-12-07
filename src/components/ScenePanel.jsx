import { Sparkles, Star } from 'lucide-react';
import { friendlyName } from '../lib/names.js';

export function ScenePanel({ scenes, onActivate, onUnpin, onBrowse }) {
  return (
    <div>
      <div className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-amber-400" />
        Schnelle Szenen
      </div>
      {scenes.length === 0 ? (
        <p className="text-sm text-slate-400 mb-3">
          Keine Favoriten. Über «Alle Szenen» Szenen anpinnen.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2 mb-2">
          {scenes.map((scene) => {
            const name = friendlyName(scene.entity);
            return (
              <div
                key={scene.entity.entity_id}
                className="rounded-2xl bg-white/[0.05] border border-white/10 flex min-h-[4.5rem]"
              >
                <button
                  type="button"
                  onClick={() => onActivate(scene.entity.entity_id)}
                  className="flex-1 p-3 text-left text-sm font-medium text-slate-100 line-clamp-2"
                >
                  {name}
                </button>
                <button
                  type="button"
                  onClick={() => onUnpin(scene.entity.entity_id)}
                  className="px-2 text-amber-300"
                  aria-label={`${name} nicht mehr anpinnen`}
                  title="Nicht mehr anpinnen"
                >
                  <Star className="w-4 h-4 fill-current" />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <button
        type="button"
        onClick={onBrowse}
        className="w-full p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold"
      >
        Alle Szenen
      </button>
    </div>
  );
}
