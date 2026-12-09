import { ALARM_ENTITY_ID, VACUUM_ENTITY_ID, VACUUM_ROOMS, VACUUM_SENSORS, VACUUM_SHORTCUTS } from '../constants.js';

function entity(entityId, state, attributes = {}) {
  return { entity_id: entityId, state, attributes };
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
