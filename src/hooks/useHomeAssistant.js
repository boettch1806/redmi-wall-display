import { useCallback, useEffect, useRef, useState } from 'react';
import {
  callService,
  createConnection,
  createLongLivedTokenAuth,
  subscribeEntities,
} from 'home-assistant-js-websocket';
import { retryDelayMs } from '../lib/backoff.js';
import { readClimate } from '../lib/climate.js';
import { applyDemoService, demoAlarmState, demoEntities, demoRejects, finishDemoArm, isDemoMode } from '../lib/demo.js';
import { describeHaError } from '../lib/haError.js';
import { EMPTY_BOARD } from '../lib/lights.js';
import {
  alarmSignature,
  boardSignature,
  buildDashboardModel,
  climateSignature,
  listSignature,
  sceneSignature,
  weatherSignature,
} from '../lib/model.js';
import { buildVacuum, vacuumSignature } from '../lib/vacuum.js';
import { EMPTY_REGISTRY, loadRegistrySnapshot } from '../lib/registries.js';

function demoBundle() {
  const search = typeof window === 'undefined' ? '' : window.location.search || '';
  const entities = demoEntities(demoAlarmState(search));
  return { entities, model: buildDashboardModel(entities, EMPTY_REGISTRY), reject: demoRejects(search) };
}

