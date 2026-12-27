import { useCallback, useEffect, useMemo, useState } from 'react';
import { Power, Settings } from 'lucide-react';
import { GUEST_MODE_ENTITY_ID, QUICK_SCENE_LIMIT, VACATION_MODE_ENTITY_ID, readStoredConfig } from './constants.js';
import { AlarmTile } from './components/AlarmTile.jsx';
import { AttentionStrip } from './components/AttentionStrip.jsx';
import { ClimateCard } from './components/ClimateCard.jsx';
import { Clock } from './components/Clock.jsx';
import { ColorModal } from './components/ColorModal.jsx';
import { GroupDrawer } from './components/GroupDrawer.jsx';
import { CurrentBoard, HouseBoard } from './components/HouseBoard.jsx';
import { LightCard } from './components/LightCard.jsx';
import { PresenceCard } from './components/PresenceCard.jsx';
import { SceneBrowser } from './components/SceneBrowser.jsx';
import { ScenePanel } from './components/ScenePanel.jsx';
import { SettingsModal } from './components/SettingsModal.jsx';
import { SonosFooter } from './components/SonosFooter.jsx';
import { StatusBadge } from './components/StatusBadge.jsx';
import { VacuumTile } from './components/VacuumTile.jsx';
import { WeatherCard } from './components/WeatherCard.jsx';
import { useHomeAssistant } from './hooks/useHomeAssistant.js';
import { isDemoMode } from './lib/demo.js';
import { useIdleDim } from './hooks/useIdleDim.js';
import { usePinnedScenes } from './hooks/usePinnedScenes.js';
import { findLight, shownLightIds } from './lib/lights.js';
import { pinnedScenes } from './lib/scenes.js';

