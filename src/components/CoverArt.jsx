import { useEffect, useState } from 'react';
import { Speaker } from 'lucide-react';
import { useAuthedImage } from '../hooks/useAuthedImage.js';

export function CoverArt({ haUrl, haToken, entityPicture, title }) {
  const src = useAuthedImage(haUrl, haToken, entityPicture);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div className="w-16 h-16 rounded-2xl bg-white/10 overflow-hidden shrink-0 flex items-center justify-center border border-white/10">
      {src && !failed ? (
        <img
          src={src}
          alt={title ? `Cover ${title}` : 'Cover'}
          className="w-full h-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Speaker className="w-7 h-7 text-slate-400" aria-hidden="true" />
      )}
    </div>
  );
}
