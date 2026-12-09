import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ALARM_ENTITY_ID, CLIMATE_PLACES, VACUUM_ENTITY_ID, VACUUM_ROOMS, VACUUM_SENSORS, VACUUM_SHORTCUTS } from '../src/constants.js';
import {
  alarmActions,
  alarmCommandSettled,
  alarmFeatureSet,
  alarmFeedback,
  alarmNoticeDecision,
  alarmStateView,
  codeRequired,
  confirmAlarmCommand,
  createCodeBuffer,
  maskCode,
} from '../src/lib/alarm.js';
import { retryDelayMs } from '../src/lib/backoff.js';
import { formatHumidity, formatTemperature, readClimate } from '../src/lib/climate.js';
import { resolveMediaUrl } from '../src/lib/coverArt.js';
import { applyDemoService, demoAlarmState, demoEntities, demoRejects, demoRequested, finishDemoArm } from '../src/lib/demo.js';
import { describeHaError } from '../src/lib/haError.js';
import { idleDelayMs, isNightHour } from '../src/lib/idle.js';
import { buildLightBoard, shownLightIds } from '../src/lib/lights.js';
import { alarmSignature, buildDashboardModel } from '../src/lib/model.js';
import { friendlyName, slugify, speakerLabel } from '../src/lib/names.js';
import { normalizeRegistries } from '../src/lib/registries.js';
import { groupScenesByArea, pinnedScenes } from '../src/lib/scenes.js';
import { selectSonosPlayers } from '../src/lib/sonos.js';
import {
  buildVacuum,
  currentRoomLabel,
  errorDetail,
  orderedSegmentIds,
  parseVacuumRooms,
  segmentCleanRequest,
  shortcutLabel,
  vacuumActions,
  vacuumCommandRequest,
  vacuumStatus,
} from '../src/lib/vacuum.js';
import { weatherIconKind, weatherLabel } from '../src/lib/weather.js';

function light(entityId, name, extra = {}) {
  return {
    entity_id: entityId,
    state: extra.state || 'on',
    attributes: {
      friendly_name: name,
      brightness: extra.brightness ?? 200,
      supported_color_modes: extra.modes || ['xy'],
      ...(extra.attributes || {}),
    },
  };
}

function player(entityId, name, members, extraAttributes = {}) {
  return {
    entity_id: entityId,
    state: 'idle',
    attributes: {
      friendly_name: name,
      group_members: members,
      ...extraAttributes,
    },
  };
}

test('retry delay backs off and caps at 30s', () => {
  assert.equal(retryDelayMs(1), 1000);
  assert.equal(retryDelayMs(2), 2000);
  assert.equal(retryDelayMs(3), 4000);
  assert.equal(retryDelayMs(4), 8000);
  assert.equal(retryDelayMs(5), 16000);
  assert.equal(retryDelayMs(6), 30000);
  assert.equal(retryDelayMs(9), 30000);
});

test('connection errors stay user-facing and never echo a token', () => {
  assert.match(describeHaError(2), /Token abgelehnt/);
  assert.match(describeHaError(1), /CORS/);
  const leaked = describeHaError({
    message: 'failed eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature',
  });
  assert.equal(leaked.includes('eyJ'), false);
  assert.match(leaked, /\*\*\*/);
});

test('night window and idle delay', () => {
  assert.equal(isNightHour(new Date(2026, 5, 1, 23, 0)), true);
  assert.equal(isNightHour(new Date(2026, 5, 1, 5, 30)), true);
  assert.equal(isNightHour(new Date(2026, 5, 1, 6, 0)), false);
  assert.equal(isNightHour(new Date(2026, 5, 1, 15, 0)), false);
  assert.equal(idleDelayMs(new Date(2026, 5, 1, 23, 0)), 45_000);
  assert.equal(idleDelayMs(new Date(2026, 5, 1, 15, 0)), 180_000);
});

test('clear-night is not drawn as the sun', () => {
  assert.equal(weatherIconKind('clear-night'), 'clear-night');
  assert.equal(weatherIconKind('sunny'), 'sun');
  assert.equal(weatherIconKind('partlycloudy'), 'cloud');
  assert.equal(weatherIconKind('rainy'), 'rain');
  assert.equal(weatherIconKind('snowy'), 'snow');
  assert.equal(weatherLabel('clear-night'), 'Klare Nacht');
});