export default function App() {
  const stored = useMemo(() => readStoredConfig(), []);
  const [haUrl, setHaUrl] = useState(stored.url);
  const [haToken, setHaToken] = useState(stored.token);
  const [showSettings, setShowSettings] = useState(!stored.url && !isDemoMode());
  const [selectedRoom, setSelectedRoom] = useState('ALL');
  const [colorId, setColorId] = useState(null);
  const [activeSonosId, setActiveSonosId] = useState(null);
  const [showGroup, setShowGroup] = useState(false);
  const [showScenes, setShowScenes] = useState(false);
  const [page, setPage] = useState('home');

  const {
    status,
    errorMsg,
    board,
    sonos,
    scenes,
    weather,
    alarm,
    climate,
    vacuum,
    household,
    forecast,
    calendar,
    shopping,
    call,
    invoke,
    readEntity,
  } = useHomeAssistant(haUrl, haToken);
  const { dimmed, night, guard, wake } = useIdleDim();
  const { pins, toggle: togglePin } = usePinnedScenes();

  const shown = board.lightsByChip[selectedRoom] || board.lightsByChip.ALL || [];
  const activeCount = shown.filter((light) => light.entity.state === 'on').length;
  const quickScenes = pinnedScenes(scenes, pins).slice(0, QUICK_SCENE_LIMIT);
  const activeSonos = sonos.find((player) => player.entity_id === activeSonosId) || null;
  const colorItem = colorId ? findLight(board, colorId) : null;
  const shade = dimmed ? (night ? 0.72 : 0.48) : night ? 0.16 : 0;

  useEffect(() => {
    if (selectedRoom !== 'ALL' && !board.lightsByChip[selectedRoom]) {
      setSelectedRoom('ALL');
    }
  }, [board, selectedRoom]);

  useEffect(() => {
    if (sonos.length === 0) {
      if (activeSonosId) setActiveSonosId(null);
      return;
    }
    if (activeSonosId && sonos.some((player) => player.entity_id === activeSonosId)) return;
    const playing = sonos.find((player) => player.state === 'playing');
    setActiveSonosId((playing || sonos[0]).entity_id);
  }, [sonos, activeSonosId]);

  useEffect(() => {
    if (!colorId) return;
    if (!findLight(board, colorId)) setColorId(null);
  }, [board, colorId]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setColorId(null);
      setShowGroup(false);
      setShowScenes(false);
      if (haUrl) setShowSettings(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [haUrl]);

  const onToggle = useCallback(
    (entityId) => call('light', 'toggle', { entity_id: entityId }),
    [call]
  );
  const onBrightness = useCallback(
    (entityId, pct) =>
      call('light', 'turn_on', { entity_id: entityId, brightness_pct: Number(pct) }),
    [call]
  );
  const onColor = useCallback(
    (entityId, rgb) => {
      call('light', 'turn_on', { entity_id: entityId, rgb_color: rgb });
      setColorId(null);
    },
    [call]
  );
  const onActivateScene = useCallback(
    (entityId) => call('scene', 'turn_on', { entity_id: entityId }),
    [call]
  );
  const onControl = useCallback(
    (entityId, service, data = {}) =>
      call('media_player', service, { entity_id: entityId, ...data }),
    [call]
  );
  const onToggleGroup = useCallback(
    (masterId, memberId, grouped) => {
      if (masterId === memberId) return;
      if (grouped) call('media_player', 'unjoin', { entity_id: memberId });
      else call('media_player', 'join', { entity_id: masterId, group_members: [memberId] });
    },
    [call]
  );

  const onToggleGuest = useCallback(
    (on) => call('input_boolean', on ? 'turn_on' : 'turn_off', { entity_id: GUEST_MODE_ENTITY_ID }),
    [call]
  );

  const onToggleVacation = useCallback(
    () => call('input_boolean', 'toggle', { entity_id: VACATION_MODE_ENTITY_ID }),
    [call]
  );

  const turnOffShown = () => {
    const ids = shownLightIds(shown);
    if (ids.length === 0) return;
    call('light', 'turn_off', { entity_id: ids });
  };

  const saveConfig = (url, token) => {
    localStorage.setItem('ha_url', url);
    localStorage.setItem('ha_token', token);
    setHaUrl(url);
    setHaToken(token);
    setShowSettings(false);
  };

  const clearConfig = () => {
    localStorage.removeItem('ha_url');
    localStorage.removeItem('ha_token');
    setHaUrl('');
    setHaToken('');
    setShowSettings(true);
  };

  const chipClass = (active) =>
    `px-4 py-2 rounded-full text-sm font-medium transition shrink-0 ${
      active ? 'bg-white text-black' : 'bg-white/5 text-slate-200 hover:bg-white/10'
    }`;

  const canCall = status === 'connected' || status === 'preview';

  return (
    <div className="h-screen w-screen bg-[#090a0f] text-white">
      <div className="h-full w-full flex flex-col overflow-hidden p-4 gap-3">
        <AttentionStrip attention={household?.attention} />
        <div className="flex-1 flex gap-4 min-h-0">
          <aside className="w-[22.5rem] shrink-0 bg-white/[0.04] backdrop-blur-2xl border border-white/10 rounded-3xl p-5 flex flex-col min-h-0">
            <div className="min-h-0 overflow-y-auto flex-1 pr-1">
              <div className="flex items-center justify-between mb-5 gap-2">
                <StatusBadge status={status} />
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="p-2.5 rounded-full bg-white/5 hover:bg-white/15 transition shrink-0"
                  aria-label="Verbindung konfigurieren"
                  title="Verbindung konfigurieren"
                >
                  <Settings className="w-5 h-5 text-slate-200" />
                </button>
              </div>

              {errorMsg && status !== 'connected' ? (
                <div
                  className="mb-4 text-sm text-rose-100 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2 leading-snug"
                  role="alert"
                >
                  {errorMsg}
                </div>
              ) : null}

              <Clock />
              <PresenceCard
                presence={household?.presence}
                haUrl={haUrl}
                haToken={haToken}
                canCall={canCall}
                onToggleGuest={onToggleGuest}
              />
              <WeatherCard entity={weather} />
              <ScenePanel scenes={quickScenes} onActivate={onActivateScene} onUnpin={togglePin} />
            </div>
            <div className="shrink-0 pt-3 mt-3 border-t border-white/5 space-y-2">
              <button
                type="button"
                onClick={() => setShowScenes(true)}
                className="w-full p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold"
              >
                Alle Szenen
              </button>
              <button
                type="button"
                onClick={turnOffShown}
                className="w-full p-3.5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 active:scale-[0.99] border border-rose-500/30 text-rose-100 transition flex items-center justify-center gap-2 text-sm font-semibold"
              >
                <Power className="w-5 h-5" />
                {selectedRoom === 'ALL' ? 'Alle Lichter ausschalten' : 'Diese Lichter ausschalten'} ({activeCount})
              </button>
              <div className="text-sm text-slate-400 flex justify-between">
                <span>{(board.lightsByChip.ALL || []).length} Hue Lichter</span>
                <span>{sonos.length} Sonos Speaker</span>
              </div>
            </div>
          </aside>

          <main className="flex-1 bg-white/[0.03] border border-white/10 rounded-3xl p-5 flex flex-col min-h-0 min-w-0">
            <div className="shrink-0 flex gap-2 mb-3" role="tablist" aria-label="Ansicht">
              <button
                type="button"
                role="tab"
                id="tab-home"
                aria-selected={page === 'home'}
                aria-controls="panel-home"
                onClick={() => setPage('home')}
                className={chipClass(page === 'home')}
              >
                Zuhause
              </button>
              <button
                type="button"
                role="tab"
                id="tab-house"
                aria-selected={page === 'house'}
                aria-controls="panel-house"
                onClick={() => setPage('house')}
                className={chipClass(page === 'house')}
              >
                Haus
              </button>
              <button
                type="button"
                role="tab"
                id="tab-now"
                aria-selected={page === 'now'}
                aria-controls="panel-now"
                onClick={() => setPage('now')}
                className={chipClass(page === 'now')}
              >
                Aktuell
              </button>
            </div>
            {page === 'house' ? (
              <div role="tabpanel" id="panel-house" aria-labelledby="tab-house" className="flex-1 min-h-0 flex flex-col">
                <HouseBoard
                  household={household}
                  forecast={forecast}
                  calendar={calendar}
                  invoke={invoke}
                  canCall={canCall}
                  haUrl={haUrl}
                />
              </div>
            ) : page === 'now' ? (
              <div role="tabpanel" id="panel-now" aria-labelledby="tab-now" className="flex-1 min-h-0 flex flex-col">
                <CurrentBoard household={household} shopping={shopping} invoke={invoke} canCall={canCall} />
              </div>
            ) : (
            <div role="tabpanel" id="panel-home" aria-labelledby="tab-home" className="flex-1 min-h-0 flex flex-col">
            <div className="shrink-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(22rem,26rem)] gap-4 mb-4">
              <AlarmTile
                entity={alarm}
                invoke={invoke}
                readEntity={readEntity}
                canCall={canCall}
                vacationMode={household?.vacationMode ?? null}
                onToggleVacation={onToggleVacation}
              />
              <div className="grid grid-cols-2 gap-4 min-w-0">
                {climate.map((place) => (
                  <ClimateCard key={place.id} place={place} />
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto min-h-0 pr-1 flex flex-col gap-4">
            <VacuumTile
              model={vacuum}
              invoke={invoke}
              canCall={canCall}
            />
            <div className="flex items-center justify-between shrink-0 gap-4">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight">Beleuchtung</h1>
                <p className="text-base text-slate-300">
                  {activeCount} von {shown.length} Lichtern eingeschaltet
                </p>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-[60%]">
                <button type="button" onClick={() => setSelectedRoom('ALL')} className={chipClass(selectedRoom === 'ALL')} aria-pressed={selectedRoom === 'ALL'}>
                  Alle Räume
                </button>
                {board.chips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setSelectedRoom(chip.id)}
                    className={chipClass(selectedRoom === chip.id)}
                    aria-pressed={selectedRoom === chip.id}
                  >
                    {chip.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 content-start">
              {shown.length === 0 ? (
                <p className="text-base text-slate-400 col-span-full">Keine Lichter in dieser Ansicht.</p>
              ) : (
                shown.map((light) => (
                  <LightCard
                    key={light.entity.entity_id}
                    entity={light.entity}
                    isRoomGroup={light.isRoomGroup}
                    onToggle={onToggle}
                    onBrightness={onBrightness}
                    onOpenColor={setColorId}
                  />
                ))
              )}
            </div>
            </div>
            </div>
            )}
          </main>
        </div>

        <footer className="min-h-28 shrink-0 bg-white/[0.06] backdrop-blur-2xl border border-white/15 rounded-3xl px-5 py-3 flex items-center justify-between gap-6 overflow-x-auto">
          <SonosFooter
            players={sonos}
            active={activeSonos}
            haUrl={haUrl}
            haToken={haToken}
            onSelect={setActiveSonosId}
            onControl={onControl}
            onOpenGroup={() => setShowGroup(true)}
          />
        </footer>
      </div>

      <div
        className="pointer-events-none fixed inset-0 z-30 bg-black transition-opacity duration-1000"
        style={{ opacity: shade }}
        aria-hidden="true"
      />
      {dimmed || guard ? (
        <div
          data-wake-overlay
          className="fixed inset-0 z-40"
          role={dimmed ? 'button' : undefined}
          tabIndex={dimmed ? 0 : undefined}
          aria-label={dimmed ? 'Anzeige aufwecken' : undefined}
          aria-hidden={dimmed ? undefined : true}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            wake();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              wake();
            }
          }}
        />
      ) : null}

      <ColorModal entity={colorItem?.entity} onClose={() => setColorId(null)} onPick={onColor} />
      {showGroup ? (
        <GroupDrawer
          master={activeSonos}
          players={sonos}
          onToggle={onToggleGroup}
          onClose={() => setShowGroup(false)}
        />
      ) : null}
      {showScenes ? (
        <SceneBrowser
          scenes={scenes}
          pinnedIds={pins}
          onActivate={onActivateScene}
          onTogglePin={togglePin}
          onClose={() => setShowScenes(false)}
        />
      ) : null}
      <SettingsModal
        open={showSettings}
        haUrl={haUrl}
        haToken={haToken}
        errorMsg={errorMsg}
        onClose={() => setShowSettings(false)}
        onSave={saveConfig}
        onClear={clearConfig}
      />
    </div>
  );
}
