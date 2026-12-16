import { useCallback, useEffect, useState } from 'react';
import { Shield, ShieldAlert, ShieldOff, Timer } from 'lucide-react';
import { ALARM_ENTITY_ID } from '../constants.js';
import {
  ALARM_NOTICE_TIMEOUT_MS,
  alarmActions,
  alarmFeedback,
  alarmNoticeDecision,
  alarmStateView,
  codeRequired,
  confirmAlarmCommand,
} from '../lib/alarm.js';
import { AlarmKeypad } from './AlarmKeypad.jsx';
import { VacationToggle } from './VacationToggle.jsx';

const CARD = {
  disarmed: 'border-emerald-400/30 bg-emerald-500/[0.08]',
  away: 'border-rose-400/40 bg-rose-500/[0.12]',
  home: 'border-amber-300/35 bg-amber-400/[0.10]',
  night: 'border-indigo-300/35 bg-indigo-400/[0.12]',
  pending: 'border-amber-300/40 bg-amber-400/[0.12]',
  triggered: 'border-rose-400/70 bg-rose-600/[0.20]',
  unknown: 'border-white/10 bg-white/[0.05]',
};

const TITLE = {
  disarmed: 'text-emerald-100',
  away: 'text-rose-100',
  home: 'text-amber-100',
  night: 'text-indigo-100',
  pending: 'text-amber-100',
  triggered: 'text-rose-50',
  unknown: 'text-slate-100',
};

function StateIcon({ tone }) {
  const className = 'w-8 h-8';
  if (tone === 'disarmed') return <ShieldOff className={`${className} text-emerald-300`} />;
  if (tone === 'triggered') return <ShieldAlert className={`${className} text-rose-200`} />;
  if (tone === 'pending') return <Timer className={`${className} text-amber-200`} />;
  if (tone === 'unknown') return <Shield className={`${className} text-slate-400`} />;
  return <Shield className={`${className} text-white`} />;
}

function actionClass(actionId, tone) {
  const base =
    'min-h-[4.75rem] rounded-2xl px-3 text-lg font-semibold transition active:scale-[0.98] touch-manipulation disabled:opacity-40 disabled:active:scale-100';
  if (actionId === 'disarm') {
    if (tone === 'disarmed' || tone === 'unknown') {
      return `${base} bg-white/10 text-slate-200 hover:bg-white/15`;
    }
    return `${base} bg-emerald-400 text-slate-950 hover:bg-emerald-300`;
  }
  if (tone === 'disarmed' || tone === 'unknown') {
    return `${base} bg-white text-slate-950 hover:bg-slate-200`;
  }
  return `${base} bg-white/10 text-white hover:bg-white/15`;
}

export function AlarmTile({ entity, invoke, readEntity, canCall, vacationMode = null, onToggleVacation }) {
  const [actionId, setActionId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [pending, setPending] = useState(false);
  const closeKeypad = useCallback(() => setActionId(null), []);
  const view = alarmStateView(entity);
  const actions = alarmActions(entity?.attributes?.supported_features);
  const blocked = !canCall || !entity || view.state === 'unavailable' || pending;

  useEffect(() => {
    if (!feedback) return undefined;
    const entityState = entity?.state || '';
    const ageMs = Date.now() - feedback.at;
    if (
      alarmNoticeDecision({
        kind: feedback.kind,
        noticeState: feedback.state,
        entityState,
        ageMs,
        timeoutMs: ALARM_NOTICE_TIMEOUT_MS,
      }) === 'clear'
    ) {
      setFeedback(null);
      setPending(false);
      return undefined;
    }
    if (feedback.kind === 'error') return undefined;
    const stamp = feedback.at;
    const remaining = Math.max(0, ALARM_NOTICE_TIMEOUT_MS - ageMs);
    const timer = setTimeout(() => {
      setFeedback((current) => {
        if (!current || current.at !== stamp || current.kind === 'error') return current;
        return null;
      });
      setPending(false);
    }, remaining);
    return () => clearTimeout(timer);
  }, [feedback, entity?.state]);

  const run = useCallback(
    async (nextAction, code, allowEmpty = false) => {
      setPending(true);
      try {
        const result = await confirmAlarmCommand({
          invoke,
          readState: () => readEntity(ALARM_ENTITY_ID),
          entityId: ALARM_ENTITY_ID,
          actionId: nextAction,
          code,
          allowEmpty,
        });
        setFeedback({
          text: alarmFeedback(result),
          kind: result.ok ? 'progress' : 'error',
          state: result.state || '',
          at: Date.now(),
        });
        if (result.ok) setActionId(null);
        return result;
      } finally {
        setPending(false);
      }
    },
    [invoke, readEntity]
  );

  const onAction = (action) => {
    if (blocked) return;
    setFeedback(null);
    if (codeRequired(action.id, entity?.attributes)) {
      setActionId(action.id);
      return;
    }
    run(action.id, '', true);
  };

  const armed = view.tone !== 'disarmed' && view.tone !== 'unknown';
  const ordered = armed
    ? [...actions.filter((action) => action.id === 'disarm'), ...actions.filter((action) => action.id !== 'disarm')]
    : actions;
  const columns = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' }[actions.length] || 'grid-cols-2';

  return (
    <section
      aria-label="Alarm"
      className={`rounded-3xl border p-4 flex flex-col gap-3 min-h-[11.5rem] h-full ${CARD[view.tone] || CARD.unknown}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm uppercase tracking-wider text-slate-400">Alarm</div>
          <div className={`text-4xl font-semibold tracking-tight leading-none mt-2 ${TITLE[view.tone] || TITLE.unknown} ${view.tone === 'triggered' ? 'animate-pulse' : ''}`}>
            {view.title}
          </div>
          <div className="text-base text-slate-300 mt-2">{view.detail}</div>
        </div>
        <div className="p-3 rounded-2xl bg-black/20 shrink-0" aria-hidden="true">
          <StateIcon tone={view.tone} />
        </div>
      </div>

      {onToggleVacation ? (
        <div className="flex items-center justify-between gap-2">
          {vacationMode === true ? (
            <div
              className="min-w-0 flex items-center gap-2 text-sm font-medium rounded-xl px-2.5 py-1.5 text-sky-50 bg-sky-400/15 border border-sky-300/30"
              role="status"
            >
              Urlaub: nachts 22–06 scharf
            </div>
          ) : (
            <span aria-hidden="true" />
          )}
          <VacationToggle on={vacationMode} disabled={!canCall} onToggle={onToggleVacation} />
        </div>
      ) : null}

      {feedback ? (
        <div
          className={`text-sm rounded-xl px-3 py-2 leading-snug ${
            feedback.kind === 'error'
              ? 'text-rose-100 bg-rose-500/15 border border-rose-400/30'
              : 'text-slate-100 bg-black/20 border border-white/10'
          }`}
          role="status"
          aria-live="polite"
        >
          {feedback.text}
        </div>
      ) : null}

      <div className={`grid ${columns} gap-2 mt-auto`}>
        {ordered.map((action) => (
          <button
            key={action.id}
            type="button"
            disabled={blocked}
            onClick={() => onAction(action)}
            className={`${actionClass(action.id, view.tone)} ${armed && action.id === 'disarm' ? 'col-span-full' : ''}`}
          >
            {action.label}
          </button>
        ))}
      </div>

      {actionId ? (
        <AlarmKeypad actionId={actionId} onClose={closeKeypad} onSubmit={(code) => run(actionId, code, false)} />
      ) : null}
    </section>
  );
}
