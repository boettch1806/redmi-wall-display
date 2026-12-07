/** Local night window, inclusive start, exclusive end. 22:00–06:00 wraps midnight. */
export function isNightHour(date, start = 22, end = 6) {
  const hour = date.getHours();
  if (start === end) return false;
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

export const IDLE_MS = {
  day: 3 * 60 * 1000,
  night: 45 * 1000,
};

export function idleDelayMs(date = new Date()) {
  return isNightHour(date) ? IDLE_MS.night : IDLE_MS.day;
}
