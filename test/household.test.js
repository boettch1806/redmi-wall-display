import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AIR_ENTITIES,
  AQUARIUM_OUTLETS,
  AQUARIUM_PUMP_FAULT,
  BATTERY_ENTITIES,
  BATTERY_THRESHOLD_ENTITY_ID,
  DOOR_ENTITY_ID,
  MARKET_ENTITIES,
  NEWS_ENTITIES,
  VEHICLES,
  PEOPLE,
  SMOKE_ENTITY_ID,
  UNIFI_DEVICES,
  VACUUM_SENSORS,
  WASTE_CALENDAR_ENTITY_ID,
  WASTE_SENSORS,
  WEATHER_ENTITY_ID,
} from '../src/constants.js';
import { buildAir, dishwasherView } from '../src/lib/air.js';
import { buildAquarium } from '../src/lib/aquarium.js';
import { batteryShortName, buildAttention } from '../src/lib/attention.js';
import { calendarRange, parseHaDate } from '../src/lib/datetime.js';
import { applyDemoService, applyDemoTodo, demoEntities, demoTodos } from '../src/lib/demo.js';
import { everyNth, forecastFromService, frostRisk, precipLabel, selectDaily, selectHourly } from '../src/lib/forecast.js';
import { buildMarket, cryptoScanTone, marketTone, parseCryptoScan, parseSignals } from '../src/lib/market.js';
import {
  buildVehicles,
  doorView,
  formatTripTime,
  haDashboardUrl,
  leaseStatus,
  vehiclePlace,
} from '../src/lib/vehicles.js';
import { buildDashboardModel } from '../src/lib/model.js';
import { buildNetwork } from '../src/lib/network.js';
import { buildNews, parseNewsItem, visibleNews } from '../src/lib/news.js';
import { buildPresence, personInitials } from '../src/lib/presence.js';
import { normalizeTodoItems, openTodoItems } from '../src/lib/shopping.js';
import { buildWasteView, classifyWaste, eventsFromService } from '../src/lib/waste.js';

const NOW = new Date(2026, 11, 13, 18, 40, 0);

function ent(id, state, attributes = {}) {
  return { entity_id: id, state, attributes };
}

test('attention stays quiet until a watched entity exists, then reports only real problems', () => {
  assert.equal(buildAttention({}).ready, false);
  assert.equal(buildAttention({ 'light.kuche': ent('light.kuche', 'on') }).ready, false);

  const calm = buildAttention({
    [DOOR_ENTITY_ID]: ent(DOOR_ENTITY_ID, 'off', { device_class: 'door' }),
    [SMOKE_ENTITY_ID]: ent(SMOKE_ENTITY_ID, 'off', { device_class: 'smoke' }),
    [BATTERY_THRESHOLD_ENTITY_ID]: ent(BATTERY_THRESHOLD_ENTITY_ID, '20'),
    [BATTERY_ENTITIES[0]]: ent(BATTERY_ENTITIES[0], '20', {
      device_class: 'battery',
      unit_of_measurement: '%',
      friendly_name: 'Hue dimmer Wohnzimmer Batterie',
    }),
    [UNIFI_DEVICES[0].entityId]: ent(UNIFI_DEVICES[0].entityId, 'connected'),
    [AQUARIUM_PUMP_FAULT]: ent(AQUARIUM_PUMP_FAULT, 'off'),
  });
  assert.equal(calm.ok, true);
  assert.equal(calm.chips.length, 0);

  const busy = buildAttention({
    [DOOR_ENTITY_ID]: ent(DOOR_ENTITY_ID, 'on'),
    [SMOKE_ENTITY_ID]: ent(SMOKE_ENTITY_ID, 'on'),
    [BATTERY_THRESHOLD_ENTITY_ID]: ent(BATTERY_THRESHOLD_ENTITY_ID, '20.0'),
    [BATTERY_ENTITIES[1]]: ent(BATTERY_ENTITIES[1], '4', {
      device_class: 'battery',
      unit_of_measurement: '%',
      friendly_name: 'Hue dimmer Büro Batterie',
    }),
    [BATTERY_ENTITIES[0]]: ent(BATTERY_ENTITIES[0], 'unavailable', { device_class: 'battery', unit_of_measurement: '%' }),
    'sensor.extra_batterie': ent('sensor.extra_batterie', '12', {
      device_class: 'battery',
      unit_of_measurement: '%',
      friendly_name: 'Extra Batterie',
    }),
    'sensor.voltage': ent('sensor.voltage', '2.8', { device_class: 'battery', unit_of_measurement: 'V' }),
    [VACUUM_SENSORS.battery]: ent(VACUUM_SENSORS.battery, '5', { device_class: 'battery', unit_of_measurement: '%' }),
    [AQUARIUM_OUTLETS[0].faultId]: ent(AQUARIUM_OUTLETS[0].faultId, 'on'),
    [UNIFI_DEVICES[1].entityId]: ent(UNIFI_DEVICES[1].entityId, 'disconnected'),
    [UNIFI_DEVICES[2].entityId]: ent(UNIFI_DEVICES[2].entityId, 'unavailable'),
  });
  const labels = busy.chips.map((chip) => chip.label).join(' | ');
  assert.match(labels, /Rauch/);
  assert.match(labels, /Tür offen/);
  assert.match(labels, /Aquarium CO₂/);
  assert.match(labels, /Express 7 Getrennt/);
  assert.match(labels, /Büro 4 %/);
  assert.match(labels, /Extra 12 %/);
  assert.equal(labels.includes('voltage'), false);
  assert.equal(labels.includes('Matrix'), false);
  assert.equal(busy.chips.find((chip) => chip.id === 'smoke').tone, 'danger');
});

