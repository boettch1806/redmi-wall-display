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

export const WEATHER_ENTITY_ID = 'weather.forecast_home_2';
export const FORECAST_HOURS = 12;
export const FORECAST_DAYS = 7;

export const DOOR_ENTITY_ID = 'binary_sensor.aqara_door_and_window_sensor_tur';
export const SMOKE_ENTITY_ID = 'binary_sensor.aqara_smart_smoke_detector_eu_rauch';

export const BATTERY_THRESHOLD_ENTITY_ID = 'input_number.batterie_warnschwelle';
export const DEFAULT_BATTERY_THRESHOLD = 20;
// Always checked. Other `device_class: battery` percent sensors are added automatically.
export const BATTERY_ENTITIES = [
  'sensor.hue_dimmer_wohnzimmer_batterie',
  'sensor.hue_dimmer_signe_batterie',
  'sensor.hue_dimmer_switch_schlafzimmer_batterie',
  'sensor.hue_dimmer_kronleuchter_batterie',
];
// Shown on the vacuum tile, so a low vacuum battery is not repeated in the strip.
export const BATTERY_EXCLUDE = [VACUUM_SENSORS.battery];

export const UNIFI_DEVICES = [
  { entityId: 'sensor.cloud_gateway_fiber_zustand', label: 'Gateway' },
  { entityId: 'sensor.express_7_zustand', label: 'Express 7' },
  { entityId: 'sensor.usw_flex_2_5g_5_zustand', label: 'Flex' },
];

export const PEOPLE = [
  { entityId: 'person.christian_boettger', label: 'Christian' },
  { entityId: 'person.patty', label: 'Patty' },
];
export const ANYONE_HOME_ENTITY_ID = 'binary_sensor.jemand_zuhause';
export const GUEST_MODE_ENTITY_ID = 'input_boolean.besuch';
export const VACATION_MODE_ENTITY_ID = 'input_boolean.urlaub';
export const GUEST_DEVICE_ENTITY_ID = 'sensor.besuch_gaeste_geraete';

export const AQUARIUM_OUTLETS = [
  {
    id: 'co2',
    label: 'CO₂',
    switchId: 'switch.shellypstripg4_98a3167b9eac_output_0',
    faultId: 'input_boolean.aquarium_co2_storung',
  },
  {
    id: 'skimmer',
    label: 'Skimmer',
    switchId: 'switch.shellypstripg4_98a3167b9eac_output_1',
    faultId: 'input_boolean.aquarium_skimmer_storung',
  },
];
export const AQUARIUM_PUMP_FAULT = 'input_boolean.aquarium_pumpe_storung';

export const AIR_ENTITIES = {
  pm1: 'sensor.electrolux_luftreiniger_pm1',
  pm25: 'sensor.electrolux_luftreiniger_pm2_5',
  pm10: 'sensor.electrolux_luftreiniger_pm10',
  tvoc: 'sensor.electrolux_luftreiniger_tvoc',
  eco2: 'sensor.electrolux_luftreiniger_eco2',
  temperature: 'sensor.electrolux_luftreiniger_temp',
  humidity: 'sensor.electrolux_luftreiniger_humidity',
  filter: 'sensor.electrolux_luftreiniger_filterlife',
  filterType: 'sensor.electrolux_luftreiniger_filtertype',
  dishwasher: 'sensor.electrolux_dishwasher_connectivitystate',
};

// Order is the Luftreiniger row. `text` readings keep the raw state instead of a number.
export const AIR_SENSORS = [
  { id: 'pm1', label: 'PM1', unit: 'μg/m³', digits: 0, tone: 'pm' },
  { id: 'pm25', label: 'PM2.5', unit: 'μg/m³', digits: 0, tone: 'pm' },
  { id: 'pm10', label: 'PM10', unit: 'μg/m³', digits: 0, tone: 'pm' },
  { id: 'tvoc', label: 'TVOC', unit: 'ppb', digits: 0, tone: 'tvoc' },
  { id: 'eco2', label: 'eCO₂', unit: 'ppm', digits: 0, tone: 'eco2' },
  { id: 'temperature', label: 'Temperatur', unit: '°C', digits: 0 },
  { id: 'humidity', label: 'Feuchte', unit: '%', digits: 0 },
  { id: 'filter', label: 'Filter', unit: '%', digits: 0, tone: 'filter' },
  { id: 'filterType', label: 'Filtertyp', text: true },
];

