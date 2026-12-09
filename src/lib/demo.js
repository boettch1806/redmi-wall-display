import { ALARM_ENTITY_ID } from '../constants.js';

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

/**
 * Preview-only state changes. The service payload is intentionally not a
 * parameter, so a code handed to the caller cannot be stored here.
 */
export function applyDemoService(entities, domain, service) {
  if (domain !== 'alarm_control_panel' || !entities) return;
  const current = entities[ALARM_ENTITY_ID];
  if (!current) return;
  const next = { ...current, attributes: { ...(current.attributes || {}) } };
  if (service === 'alarm_disarm') next.state = 'disarmed';
  else if (service === 'alarm_arm_away' || service === 'alarm_arm_home' || service === 'alarm_arm_night') {
    next.state = 'arming';
  } else return;
  entities[ALARM_ENTITY_ID] = next;
}
