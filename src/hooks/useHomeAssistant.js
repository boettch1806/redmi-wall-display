import { useCallback, useEffect, useRef, useState } from 'react';
import {
  callService,
  createConnection,
  createLongLivedTokenAuth,
  subscribeEntities,
} from 'home-assistant-js-websocket';
import { retryDelayMs } from '../lib/backoff.js';
import { describeHaError } from '../lib/haError.js';
import { EMPTY_BOARD } from '../lib/lights.js';
import {
  boardSignature,
  buildDashboardModel,
  listSignature,
  sceneSignature,
  weatherSignature,
} from '../lib/model.js';
import { EMPTY_REGISTRY, loadRegistrySnapshot } from '../lib/registries.js';

export function useHomeAssistant(haUrl, haToken) {
  const [status, setStatus] = useState(haUrl && haToken ? 'connecting' : 'disconnected');
  const [errorMsg, setErrorMsg] = useState('');
  const [board, setBoard] = useState(EMPTY_BOARD);
  const [sonos, setSonos] = useState([]);
  const [scenes, setScenes] = useState([]);
  const [weather, setWeather] = useState(null);

  const connRef = useRef(null);
  const entitiesRef = useRef({});
  const registryRef = useRef(EMPTY_REGISTRY);

  const call = useCallback((domain, service, data) => {
    const conn = connRef.current;
    if (!conn?.connected) return;
    callService(conn, domain, service, data).catch((err) => {
      const code = typeof err === 'number' ? err : err?.code;
      if (code === 3) return;
      console.error('Dienstaufruf fehlgeschlagen', domain, service);
    });
  }, []);

  useEffect(() => {
    if (!haUrl || !haToken) {
      setStatus('disconnected');
      setErrorMsg('');
      setBoard(EMPTY_BOARD);
      setSonos([]);
      setScenes([]);
      setWeather(null);
      connRef.current = null;
      entitiesRef.current = {};
      registryRef.current = EMPTY_REGISTRY;
      return undefined;
    }

    let alive = true;
    let conn = null;
    let unsub = null;
    let retryTimer = null;
    let attempt = 0;
    let connecting = false;
    let loadGen = 0;
    const signatures = { board: '', sonos: '', scenes: '', weather: '' };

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
      closeConn();
    };
  }, [haUrl, haToken]);

  return { status, errorMsg, board, sonos, scenes, weather, call };
}
