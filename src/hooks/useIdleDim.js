import { useCallback, useEffect, useRef, useState } from 'react';
import { idleDelayMs, isNightHour } from '../lib/idle.js';

export function useIdleDim() {
  const [dimmed, setDimmed] = useState(false);
  const [night, setNight] = useState(() => isNightHour(new Date()));
  const [guard, setGuard] = useState(false);
  const wakeRef = useRef(() => {});

  useEffect(() => {
    let idleTimer;
    let guardTimer;
    const dimmedRef = { current: false };
    const nightRef = { current: isNightHour(new Date()) };

    const arm = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        dimmedRef.current = true;
        setDimmed(true);
      }, idleDelayMs(new Date()));
    };

    const wake = () => {
      if (dimmedRef.current) {
        setGuard(true);
        clearTimeout(guardTimer);
        guardTimer = setTimeout(() => setGuard(false), 450);
      }
      dimmedRef.current = false;
      setDimmed(false);
      arm();
    };

    wakeRef.current = wake;

    const onActivity = (event) => {
      const target = event.target;
      if (target instanceof Element && target.closest('[data-wake-overlay]')) return;
      wake();
    };

    window.addEventListener('pointerdown', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity);
    arm();

    const nightTimer = setInterval(() => {
      const next = isNightHour(new Date());
      if (next === nightRef.current) return;
      nightRef.current = next;
      setNight(next);
      if (!dimmedRef.current) arm();
    }, 30_000);

    return () => {
      clearTimeout(idleTimer);
      clearTimeout(guardTimer);
      clearInterval(nightTimer);
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
    };
  }, []);

  const wake = useCallback(() => wakeRef.current(), []);
  return { dimmed, night, guard, wake };
}