test('cover art keeps absolute URLs and does not embed the long-lived token', () => {
  const external = resolveMediaUrl('https://ha.example/', 'https://cdn.example/art.jpg');
  assert.equal(external.src, 'https://cdn.example/art.jpg');
  assert.equal(external.mode, 'direct');

  const relative = resolveMediaUrl(
    'https://ha.example/',
    '/api/media_player_proxy/media_player.wohnzimmer?token=signed'
  );
  assert.equal(
    relative.src,
    'https://ha.example/api/media_player_proxy/media_player.wohnzimmer?token=signed'
  );
  assert.equal(relative.mode, 'ha');
  assert.equal(relative.hasMediaToken, true);
  assert.equal(relative.src.includes('eyJ'), false);

  const sameHost = resolveMediaUrl(
    'https://ha.example',
    'https://ha.example/api/media_player_proxy/media_player.wohnzimmer'
  );
  assert.equal(sameHost.mode, 'ha');
  assert.equal(sameHost.src.startsWith('https://ha.example/api/'), true);
});

test('friendly names survive missing attributes', () => {
  assert.equal(friendlyName({ entity_id: 'light.kuche' }), 'light.kuche');
  assert.equal(friendlyName({ entity_id: 'light.kuche', attributes: {} }), 'light.kuche');
  assert.equal(
    speakerLabel({
      entity_id: 'media_player.wohnzimmer',
      attributes: { friendly_name: 'Sonos Wohnzimmer' },
    }),
    'Wohnzimmer'
  );
  assert.equal(
    speakerLabel({ entity_id: 'media_player.wohnzimmer', attributes: {} }),
    'media_player.wohnzimmer'
  );
  assert.equal(slugify('Küche'), 'kuche');
});

test('turn-off targets are the shown light ids, never all', () => {
  const ids = shownLightIds([
    { entity: { entity_id: 'light.wohnzimmer' } },
    { entity: { entity_id: 'light.kuche' } },
    { entity_id: 'all' },
    { entity_id: 'switch.other' },
  ]);
  assert.deepEqual(ids, ['light.wohnzimmer', 'light.kuche']);
});

test('registry payloads accept the compact list_for_display shape', () => {
  const registry = normalizeRegistries({
    areas: [{ area_id: 'wohnzimmer', name: 'Wohnzimmer' }],
    entities: [{ ei: 'light.wohnzimmer', pl: 'hue', ai: 'wohnzimmer', di: 'dev1', hn: true }],
    devices: [
      {
        id: 'dev1',
        name: 'Wohnzimmer',
        model: 'Room',
        manufacturer: 'Signify Netherlands B.V.',
        identifiers: [['hue', 'room-1']],
      },
    ],
  });
  assert.equal(registry.entities['light.wohnzimmer'].platform, 'hue');
  assert.equal(registry.entities['light.wohnzimmer'].hidden, true);
  assert.equal(registry.areas.wohnzimmer.name, 'Wohnzimmer');
  assert.equal(registry.devices.dev1.model, 'Room');
});

test('Hue room groups are not shown next to their bulbs', () => {
  const registry = normalizeRegistries({
    areas: [
      { area_id: 'wohnzimmer', name: 'Wohnzimmer' },
      { area_id: 'kuche', name: 'Küche' },
    ],
    entities: [
      { entity_id: 'light.wohnzimmer', platform: 'hue', area_id: 'wohnzimmer', device_id: 'room1' },
      { entity_id: 'light.wohnzimmer_decke', platform: 'hue', area_id: 'wohnzimmer', device_id: 'bulb1' },
      { entity_id: 'light.kuche', platform: 'hue', area_id: 'kuche', device_id: 'room2' },
      { entity_id: 'light.kuche_spot', platform: 'hue', area_id: 'kuche', device_id: 'bulb2' },
    ],
    devices: [
      { id: 'room1', model: 'Room', manufacturer: 'Signify Netherlands B.V.', area_id: 'wohnzimmer' },
      { id: 'bulb1', model: 'LCA001', manufacturer: 'Signify Netherlands B.V.', area_id: 'wohnzimmer' },
      { id: 'room2', model: 'Hue color lamp', manufacturer: 'Signify Netherlands B.V.', area_id: 'kuche' },
      { id: 'bulb2', model: 'LCT015', manufacturer: 'Signify Netherlands B.V.', area_id: 'kuche' },
    ],
  });

  const board = buildLightBoard(
    [
      light('light.wohnzimmer', 'Wohnzimmer'),
      light('light.wohnzimmer_decke', 'Wohnzimmer Decke'),
      light('light.kuche', 'Küche'),
      light('light.kuche_spot', 'Küche Spot'),
      light('light.browser_mod_overlay', 'Browser', { state: 'on' }),
    ].map((entity) =>
      entity.entity_id === 'light.browser_mod_overlay'
        ? { ...entity, entity_id: 'light.browser_mod_overlay' }
        : entity
    ),
    registry
  );

  const allIds = board.lightsByChip.ALL.map((item) => item.entity.entity_id);
  assert.equal(allIds.includes('light.wohnzimmer'), true);
  assert.equal(allIds.includes('light.wohnzimmer_decke'), false);
  assert.equal(allIds.includes('light.kuche'), true);
  assert.equal(allIds.includes('light.kuche_spot'), false);
  assert.equal(allIds.includes('light.browser_mod_overlay'), false);

  const wohnzimmer = board.lightsByChip.wohnzimmer.map((item) => item.entity.entity_id);
  assert.deepEqual(wohnzimmer, ['light.wohnzimmer_decke']);
  const kuche = board.lightsByChip.kuche.map((item) => item.entity.entity_id);
  assert.deepEqual(kuche, ['light.kuche_spot']);
  assert.deepEqual(
    board.chips.map((chip) => chip.name),
    ['Küche', 'Wohnzimmer']
  );
});

