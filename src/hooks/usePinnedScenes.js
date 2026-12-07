import { useCallback, useState } from 'react';
import { loadPinnedSceneIds, savePinnedSceneIds } from '../lib/scenes.js';

export function usePinnedScenes() {
  const [pins, setPins] = useState(loadPinnedSceneIds);

  const toggle = useCallback((entityId) => {
    setPins((current) => {
      const next = current.includes(entityId)
        ? current.filter((id) => id !== entityId)
        : [...current, entityId];
      savePinnedSceneIds(next);
      return next;
    });
  }, []);

  return { pins, toggle };
}
