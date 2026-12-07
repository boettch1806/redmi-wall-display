import { useEffect, useRef, useState } from 'react';

function nearlyEqual(a, b) {
  return Math.abs(Number(a) - Number(b)) < 0.001;
}

export function CommitSlider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onCommit,
  ariaLabel,
  className = 'w-full',
}) {
  const [draft, setDraft] = useState(value);
  const draftRef = useRef(value);
  const dragging = useRef(false);
  const committed = useRef(value);
  const timer = useRef(null);

  useEffect(() => {
    if (dragging.current) return;
    setDraft(value);
    draftRef.current = value;
    committed.current = value;
  }, [value]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const span = Number(max) - Number(min) || 1;
  const pct = ((Number(draft) - Number(min)) / span) * 100;

  const commit = (release) => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (release) dragging.current = false;
    const next = draftRef.current;
    if (nearlyEqual(next, committed.current)) return;
    committed.current = next;
    onCommit(next);
  };

  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={draft}
      aria-label={ariaLabel}
      className={className}
      onPointerDown={(event) => {
        dragging.current = true;
        if (event.currentTarget.setPointerCapture) {
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      }}
      onChange={(event) => {
        draftRef.current = event.target.value;
        setDraft(event.target.value);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => commit(false), 400);
      }}
      onPointerUp={() => commit(true)}
      onPointerCancel={() => commit(true)}
      onKeyUp={() => commit(true)}
      onBlur={() => commit(true)}
      style={{
        background: `linear-gradient(to right, rgba(255,255,255,0.9) ${pct}%, rgba(255,255,255,0.15) ${pct}%)`,
        borderRadius: '9999px',
        height: '6px',
      }}
    />
  );
}
