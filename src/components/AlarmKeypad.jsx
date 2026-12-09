import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Delete, X } from 'lucide-react';
import { alarmFeedback, createCodeBuffer, keypadTitle, maskCode } from '../lib/alarm.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function AlarmKeypad({ actionId, onSubmit, onClose }) {
  const bufferRef = useRef(null);
  if (!bufferRef.current) bufferRef.current = createCodeBuffer();
  const dialogRef = useRef(null);
  const busyRef = useRef(false);
  const submitRef = useRef(async () => {});
  const [length, setLength] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    dialogRef.current?.focus();
    const buffer = bufferRef.current;
    return () => buffer?.clear();
  }, []);

  const push = (digit) => {
    if (busyRef.current) return;
    bufferRef.current.push(digit);
    setLength(bufferRef.current.length());
    setError('');
  };

  const backspace = () => {
    if (busyRef.current) return;
    bufferRef.current.backspace();
    setLength(bufferRef.current.length());
  };

  async function submit() {
    if (busyRef.current) return;
    busyRef.current = true;
    const entered = bufferRef.current.take();
    setLength(0);
    if (!entered) {
      busyRef.current = false;
      setError(alarmFeedback({ ok: false, reason: 'empty' }));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await onSubmit(entered);
      if (!result?.ok) setError(alarmFeedback(result));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  submitRef.current = submit;

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (busyRef.current) return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        bufferRef.current.push(event.key);
        setLength(bufferRef.current.length());
        setError('');
        return;
      }
      if (event.key === 'Backspace') {
        event.preventDefault();
        bufferRef.current.backspace();
        setLength(bufferRef.current.length());
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        submitRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const masked = maskCode(length);

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="alarm-keypad-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="bg-[#14161f] border border-white/15 rounded-3xl p-6 w-full max-w-lg shadow-2xl outline-none"
      >
        <div className="flex items-start justify-between gap-3 mb-1">
          <h2 id="alarm-keypad-title" className="text-2xl font-semibold tracking-tight">
            {keypadTitle(actionId)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schliessen"
            title="Schliessen"
            className="p-2.5 rounded-full bg-white/5 hover:bg-white/15 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-base text-slate-400 mb-4">Code eingeben. Die Ziffern bleiben verdeckt.</p>

        <div
          className="h-16 mb-4 rounded-2xl bg-black/30 border border-white/10 flex items-center justify-center"
          aria-live="polite"
          aria-label={length ? `Code, ${length} Ziffern` : 'Code eingeben'}
        >
          {masked ? (
            <span className="text-4xl tracking-[0.45em] text-white" aria-hidden="true">
              {masked}
            </span>
          ) : (
            <span className="text-xl text-slate-500">Code eingeben</span>
          )}
        </div>

        {error ? (
          <div
            className="mb-4 text-base text-rose-100 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2 leading-snug"
            role="alert"
          >
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-3 gap-3">
          {KEYS.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => push(digit)}
              disabled={busy}
              className="h-20 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-[0.98] text-3xl font-semibold transition touch-manipulation disabled:opacity-50"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={backspace}
            disabled={busy}
            aria-label="Letzte Ziffer löschen"
            title="Letzte Ziffer löschen"
            className="h-20 rounded-2xl bg-white/5 hover:bg-white/10 active:scale-[0.98] text-slate-200 transition touch-manipulation flex items-center justify-center disabled:opacity-50"
          >
            <Delete className="w-8 h-8" />
          </button>
          <button
            type="button"
            onClick={() => push('0')}
            disabled={busy}
            className="h-20 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-[0.98] text-3xl font-semibold transition touch-manipulation disabled:opacity-50"
          >
            0
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={busy || length === 0}
            className="h-20 rounded-2xl bg-white text-slate-950 hover:bg-slate-200 active:scale-[0.98] text-xl font-semibold transition touch-manipulation disabled:opacity-40"
          >
            {busy ? 'Prüfe…' : 'OK'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
