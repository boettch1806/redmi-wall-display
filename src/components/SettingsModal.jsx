import { useEffect, useState } from 'react';

function onPublicOrigin() {
  if (typeof location === 'undefined') return false;
  return /(^|\.)github\.io$/i.test(location.hostname);
}

export function SettingsModal({ open, haUrl, haToken, errorMsg, onClose, onSave, onClear }) {
  const [draftUrl, setDraftUrl] = useState(haUrl);
  const [draftToken, setDraftToken] = useState(haToken);

  useEffect(() => {
    if (!open) return;
    setDraftUrl(haUrl);
    setDraftToken(haToken);
  }, [open, haUrl, haToken]);

  if (!open) return null;

  const canClose = Boolean(haUrl);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-lg flex items-center justify-center p-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave(draftUrl.trim(), draftToken.trim());
        }}
        className="bg-[#14161f] border border-white/15 rounded-3xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4"
        autoComplete="off"
        aria-labelledby="settings-title"
      >
        <h2 id="settings-title" className="text-2xl font-semibold">
          Home Assistant verbinden
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          URL und Token bleiben nur in diesem Browser (localStorage). Auf einer öffentlichen
          Adresse wie github.io kann jedes Skript dieser Website das Token lesen. Sicherer ist es,
          die Anzeige aus Home Assistant auszuliefern (/config/www oder ein Panel) und einen
          eigenen Benutzer ohne Admin-Rechte zu verwenden.
        </p>
        {onPublicOrigin() ? (
          <p className="text-sm text-amber-100/90 bg-amber-500/10 border border-amber-400/30 rounded-xl p-3 leading-relaxed">
            Diese Seite läuft auf github.io. In Home Assistant muss
            <code className="mx-1">http.cors_allowed_origins</code>
            die Origin <code>https://boettch1806.github.io</code> erlauben. Lege das Token nicht
            für ein Administratorkonto an.
          </p>
        ) : null}

        {errorMsg ? (
          <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-sm text-rose-100" role="alert">
            {errorMsg}
          </div>
        ) : null}

        <div>
          <label htmlFor="ha-url" className="block text-sm font-medium text-slate-200 mb-1.5">
            Home Assistant HTTPS-URL
          </label>
          <input
            id="ha-url"
            type="url"
            required
            placeholder="https://deine-domain.ui.nabu.casa"
            value={draftUrl}
            onChange={(event) => setDraftUrl(event.target.value)}
            autoComplete="off"
            className="w-full px-3.5 py-3 rounded-xl bg-black/40 border border-white/15 text-base focus:outline-none focus:border-white"
          />
        </div>

        <div>
          <label htmlFor="ha-token" className="block text-sm font-medium text-slate-200 mb-1.5">
            Langlebiges Zugriffstoken
          </label>
          <input
            id="ha-token"
            type="password"
            required
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI…"
            value={draftToken}
            onChange={(event) => setDraftToken(event.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full px-3.5 py-3 rounded-xl bg-black/40 border border-white/15 text-base focus:outline-none focus:border-white"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          {haUrl || haToken ? (
            <button
              type="button"
              onClick={onClear}
              className="px-4 py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-sm font-medium text-rose-100 mr-auto"
            >
              Zugangsdaten löschen
            </button>
          ) : null}
          {canClose ? (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-medium"
            >
              Abbrechen
            </button>
          ) : null}
          <button
            type="submit"
            className="px-5 py-3 rounded-xl bg-white text-black font-semibold text-sm hover:bg-slate-200 transition"
          >
            Speichern & Verbinden
          </button>
        </div>
      </form>
    </div>
  );
}