test('without areas, room chips fall back to the first word of the name', () => {
  const board = buildLightBoard(
    [
      light('light.wohnzimmer_decke', 'Wohnzimmer Decke'),
      light('light.wohnzimmer_lampe', 'Wohnzimmer Lampe'),
      light('light.flur', 'Flur'),
    ],
    { areas: {}, entities: {}, devices: {} }
  );
  assert.deepEqual(
    board.chips.map((chip) => chip.name),
    ['Wohnzimmer']
  );
  assert.equal(board.lightsByChip.ALL.length, 3);
  assert.equal(board.lightsByChip['prefix:Wohnzimmer'].length, 2);
});

test('Sonos discovery ignores empty groups and Music Assistant duplicates', () => {
  const registry = normalizeRegistries({
    areas: [{ area_id: 'wohnzimmer', name: 'Wohnzimmer' }],
    entities: [
      { entity_id: 'media_player.wohnzimmer', platform: 'sonos', device_id: 'sonos1', area_id: 'wohnzimmer' },
      { entity_id: 'media_player.wohnzimmer_2', platform: 'music_assistant', device_id: 'ma1', area_id: 'wohnzimmer' },
      { entity_id: 'media_player.homepod', platform: 'music_assistant', device_id: 'hp' },
      { entity_id: 'media_player.frame', platform: 'samsungtv', device_id: 'frame' },
      { entity_id: 'media_player.kuche', platform: 'sonos', device_id: 'sonos2' },
      { entity_id: 'media_player.heos', platform: 'heos', device_id: 'heos1' },
    ],
    devices: [
      { id: 'sonos1', name: 'Wohnzimmer', model: 'Beam', manufacturer: 'Sonos', identifiers: [['sonos', 'RINCON']] },
      {
        id: 'ma1',
        name: 'Wohnzimmer',
        manufacturer: 'Music Assistant',
        identifiers: [['music_assistant', 'abc']],
        via_device_id: 'sonos1',
      },
      { id: 'hp', name: 'HomePod', manufacturer: 'Music Assistant', identifiers: [['music_assistant', 'hp']] },
      { id: 'frame', name: 'Frame', manufacturer: 'Samsung', identifiers: [['samsungtv', '1']] },
      { id: 'sonos2', name: 'Küche', model: 'One', manufacturer: 'Sonos', identifiers: [['sonos', 'RINCON2']] },
      { id: 'heos1', name: 'HEOS', manufacturer: 'Denon', identifiers: [['heos', '1']] },
    ],
  });

  const players = [
    player('media_player.wohnzimmer', 'Wohnzimmer', ['media_player.wohnzimmer']),
    player('media_player.wohnzimmer_2', 'Wohnzimmer', ['media_player.wohnzimmer_2']),
    player('media_player.homepod', 'HomePod', []),
    player('media_player.frame', 'Samsung Frame', []),
    player('media_player.sagemcom', 'TV Box', []),
    player('media_player.sonos_beam', 'Sonos Beam', []),
    player('media_player.kuche', 'Küche', ['media_player.kuche']),
    player('media_player.heos', 'Wohnzimmer HEOS', ['media_player.heos']),
  ];

  const ids = selectSonosPlayers(players, registry).map((entity) => entity.entity_id);
  assert.deepEqual(ids, ['media_player.kuche', 'media_player.wohnzimmer']);
});

test('a Music Assistant player is kept when it is not a duplicate', () => {
  const players = [
    player('media_player.only_ma', 'Gästezimmer', ['media_player.only_ma'], {
      mass_player_type: 'player',
    }),
  ];
  const ids = selectSonosPlayers(players, { entities: {}, devices: {} }).map((entity) => entity.entity_id);
  assert.deepEqual(ids, ['media_player.only_ma']);
});

