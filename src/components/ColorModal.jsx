import { COLOR_PRESETS } from '../constants.js';
import { friendlyName } from '../lib/names.js';
import { Modal } from './Modal.jsx';

export function ColorModal({ entity, onClose, onPick }) {
  if (!entity) return null;
  const name = friendlyName(entity);
  return (
    <Modal titleId="color-title" title={name} subtitle="Lichtfarbe auswählen" onClose={onClose}>
      <div className="grid grid-cols-3 gap-3">
        {COLOR_PRESETS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            onClick={() => onPick(entity.entity_id, preset.rgb)}
            className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex flex-col items-center gap-2 transition"
          >
            <span
              className="w-12 h-12 rounded-full shadow-inner border border-white/20"
              style={{ backgroundColor: preset.hex }}
              aria-hidden="true"
            />
            <span className="text-sm font-medium">{preset.name}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