export const SHOPPING_LIST_ENTITY_ID = 'todo.einkaufsliste';

export const NETWORK_CLIENTS = [
  { entityId: 'sensor.cb_home_clients', label: 'CB Home' },
  { entityId: 'sensor.cb_guest_clients', label: 'CB Gast' },
  { entityId: 'sensor.ql_18837_clients', label: 'QL-18837' },
  { entityId: 'sensor.quickline_16209_clients', label: 'Quickline' },
];
export const NEW_GUEST_DEVICES_ENTITY_ID = 'counter.unifi_neue_gerate_im_gastnetz';

export const WASTE_CALENDAR_ENTITY_ID = 'calendar.abfuhrkalender_oberwil';
export const WASTE_SENSORS = {
  nextDate: 'sensor.nachste_abfuhr',
  nextTypes: 'sensor.nachste_abfuhr_arten',
  tomorrow: 'sensor.abfuhr_morgen',
};
export const WASTE_LOOKAHEAD_DAYS = 14;

export const MARKET_ENTITIES = {
  btc: 'input_text.markt_btc_chf',
  view: 'input_text.markt_einschatzung',
  signals: 'input_text.markt_signale',
  spacex: 'input_text.markt_spacex',
  anthropic: 'input_text.markt_anthropic',
  updated: 'input_text.markt_stand',
  cryptoScan: 'input_text.markt_krypto_scan',
};

// Relative Home Assistant dashboard paths. The live HA origin comes from the
// tablet settings, never from this repository.
export const FAHRTENBUCH_PATHS = {
  x6: '/fahrten-buch/fahrten',
  mini: '/fahrten-buch/mini',
};

export const VEHICLES = [
  {
    id: 'x6',
    label: 'BMW X6',
    name: 'X6 xDrive30d M Sport',
    kind: 'fuel',
    tracker: 'device_tracker.wba11ey0109z79975',
    tripActive: 'binary_sensor.wba11ey0109z79975_fahrt_aktiv',
    odometer: 'sensor.wba11ey0109z79975_kilometerstand',
    monthKm: 'sensor.wba11ey0109z79975_fahrstrecke_dieser_monat',
    lastTrip: 'sensor.wba11ey0109z79975_zeitpunkt_der_letzten_fahrt',
    fuel: 'sensor.wba11ey0109z79975_tankfullstand_in',
    range: 'sensor.wba11ey0109z79975_zuletzt_gesendete_restreichweite',
    doors: 'sensor.wba11ey0109z79975_status_der_turen',
    logbookPath: FAHRTENBUCH_PATHS.x6,
    lease: {
      start: '2025-05-01',
      end: '2029-04-30',
      startKm: 0,
      kmPerYear: 15000,
      totalKm: 60000,
      months: 48,
    },
  },
  {
    id: 'mini',
    label: 'MINI Cooper SE',
    name: 'Cooper SE',
    kind: 'electric',
    tracker: 'device_tracker.wmw21gc07rta55096',
    tripActive: 'binary_sensor.wmw21gc07rta55096_fahrt_aktiv',
    odometer: 'sensor.wmw21gc07rta55096_kilometerstand',
    monthKm: 'sensor.wmw21gc07rta55096_fahrstrecke_dieser_monat',
    lastTrip: 'sensor.wmw21gc07rta55096_zeitpunkt_der_letzten_fahrt',
    battery: 'sensor.wmw21gc07rta55096_ladestatus_der_hochvoltbatterie',
    range: 'sensor.wmw21gc07rta55096_verbleibende_elektrische_reichweite_in_km',
    charging: 'sensor.wmw21gc07rta55096_ladestatus',
    doors: 'sensor.wmw21gc07rta55096_status_der_turen',
    logbookPath: FAHRTENBUCH_PATHS.mini,
    lease: {
      start: '2026-02-01',
      end: '2030-01-31',
      startKm: 0,
      kmPerYear: 10000,
      totalKm: 40000,
      months: 48,
    },
  },
];

export const NEWS_ENTITIES = [
  'input_text.news_1',
  'input_text.news_2',
  'input_text.news_3',
  'input_text.news_4',
  'input_text.news_5',
  'input_text.news_6',
  'input_text.news_7',
  'input_text.news_8',
];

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