test('scenes are all kept, grouped, and pins keep their order', () => {
  const registry = normalizeRegistries({
    areas: [
      { area_id: 'wohnzimmer', name: 'Wohnzimmer' },
      { area_id: 'kuche', name: 'Küche' },
    ],
    entities: [
      { entity_id: 'scene.lesen', area_id: 'wohnzimmer', platform: 'hue' },
      { entity_id: 'scene.kochen', area_id: 'kuche', platform: 'hue' },
      { entity_id: 'scene.film', area_id: 'wohnzimmer', platform: 'hue' },
    ],
  });
  const entities = {};
  for (let i = 0; i < 8; i += 1) {
    entities[`scene.extra_${i}`] = {
      entity_id: `scene.extra_${i}`,
      state: 'unknown',
      attributes: { friendly_name: `Extra ${i}` },
    };
  }
  entities['scene.lesen'] = {
    entity_id: 'scene.lesen',
    state: 'unknown',
    attributes: { friendly_name: 'Lesen' },
  };
  entities['scene.kochen'] = {
    entity_id: 'scene.kochen',
    state: 'unknown',
    attributes: { friendly_name: 'Kochen' },
  };
  entities['scene.weg'] = {
    entity_id: 'scene.weg',
    state: 'unavailable',
    attributes: { friendly_name: 'Weg' },
  };

  const model = buildDashboardModel(entities, registry);
  assert.equal(model.scenes.length, 10);
  assert.equal(
    model.scenes.some((scene) => scene.entity.entity_id === 'scene.weg'),
    false
  );

  const groups = groupScenesByArea(model.scenes);
  assert.equal(groups.at(-1)[0], 'Ohne Bereich');
  assert.equal(groups[0][0], 'Küche');

  const pinned = pinnedScenes(model.scenes, ['scene.extra_3', 'scene.missing', 'scene.kochen']);
  assert.deepEqual(
    pinned.map((scene) => scene.entity.entity_id),
    ['scene.extra_3', 'scene.kochen']
  );
});

test('supported_features 27 is home, away, trigger, and custom bypass', () => {
  const features = alarmFeatureSet(27);
  assert.equal(features.armHome, true);
  assert.equal(features.armAway, true);
  assert.equal(features.armNight, false);
  assert.equal(features.trigger, true);
  assert.equal(features.armCustomBypass, true);
  assert.equal(features.armVacation, false);
  assert.deepEqual(
    alarmActions(27).map((action) => action.id),
    ['away', 'home', 'disarm']
  );
  assert.deepEqual(
    alarmActions(27 | 4).map((action) => action.id),
    ['away', 'home', 'night', 'disarm']
  );
});

test('alarm states use the German wall-display labels', () => {
  assert.equal(alarmStateView('disarmed').title, 'Unscharf');
  assert.equal(alarmStateView('arming').detail, 'Ausgangslauf');
  assert.equal(alarmStateView({ state: 'arming', attributes: { delay: 42.2 } }).detail, 'Ausgangslauf · 43 s');
  assert.equal(alarmStateView('armed_away').title, 'Abwesend');
  assert.equal(alarmStateView('armed_home').title, 'Zuhause');
  assert.equal(alarmStateView('armed_night').title, 'Nacht');
  assert.equal(alarmStateView('pending').detail, 'Eingangsverzögerung');
  assert.equal(alarmStateView('triggered').title, 'Alarm');
  assert.equal(alarmStateView('unavailable').title, 'Nicht verfügbar');
  assert.equal(alarmStateView('unknown').title, 'Unbekannt');
  assert.equal(alarmStateView(null).title, 'Kein Alarm');
});

test('a code is required to arm when Alarmo says so, and to disarm when a format is set', () => {
  const attributes = { code_format: 'number', code_arm_required: true };
  assert.equal(codeRequired('away', attributes), true);
  assert.equal(codeRequired('home', attributes), true);
  assert.equal(codeRequired('disarm', attributes), true);
  assert.equal(codeRequired('away', { code_format: 'number', code_arm_required: false }), false);
  assert.equal(codeRequired('disarm', { code_format: 'number', code_arm_required: false }), true);
  assert.equal(codeRequired('disarm', {}), false);
});

test('the keypad mask and buffer never keep the digits after take', () => {
  const buffer = createCodeBuffer(4);
  buffer.push('7');
  buffer.push('x');
  buffer.push('7');
  assert.equal(buffer.length(), 2);
  assert.equal(maskCode(buffer.length()), '••');
  assert.equal(maskCode(0), '');
  const taken = buffer.take();
  assert.equal(taken.length, 2);
  assert.equal(buffer.length(), 0);
  assert.equal(buffer.take(), '');
  for (const digit of ['1', '1', '1', '1', '1']) buffer.push(digit);
  assert.equal(buffer.length(), 4);
  buffer.clear();
  assert.equal(buffer.length(), 0);
});

