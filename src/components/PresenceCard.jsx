import { useState } from 'react';
import { useAuthedImage } from '../hooks/useAuthedImage.js';
import { DASH } from '../lib/value.js';

function PersonChip({ person, haUrl, haToken }) {
  const src = useAuthedImage(haUrl, haToken, person.picture);
  const [broken, setBroken] = useState(false);
  const showPhoto = Boolean(src) && !broken;
  const tone = person.home === true ? 'text-emerald-200' : person.home === false ? 'text-slate-400' : 'text-slate-500';
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-white/[0.05] border border-white/10 px-2.5 py-2 min-w-0">
      {showPhoto ? (
        <img
          src={src}
          alt=""
          className="w-9 h-9 rounded-full object-cover shrink-0"
          onError={() => setBroken(true)}
        />
      ) : (
        <span
          className={`w-9 h-9 rounded-full shrink-0 inline-flex items-center justify-center text-xs font-semibold ${
            person.home ? 'bg-emerald-400/20 text-emerald-50' : 'bg-white/10 text-slate-200'
          }`}
          aria-hidden="true"
        >
          {person.initials}
        </span>
      )}
      <div className="min-w-0">
        <div className="text-sm font-semibold truncate">{person.name}</div>
        <div className={`text-xs truncate ${tone}`}>{person.label || DASH}</div>
      </div>
    </div>
  );
}

export function PresenceCard({ presence, haUrl, haToken, canCall, onToggleGuest }) {
  const people = presence?.people || [];
  const anyone =
    presence?.anyoneHome === true ? 'Jemand zuhause' : presence?.anyoneHome === false ? 'Niemand zuhause' : `Zuhause ${DASH}`;
  const guests = presence?.guestDevices;
  const guestMode = presence?.guestMode;
  return (
    <section aria-label="Anwesenheit" className="mb-4">
      <div className="grid grid-cols-2 gap-2">
        {people.map((person) => (
          <PersonChip key={person.id} person={person} haUrl={haUrl} haToken={haToken} />
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="min-w-0 flex-1 text-xs text-slate-400 truncate">
          {anyone} · {guests == null ? DASH : guests} Gäste-Geräte
        </div>
        <button
          type="button"
          aria-pressed={guestMode === true}
          disabled={!canCall || guestMode == null}
          onClick={() => onToggleGuest(!guestMode)}
          className={`shrink-0 min-h-11 px-3 rounded-2xl text-sm font-semibold border transition disabled:opacity-40 ${
            guestMode
              ? 'bg-amber-300 text-black border-amber-200'
              : 'bg-white/10 text-white border-white/10 hover:bg-white/15'
          }`}
        >
          Besuch
        </button>
      </div>
    </section>
  );
}
