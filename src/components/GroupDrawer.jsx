import { Check } from 'lucide-react';
import { friendlyName } from '../lib/names.js';
import { Modal } from './Modal.jsx';

export function GroupDrawer({ master, players, onToggle, onClose }) {
  if (!master) return null;
  const members = master.attributes?.group_members || [];
  return (
    <Modal
      titleId="group-title"
      title="Sonos Multiroom-Gruppe"
      subtitle={`Master: ${friendlyName(master)}`}
      onClose={onClose}
    >
      <div className="space-y-2.5">
        {players.map((player) => {
          const isMaster = player.entity_id === master.entity_id;
          const grouped = members.includes(player.entity_id);
          const name = friendlyName(player);
          return (
            <button
              key={player.entity_id}
              type="button"
              disabled={isMaster}
              onClick={() => onToggle(master.entity_id, player.entity_id, grouped)}
              aria-pressed={grouped}
              className="w-full p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between transition disabled:opacity-60"
            >
              <span className="text-base font-medium">
                {name}
                {isMaster ? ' (Master)' : ''}
              </span>
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center ${
                  grouped ? 'bg-emerald-500 text-black' : 'bg-white/10'
                }`}
                aria-hidden="true"
              >
                {grouped ? <Check className="w-4 h-4" /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
