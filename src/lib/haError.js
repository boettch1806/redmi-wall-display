const MESSAGES = {
  1: 'Verbindung fehlgeschlagen. Prüfe HTTPS-URL, Token und CORS (cors_allowed_origins).',
  2: 'Token abgelehnt. Prüfe das Zugriffstoken.',
  4: 'Home-Assistant-URL fehlt.',
  5: 'Eine HTTPS-Seite kann keine HTTP-Home-Assistant-URL erreichen.',
};

export function describeHaError(err) {
  const code = typeof err === 'number' ? err : err?.code;
  if (MESSAGES[code]) return MESSAGES[code];

  let msg = err?.message ? String(err.message) : '';
  msg = msg.replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '***');
  msg = msg.replace(/eyJ[A-Za-z0-9_-]{10,}/g, '***');
  if (/401|auth_invalid|invalid auth/i.test(msg)) return MESSAGES[2];
  if (msg.length > 180) msg = `${msg.slice(0, 177)}…`;
  if (msg) return `Verbindung fehlgeschlagen. ${msg}`;
  return MESSAGES[1];
}
