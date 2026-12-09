// Home Assistant AlarmControlPanelEntityFeature bits.
// 27 = ARM_HOME | ARM_AWAY | TRIGGER | ARM_CUSTOM_BYPASS.
// ARM_NIGHT (4) and ARM_VACATION (32) are not part of 27.
export const ALARM_FEATURES = {
  ARM_HOME: 1,
  ARM_AWAY: 2,
  ARM_NIGHT: 4,
  TRIGGER: 8,
  ARM_CUSTOM_BYPASS: 16,
  ARM_VACATION: 32,
};

const ACTIONS = {
  away: { id: 'away', service: 'alarm_arm_away', feature: 'armAway', label: 'Abwesend' },
  home: { id: 'home', service: 'alarm_arm_home', feature: 'armHome', label: 'Zuhause' },
  night: { id: 'night', service: 'alarm_arm_night', feature: 'armNight', label: 'Nacht' },
  disarm: { id: 'disarm', service: 'alarm_disarm', feature: null, label: 'Unscharf' },
};

const ARM_TARGET = {
  away: 'armed_away',
  home: 'armed_home',
  night: 'armed_night',
};

const CODE_MAX_LENGTH = 12;

export function alarmFeatureSet(supportedFeatures) {
  const value = Number(supportedFeatures);
  const flags = Number.isFinite(value) ? value : 0;
  return {
    armHome: (flags & ALARM_FEATURES.ARM_HOME) !== 0,
    armAway: (flags & ALARM_FEATURES.ARM_AWAY) !== 0,
    armNight: (flags & ALARM_FEATURES.ARM_NIGHT) !== 0,
    trigger: (flags & ALARM_FEATURES.TRIGGER) !== 0,
    armCustomBypass: (flags & ALARM_FEATURES.ARM_CUSTOM_BYPASS) !== 0,
    armVacation: (flags & ALARM_FEATURES.ARM_VACATION) !== 0,
  };
}

export function alarmActions(supportedFeatures) {
  const known = supportedFeatures !== undefined && supportedFeatures !== null && supportedFeatures !== '';
  const features = known ? alarmFeatureSet(supportedFeatures) : null;
  return ['away', 'home', 'night', 'disarm']
    .map((id) => ACTIONS[id])
    .filter((action) => {
      if (action.feature == null) return true;
      if (!features) return action.id !== 'night';
      return features[action.feature];
    });
}

export function alarmAction(actionId) {
  return ACTIONS[actionId] || null;
}

export function codeRequired(actionId, attributes = {}) {
  const format = attributes?.code_format;
  const hasCode = format === 'number' || format === 'text';
  if (actionId === 'disarm') return hasCode;
  return attributes?.code_arm_required === true;
}

function delayLabel(entity) {
  const delay = Number(entity?.attributes?.delay);
  if (!Number.isFinite(delay) || delay <= 0) return '';
  return `${Math.ceil(delay)} s`;
}

const TRANSITIONAL_STATES = new Set(['arming', 'pending', 'disarming']);

/** Progress copy such as the exit-delay note. Errors stay until the state actually changes. */
export const ALARM_NOTICE_TIMEOUT_MS = 60_000;

export function isTransitionalAlarmState(state) {
  return TRANSITIONAL_STATES.has(String(state || ''));
}

/**
 * The tile label follows `entity.state` only.
 * `arm_mode` and `next_state` describe where Alarmo is going; they are not the current state.
 * A progress note is cleared once that state is final, or when it has been up longer than the timeout.
 * An error note stays while the state is unchanged, including across the timeout.
 */
export function alarmNoticeDecision({ kind, noticeState, entityState, ageMs, timeoutMs }) {
  const live = String(entityState || '');
  if (kind === 'error') {
    if (live && noticeState && live !== noticeState) return 'clear';
    return 'keep';
  }
  if (live && !isTransitionalAlarmState(live)) return 'clear';
  if (Number(ageMs) >= Number(timeoutMs)) return 'clear';
  return 'keep';
}

export function alarmStateView(entityOrState) {
  const entity =
    typeof entityOrState === 'string' || entityOrState == null
      ? { state: entityOrState || '' }
      : entityOrState;
  const state = String(entity?.state || '').toLowerCase();
  const delay = delayLabel(entity);
  const views = {
    disarmed: { title: 'Unscharf', detail: 'Bereit', tone: 'disarmed' },
    arming: {
      title: 'Scharfschaltung',
      detail: delay ? `Ausgangslauf · ${delay}` : 'Ausgangslauf',
      tone: 'pending',
    },
    armed_away: { title: 'Abwesend', detail: 'Scharf', tone: 'away' },
    armed_home: { title: 'Zuhause', detail: 'Scharf', tone: 'home' },
    armed_night: { title: 'Nacht', detail: 'Scharf', tone: 'night' },
    pending: {
      title: 'Eintritt',
      detail: delay ? `Eingangsverzögerung · ${delay}` : 'Eingangsverzögerung',
      tone: 'pending',
    },
    triggered: { title: 'Alarm', detail: 'Ausgelöst', tone: 'triggered' },
    disarming: { title: 'Entschärfung', detail: 'Bitte warten', tone: 'pending' },
    armed_vacation: { title: 'Ferien', detail: 'Scharf', tone: 'away' },
    armed_custom_bypass: { title: 'Bypass', detail: 'Scharf', tone: 'away' },
    unavailable: { title: 'Nicht verfügbar', detail: 'Keine Meldung von der Alarmanlage', tone: 'unknown' },
    unknown: { title: 'Unbekannt', detail: 'Status unklar', tone: 'unknown' },
  };
  if (views[state]) return { ...views[state], state };
  if (!state) return { title: 'Kein Alarm', detail: 'Alarmo wird nicht gemeldet', tone: 'unknown', state: '' };
  return { title: state, detail: 'Status unklar', tone: 'unknown', state };
}

