import { useEffect, useState } from 'react';

function clockShift(date) {
  const minute = date.getMinutes();
  const x = [0, 1, 2, 1, 0, -1, -2, -1][minute % 8];
  const y = [0, -1, 0, 1, 2, 1, 0, -1][Math.floor(minute / 2) % 8];
  return { x, y };
}

export function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer;
    const tick = () => {
      const next = new Date();
      setNow(next);
      const delay = Math.max(500, (60 - next.getSeconds()) * 1000 - next.getMilliseconds() + 50);
      timer = setTimeout(tick, delay);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') setNow(new Date());
    };
    tick();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const shift = clockShift(now);

  return (
    <div
      className="mb-6"
      style={{ transform: `translate(${shift.x}px, ${shift.y}px)` }}
    >
      <div className="text-7xl font-light tracking-tight tabular-nums leading-none">
        <time dateTime={now.toISOString()}>
          {now.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })}
        </time>
      </div>
      <div className="text-lg text-slate-300 mt-2 font-medium capitalize">
        {now.toLocaleDateString('de-CH', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
      </div>
    </div>
  );
}