test('battery names drop the Hue dimmer prefix', () => {
  assert.equal(
    batteryShortName(ent('sensor.x', '3', { friendly_name: 'Hue dimmer switch Schlafzimmer Batterie' })),
    'Schlafzimmer'
  );
});

test('presence shows home and away without coordinates', () => {
  assert.equal(personInitials('Christian Boettger'), 'CB');
  assert.equal(personInitials('Patty'), 'PA');
  const presence = buildPresence({
    [PEOPLE[0].entityId]: ent(PEOPLE[0].entityId, 'home', {
      friendly_name: 'Christian Boettger',
      latitude: 47.11,
      longitude: 7.55,
      entity_picture: '/api/image/serve/x',
    }),
    [PEOPLE[1].entityId]: ent(PEOPLE[1].entityId, 'not_home', { friendly_name: 'Patty' }),
    'binary_sensor.jemand_zuhause': ent('binary_sensor.jemand_zuhause', 'on'),
    'input_boolean.besuch': ent('input_boolean.besuch', 'off'),
    'sensor.besuch_gaeste_geraete': ent('sensor.besuch_gaeste_geraete', '0'),
  });
  assert.equal(JSON.stringify(presence).includes('47.11'), false);
  assert.equal(presence.people[0].initials, 'CB');
  assert.equal(presence.people[0].label, 'Zuhause');
  assert.equal(presence.people[0].picture, '/api/image/serve/x');
  assert.equal(presence.people[1].label, 'Abwesend');
  assert.equal(presence.anyoneHome, true);
  assert.equal(presence.guestMode, false);
  assert.equal(presence.guestDevices, 0);
  const missing = buildPresence({});
  assert.equal(missing.people[0].label, null);
  assert.equal(missing.guestDevices, null);
});