export function keypadTitle(actionId) {
  if (actionId === 'disarm') return 'Unscharf schalten';
  if (actionId === 'home') return 'Zuhause scharf schalten';
  if (actionId === 'night') return 'Nacht scharf schalten';
  return 'Abwesend scharf schalten';
}

export function alarmFeedback(result) {
  if (result?.ok) {
    const messages = {
      disarmed: 'Alarm ist unscharf',
      arming: 'Scharfschaltung läuft',
      armed_away: 'Alarm ist abwesend',
      armed_home: 'Alarm ist zuhause',
      armed_night: 'Alarm ist auf Nacht gestellt',
      pending: 'Eingangsverzögerung läuft',
      triggered: 'Alarm ist ausgelöst',
    };
    return messages[result.state] || 'Alarm aktualisiert';
  }
  if (result?.reason === 'empty') return 'Bitte Code eingeben';
  if (result?.reason === 'offline') return 'Keine Verbindung zu Home Assistant';
  if (result?.reason === 'unchanged') return 'Code nicht akzeptiert. Der Alarm hat sich nicht geändert.';
  return 'Code abgelehnt';
}

export function maskCode(length) {
  const count = Math.max(0, Math.min(CODE_MAX_LENGTH, Number(length) || 0));
  if (count === 0) return '';
  return '•'.repeat(count);
}

export function createCodeBuffer(maxLength = CODE_MAX_LENGTH) {
  let value = '';
  return {
    length() {
      return value.length;
    },
    push(digit) {
      if (!/^[0-9]$/.test(String(digit))) return;
      if (value.length >= maxLength) return;
      value += String(digit);
    },
    backspace() {
      value = value.slice(0, -1);
    },
    clear() {
      value = '';
    },
    take() {
      const taken = value;
      value = '';
      return taken;
    },
  };
}

export function alarmCommandSettled(actionId, before, after) {
  if (!after) return false;
  if (actionId === 'disarm') return after === 'disarmed';
  const target = ARM_TARGET[actionId];
  if (!target) return false;
  if (after === target) return true;
  // Exit delay. A command that was ignored while already arming must not look successful.
  return after === 'arming' && before !== 'arming';
}

function failureReason(err) {
  const code = typeof err === 'number' ? err : err?.code;
  if (code === 'offline' || code === 3) return 'offline';
  return 'rejected';
}

/**
 * Send one alarm service call and require the entity state to actually change.
 * Home Assistant can accept a disarm and then ignore it when the code is wrong.
 * The code is copied into the payload and cleared as soon as the call settles.
 * This function does not log the code or the error text.
 */
export async function confirmAlarmCommand({
  invoke,
  readState,
  entityId,
  actionId,
  code,
  allowEmpty = false,
  timeoutMs = 6000,
  intervalMs = 150,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now = () => Date.now(),
}) {
  const action = alarmAction(actionId);
  if (!action) return { ok: false, reason: 'rejected', state: readState()?.state ?? null };

  let entered = typeof code === 'string' ? code : '';
  if (!entered && !allowEmpty) return { ok: false, reason: 'empty', state: readState()?.state ?? null };

  const before = readState()?.state ?? null;
  const payload = { entity_id: entityId };
  if (entered) payload.code = entered;
  entered = '';
  let callError = null;
  try {
    await invoke('alarm_control_panel', action.service, payload);
  } catch (err) {
    callError = err;
  } finally {
    if ('code' in payload) payload.code = '';
  }

  if (callError) {
    return { ok: false, reason: failureReason(callError), state: readState()?.state ?? before };
  }

  const deadline = now() + timeoutMs;
  const steps = Math.max(1, Math.ceil(timeoutMs / Math.max(intervalMs, 1))) + 1;
  let latest = readState()?.state ?? before;
  for (let step = 0; step < steps; step += 1) {
    latest = readState()?.state ?? latest;
    if (alarmCommandSettled(actionId, before, latest)) return { ok: true, state: latest };
    if (now() >= deadline) break;
    await sleep(intervalMs);
  }
  latest = readState()?.state ?? latest;
  if (alarmCommandSettled(actionId, before, latest)) return { ok: true, state: latest };
  return { ok: false, reason: 'unchanged', state: latest };
}
