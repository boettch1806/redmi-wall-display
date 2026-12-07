import assert from 'node:assert/strict';
import test from 'node:test';
import { retryDelayMs } from '../src/lib/backoff.js';
import { resolveMediaUrl } from '../src/lib/coverArt.js';
import { describeHaError } from '../src/lib/haError.js';
import { idleDelayMs, isNightHour } from '../src/lib/idle.js';
import { buildLightBoard, shownLightIds } from '../src/lib/lights.js';
import { buildDashboardModel } from '../src/lib/model.js';
import { friendlyName, slugify, speakerLabel } from '../src/lib/names.js';
import { normalizeRegistries } from '../src/lib/registries.js';
import { groupScenesByArea, pinnedScenes } from '../src/lib/scenes.js';
import { selectSonosPlayers } from '../src/lib/sonos.js';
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
