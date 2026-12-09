export const ALARM_ENTITY_ID = 'alarm_control_panel.alarmo';

// Display names for the Aqara sensors. Change `label` to a room name if you want.
export const CLIMATE_PLACES = [
  {
    id: 'innen',
    label: 'Innen',
    temperature: 'sensor.aqara_temp_humidity_sensor_temperatur',
    humidity: 'sensor.aqara_temp_humidity_sensor_luftfeuchtigkeit',
  },
  {
    id: 'aussen',
    label: 'Aussen',
    temperature: 'sensor.aqara_temp_humidity_sensor_temperatur_2',
    humidity: 'sensor.aqara_temp_humidity_sensor_luftfeuchtigkeit_2',
  },
];

export const COLOR_PRESETS = [
  { name: 'Warmweiß', rgb: [255, 198, 130], hex: '#ffc682' },
  { name: 'Tageslicht', rgb: [255, 244, 229], hex: '#fff4e5' },
  { name: 'Bernstein', rgb: [255, 140, 40], hex: '#ff8c28' },
  { name: 'Sonnenuntergang', rgb: [255, 82, 119], hex: '#ff5277' },
  { name: 'Ozean', rgb: [56, 189, 248], hex: '#38bdf8' },
  { name: 'Lavendel', rgb: [168, 85, 247], hex: '#a855f7' },
];

export const VACUUM_ENTITY_ID = 'vacuum.matrix10_ultra';

export const VACUUM_SENSORS = {
  battery: 'sensor.matrix10_ultra_battery_level',
  status: 'sensor.matrix10_ultra_status',
  currentRoom: 'sensor.matrix10_ultra_current_room',
  error: 'sensor.matrix10_ultra_error',
  maintenance: 'binary_sensor.matrix10_ultra_maintenance',
};

// Used when the vacuum `rooms` attribute is missing. Ids are Dreame segment ids.
export const VACUUM_ROOMS = [
  { id: 1, name: 'Bad 2' },
  { id: 2, name: 'Schlafzimmer' },
  { id: 3, name: 'Bad' },
  { id: 4, name: 'Kinderzimmer' },
  { id: 5, name: 'Büro' },
  { id: 6, name: 'Flur' },
  { id: 8, name: 'Flur 2' },
  { id: 9, name: 'Wohnzimmer' },
  { id: 11, name: 'Küche' },
];

// Labels are fallbacks. The button entity's `name` attribute wins when Home Assistant sends one.
export const VACUUM_SHORTCUTS = [
  { entityId: 'button.matrix10_ultra_shortcut_1', label: 'Wischen nach dem Saugen' },
  { entityId: 'button.matrix10_ultra_shortcut_2', label: 'Home Office' },
];

export const QUICK_SCENE_LIMIT = 6;

export function readStoredConfig() {
  try {
    return {
      url: (localStorage.getItem('ha_url') || '').trim(),
      token: (localStorage.getItem('ha_token') || '').trim(),
    };
  } catch {
    return { url: '', token: '' };
  }
}
