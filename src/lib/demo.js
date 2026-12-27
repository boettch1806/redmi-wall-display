import {
  AIR_ENTITIES,
  ALARM_ENTITY_ID,
  ANYONE_HOME_ENTITY_ID,
  AQUARIUM_OUTLETS,
  AQUARIUM_PUMP_FAULT,
  BATTERY_ENTITIES,
  BATTERY_THRESHOLD_ENTITY_ID,
  DOOR_ENTITY_ID,
  GUEST_DEVICE_ENTITY_ID,
  GUEST_MODE_ENTITY_ID,
  VACATION_MODE_ENTITY_ID,
  MARKET_ENTITIES,
  VEHICLES,
  NETWORK_CLIENTS,
  NEW_GUEST_DEVICES_ENTITY_ID,
  NEWS_ENTITIES,
  PEOPLE,
  SMOKE_ENTITY_ID,
  UNIFI_DEVICES,
  VACUUM_ENTITY_ID,
  VACUUM_ROOMS,
  VACUUM_SENSORS,
  VACUUM_SHORTCUTS,
  WASTE_CALENDAR_ENTITY_ID,
  WASTE_SENSORS,
  WEATHER_ENTITY_ID,
} from '../constants.js';

function entity(entityId, state, attributes = {}) {
  return { entity_id: entityId, state, attributes };
}