test('forecast keeps the next hours and days and flags frost', () => {
  const at = (day, hours, minutes = 0) => new Date(2026, 11, day, hours, minutes, 0).toISOString();
  const hourly = selectHourly(
    [
      { datetime: at(13, 16), temperature: 1, condition: 'cloudy' },
      { datetime: at(13, 18, 20), temperature: 4, condition: 'rainy', precipitation_probability: 40 },
      { datetime: 'not-a-date', temperature: 9 },
      { datetime: at(13, 19), temperature: -1, condition: 'snowy' },
    ],
    NOW,
    6
  );
  assert.deepEqual(hourly.map((row) => row.hour), ['18:20', '19:00']);
  assert.equal(hourly[1].temperature, -1);
  const detailed = selectHourly(
    [
      {
        datetime: at(13, 19),
        temperature: 4,
        precipitation: 1.2,
        precipitation_probability: 55,
        wind_speed: 18,
        wind_bearing: 225,
      },
    ],
    NOW,
    1
  );
  assert.equal(detailed[0].precipitationText, '1.2 mm');
  assert.equal(detailed[0].probability, 55);
  assert.equal(detailed[0].windText, '18 km/h SW');
  assert.equal(precipLabel(detailed[0]), '1.2 mm');
  assert.equal(precipLabel({ precipitation: 0, probability: 40 }), '40 %');
  assert.equal(precipLabel({ precipitation: 0, probability: 0 }), null);
  assert.deepEqual(
    everyNth([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 2),
    [0, 2, 4, 6, 8, 10]
  );

  const daily = selectDaily(
    [
      { datetime: at(12, 12), temperature: 9, templow: 8 },
      { datetime: at(13, 12), temperature: 8, templow: 2, condition: 'cloudy' },
      { datetime: at(15, 12), temperature: 4, templow: -1, condition: 'snowy' },
    ],
    NOW,
    5
  );
  assert.equal(daily[0].label, 'Heute');
  assert.equal(daily[1].frost, true);
  assert.equal(frostRisk(hourly, daily), true);
  assert.equal(frostRisk([{ temperature: 3 }], [{ low: 1 }]), false);
  assert.deepEqual(
    forecastFromService({ response: { [WEATHER_ENTITY_ID]: { forecast: [{ temperature: 1 }] } } }, WEATHER_ENTITY_ID),
    [{ temperature: 1 }]
  );
});

test('aquarium outlets are only a switch, and the pump fault stays on the tile', () => {
  const aquarium = buildAquarium({
    [AQUARIUM_OUTLETS[0].switchId]: ent(AQUARIUM_OUTLETS[0].switchId, 'on'),
    [AQUARIUM_OUTLETS[0].faultId]: ent(AQUARIUM_OUTLETS[0].faultId, 'on'),
    [AQUARIUM_OUTLETS[1].switchId]: ent(AQUARIUM_OUTLETS[1].switchId, 'unavailable'),
    [AQUARIUM_PUMP_FAULT]: ent(AQUARIUM_PUMP_FAULT, 'off'),
  });
  assert.equal(aquarium.outlets[0].label, 'CO₂');
  assert.equal(aquarium.outlets[0].on, true);
  assert.equal(aquarium.outlets[1].label, 'Skimmer');
  assert.equal(aquarium.outlets[1].on, null);
  assert.equal(aquarium.pumpFault, false);
  assert.equal(Object.hasOwn(aquarium.outlets[0], 'powerText'), false);
  assert.equal(Object.hasOwn(aquarium.outlets[0], 'scheduleOn'), false);
  assert.equal(buildAquarium({}).outlets[0].on, null);
  assert.equal(buildAquarium({}).pumpFault, null);
});

test('air and the dishwasher survive disconnects', () => {
  const air = buildAir({
    [AIR_ENTITIES.pm25]: ent(AIR_ENTITIES.pm25, '2', { unit_of_measurement: 'μg/m³' }),
    [AIR_ENTITIES.eco2]: ent(AIR_ENTITIES.eco2, '1076', { unit_of_measurement: 'ppm' }),
    [AIR_ENTITIES.filter]: ent(AIR_ENTITIES.filter, '35', { unit_of_measurement: '%' }),
    [AIR_ENTITIES.dishwasher]: ent(AIR_ENTITIES.dishwasher, 'Disconnected'),
  });
  assert.equal(air.pm25.text, '2 μg/m³');
  assert.equal(air.pm25.tone, 'good');
  assert.equal(air.eco2.tone, 'warn');
  assert.equal(air.readings.length, 9);
  assert.equal(air.readings.find((reading) => reading.id === 'pm1').text, null);
  assert.equal(air.dishwasher.label, 'Getrennt');
  assert.equal(dishwasherView(null).label, null);
  assert.equal(buildAir({ [AIR_ENTITIES.dishwasher]: ent(AIR_ENTITIES.dishwasher, 'unavailable') }).dishwasher.label, null);
});

test('network counts and UniFi phrases do not crash when missing', () => {
  const network = buildNetwork({
    'sensor.cb_home_clients': ent('sensor.cb_home_clients', '6'),
    'sensor.cb_guest_clients': ent('sensor.cb_guest_clients', 'unavailable'),
    [UNIFI_DEVICES[0].entityId]: ent(UNIFI_DEVICES[0].entityId, 'upgrading'),
    'counter.unifi_neue_gerate_im_gastnetz': ent('counter.unifi_neue_gerate_im_gastnetz', '2'),
  });
  assert.equal(network.clients[0].count, 6);
  assert.equal(network.clients[1].count, null);
  assert.equal(network.devices[0].phrase, 'Update');
  assert.equal(network.devices[0].ok, false);
  assert.equal(network.devices[1].phrase, null);
  assert.equal(network.newGuests, 2);
});

test('waste prefers the calendar and falls back to the helper sensors', () => {
  assert.equal(classifyWaste('Grüngut').icon, 'leaf');
  assert.equal(classifyWaste('Christbaum').icon, 'tree');
  assert.equal(classifyWaste('Sondermüll').icon, 'calendar');

  const events = [
    { start: '2026-12-13', end: '2026-12-14', summary: 'Kehricht' },
    { start: '2026-12-14', end: '2026-12-15', summary: 'Papier' },
    { start: '2026-12-14', end: '2026-12-15', summary: 'Karton' },
    { start: '2026-12-20', end: '2026-12-21', summary: 'Metall' },
    { start: '2026-12-12', end: '2026-12-13', summary: 'Sperrgut' },
    { start: '2026-12-28', end: '2026-12-29', summary: 'Christbaum' },
  ];
  const calendar = buildWasteView({ status: 'ready', events, hints: { tomorrow: 'Glas' }, now: NOW });
  assert.equal(calendar.mode, 'calendar');
  assert.equal(calendar.pickups[0].badge, 'Heute');
  assert.match(calendar.pickups[0].dateLabel, /13\.12\./);
  assert.equal(calendar.pickups[1].badge, 'Morgen');
  assert.deepEqual(calendar.pickups[1].types.map((type) => type.label), ['Papier', 'Karton']);
  assert.equal(calendar.pickups.some((pickup) => pickup.types.some((type) => type.label === 'Metall')), true);
  assert.equal(calendar.pickups.some((pickup) => pickup.types.some((type) => type.label === 'Christbaum')), false);
  assert.equal(calendar.pickups.some((pickup) => pickup.types.some((type) => type.label === 'Glas')), false);

  const sensors = buildWasteView({
    status: 'missing',
    events: [],
    hints: { nextDate: '2026-12-17', nextTypes: 'Grüngut', tomorrow: 'keine' },
    now: NOW,
  });
  assert.equal(sensors.mode, 'sensors');
  assert.equal(sensors.pickups.length, 1);
  assert.equal(sensors.pickups[0].types[0].label, 'Grüngut');

  const tomorrow = buildWasteView({
    status: 'error',
    events: null,
    hints: { nextDate: '2026-12-17', nextTypes: 'Grüngut', tomorrow: 'Papier, Karton' },
    now: NOW,
  });
  assert.equal(tomorrow.pickups[0].badge, 'Morgen');
  assert.equal(tomorrow.pickups[0].types.map((type) => type.label).join(','), 'Papier,Karton');

  const absent = buildWasteView({ status: 'missing', events: [], hints: {}, now: NOW });
  assert.equal(absent.mode, 'missing');
  assert.equal(buildWasteView({ status: 'loading', events: [], hints: {}, now: NOW }).mode, 'idle');

  const range = calendarRange(NOW, 7);
  assert.equal(parseHaDate(range.start).getDate(), 13);
  assert.equal(parseHaDate(range.end).getDate(), 20);
  assert.deepEqual(eventsFromService({ response: { [WASTE_CALENDAR_ENTITY_ID]: { events: [{ summary: 'Kehricht' }] } } }, WASTE_CALENDAR_ENTITY_ID), [
    { summary: 'Kehricht' },
  ]);
});

test('shopping items can be added and completed without keeping blanks', () => {
  const open = openTodoItems([
    { uid: '1', summary: 'Milch', status: 'needs_action' },
    { uid: '2', summary: 'Brot', status: 'completed' },
    { summary: '–' },
    null,
  ]);
  assert.deepEqual(open.map((item) => item.summary), ['Milch']);
  const added = applyDemoTodo(demoTodos(), 'add_item', { item: 'Käse' });
  assert.equal(added.at(-1).summary, 'Käse');
  assert.equal(applyDemoTodo(added, 'add_item', { item: '  ' }).length, added.length);
  const done = applyDemoTodo(added, 'update_item', { item: 'demo-milch', status: 'completed' });
  assert.equal(openTodoItems(done).some((item) => item.uid === 'demo-milch'), false);
  assert.equal(normalizeTodoItems('nope').length, 0);
});

test('market and news parse the helper text and skip dashes', () => {
  assert.equal(marketTone('Kaufen'), 'buy');
  assert.equal(marketTone('Abwarten'), 'wait');
  assert.deepEqual(parseSignals('1/6'), { raw: '1/6', filled: 1, total: 6 });
  assert.equal(parseSignals('nope').filled, null);

  const market = buildMarket({
    [MARKET_ENTITIES.btc]: ent(MARKET_ENTITIES.btc, "78'450"),
    [MARKET_ENTITIES.view]: ent(MARKET_ENTITIES.view, 'Kaufen'),
    [MARKET_ENTITIES.signals]: ent(MARKET_ENTITIES.signals, '1 / 6'),
    [MARKET_ENTITIES.spacex]: ent(MARKET_ENTITIES.spacex, '–'),
    [MARKET_ENTITIES.anthropic]: ent(MARKET_ENTITIES.anthropic, 'unavailable'),
    [MARKET_ENTITIES.updated]: ent(MARKET_ENTITIES.updated, 'Abend'),
    [MARKET_ENTITIES.cryptoScan]: ent(
      MARKET_ENTITIES.cryptoScan,
      'BTC-Regime bullisch · ETH NEAR GATE (-4.3%, RS +12.4%) · BTC/SOL/XRP Stay out'
    ),
  });
  assert.equal(market.btc, "78'450");
  assert.equal(market.tone, 'buy');
  assert.equal(market.signals.filled, 1);
  assert.equal(market.spacex, null);
  assert.equal(market.anthropic, null);
  assert.equal(market.cryptoScan.tone, 'near');
  assert.equal(market.cryptoScan.parts.some((part) => part.text === 'NEAR GATE' && part.tone === 'near'), true);
  assert.equal(buildMarket({}).btc, null);
  assert.equal(buildMarket({}).cryptoScan, null);
  assert.equal(parseCryptoScan(null), null);
  assert.equal(cryptoScanTone('BTC/SOL/XRP Stay out'), 'neutral');
  assert.equal(cryptoScanTone('ETH GATE OPEN'), 'buy');
  assert.equal(cryptoScanTone('SOL STRONG BUY'), 'buy');
  assert.equal(
    buildMarket({ [MARKET_ENTITIES.cryptoScan]: ent(MARKET_ENTITIES.cryptoScan, 'unavailable') }).cryptoScan,
    null
  );
  assert.equal(buildMarket({ [MARKET_ENTITIES.cryptoScan]: ent(MARKET_ENTITIES.cryptoScan, '–') }).cryptoScan, null);

  const split = parseNewsItem('FT · 13.12. 17:50 · Serbia steps up security · factory blasts');
  assert.equal(split.source, 'FT');
  assert.equal(split.time, '13.12. 17:50');
  assert.equal(split.title, 'Serbia steps up security · factory blasts');
  assert.equal(parseNewsItem('–'), null);
  assert.equal(parseNewsItem('unavailable'), null);
  assert.equal(parseNewsItem('Nur ein Titel').title, 'Nur ein Titel');

  const news = buildNews({
    [NEWS_ENTITIES[0]]: ent(NEWS_ENTITIES[0], 'Bloomberg · 13.12. 19:30 · Newest'),
    [NEWS_ENTITIES[1]]: ent(NEWS_ENTITIES[1], '–'),
    [NEWS_ENTITIES[2]]: ent(NEWS_ENTITIES[2], 'FT · 13.12. 17:00 · Older'),
  });
  assert.deepEqual(news.map((item) => item.title), ['Newest', 'Older']);
  const shown = visibleNews(news.concat(news, news), new Date(10_000), 4, 10_000);
  assert.equal(shown.length, 4);
  assert.equal(visibleNews(news, new Date(), 4, 10_000).length, 2);
});

test('the dashboard model prefers the forecast entity and builds the household slice', () => {
  const model = buildDashboardModel({
    'weather.home': ent('weather.home', 'sunny', { temperature: 1 }),
    [WEATHER_ENTITY_ID]: ent(WEATHER_ENTITY_ID, 'cloudy', { temperature: 8 }),
    [DOOR_ENTITY_ID]: ent(DOOR_ENTITY_ID, 'off'),
  });
  assert.equal(model.weather.entity_id, WEATHER_ENTITY_ID);
  assert.equal(model.household.attention.ready, true);
  assert.equal(model.household.attention.ok, true);

  const demo = buildDashboardModel(demoEntities());
  assert.equal(demo.household.attention.chips.some((chip) => chip.id === 'batteries'), true);
  assert.equal(demo.household.market.view, 'Abwarten');
  assert.equal(demo.household.market.cryptoScan.tone, 'near');
  assert.equal(demo.household.vehicles.length, 2);
  assert.equal(demo.household.vehicles[0].place, 'Zuhause');
  assert.equal(demo.household.vehicles[0].odometerText, "18'050 km");
  assert.equal(demo.household.news.length, 8);
  assert.equal(demo.household.air.readings.find((reading) => reading.id === 'tvoc').text.includes('488'), true);
  const entities = demoEntities();
  applyDemoService(entities, 'input_boolean', 'turn_on', { entity_id: 'input_boolean.besuch' });
  applyDemoService(entities, 'switch', 'turn_off', { entity_id: AQUARIUM_OUTLETS[0].switchId });
  assert.equal(entities['input_boolean.besuch'].state, 'on');
  assert.equal(entities[AQUARIUM_OUTLETS[0].switchId].state, 'off');
});

test('fahrtenbuch formats cars, last trips, and the leasing plan', () => {
  assert.equal(vehiclePlace('home'), 'Zuhause');
  assert.equal(vehiclePlace('Arbeit'), 'Arbeit');
  assert.equal(vehiclePlace('not_home'), 'Abwesend');
  assert.equal(formatTripTime('2026-12-26T19:43:27+00:00'), '26.12. 20:43');
  assert.equal(doorView('secured').ok, true);
  assert.equal(doorView('unlocked').label, 'Unverschlossen');
  assert.equal(haDashboardUrl('https://ha.example/', '/fahrten-buch/fahrten'), 'https://ha.example/fahrten-buch/fahrten');
  assert.equal(haDashboardUrl('', '/fahrten-buch/mini'), null);
  assert.equal(haDashboardUrl('https://ha.example', 'fahrten-buch/mini'), null);

  const now = new Date('2026-12-27T12:00:00+01:00');
  const x6 = leaseStatus(VEHICLES[0].lease, 18050, now);
  assert.equal(x6.tone, 'ok');
  assert.match(x6.label, /unter Plan/);
  const over = leaseStatus(VEHICLES[0].lease, 40000, now);
  assert.equal(over.tone, 'warn');
  assert.match(over.label, /über Plan/);

  const cars = buildVehicles({
    [VEHICLES[0].tracker]: ent(VEHICLES[0].tracker, 'home'),
    [VEHICLES[0].tripActive]: ent(VEHICLES[0].tripActive, 'on'),
    [VEHICLES[0].odometer]: ent(VEHICLES[0].odometer, '18050'),
    [VEHICLES[0].monthKm]: ent(VEHICLES[0].monthKm, '661.0'),
    [VEHICLES[0].lastTrip]: ent(VEHICLES[0].lastTrip, '2026-12-26T19:43:27+00:00'),
    [VEHICLES[0].fuel]: ent(VEHICLES[0].fuel, '22'),
    [VEHICLES[0].range]: ent(VEHICLES[0].range, '173'),
    [VEHICLES[0].doors]: ent(VEHICLES[0].doors, 'secured'),
    [VEHICLES[1].tracker]: ent(VEHICLES[1].tracker, 'Arbeit'),
    [VEHICLES[1].battery]: ent(VEHICLES[1].battery, '83'),
    [VEHICLES[1].range]: ent(VEHICLES[1].range, '256'),
    [VEHICLES[1].charging]: ent(VEHICLES[1].charging, 'chargingactive'),
    [VEHICLES[1].doors]: ent(VEHICLES[1].doors, 'locked'),
    [VEHICLES[1].odometer]: ent(VEHICLES[1].odometer, 'unavailable'),
  });
  assert.equal(cars[0].driving, true);
  assert.equal(cars[0].monthText, '661 km');
  assert.equal(cars[0].fuelText, '22 %');
  assert.equal(cars[0].rangeText, '173 km');
  assert.equal(cars[1].place, 'Arbeit');
  assert.equal(cars[1].charging.active, true);
  assert.equal(cars[1].charging.label, 'Lädt');
  assert.equal(cars[1].odometerText, null);
  assert.equal(cars[1].batteryText, '83 %');
});
