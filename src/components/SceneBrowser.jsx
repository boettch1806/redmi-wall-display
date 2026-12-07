import { Star } from 'lucide-react';
import { friendlyName } from '../lib/names.js';
import { groupScenesByArea } from '../lib/scenes.js';
import { Modal } from './Modal.jsx';

function SceneRow({ scene, pinned, onActivate, onTogglePin }) {
  const name = friendlyName(scene.entity);
  return (
    <div className="flex items-stretch rounded-2xl bg-white/5 border border-white/10 overflow-hidden">
      <button
        type="button"
        onClick={() => onActivate(scene.entity.entity_id)}
        className="flex-1 px-4 py-3 text-left text-base font-medium"
      >
        {name}
      </button>
      <button
        type="button"
        onClick={() => onTogglePin(scene.entity.entity_id)}
        aria-pressed={pinned}
        aria-label={pinned ? `${name} nicht mehr anpinnen` : `${name} anpinnen`}
        title={pinned ? 'Nicht mehr anpinnen' : 'Anpinnen'}
        className={`px-4 ${pinned ? 'text-amber-300' : 'text-slate-400'}`}
      >
        <Star className={`w-5 h-5 ${pinned ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
}

export function SceneBrowser({ scenes, pinnedIds, onActivate, onTogglePin, onClose }) {
  const pinned = new Set(pinnedIds);
  const groups = groupScenesByArea(scenes);
  const favorites = scenes.filter((scene) => pinned.has(scene.entity.entity_id));

  return (
    <Modal
      wide
      titleId="scenes-title"
      title="Alle Szenen"
      subtitle="Nach Bereich. Der Stern pinnt eine Szene in die Seitenleiste."
      onClose={onClose}
    >
      {scenes.length === 0 ? (
        <p className="text-base text-slate-400">Keine Szenen gefunden.</p>
      ) : (
        <div className="space-y-5">
          {favorites.length > 0 ? (
            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-300/90 mb-2">
                Angeheftet
              </h3>
              <div className="space-y-2">
                {favorites.map((scene) => (
                  <SceneRow
                    key={`pin-${scene.entity.entity_id}`}
                    scene={scene}
                    pinned
                    onActivate={onActivate}
                    onTogglePin={onTogglePin}
                  />
                ))}
              </div>
            </section>
          ) : null}
          {groups.map(([area, items]) => (
            <section key={area}>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-2">
                {area}
              </h3>
              <div className="space-y-2">
                {items.map((scene) => (
                  <SceneRow
                    key={scene.entity.entity_id}
                    scene={scene}
                    pinned={pinned.has(scene.entity.entity_id)}
                    onActivate={onActivate}
                    onTogglePin={onTogglePin}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </Modal>
  );
}
