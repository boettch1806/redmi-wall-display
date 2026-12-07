import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  createLongLivedTokenAuth,
  createConnection,
  subscribeEntities,
  callService,
} from 'home-assistant-js-websocket';
import {
  Sun,
  Cloud,
  CloudRain,
  Snowflake,
  Lightbulb,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Settings,
  Sparkles,
  Power,
  Wifi,
  WifiOff,
  Check,
  Palette,
  Speaker,
  Layers,
} from 'lucide-react';

const COLOR_PRESETS = [
  { name: 'Warmweiß', rgb: [255, 198, 130], hex: '#ffc682' },
  { name: 'Tageslicht', rgb: [255, 244, 229], hex: '#fff4e5' },
  { name: 'Bernstein', rgb: [255, 140, 40], hex: '#ff8c28' },
  { name: 'Sonnenuntergang', rgb: [255, 82, 119], hex: '#ff5277' },
  { name: 'Ozean', rgb: [56, 189, 248], hex: '#38bdf8' },
  { name: 'Lavendel', rgb: [168, 85, 247], hex: '#a855f7' },
];

export default function App() {
  const [haUrl, setHaUrl] = useState(() => localStorage.getItem('ha_url') || '');
  const [haToken, setHaToken] = useState(() => localStorage.getItem('ha_token') || '');
  const [showSettings, setShowSettings] = useState(!localStorage.getItem('ha_url'));

  const [connection, setConnection] = useState(null);
  const [status, setStatus] = useState('disconnected');
  const [errorMsg, setErrorMsg] = useState('');
  const [entities, setEntities] = useState({});

  const [now, setNow] = useState(new Date());
  const [selectedRoomFilter, setSelectedRoomFilter] = useState('ALL');
  const [activeColorModal, setActiveColorModal] = useState(null);
  const [activeSonosId, setActiveSonosId] = useState(null);
  const [showGroupDrawer, setShowGroupDrawer] = useState(false);

  const connRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!haUrl || !haToken) return;

    let unsubEntities = null;
    let active = true;

    async function connectHA() {
      try {
        setStatus('connecting');
        setErrorMsg('');
        const cleanUrl = haUrl.replace(/\/+$/, '');
        const auth = createLongLivedTokenAuth(cleanUrl, haToken);
        const conn = await createConnection({ auth });

        if (!active) {
          conn.close();
          return;
        }

        connRef.current = conn;
        setConnection(conn);
        setStatus('connected');

        conn.addEventListener('disconnected', () => setStatus('connecting'));
        conn.addEventListener('ready', () => setStatus('connected'));

        unsubEntities = subscribeEntities(conn, (ents) => {
          setEntities({ ...ents });
        });
      } catch (err) {
        console.error(err);
        setStatus('error');
        setErrorMsg('Verbindung fehlgeschlagen. Prüfe HTTPS-URL, Token und CORS-Einstellungen.');
      }
    }

    connectHA();

    return () => {
      active = false;
      if (unsubEntities) unsubEntities();
      if (connRef.current) connRef.current.close();
    };
  }, [haUrl, haToken]);

  const { lights, sonosPlayers, weatherEntity, scenes } = useMemo(() => {
    const all = Object.values(entities);

    const lightList = all
      .filter(
        (e) =>
          e.entity_id.startsWith('light.') &&
          !e.entity_id.includes('browser_mod') &&
          e.state !== 'unavailable'
      )
      .sort((a, b) =>
        (a.attributes.friendly_name || a.entity_id).localeCompare(
          b.attributes.friendly_name || b.entity_id
        )
      );

    const sonosList = all
      .filter(
        (e) =>
          e.entity_id.startsWith('media_player.') &&
          (Array.isArray(e.attributes.group_members) ||
            e.entity_id.toLowerCase().includes('sonos'))
      )
      .sort((a, b) =>
        (a.attributes.friendly_name || a.entity_id).localeCompare(
          b.attributes.friendly_name || b.entity_id
        )
      );

    const weather = all.find((e) => e.entity_id.startsWith('weather.'));

    const sceneList = all
      .filter((e) => e.entity_id.startsWith('scene.'))
      .slice(0, 6);

    return {
      lights: lightList,
      sonosPlayers: sonosList,
      weatherEntity: weather,
      scenes: sceneList,
    };
  }, [entities]);

  useEffect(() => {
    if (sonosPlayers.length === 0) return;
    if (!activeSonosId || !entities[activeSonosId]) {
      const playing = sonosPlayers.find((p) => p.state === 'playing');
      setActiveSonosId(playing ? playing.entity_id : sonosPlayers[0].entity_id);
    }
  }, [sonosPlayers, activeSonosId, entities]);

  const roomPrefixes = useMemo(() => {
    const counts = {};
    lights.forEach((l) => {
      const name = l.attributes.friendly_name || '';
      const firstWord = name.split(' ')[0];
      if (firstWord && firstWord.length > 2) {
        counts[firstWord] = (counts[firstWord] || 0) + 1;
      }
    });
    return Object.entries(counts)
      .filter(([, count]) => count >= 2)
      .map(([word]) => word);
  }, [lights]);

  const filteredLights = useMemo(() => {
    if (selectedRoomFilter === 'ALL') return lights;
    return lights.filter((l) =>
      (l.attributes.friendly_name || '').startsWith(selectedRoomFilter)
    );
  }, [lights, selectedRoomFilter]);

  const toggleLight = (entityId) => {
    if (!connection) return;
    callService(connection, 'light', 'toggle', { entity_id: entityId });
  };

  const setLightBrightness = (entityId, pct) => {
    if (!connection) return;
    callService(connection, 'light', 'turn_on', {
      entity_id: entityId,
      brightness_pct: Number(pct),
    });
  };

  const setLightColor = (entityId, rgb) => {
    if (!connection) return;
    callService(connection, 'light', 'turn_on', {
      entity_id: entityId,
      rgb_color: rgb,
    });
    setActiveColorModal(null);
  };

  const turnAllLightsOff = () => {
    if (!connection) return;
    callService(connection, 'light', 'turn_off', { entity_id: 'all' });
  };

  const activateScene = (entityId) => {
    if (!connection) return;
    callService(connection, 'scene', 'turn_on', { entity_id: entityId });
  };

  const controlMedia = (entityId, service, data = {}) => {
    if (!connection) return;
    callService(connection, 'media_player', service, {
      entity_id: entityId,
      ...data,
    });
  };

  const toggleSonosGroup = (masterId, memberId, isCurrentlyGrouped) => {
    if (!connection || masterId === memberId) return;
    if (isCurrentlyGrouped) {
      callService(connection, 'media_player', 'unjoin', { entity_id: memberId });
    } else {
      callService(connection, 'media_player', 'join', {
        entity_id: masterId,
        group_members: [memberId],
      });
    }
  };

  const saveConfig = (e) => {
    e.preventDefault();
    localStorage.setItem('ha_url', haUrl.trim());
    localStorage.setItem('ha_token', haToken.trim());
    setShowSettings(false);
  };

  const activeSonos = entities[activeSonosId] || sonosPlayers[0];
  const activeLightsCount = lights.filter((l) => l.state === 'on').length;

  const renderWeatherIcon = (state) => {
    if (!state) return <Sun className="w-8 h-8 text-amber-400" />;
    if (state.includes('rain')) return <CloudRain className="w-8 h-8 text-sky-400" />;
    if (state.includes('snow')) return <Snowflake className="w-8 h-8 text-cyan-200" />;
    if (state.includes('cloud')) return <Cloud className="w-8 h-8 text-slate-300" />;
    return <Sun className="w-8 h-8 text-amber-400" />;
  };

  return (
    <div className="h-screen w-screen bg-[#090a0f] text-white flex flex-col overflow-hidden p-4 gap-4">
      <div className="flex-1 flex gap-4 min-h-0">
        <aside className="w-[300px] shrink-0 bg-white/[0.04] backdrop-blur-2xl border border-white/10 rounded-3xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-xs font-medium px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
                {status === 'connected' ? (
                  <>
                    <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Home Assistant Live</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-rose-400" />
                    <span className="text-rose-300">Getrennt</span>
                  </>
                )}
              </div>
              <button
                onClick={() => setShowSettings(true)}
                className="p-2 rounded-full bg-white/5 hover:bg-white/15 transition"
                title="Verbindung konfigurieren"
              >
                <Settings className="w-4 h-4 text-slate-300" />
              </button>
            </div>

            <div className="mb-6">
              <div className="text-6xl font-light tracking-tight tabular-nums">
                {now.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="text-sm text-slate-400 mt-1 font-medium">
                {now.toLocaleDateString('de-CH', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </div>
            </div>

            <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-4 mb-6 flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wider text-slate-400">
                  {weatherEntity?.attributes?.friendly_name || 'Wetter'}
                </div>
                <div className="text-3xl font-semibold mt-0.5">
                  {weatherEntity?.attributes?.temperature !== undefined
                    ? `${Math.round(weatherEntity.attributes.temperature)}°`
                    : '--°'}
                </div>
                <div className="text-xs text-slate-400 capitalize mt-0.5">
                  {weatherEntity?.state || 'Keine Wetter-Entität'}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white/5">
                {renderWeatherIcon(weatherEntity?.state)}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Schnelle Szenen
              </div>
              <div className="grid grid-cols-2 gap-2">
                {scenes.map((scene) => (
                  <button
                    key={scene.entity_id}
                    onClick={() => activateScene(scene.entity_id)}
                    className="p-3 rounded-2xl bg-white/[0.05] hover:bg-white/[0.12] active:scale-95 border border-white/10 text-left transition flex flex-col justify-between h-16"
                  >
                    <span className="text-xs font-medium text-slate-200 line-clamp-2">
                      {scene.attributes.friendly_name}
                    </span>
                  </button>
                ))}
                <button
                  onClick={turnAllLightsOff}
                  className="col-span-2 p-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 active:scale-95 border border-rose-500/30 text-rose-200 transition flex items-center justify-center gap-2 text-xs font-semibold"
                >
                  <Power className="w-4 h-4" />
                  Alle Lichter ausschalten ({activeLightsCount})
                </button>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 flex justify-between pt-2 border-t border-white/5">
            <span>{lights.length} Hue Lichter</span>
            <span>{sonosPlayers.length} Sonos Speaker</span>
          </div>
        </aside>

        <main className="flex-1 bg-white/[0.03] border border-white/10 rounded-3xl p-5 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-4 shrink-0 gap-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Beleuchtung</h1>
              <p className="text-xs text-slate-400">
                {activeLightsCount} von {lights.length} Lichtern eingeschaltet
              </p>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setSelectedRoomFilter('ALL')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition shrink-0 ${
                  selectedRoomFilter === 'ALL'
                    ? 'bg-white text-black'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                Alle Räume
              </button>
              {roomPrefixes.map((room) => (
                <button
                  key={room}
                  onClick={() => setSelectedRoomFilter(room)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition shrink-0 ${
                    selectedRoomFilter === room
                      ? 'bg-white text-black'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {room}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 content-start">
            {filteredLights.map((light) => {
              const isOn = light.state === 'on';
              const brightnessPct = isOn
                ? Math.round(((light.attributes.brightness || 255) / 255) * 100)
                : 0;
              const rgb = light.attributes.rgb_color;
              const glowColor =
                isOn && rgb
                  ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.22)`
                  : isOn
                  ? 'rgba(251, 191, 36, 0.20)'
                  : 'rgba(255, 255, 255, 0.04)';
              const iconBg =
                isOn && rgb
                  ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
                  : isOn
                  ? '#fbbf24'
                  : 'rgba(255, 255, 255, 0.1)';

              const supportsColor =
                Array.isArray(light.attributes.supported_color_modes) &&
                light.attributes.supported_color_modes.some((m) =>
                  ['rgb', 'rgbw', 'rgbww', 'hs', 'xy'].includes(m)
                );

              return (
                <div
                  key={light.entity_id}
                  style={{ backgroundColor: glowColor }}
                  className={`rounded-3xl p-4 border transition-all flex flex-col justify-between h-36 ${
                    isOn ? 'border-white/25 shadow-lg' : 'border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => toggleLight(light.entity_id)}
                      style={{ backgroundColor: iconBg }}
                      className="w-11 h-11 rounded-2xl flex items-center justify-center transition active:scale-90 shrink-0"
                    >
                      <Lightbulb
                        className={`w-5 h-5 ${isOn ? 'text-slate-950' : 'text-slate-400'}`}
                      />
                    </button>

                    {supportsColor && (
                      <button
                        onClick={() => setActiveColorModal(light)}
                        className="p-2 rounded-xl bg-black/25 hover:bg-black/40 text-slate-300 transition"
                        title="Farbe wählen"
                      >
                        <Palette className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div>
                    <div
                      onClick={() => toggleLight(light.entity_id)}
                      className="cursor-pointer mb-2"
                    >
                      <div className="text-sm font-semibold text-white truncate">
                        {light.attributes.friendly_name}
                      </div>
                      <div className="text-xs text-slate-300/80">
                        {isOn ? `${brightnessPct} %` : 'Aus'}
                      </div>
                    </div>

                    <input
                      type="range"
                      min="1"
                      max="100"
                      value={brightnessPct || 1}
                      onChange={(e) => setLightBrightness(light.entity_id, e.target.value)}
                      className="w-full accent-white"
                      style={{
                        background: `linear-gradient(to right, rgba(255,255,255,0.9) ${brightnessPct}%, rgba(255,255,255,0.15) ${brightnessPct}%)`,
                        borderRadius: '9999px',
                        height: '6px',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </div>

      <footer className="h-24 shrink-0 bg-white/[0.06] backdrop-blur-2xl border border-white/15 rounded-3xl px-5 flex items-center justify-between gap-6">
        {activeSonos ? (
          <>
            <div className="flex items-center gap-3.5 min-w-[260px] max-w-[320px]">
              <div className="w-14 h-14 rounded-2xl bg-white/10 overflow-hidden shrink-0 flex items-center justify-center border border-white/10">
                {activeSonos.attributes.entity_picture ? (
                  <img
                    src={`${haUrl.replace(/\/+$/, '')}${activeSonos.attributes.entity_picture}`}
                    alt="Cover"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Speaker className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-amber-400 uppercase tracking-wider truncate">
                  {activeSonos.attributes.friendly_name}
                </div>
                <div className="text-sm font-semibold text-white truncate">
                  {activeSonos.attributes.media_title || 'Bereit zur Wiedergabe'}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {activeSonos.attributes.media_artist || 'Sonos Multiroom'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => controlMedia(activeSonos.entity_id, 'media_previous_track')}
                className="p-3 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 transition"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              <button
                onClick={() => controlMedia(activeSonos.entity_id, 'media_play_pause')}
                className="w-12 h-12 rounded-2xl bg-white text-black hover:bg-slate-200 active:scale-95 transition flex items-center justify-center shadow-lg"
              >
                {activeSonos.state === 'playing' ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>
              <button
                onClick={() => controlMedia(activeSonos.entity_id, 'media_next_track')}
                className="p-3 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 transition"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4 flex-1 justify-end">
              <div className="flex items-center gap-2.5 w-44">
                <button
                  onClick={() =>
                    controlMedia(activeSonos.entity_id, 'volume_mute', {
                      is_volume_muted: !activeSonos.attributes.is_volume_muted,
                    })
                  }
                  className="text-slate-300 hover:text-white"
                >
                  {activeSonos.attributes.is_volume_muted ? (
                    <VolumeX className="w-5 h-5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.02"
                  value={activeSonos.attributes.volume_level ?? 0.3}
                  onChange={(e) =>
                    controlMedia(activeSonos.entity_id, 'volume_set', {
                      volume_level: parseFloat(e.target.value),
                    })
                  }
                  className="w-full"
                  style={{
                    background: `linear-gradient(to right, #ffffff ${(activeSonos.attributes.volume_level ?? 0.3) * 100}%, rgba(255,255,255,0.15) ${(activeSonos.attributes.volume_level ?? 0.3) * 100}%)`,
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto max-w-[340px]">
                {sonosPlayers.map((player) => {
                  const isSelected = player.entity_id === activeSonos.entity_id;
                  return (
                    <button
                      key={player.entity_id}
                      onClick={() => setActiveSonosId(player.entity_id)}
                      className={`px-3 py-2 rounded-xl text-xs font-medium transition shrink-0 flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-white text-black'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          player.state === 'playing' ? 'bg-emerald-400' : 'bg-slate-500'
                        }`}
                      />
                      {player.attributes.friendly_name.replace(/sonos/i, '').trim() ||
                        player.attributes.friendly_name}
                    </button>
                  );
                })}
              </div>

              {sonosPlayers.length > 1 && (
                <button
                  onClick={() => setShowGroupDrawer(true)}
                  className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 transition shrink-0"
                  title="Multiroom-Gruppen verwalten"
                >
                  <Layers className="w-5 h-5" />
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="text-sm text-slate-400">
            Keine Sonos-Player in Home Assistant gefunden.
          </div>
        )}
      </footer>

      {activeColorModal && (
        <div
          onClick={() => setActiveColorModal(null)}
          className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#14161f] border border-white/15 rounded-3xl p-6 w-full max-w-md"
          >
            <h3 className="text-lg font-semibold mb-1">
              {activeColorModal.attributes.friendly_name}
            </h3>
            <p className="text-xs text-slate-400 mb-5">Lichtfarbe auswählen</p>
            <div className="grid grid-cols-3 gap-3">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => setLightColor(activeColorModal.entity_id, preset.rgb)}
                  className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex flex-col items-center gap-2 transition"
                >
                  <span
                    className="w-10 h-10 rounded-full shadow-inner border border-white/20"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <span className="text-xs font-medium">{preset.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showGroupDrawer && activeSonos && (
        <div
          onClick={() => setShowGroupDrawer(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#14161f] border border-white/15 rounded-3xl p-6 w-full max-w-md"
          >
            <h3 className="text-lg font-semibold mb-1">Sonos Multiroom-Gruppe</h3>
            <p className="text-xs text-slate-400 mb-4">
              Master: {activeSonos.attributes.friendly_name}
            </p>
            <div className="space-y-2.5">
              {sonosPlayers.map((player) => {
                const members = activeSonos.attributes.group_members || [];
                const isGrouped = members.includes(player.entity_id);
                const isMaster = player.entity_id === activeSonos.entity_id;

                return (
                  <button
                    key={player.entity_id}
                    disabled={isMaster}
                    onClick={() =>
                      toggleSonosGroup(activeSonos.entity_id, player.entity_id, isGrouped)
                    }
                    className="w-full p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between transition disabled:opacity-60"
                  >
                    <span className="text-sm font-medium">
                      {player.attributes.friendly_name}
                      {isMaster && ' (Master)'}
                    </span>
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center ${
                        isGrouped ? 'bg-emerald-500 text-black' : 'bg-white/10'
                      }`}
                    >
                      {isGrouped && <Check className="w-4 h-4" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-lg flex items-center justify-center z-50 p-4">
          <form
            onSubmit={saveConfig}
            className="bg-[#14161f] border border-white/15 rounded-3xl p-6 w-full max-w-md space-y-4"
          >
            <h2 className="text-xl font-semibold">Home Assistant verbinden</h2>
            <p className="text-xs text-slate-400">
              Deine Daten werden ausschließlich lokal auf diesem Tablet gespeichert.
            </p>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Home Assistant HTTPS-URL
              </label>
              <input
                type="url"
                required
                placeholder="https://deine-domain.ui.nabu.casa"
                value={haUrl}
                onChange={(e) => setHaUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm focus:outline-none focus:border-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Langlebiges Zugriffstoken
              </label>
              <input
                type="password"
                required
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI..."
                value={haToken}
                onChange={(e) => setHaToken(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm focus:outline-none focus:border-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {localStorage.getItem('ha_url') && (
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium"
                >
                  Abbrechen
                </button>
              )}
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-slate-200 transition"
              >
                Speichern & Verbinden
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