export function useHomeAssistant(haUrl, haToken) {
  const demoRef = useRef(undefined);
  if (demoRef.current === undefined) {
    demoRef.current = isDemoMode() ? demoBundle() : null;
  }
  const demo = demoRef.current;

  const [status, setStatus] = useState(
    demo ? 'preview' : haUrl && haToken ? 'connecting' : 'disconnected'
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [board, setBoard] = useState(demo ? demo.model.board : EMPTY_BOARD);
  const [sonos, setSonos] = useState(demo ? demo.model.sonos : []);
  const [scenes, setScenes] = useState(demo ? demo.model.scenes : []);
  const [weather, setWeather] = useState(demo ? demo.model.weather : null);
  const [alarm, setAlarm] = useState(demo ? demo.model.alarm : null);
  const [climate, setClimate] = useState(demo ? demo.model.climate : () => readClimate({}));
  const [vacuum, setVacuum] = useState(demo ? demo.model.vacuum : () => buildVacuum({}));

  const connRef = useRef(null);
  const entitiesRef = useRef(demo ? demo.entities : {});
  const registryRef = useRef(EMPTY_REGISTRY);
  const invokeRef = useRef(null);

  const publishModel = useCallback((next) => {
    setBoard(next.board);
    setSonos(next.sonos);
    setScenes(next.scenes);
    setWeather(next.weather);
    setAlarm(next.alarm);
    setClimate(next.climate);
    setVacuum(next.vacuum);
  }, []);

  if (demo && !invokeRef.current) {
    invokeRef.current = (domain, service, data) => {
      if (!demo.reject) {
        if (domain === 'alarm_control_panel') applyDemoService(entitiesRef.current, domain, service);
        else applyDemoService(entitiesRef.current, domain, service, data);
      }
      publishModel(buildDashboardModel(entitiesRef.current, EMPTY_REGISTRY));
      if (!demo.reject && domain === 'alarm_control_panel' && service.startsWith('alarm_arm_')) {
        setTimeout(() => {
          if (!finishDemoArm(entitiesRef.current)) return;
          publishModel(buildDashboardModel(entitiesRef.current, EMPTY_REGISTRY));
        }, 800);
      }
      return Promise.resolve();
    };
  }

  const readEntity = useCallback((entityId) => entitiesRef.current[entityId] || null, []);

  const invoke = useCallback((domain, service, data, target) => {
    const fn = invokeRef.current;
    if (!fn) return Promise.reject(Object.assign(new Error('offline'), { code: 'offline' }));
    return fn(domain, service, data, target);
  }, []);

  const call = useCallback(
    (domain, service, data, target) => {
      invoke(domain, service, data, target).catch((err) => {
        const code = typeof err === 'number' ? err : err?.code;
        if (code === 3 || code === 'offline') return;
      });
    },
    [invoke]
  );

  useEffect(() => {
    if (isDemoMode()) return undefined;

    if (!haUrl || !haToken) {
      setStatus('disconnected');
      setErrorMsg('');
      setBoard(EMPTY_BOARD);
      setSonos([]);
      setScenes([]);
      setWeather(null);
      setAlarm(null);
      setClimate(readClimate({}));
      setVacuum(buildVacuum({}));
      connRef.current = null;
      entitiesRef.current = {};
      registryRef.current = EMPTY_REGISTRY;
      invokeRef.current = null;
      return undefined;
    }

    let alive = true;
    let conn = null;
    let unsub = null;
    let retryTimer = null;
    let attempt = 0;
    let connecting = false;
    let loadGen = 0;
    const signatures = { board: '', sonos: '', scenes: '', weather: '', alarm: '', climate: '', vacuum: '' };

    invokeRef.current = (domain, service, data, target) => {
      const connection = connRef.current;
      if (!connection?.connected) {
        return Promise.reject(Object.assign(new Error('offline'), { code: 'offline' }));
      }
      return callService(connection, domain, service, data, target).catch((err) => {
        const code = typeof err === 'number' ? err : err?.code;
        // Domain and service only. `data` can contain an alarm code and must not be logged.
        if (code !== 3) console.error('Dienstaufruf fehlgeschlagen', domain, service);
        return Promise.reject(err);
      });
    };

    const publish = () => {
      if (!alive) return;
      const next = buildDashboardModel(entitiesRef.current, registryRef.current);
      const nextBoard = boardSignature(next.board);
      const nextSonos = listSignature(next.sonos);
      const nextScenes = sceneSignature(next.scenes);
      const nextWeather = weatherSignature(next.weather);
      if (nextBoard !== signatures.board) {
        signatures.board = nextBoard;
        setBoard(next.board);
      }
      if (nextSonos !== signatures.sonos) {
        signatures.sonos = nextSonos;
        setSonos(next.sonos);
      }
      if (nextScenes !== signatures.scenes) {
        signatures.scenes = nextScenes;
        setScenes(next.scenes);
      }
      if (nextWeather !== signatures.weather) {
        signatures.weather = nextWeather;
        setWeather(next.weather);
      }
      const nextAlarm = alarmSignature(next.alarm);
      const nextClimate = climateSignature(next.climate);
      if (nextAlarm !== signatures.alarm) {
        signatures.alarm = nextAlarm;
        setAlarm(next.alarm);
      }
      if (nextClimate !== signatures.climate) {
        signatures.climate = nextClimate;
        setClimate(next.climate);
      }
      const nextVacuum = vacuumSignature(next.vacuum);
      if (nextVacuum !== signatures.vacuum) {
        signatures.vacuum = nextVacuum;
        setVacuum(next.vacuum);
      }
    };

    const closeConn = () => {
      if (unsub) {
        try {
          unsub();
        } catch {
          /* collection already torn down */
        }
        unsub = null;
      }
      if (conn) {
        try {
          conn.close();
        } catch {
          /* already closed */
        }
        conn = null;
      }
      connRef.current = null;
    };

    const loadRegistries = (connection) => {
      const gen = ++loadGen;
      loadRegistrySnapshot((message) => connection.sendMessagePromise(message).catch(() => null))
        .then((snapshot) => {
          if (!alive || gen !== loadGen || conn !== connection) return;
          registryRef.current = snapshot;
          publish();
        })
        .catch(() => {
          /* areas fall back to name prefixes */
        });
    };

    const scheduleRetry = () => {
      if (!alive) return;
      if (retryTimer) clearTimeout(retryTimer);
      const delay = retryDelayMs(attempt);
      retryTimer = setTimeout(() => {
        retryTimer = null;
        connectHA();
      }, delay);
    };

    const connectHA = async () => {
      if (!alive || connecting) return;
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      if (conn?.connected) return;
      if (conn && !conn.connected) closeConn();

      connecting = true;
      setStatus(attempt === 0 ? 'connecting' : 'reconnecting');
      try {
        const cleanUrl = haUrl.replace(/\/+$/, '');
        const auth = createLongLivedTokenAuth(cleanUrl, haToken);
        const next = await createConnection({ auth, setupRetry: 0 });
        if (!alive) {
          next.close();
          return;
        }
        conn = next;
        connRef.current = next;
        attempt = 0;
        setStatus('connected');
        setErrorMsg('');

        next.addEventListener('disconnected', () => {
          if (!alive) return;
          setStatus('reconnecting');
        });
        next.addEventListener('ready', () => {
          if (!alive) return;
          attempt = 0;
          setStatus('connected');
          setErrorMsg('');
          loadRegistries(next);
        });
        next.addEventListener('reconnect-error', (_connection, data) => {
          if (!alive) return;
          setStatus('reconnecting');
          setErrorMsg(describeHaError(data ?? 2));
          attempt += 1;
          if (retryTimer) clearTimeout(retryTimer);
          retryTimer = setTimeout(() => {
            retryTimer = null;
            if (conn && !conn.connected) closeConn();
            connectHA();
          }, retryDelayMs(attempt));
        });

        try {
          unsub = subscribeEntities(next, (ents) => {
            entitiesRef.current = ents || {};
            publish();
          });
        } catch (subErr) {
          closeConn();
          throw subErr;
        }
        loadRegistries(next);
      } catch (err) {
        if (!alive) return;
        attempt += 1;
        setStatus('reconnecting');
        setErrorMsg(describeHaError(err));
        scheduleRetry();
      } finally {
        connecting = false;
      }
    };

    const reconnectNow = () => {
      if (!alive || connecting) return;
      if (conn?.connected) {
        conn.ping().catch(() => {
          if (!alive) return;
          setStatus('reconnecting');
          if (conn?.socket) {
            try {
              conn.reconnect(true);
            } catch {
              /* a fresh socket is started below if this no-ops */
            }
            return;
          }
          closeConn();
          connectHA();
        });
        return;
      }
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      if (conn) closeConn();
      connectHA();
    };

    const onOnline = () => reconnectNow();
    const onVisible = () => {
      if (document.visibilityState === 'visible') reconnectNow();
    };

    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    connectHA();

    return () => {
      alive = false;
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
      invokeRef.current = null;
      closeConn();
    };
  }, [haUrl, haToken]);

  return { status, errorMsg, board, sonos, scenes, weather, alarm, climate, vacuum, call, invoke, readEntity };
}