test('a disarm that does not change the state is not treated as success', async () => {
  let state = 'armed_away';
  let payload;
  const result = await confirmAlarmCommand({
    invoke: async (_domain, service, data) => {
      assert.equal(service, 'alarm_disarm');
      payload = data;
    },
    readState: () => ({ state }),
    entityId: ALARM_ENTITY_ID,
    actionId: 'disarm',
    code: 'sample-value',
    timeoutMs: 30,
    intervalMs: 10,
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'unchanged');
  assert.equal(result.state, 'armed_away');
  assert.equal(payload.code, '');
  assert.equal(alarmFeedback(result), 'Code nicht akzeptiert. Der Alarm hat sich nicht geändert.');
  assert.equal(JSON.stringify(result).includes('sample-value'), false);
});

test('arming becomes armed_away from the live state, not arm_mode or next_state', () => {
  const shared = {
    arm_mode: 'armed_away',
    next_state: 'armed_away',
    supported_features: 27,
    code_format: 'number',
    code_arm_required: true,
  };
  const arming = {
    entity_id: ALARM_ENTITY_ID,
    state: 'arming',
    last_changed: '2026-12-09T09:27:00.000Z',
    attributes: { ...shared, delay: 20 },
  };
  const armed = {
    entity_id: ALARM_ENTITY_ID,
    state: 'armed_away',
    last_changed: '2026-12-09T09:27:38.000Z',
    attributes: { ...shared, delay: null },
  };

  const during = alarmStateView(arming);
  assert.equal(during.state, 'arming');
  assert.equal(during.title, 'Scharfschaltung');
  assert.equal(during.detail, 'Ausgangslauf · 20 s');
  assert.notEqual(during.title, 'Abwesend');

  const after = alarmStateView(armed);
  assert.equal(after.state, 'armed_away');
  assert.equal(after.title, 'Abwesend');
  assert.equal(after.detail, 'Scharf');
  assert.equal(alarmSignature(arming) === alarmSignature(armed), false);

  const reloaded = buildDashboardModel({ [ALARM_ENTITY_ID]: armed });
  assert.equal(reloaded.alarm.state, 'armed_away');
  assert.equal(alarmStateView(reloaded.alarm).title, 'Abwesend');
  assert.equal(alarmStateView(reloaded.alarm).detail, 'Scharf');
  assert.notEqual(reloaded.alarm, armed);

  assert.equal(
    alarmNoticeDecision({
      kind: 'progress',
      noticeState: 'arming',
      entityState: 'arming',
      ageMs: 1000,
      timeoutMs: 60_000,
    }),
    'keep'
  );
  assert.equal(
    alarmNoticeDecision({
      kind: 'progress',
      noticeState: 'arming',
      entityState: 'armed_away',
      ageMs: 5000,
      timeoutMs: 60_000,
    }),
    'clear'
  );
  assert.equal(
    alarmNoticeDecision({
      kind: 'progress',
      noticeState: 'arming',
      entityState: 'arming',
      ageMs: 60_000,
      timeoutMs: 60_000,
    }),
    'clear'
  );

  const disarmed = alarmStateView({
    state: 'disarmed',
    attributes: { arm_mode: null, next_state: 'disarmed', delay: null },
  });
  assert.equal(disarmed.title, 'Unscharf');
  assert.equal(
    alarmNoticeDecision({
      kind: 'progress',
      noticeState: 'armed_away',
      entityState: 'disarmed',
      ageMs: 0,
      timeoutMs: 60_000,
    }),
    'clear'
  );
  assert.equal(
    alarmNoticeDecision({
      kind: 'error',
      noticeState: 'armed_away',
      entityState: 'armed_away',
      ageMs: 120_000,
      timeoutMs: 60_000,
    }),
    'keep'
  );
  assert.equal(
    alarmNoticeDecision({
      kind: 'error',
      noticeState: 'armed_away',
      entityState: 'disarmed',
      ageMs: 0,
      timeoutMs: 60_000,
    }),
    'clear'
  );

  const entities = {
    [ALARM_ENTITY_ID]: {
      entity_id: ALARM_ENTITY_ID,
      state: 'disarmed',
      attributes: { ...shared },
    },
  };
  applyDemoService(entities, 'alarm_control_panel', 'alarm_arm_away');
  assert.equal(entities[ALARM_ENTITY_ID].state, 'arming');
  assert.equal(finishDemoArm(entities), true);
  assert.equal(entities[ALARM_ENTITY_ID].state, 'armed_away');
  assert.equal(entities[ALARM_ENTITY_ID].attributes.delay, null);
  assert.equal(alarmStateView(entities[ALARM_ENTITY_ID]).title, 'Abwesend');
});

test('arming is confirmed only after the state leaves disarmed', async () => {
  let state = 'disarmed';
  const resultPromise = confirmAlarmCommand({
    invoke: async (_domain, service) => {
      assert.equal(service, 'alarm_arm_away');
      state = 'arming';
    },
    readState: () => ({ state }),
    entityId: ALARM_ENTITY_ID,
    actionId: 'away',
    code: 'sample-value',
    timeoutMs: 200,
    intervalMs: 10,
  });
  const result = await resultPromise;
  assert.equal(result.ok, true);
  assert.equal(result.state, 'arming');
  assert.equal(alarmFeedback(result), 'Scharfschaltung läuft');
});

test('a rejected call does not surface the error text', async () => {
  const result = await confirmAlarmCommand({
    invoke: async () => {
      throw Object.assign(new Error('Invalid code sample-value'), { code: 'unknown_error' });
    },
    readState: () => ({ state: 'armed_home' }),
    entityId: ALARM_ENTITY_ID,
    actionId: 'disarm',
    code: 'sample-value',
    timeoutMs: 20,
    intervalMs: 5,
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'rejected');
  assert.equal(alarmFeedback(result), 'Code abgelehnt');
  assert.equal(JSON.stringify(result).includes('sample-value'), false);
});

test('an already-running exit delay is not a successful new arm', () => {
  assert.equal(alarmCommandSettled('away', 'arming', 'arming'), false);
  assert.equal(alarmCommandSettled('away', 'disarmed', 'arming'), true);
  assert.equal(alarmCommandSettled('home', 'disarmed', 'armed_home'), true);
  assert.equal(alarmCommandSettled('disarm', 'armed_away', 'armed_away'), false);
  assert.equal(alarmCommandSettled('disarm', 'triggered', 'disarmed'), true);
});

test('an empty code is not sent', async () => {
  let calls = 0;
  const result = await confirmAlarmCommand({
    invoke: async () => {
      calls += 1;
    },
    readState: () => ({ state: 'disarmed' }),
    entityId: ALARM_ENTITY_ID,
    actionId: 'away',
    code: '',
    timeoutMs: 10,
    intervalMs: 5,
  });
  assert.equal(calls, 0);
  assert.equal(result.reason, 'empty');
});

test('climate labels come from config and missing values stay blank', () => {
  assert.deepEqual(
    CLIMATE_PLACES.map((place) => place.label),
    ['Innen', 'Aussen']
  );
  const places = readClimate({
    [CLIMATE_PLACES[0].temperature]: {
      entity_id: CLIMATE_PLACES[0].temperature,
      state: '22.5',
      attributes: { unit_of_measurement: '°C' },
    },
    [CLIMATE_PLACES[0].humidity]: {
      entity_id: CLIMATE_PLACES[0].humidity,
      state: '46.4',
      attributes: { unit_of_measurement: '%' },
    },
    [CLIMATE_PLACES[1].temperature]: {
      entity_id: CLIMATE_PLACES[1].temperature,
      state: 'unavailable',
      attributes: { unit_of_measurement: '°C' },
    },
    [CLIMATE_PLACES[1].humidity]: {
      entity_id: CLIMATE_PLACES[1].humidity,
      state: 'unknown',
      attributes: {},
    },
  });
  assert.equal(places[0].label, 'Innen');
  assert.equal(places[0].temperatureText, formatTemperature(22.5));
  assert.match(places[0].temperatureText, /^22[.,]5$/);
  assert.equal(places[0].humidityText, formatHumidity(46.4));
  assert.equal(places[0].unit, '°C');
  assert.equal(places[0].temperatureUnavailable, false);
  assert.equal(places[1].label, 'Aussen');
  assert.equal(places[1].temperatureText, null);
  assert.equal(places[1].humidityText, null);
  assert.equal(places[1].temperatureUnavailable, true);
  assert.equal(places[1].humidityUnavailable, true);

  const renamed = readClimate(
    {},
    [{ id: 'room', label: 'Wohnzimmer', temperature: 'sensor.missing', humidity: 'sensor.missing_h' }]
  );
  assert.equal(renamed[0].label, 'Wohnzimmer');
  assert.equal(renamed[0].temperatureText, null);
});

test('alarm and climate entities do not remove lights from the board', () => {
  const model = buildDashboardModel({
    'light.wohnzimmer': light('light.wohnzimmer', 'Wohnzimmer'),
    [ALARM_ENTITY_ID]: {
      entity_id: ALARM_ENTITY_ID,
      state: 'armed_home',
      attributes: { supported_features: 27, code_format: 'number', code_arm_required: true },
    },
    [CLIMATE_PLACES[0].temperature]: {
      entity_id: CLIMATE_PLACES[0].temperature,
      state: '21.0',
      attributes: { unit_of_measurement: '°C' },
    },
  });
  assert.equal(model.board.lightsByChip.ALL.length, 1);
  assert.equal(model.alarm.state, 'armed_home');
  assert.equal(model.climate[0].label, 'Innen');
  assert.match(model.climate[0].temperatureText, /^21[.,]0$/);
  assert.equal(model.climate[1].label, 'Aussen');
  assert.equal(model.climate[1].temperatureUnavailable, true);
});

test('demo data has no alarm code and preview mode ignores other query keys', () => {
  const entities = demoEntities();
  assert.equal(Object.hasOwn(entities[ALARM_ENTITY_ID].attributes, 'code'), false);
  assert.equal(JSON.stringify(entities).includes('"code":'), false);
  assert.equal(entities[ALARM_ENTITY_ID].attributes.supported_features, 27);
  assert.equal(demoRequested('?demo=1'), true);
  assert.equal(demoRequested('?demo=1&panel=1'), true);
  assert.equal(demoRequested('?demo=0'), false);
  assert.equal(demoRequested('?code=no'), false);
  assert.equal(demoRequested(''), false);
  assert.equal(demoAlarmState('?demo=1&alarm=armed_away'), 'armed_away');
  assert.equal(demoAlarmState('?demo=1&alarm=triggered'), 'triggered');
  assert.equal(demoAlarmState('?alarm=code'), 'disarmed');
  assert.equal(demoAlarmState('?alarm=nope'), 'disarmed');
  assert.equal(demoRejects('?demo=1&reject=1'), true);
  assert.equal(demoRejects('?demo=1'), false);
  assert.equal(demoEntities('armed_home')[ALARM_ENTITY_ID].state, 'armed_home');
  assert.equal(demoEntities('not-a-state')[ALARM_ENTITY_ID].state, 'disarmed');

  applyDemoService(entities, 'alarm_control_panel', 'alarm_arm_home');
  assert.equal(entities[ALARM_ENTITY_ID].state, 'arming');
  applyDemoService(entities, 'alarm_control_panel', 'alarm_disarm');
  assert.equal(entities[ALARM_ENTITY_ID].state, 'disarmed');
});

test('vacuum rooms come from the map attribute and otherwise from config', () => {
  const live = parseVacuumRooms({
    'Karte 1': [
      { id: 9, name: 'Wohnen', icon: 'living' },
      { id: 11, name: 'Küche', icon: 'kitchen' },
      { id: 11, name: 'Küche nochmal' },
      { id: 4, name: '' },
    ],
  });
  assert.deepEqual(live, [
    { id: 9, name: 'Wohnen' },
    { id: 11, name: 'Küche' },
  ]);

  const fallback = parseVacuumRooms(undefined);
  assert.deepEqual(
    fallback.map((room) => room.id),
    VACUUM_ROOMS.map((room) => room.id)
  );
  assert.equal(fallback.find((room) => room.id === 1).name, 'Bad 2');
  assert.equal(fallback.find((room) => room.id === 8).name, 'Flur 2');
  assert.deepEqual(parseVacuumRooms({ 'Karte 1': [] }).map((room) => room.name), fallback.map((room) => room.name));
});

test('selected rooms are cleaned in tap order', () => {
  const rooms = parseVacuumRooms(undefined);
  assert.deepEqual(orderedSegmentIds([9, 11, 1, 9, 99], rooms), [9, 11, 1]);
  const request = segmentCleanRequest([9, 11, 1]);
  assert.deepEqual(request, {
    domain: 'dreame_vacuum',
    service: 'vacuum_clean_segment',
    data: { segments: [9, 11, 1] },
    target: { entity_id: VACUUM_ENTITY_ID },
  });
  assert.deepEqual(vacuumCommandRequest('return'), {
    domain: 'vacuum',
    service: 'return_to_base',
    data: { entity_id: VACUUM_ENTITY_ID },
  });
});

test('vacuum status, battery, room, and maintenance follow the live entities', () => {
  assert.equal(vacuumStatus('docked').label, 'Station');
  assert.equal(vacuumStatus('cleaning').label, 'Reinigt');
  assert.equal(vacuumStatus('paused').label, 'Pausiert');
  assert.equal(vacuumStatus('returning').label, 'Fährt zurück');
  assert.equal(vacuumStatus('error').label, 'Fehler');
  assert.equal(errorDetail({ state: 'no_error' }), '');
  assert.equal(vacuumStatus('cleaning', { state: 'brush_stuck' }).label, 'Fehler');
  assert.equal(vacuumStatus('cleaning', { state: 'brush_stuck' }).detail, 'brush stuck');

  assert.equal(vacuumActions('docked').start, true);
  assert.equal(vacuumActions('docked').returnToBase, false);
  assert.equal(vacuumActions('cleaning').pause, true);
  assert.equal(vacuumActions('cleaning').start, false);
  assert.equal(vacuumActions('paused').startLabel, 'Weiter');
  assert.equal(vacuumActions('returning').pause, true);
  assert.equal(vacuumActions('returning').returnToBase, false);
  assert.equal(vacuumActions('unavailable').start, false);

  const rooms = parseVacuumRooms(undefined);
  const cleaning = {
    entity_id: VACUUM_ENTITY_ID,
    state: 'cleaning',
    attributes: { battery_level: 10, current_segment: 9, cleaning_progress: 42, rooms: { 'Karte 1': rooms } },
  };
  assert.equal(
    currentRoomLabel('cleaning', { state: 'Wohnzimmer' }, cleaning, rooms),
    'Wohnzimmer'
  );
  assert.equal(currentRoomLabel('docked', { state: 'Wohnzimmer' }, cleaning, rooms), '');
  assert.equal(currentRoomLabel('cleaning', { state: 'unknown' }, cleaning, rooms), 'Wohnzimmer');

  const view = buildVacuum({
    [VACUUM_ENTITY_ID]: cleaning,
    [VACUUM_SENSORS.battery]: { entity_id: VACUUM_SENSORS.battery, state: '64', attributes: {} },
    [VACUUM_SENSORS.currentRoom]: { entity_id: VACUUM_SENSORS.currentRoom, state: 'Büro', attributes: {} },
    [VACUUM_SENSORS.error]: { entity_id: VACUUM_SENSORS.error, state: 'no_error', attributes: {} },
    [VACUUM_SENSORS.maintenance]: { entity_id: VACUUM_SENSORS.maintenance, state: 'on', attributes: {} },
    [VACUUM_SHORTCUTS[0].entityId]: {
      entity_id: VACUUM_SHORTCUTS[0].entityId,
      state: 'unknown',
      attributes: { name: 'Neuer Name' },
    },
  });
  assert.equal(view.statusLabel, 'Reinigt');
  assert.equal(view.battery, 64);
  assert.equal(view.currentRoom, 'Büro');
  assert.equal(view.progress, 42);
  assert.equal(view.maintenanceDue, true);
  assert.equal(view.errorText, '');
  assert.equal(view.shortcuts[0].label, 'Neuer Name');
  assert.equal(view.shortcuts[1].label, VACUUM_SHORTCUTS[1].label);
  assert.equal(shortcutLabel(null, 'Home Office'), 'Home Office');

  const docked = buildVacuum({
    [VACUUM_ENTITY_ID]: {
      entity_id: VACUUM_ENTITY_ID,
      state: 'docked',
      attributes: { battery_level: 81 },
    },
    [VACUUM_SENSORS.error]: { state: 'no_error' },
    [VACUUM_SENSORS.maintenance]: { state: 'off' },
  });
  assert.equal(docked.statusLabel, 'Station');
  assert.equal(docked.battery, 81);
  assert.equal(docked.currentRoom, '');
  assert.equal(docked.maintenanceDue, false);
  assert.equal(docked.rooms.length, VACUUM_ROOMS.length);
});

test('vacuum entities do not remove lights, and preview commands change the vacuum state', () => {
  const entities = demoEntities();
  entities['light.wohnzimmer'] = light('light.wohnzimmer', 'Wohnzimmer');
  const model = buildDashboardModel(entities);
  assert.equal(model.board.lightsByChip.ALL.some((item) => item.entity.entity_id === 'light.wohnzimmer'), true);
  assert.equal(model.vacuum.statusLabel, 'Station');
  assert.equal(model.vacuum.battery, 78);
  assert.equal(model.vacuum.maintenanceDue, false);

  applyDemoService(entities, 'dreame_vacuum', 'vacuum_clean_segment', { segments: [5, 9] });
  const cleaning = buildDashboardModel(entities).vacuum;
  assert.equal(cleaning.state, 'cleaning');
  assert.equal(cleaning.statusLabel, 'Reinigt');
  assert.equal(cleaning.currentRoom, 'Büro');

  applyDemoService(entities, 'vacuum', 'pause');
  assert.equal(entities[VACUUM_ENTITY_ID].state, 'paused');
  applyDemoService(entities, 'vacuum', 'return_to_base');
  assert.equal(entities[VACUUM_ENTITY_ID].state, 'returning');
  assert.equal(buildDashboardModel(entities).vacuum.statusLabel, 'Fährt zurück');
});

test('alarm code is not persisted from the alarm modules', () => {
  const files = [
    '../src/lib/alarm.js',
    '../src/lib/demo.js',
    '../src/components/AlarmTile.jsx',
    '../src/components/AlarmKeypad.jsx',
  ];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.equal(/localStorage|sessionStorage|document\.cookie/.test(source), false, file);
    assert.equal(source.includes("get('code'") || source.includes('get("code"'), false, file);
    assert.equal(/console\.(log|debug|info|warn|error)\(/.test(source), false, file);
  }
});
