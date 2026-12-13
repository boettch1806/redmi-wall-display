import { callService, isConnectionLost } from 'home-assistant-js-websocket';
import { SHOPPING_LIST_ENTITY_ID, WASTE_CALENDAR_ENTITY_ID, WASTE_LOOKAHEAD_DAYS, WEATHER_ENTITY_ID } from '../constants.js';
import { calendarRange, msUntilNextDay } from './datetime.js';
import { forecastFromEvent, forecastFromService } from './forecast.js';
import { itemsFromMessage } from './shopping.js';
import { eventsFromMessage, eventsFromService } from './waste.js';

function follow(promise, stopped) {
  return promise.then(
    (stop) => {
      if (stopped()) {
        if (stop) Promise.resolve(stop()).catch(() => {});
        return { stop: null, failed: false };
      }
      return { stop: stop || null, failed: false };
    },
    (error) => {
      if (stopped() || isConnectionLost(error)) return { stop: null, failed: false };
      return { stop: null, failed: true };
    }
  );
}

/**
 * Subscribe to forecast, waste calendar, and the shopping list.
 * A rejected subscription falls back to the matching service call.
 * Returns a stop function. `refreshTodo` re-reads the list after a write.
 */
export function attachFeeds(connection, handlers) {
  let stopped = false;
  const stops = [];
  const timers = [];
  const isStopped = () => stopped;
  let calendarStop = null;
  let calendarGeneration = 0;
  let calendarLive = false;
  let todoLive = false;

  const later = (fn, ms) => {
    const id = setTimeout(() => {
      if (!stopped) fn();
    }, ms);
    timers.push(id);
  };

  const subscribeForecast = (forecastType, onList) => {
    const message = {
      type: 'weather/subscribe_forecast',
      entity_id: WEATHER_ENTITY_ID,
      forecast_type: forecastType,
    };
    follow(
      connection.subscribeMessage((event) => {
        const list = forecastFromEvent(event);
        if (list) onList(list);
      }, message),
      isStopped
    ).then((result) => {
      if (result.stop) stops.push(result.stop);
      else if (result.failed && !stopped) return loadForecast(forecastType, onList);
      return null;
    });
  };

  const loadForecast = async (forecastType, onList) => {
    try {
      const result = await callService(
        connection,
        'weather',
        'get_forecasts',
        { type: forecastType },
        { entity_id: WEATHER_ENTITY_ID },
        true
      );
      const list = forecastFromService(result, WEATHER_ENTITY_ID);
      if (list) onList(list);
      else handlers.onForecastMissing?.();
    } catch (error) {
      if (!stopped && !isConnectionLost(error)) handlers.onForecastMissing?.();
    }
  };

  const loadEvents = async () => {
    const range = calendarRange(new Date(), WASTE_LOOKAHEAD_DAYS);
    const result = await callService(
      connection,
      'calendar',
      'get_events',
      { start_date_time: range.start, end_date_time: range.end },
      { entity_id: WASTE_CALENDAR_ENTITY_ID },
      true
    );
    const events = eventsFromService(result, WASTE_CALENDAR_ENTITY_ID);
    if (!events) return false;
    handlers.onEvents(events);
    return true;
  };

  const subscribeCalendar = () => {
    const generation = ++calendarGeneration;
    if (calendarStop) {
      Promise.resolve(calendarStop()).catch(() => {});
      calendarStop = null;
    }
    const range = calendarRange(new Date(), WASTE_LOOKAHEAD_DAYS);
    follow(
      connection.subscribeMessage(
        (event) => {
          const events = eventsFromMessage(event);
          if (events) handlers.onEvents(events);
        },
        {
          type: 'calendar/event/subscribe',
          entity_id: WASTE_CALENDAR_ENTITY_ID,
          start: range.start,
          end: range.end,
        }
      ),
      isStopped
    ).then(async (result) => {
      if (generation !== calendarGeneration || stopped) {
        if (result.stop) Promise.resolve(result.stop()).catch(() => {});
        return;
      }
      if (result.stop) {
        calendarStop = result.stop;
        calendarLive = true;
        return;
      }
      if (!result.failed) return;
      calendarLive = false;
      const ok = await loadEvents().catch(() => false);
      if (!ok && !stopped) handlers.onCalendarMissing?.();
    });
  };

  const refreshTodo = async () => {
    try {
      const result = await connection.sendMessagePromise({
        type: 'todo/item/list',
        entity_id: SHOPPING_LIST_ENTITY_ID,
      });
      const items = itemsFromMessage(result);
      if (items) handlers.onTodo(items);
      else if (!todoLive) handlers.onTodoMissing?.();
    } catch (error) {
      if (!stopped && !isConnectionLost(error) && !todoLive) handlers.onTodoMissing?.();
    }
  };

  subscribeForecast('hourly', (list) => handlers.onHourly(list));
  subscribeForecast('daily', (list) => handlers.onDaily(list));
  subscribeCalendar();

  follow(
    connection.subscribeMessage((event) => {
      const items = itemsFromMessage(event);
      if (items) handlers.onTodo(items);
    }, { type: 'todo/item/subscribe', entity_id: SHOPPING_LIST_ENTITY_ID }),
    isStopped
  ).then((result) => {
    if (result.stop) {
      stops.push(result.stop);
      todoLive = true;
      return null;
    }
    if (result.failed && !stopped) {
      todoLive = false;
      return refreshTodo();
    }
    return null;
  });

  const armMidnight = () => {
    later(() => {
      if (calendarLive) subscribeCalendar();
      else loadEvents().catch(() => {});
      armMidnight();
    }, msUntilNextDay(new Date()));
  };
  armMidnight();

  later(() => {
    if (!todoLive) {
      refreshTodo();
      later(function poll() {
        if (!todoLive && !stopped) {
          refreshTodo();
          later(poll, 60_000);
        }
      }, 60_000);
    }
  }, 60_000);

  return {
    refreshTodo,
    stop() {
      stopped = true;
      calendarGeneration += 1;
      for (const id of timers) clearTimeout(id);
      for (const stop of stops) Promise.resolve(stop()).catch(() => {});
      if (calendarStop) Promise.resolve(calendarStop()).catch(() => {});
      stops.length = 0;
      calendarStop = null;
    },
  };
}