function isoDay(now, offset) {
  const date = new Date(now);
  date.setDate(date.getDate() + offset);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function demoForecast(now = new Date()) {
  const hourly = [];
  const start = new Date(now);
  start.setMinutes(0, 0, 0);
  const conditions = ['cloudy', 'rainy', 'cloudy', 'partlycloudy', 'clear-night', 'clear-night'];
  for (let index = 0; index < 12; index += 1) {
    const time = new Date(start.getTime() + index * 60 * 60 * 1000);
    const wet = index % 3 === 1;
    hourly.push({
      condition: conditions[index % conditions.length],
      datetime: time.toISOString(),
      temperature: Math.round((8 - index * 0.4) * 10) / 10,
      precipitation_probability: wet ? 60 : 10,
      precipitation: wet ? 1.2 : 0,
      wind_speed: 12 + (index % 6) * 2,
      wind_bearing: (200 + index * 25) % 360,
    });
  }
  const daily = [];
  const highs = [8, 7, 6, 4, 3, 5, 6];
  const lows = [2, 1, -1, -2, 0, 1, 2];
  const dayConditions = ['cloudy', 'rainy', 'partlycloudy', 'snowy', 'sunny', 'cloudy', 'partlycloudy'];
  for (let index = 0; index < 7; index += 1) {
    const day = new Date(now);
    day.setDate(day.getDate() + index);
    day.setHours(12, 0, 0, 0);
    daily.push({
      condition: dayConditions[index],
      datetime: day.toISOString(),
      temperature: highs[index],
      templow: lows[index],
      precipitation: index === 1 ? 4.2 : 0,
      wind_speed: 14 + index,
      wind_bearing: 220 + index * 15,
    });
  }
  return { hourly, daily };
}

export function demoWasteEvents(now = new Date()) {
  return [
    { start: isoDay(now, 1), end: isoDay(now, 2), summary: 'Papier', description: 'Bereitstellen bis 07:00 Uhr' },
    { start: isoDay(now, 4), end: isoDay(now, 5), summary: 'Grüngut' },
    { start: isoDay(now, 5), end: isoDay(now, 6), summary: 'Kehricht' },
    { start: isoDay(now, 8), end: isoDay(now, 9), summary: 'Karton' },
    { start: isoDay(now, 10), end: isoDay(now, 11), summary: 'Metall' },
  ];
}

export function demoTodos() {
  return [
    { uid: 'demo-milch', summary: 'Milch', status: 'needs_action' },
    { uid: 'demo-brot', summary: 'Brot', status: 'needs_action' },
    { uid: 'demo-kaffee', summary: 'Kaffee', status: 'needs_action' },
  ];
}

export function applyDemoTodo(items, service, data) {
  const list = Array.isArray(items) ? items.map((item) => ({ ...item })) : [];
  if (service === 'add_item') {
    const summary = String(data?.item || data?.summary || '').trim();
    if (!summary) return list;
    list.push({ uid: `demo-${list.length + 1}-${summary.toLowerCase()}`, summary, status: 'needs_action' });
    return list;
  }
  if (service === 'update_item') {
    const uid = data?.item;
    return list.map((item) => (item.uid === uid ? { ...item, status: data?.status || item.status } : item));
  }
  return list;
}

const DEMO_ALARM_STATES = new Set([
  'disarmed',
  'arming',
  'armed_away',
  'armed_home',
  'armed_night',
  'pending',
  'triggered',
  'unavailable',
]);

/** Only a known alarm state is accepted. Anything else, including a code, is ignored. */
export function demoAlarmState(search) {
  const match = /(?:\?|&)alarm=([a-z_]+)(?:&|$)/.exec(String(search || ''));
  if (!match || !DEMO_ALARM_STATES.has(match[1])) return 'disarmed';
  return match[1];
}

export function demoRejects(search) {
  return /(?:\?|&)reject=1(?:&|$)/.test(String(search || ''));
}

/** Sample states for `npm run dev` with `?demo=1`. There is no alarm code in here. */
export function demoEntities(alarmState = 'disarmed') {
  const state = DEMO_ALARM_STATES.has(alarmState) ? alarmState : 'disarmed';
  return {
    [ALARM_ENTITY_ID]: entity(ALARM_ENTITY_ID, state, {
      friendly_name: 'Alarmo',
      code_format: 'number',
      code_arm_required: true,
      supported_features: 27,
    }),
    'sensor.aqara_temp_humidity_sensor_temperatur': entity(
      'sensor.aqara_temp_humidity_sensor_temperatur',
      '22.5',
      { friendly_name: 'Temperatur', unit_of_measurement: '°C', device_class: 'temperature' }
    ),
    'sensor.aqara_temp_humidity_sensor_luftfeuchtigkeit': entity(
      'sensor.aqara_temp_humidity_sensor_luftfeuchtigkeit',
      '46',
      { friendly_name: 'Luftfeuchtigkeit', unit_of_measurement: '%', device_class: 'humidity' }
    ),
    'sensor.aqara_temp_humidity_sensor_temperatur_2': entity(
      'sensor.aqara_temp_humidity_sensor_temperatur_2',
      '4.0',
      { friendly_name: 'Temperatur', unit_of_measurement: '°C', device_class: 'temperature' }
    ),
    'sensor.aqara_temp_humidity_sensor_luftfeuchtigkeit_2': entity(
      'sensor.aqara_temp_humidity_sensor_luftfeuchtigkeit_2',
      '81',
      { friendly_name: 'Luftfeuchtigkeit', unit_of_measurement: '%', device_class: 'humidity' }
    ),
    'weather.home': entity('weather.home', 'partlycloudy', {
      friendly_name: 'Zuhause',
      temperature: 6,
    }),
    [WEATHER_ENTITY_ID]: entity(WEATHER_ENTITY_ID, 'cloudy', {
      friendly_name: 'Home',
      temperature: 8.2,
      temperature_unit: '°C',
    }),
    [DOOR_ENTITY_ID]: entity(DOOR_ENTITY_ID, 'off', { device_class: 'door', friendly_name: 'Wohnungstür' }),
    [SMOKE_ENTITY_ID]: entity(SMOKE_ENTITY_ID, 'off', { device_class: 'smoke', friendly_name: 'Rauchmelder Wohnzimmer Rauch' }),
    [BATTERY_THRESHOLD_ENTITY_ID]: entity(BATTERY_THRESHOLD_ENTITY_ID, '20.0', { unit_of_measurement: '%' }),
    [BATTERY_ENTITIES[0]]: entity(BATTERY_ENTITIES[0], '80', {
      device_class: 'battery',
      unit_of_measurement: '%',
      friendly_name: 'Hue dimmer Wohnzimmer Batterie',
    }),
    [BATTERY_ENTITIES[1]]: entity(BATTERY_ENTITIES[1], '4', {
      device_class: 'battery',
      unit_of_measurement: '%',
      friendly_name: 'Hue dimmer Büro Batterie',
    }),
    [BATTERY_ENTITIES[2]]: entity(BATTERY_ENTITIES[2], '76', {
      device_class: 'battery',
      unit_of_measurement: '%',
      friendly_name: 'Hue dimmer switch Schlafzimmer Batterie',
    }),
    [BATTERY_ENTITIES[3]]: entity(BATTERY_ENTITIES[3], '64', {
      device_class: 'battery',
      unit_of_measurement: '%',
      friendly_name: 'Hue dimmer Kronleuchter Batterie',
    }),
    'input_boolean.aquarium_co2_storung': entity('input_boolean.aquarium_co2_storung', 'off', { friendly_name: 'Aquarium CO2 Störung' }),
    'input_boolean.aquarium_skimmer_storung': entity('input_boolean.aquarium_skimmer_storung', 'off', { friendly_name: 'Aquarium Skimmer Störung' }),
    [AQUARIUM_PUMP_FAULT]: entity(AQUARIUM_PUMP_FAULT, 'off', { friendly_name: 'Aquarium Pumpe Störung' }),
    [UNIFI_DEVICES[0].entityId]: entity(UNIFI_DEVICES[0].entityId, 'connected', { friendly_name: 'Cloud Gateway Fiber Zustand' }),
    [UNIFI_DEVICES[1].entityId]: entity(UNIFI_DEVICES[1].entityId, 'connected', { friendly_name: 'Express 7 Zustand' }),
    [UNIFI_DEVICES[2].entityId]: entity(UNIFI_DEVICES[2].entityId, 'connected', { friendly_name: 'USW Flex 2.5G 5 Zustand' }),
    [PEOPLE[0].entityId]: entity(PEOPLE[0].entityId, 'home', { friendly_name: 'Christian Boettger' }),
    [PEOPLE[1].entityId]: entity(PEOPLE[1].entityId, 'not_home', { friendly_name: 'Patty' }),
    [ANYONE_HOME_ENTITY_ID]: entity(ANYONE_HOME_ENTITY_ID, 'on', { device_class: 'presence', friendly_name: 'Jemand zuhause' }),
    [GUEST_MODE_ENTITY_ID]: entity(GUEST_MODE_ENTITY_ID, 'off', { friendly_name: 'Besuch' }),
    [VACATION_MODE_ENTITY_ID]: entity(VACATION_MODE_ENTITY_ID, 'off', { friendly_name: 'Urlaub' }),
    [GUEST_DEVICE_ENTITY_ID]: entity(GUEST_DEVICE_ENTITY_ID, '2', { unit_of_measurement: 'devices', friendly_name: 'Besuch Gäste-Geräte' }),
    [AQUARIUM_OUTLETS[0].switchId]: entity(AQUARIUM_OUTLETS[0].switchId, 'on', { friendly_name: 'Output 0' }),
    [AQUARIUM_OUTLETS[1].switchId]: entity(AQUARIUM_OUTLETS[1].switchId, 'off', { friendly_name: 'Output 1' }),
    [AIR_ENTITIES.pm1]: entity(AIR_ENTITIES.pm1, '2', { unit_of_measurement: 'μg/m³', device_class: 'pm1' }),
    [AIR_ENTITIES.pm25]: entity(AIR_ENTITIES.pm25, '2', { unit_of_measurement: 'μg/m³', device_class: 'pm25', friendly_name: 'Luftreiniger Feinstaub PM2.5' }),
    [AIR_ENTITIES.pm10]: entity(AIR_ENTITIES.pm10, '3', { unit_of_measurement: 'μg/m³', device_class: 'pm10' }),
    [AIR_ENTITIES.tvoc]: entity(AIR_ENTITIES.tvoc, '488', { unit_of_measurement: 'ppb' }),
    [AIR_ENTITIES.eco2]: entity(AIR_ENTITIES.eco2, '1076', { unit_of_measurement: 'ppm', device_class: 'carbon_dioxide', friendly_name: 'Luftreiniger eCO2' }),
    [AIR_ENTITIES.temperature]: entity(AIR_ENTITIES.temperature, '24', { unit_of_measurement: '°C', device_class: 'temperature' }),
    [AIR_ENTITIES.humidity]: entity(AIR_ENTITIES.humidity, '46', { unit_of_measurement: '%', device_class: 'humidity' }),
    [AIR_ENTITIES.filter]: entity(AIR_ENTITIES.filter, '35', { unit_of_measurement: '%', friendly_name: 'Luftreiniger Filter life' }),
    [AIR_ENTITIES.filterType]: entity(AIR_ENTITIES.filterType, 'Breeze 360 Filter', {}),
    [AIR_ENTITIES.dishwasher]: entity(AIR_ENTITIES.dishwasher, 'Disconnected', { friendly_name: 'Dishwasher Connectivity state' }),
    'todo.einkaufsliste': entity('todo.einkaufsliste', '3', { friendly_name: 'Einkaufsliste' }),
    [NETWORK_CLIENTS[0].entityId]: entity(NETWORK_CLIENTS[0].entityId, '6', { friendly_name: 'CB Home Clients' }),
    [NETWORK_CLIENTS[1].entityId]: entity(NETWORK_CLIENTS[1].entityId, '0', { friendly_name: 'CB Guest Clients' }),
    [NETWORK_CLIENTS[2].entityId]: entity(NETWORK_CLIENTS[2].entityId, '9', { friendly_name: 'QL-18837 Clients' }),
    [NETWORK_CLIENTS[3].entityId]: entity(NETWORK_CLIENTS[3].entityId, '6', { friendly_name: 'Quickline-16209 Clients' }),
    [NEW_GUEST_DEVICES_ENTITY_ID]: entity(NEW_GUEST_DEVICES_ENTITY_ID, '0', { friendly_name: 'UniFi neue Geräte im Gastnetz' }),
    [WASTE_CALENDAR_ENTITY_ID]: entity(WASTE_CALENDAR_ENTITY_ID, 'off', { friendly_name: 'Abfuhrkalender Oberwil' }),
    [WASTE_SENSORS.nextDate]: entity(WASTE_SENSORS.nextDate, '2026-12-17', {}),
    [WASTE_SENSORS.nextTypes]: entity(WASTE_SENSORS.nextTypes, 'Grüngut', {}),
    [WASTE_SENSORS.tomorrow]: entity(WASTE_SENSORS.tomorrow, 'keine', {}),
    [MARKET_ENTITIES.btc]: entity(MARKET_ENTITIES.btc, "78'450", {}),
    [MARKET_ENTITIES.view]: entity(MARKET_ENTITIES.view, 'Abwarten', {}),
    [MARKET_ENTITIES.signals]: entity(MARKET_ENTITIES.signals, '1/6', {}),
    [MARKET_ENTITIES.spacex]: entity(MARKET_ENTITIES.spacex, 'Starship: nächstes Fenster offen', {}),
    [MARKET_ENTITIES.anthropic]: entity(MARKET_ENTITIES.anthropic, 'Keine neue Runde', {}),
    [MARKET_ENTITIES.updated]: entity(MARKET_ENTITIES.updated, 'Abend', {}),
    [MARKET_ENTITIES.cryptoScan]: entity(
      MARKET_ENTITIES.cryptoScan,
      'BTC-Regime bullisch · ETH NEAR GATE (-4.3%, RS +12.4%) · BTC/SOL/XRP Stay out',
      {}
    ),
    [VEHICLES[0].tracker]: entity(VEHICLES[0].tracker, 'home', { friendly_name: VEHICLES[0].name }),
    [VEHICLES[0].tripActive]: entity(VEHICLES[0].tripActive, 'off', {}),
    [VEHICLES[0].odometer]: entity(VEHICLES[0].odometer, '18050', { unit_of_measurement: 'km' }),
    [VEHICLES[0].monthKm]: entity(VEHICLES[0].monthKm, '661.0', { unit_of_measurement: 'km' }),
    [VEHICLES[0].lastTrip]: entity(VEHICLES[0].lastTrip, '2026-12-26T19:43:27+00:00', { device_class: 'timestamp' }),
    [VEHICLES[0].fuel]: entity(VEHICLES[0].fuel, '22', { unit_of_measurement: '%' }),
    [VEHICLES[0].range]: entity(VEHICLES[0].range, '173', { unit_of_measurement: 'km' }),
    [VEHICLES[0].doors]: entity(VEHICLES[0].doors, 'secured', {}),
    [VEHICLES[1].tracker]: entity(VEHICLES[1].tracker, 'Arbeit', { friendly_name: VEHICLES[1].name }),
    [VEHICLES[1].tripActive]: entity(VEHICLES[1].tripActive, 'on', {}),
    [VEHICLES[1].odometer]: entity(VEHICLES[1].odometer, '3456', { unit_of_measurement: 'km' }),
    [VEHICLES[1].monthKm]: entity(VEHICLES[1].monthKm, '13.0', { unit_of_measurement: 'km' }),
    [VEHICLES[1].lastTrip]: entity(VEHICLES[1].lastTrip, '2026-12-18T13:32:22+00:00', { device_class: 'timestamp' }),
    [VEHICLES[1].battery]: entity(VEHICLES[1].battery, '83', { unit_of_measurement: '%' }),
    [VEHICLES[1].range]: entity(VEHICLES[1].range, '256', { unit_of_measurement: 'km' }),
    [VEHICLES[1].charging]: entity(VEHICLES[1].charging, 'nocharging', {}),
    [VEHICLES[1].doors]: entity(VEHICLES[1].doors, 'secured', {}),
    [NEWS_ENTITIES[0]]: entity(NEWS_ENTITIES[0], 'Bloomberg · 13.12. 19:30 · Israel’s Eisenkot Plans to Visit Trump at Mar-a-Lago Next Week', {}),
    [NEWS_ENTITIES[1]]: entity(NEWS_ENTITIES[1], 'FT · 13.12. 17:50 · Serbia steps up security · factory blasts', {}),
    [NEWS_ENTITIES[2]]: entity(NEWS_ENTITIES[2], 'Bloomberg · 13.12. 17:42 · Vietnam Air to Lease 19 Boeing Airplanes', {}),
    [NEWS_ENTITIES[3]]: entity(NEWS_ENTITIES[3], 'Bloomberg · 13.12. 17:00 · Wall Street Fears Deeper Washout', {}),
    [NEWS_ENTITIES[4]]: entity(NEWS_ENTITIES[4], 'Bloomberg · 13.12. 16:54 · Mamdani Pushes for Higher Taxes on NYC Millionaires and a longer second clause that should wrap', {}),
    [NEWS_ENTITIES[5]]: entity(NEWS_ENTITIES[5], 'FT · 13.12. 16:40 · Markets look through the latest inflation print', {}),
    [NEWS_ENTITIES[6]]: entity(NEWS_ENTITIES[6], 'Bloomberg · 13.12. 16:12 · Shipping rates rise as the Red Sea route stays closed', {}),
    [NEWS_ENTITIES[7]]: entity(NEWS_ENTITIES[7], 'FT · 13.12. 15:05 · Swiss watch exports slip for a third month', {}),
    'light.wohnzimmer': entity('light.wohnzimmer', 'on', {
      friendly_name: 'Wohnzimmer',
      brightness: 180,
      supported_color_modes: ['xy'],
      rgb_color: [255, 198, 130],
    }),
    'light.kuche': entity('light.kuche', 'off', {
      friendly_name: 'Küche',
      supported_color_modes: ['xy'],
    }),
    'media_player.wohnzimmer': entity('media_player.wohnzimmer', 'playing', {
      friendly_name: 'Wohnzimmer',
      media_title: 'Vorschau',
      media_artist: 'Sonos',
      volume_level: 0.2,
      group_members: ['media_player.wohnzimmer'],
    }),
    [VACUUM_ENTITY_ID]: entity(VACUUM_ENTITY_ID, 'docked', {
      friendly_name: 'Matrix10 Ultra',
      battery_level: 78,
      cleaning_progress: 0,
      rooms: { 'Karte 1': VACUUM_ROOMS.map((room) => ({ ...room })) },
    }),
    [VACUUM_SENSORS.battery]: entity(VACUUM_SENSORS.battery, '78', {
      unit_of_measurement: '%',
      device_class: 'battery',
    }),
    [VACUUM_SENSORS.status]: entity(VACUUM_SENSORS.status, 'sleeping', { friendly_name: 'Status' }),
    [VACUUM_SENSORS.currentRoom]: entity(VACUUM_SENSORS.currentRoom, 'unknown', {}),
    [VACUUM_SENSORS.error]: entity(VACUUM_SENSORS.error, 'no_error', {}),
    [VACUUM_SENSORS.maintenance]: entity(VACUUM_SENSORS.maintenance, 'off', {}),
    [VACUUM_SHORTCUTS[0].entityId]: entity(VACUUM_SHORTCUTS[0].entityId, 'unknown', {
      name: VACUUM_SHORTCUTS[0].label,
    }),
    [VACUUM_SHORTCUTS[1].entityId]: entity(VACUUM_SHORTCUTS[1].entityId, 'unknown', {
      name: VACUUM_SHORTCUTS[1].label,
    }),
  };
}

export function demoRequested(search) {
  return /(?:\?|&)demo=1(?:&|$)/.test(String(search || ''));
}

export function isDemoMode() {
  if (!import.meta.env?.DEV) return false;
  if (typeof window === 'undefined') return false;
  return demoRequested(window.location.search || '');
}

const DEMO_ARM_STATE = {
  alarm_arm_away: 'armed_away',
  alarm_arm_home: 'armed_home',
  alarm_arm_night: 'armed_night',
};

function replaceEntity(entities, entityId, mutate) {
  const current = entities[entityId];
  if (!current) return;
  const next = { ...current, attributes: { ...(current.attributes || {}) } };
  mutate(next);
  entities[entityId] = next;
}

/**
 * Preview-only state changes. Alarm calls must not pass the service payload:
 * that object can hold the alarm code. Vacuum preview reads `segments` only.
 */
export function applyDemoService(entities, domain, service, data) {
  if (!entities) return;
  if (domain === 'alarm_control_panel') {
    const current = entities[ALARM_ENTITY_ID];
    if (!current) return;
    const next = { ...current, attributes: { ...(current.attributes || {}) } };
    if (service === 'alarm_disarm') {
      next.state = 'disarmed';
      next.attributes.delay = null;
      next.attributes.arm_mode = null;
      next.attributes.next_state = 'disarmed';
    } else if (DEMO_ARM_STATE[service]) {
      next.state = 'arming';
      next.attributes.arm_mode = DEMO_ARM_STATE[service];
      next.attributes.next_state = DEMO_ARM_STATE[service];
      next.attributes.delay = 30;
    } else return;
    entities[ALARM_ENTITY_ID] = next;
    return;
  }

  if (domain === 'switch' || domain === 'input_boolean') {
    const entityId = typeof data?.entity_id === 'string' ? data.entity_id : '';
    replaceEntity(entities, entityId, (next) => {
      if (service === 'turn_on') next.state = 'on';
      else if (service === 'turn_off') next.state = 'off';
      else if (service === 'toggle') next.state = next.state === 'on' ? 'off' : 'on';
    });
    return;
  }

  if (domain === 'vacuum') {
    replaceEntity(entities, VACUUM_ENTITY_ID, (next) => {
      if (service === 'start' || service === 'vacuum_clean_segment') next.state = 'cleaning';
      else if (service === 'pause') next.state = 'paused';
      else if (service === 'return_to_base') {
        next.state = 'returning';
        next.attributes.cleaning_progress = null;
      }
    });
    if (service === 'start') {
      replaceEntity(entities, VACUUM_SENSORS.status, (next) => {
        next.state = 'cleaning';
      });
    }
    return;
  }

  if (domain === 'dreame_vacuum' && service === 'vacuum_clean_segment') {
    const segments = Array.isArray(data?.segments) ? data.segments : [];
    const first = VACUUM_ROOMS.find((room) => room.id === Number(segments[0]));
    replaceEntity(entities, VACUUM_ENTITY_ID, (next) => {
      next.state = 'cleaning';
      next.attributes.cleaning_progress = 0;
      if (first) next.attributes.current_segment = first.id;
    });
    replaceEntity(entities, VACUUM_SENSORS.status, (next) => {
      next.state = 'cleaning';
    });
    if (first) {
      replaceEntity(entities, VACUUM_SENSORS.currentRoom, (next) => {
        next.state = first.name;
      });
    }
  }
}

/** Move a preview alarm from the exit delay to the armed state Alarmo would report. */
export function finishDemoArm(entities) {
  const current = entities?.[ALARM_ENTITY_ID];
  if (!current || current.state !== 'arming') return false;
  const target = current.attributes?.next_state || current.attributes?.arm_mode;
  if (!target || target === 'arming') return false;
  entities[ALARM_ENTITY_ID] = {
    ...current,
    state: target,
    attributes: { ...(current.attributes || {}), delay: null, next_state: target, arm_mode: target },
  };
  return true;
}
