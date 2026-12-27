# Redmi Wall Display

Always-on landscape dashboard for a Redmi Pad. The live site is:

**https://boettch1806.github.io/redmi-wall-display/**

The UI is German (de-CH). It shows a clock, weather, Hue lights, Hue scenes, and a Sonos footer, plus a Haus page for presence, forecast, Fahrtenbuch, aquarium, air, waste, network, market, news, and the shopping list. The browser talks to Home Assistant with [`home-assistant-js-websocket`](https://github.com/home-assistant/home-assistant-js-websocket). The Home Assistant URL and a long-lived access token are entered in the app and stored in `localStorage` on that device. They are not part of this repository and must not be committed.

## Create a long-lived access token

1. In Home Assistant, open your profile (your name, bottom left).
2. Open the **Security** tab, then **Long-lived access tokens**, and create a token.
3. Name it something like `Redmi Wall Display`.
4. Copy the token immediately. Home Assistant shows it only once.
5. In the dashboard, open the settings (gear icon) and paste the Home Assistant **HTTPS URL** and the token. Choose **Speichern & Verbinden**.

Typing in the form does not reconnect. The socket is opened only after you save.

Use a dedicated user that is not an administrator (below). An owner token stored in a browser can control the whole house.

## Where to host it

The token lives in `localStorage` on whatever origin serves the page. Any script on that origin can read it. The GitHub Pages site is public, so a token saved there is exposed to that origin: this site's JavaScript, and any script injection on it. Prefer hosting the dashboard on Home Assistant itself, and prefer a limited user either way.

### Recommended: serve it from Home Assistant

Same origin as Home Assistant. No CORS entry is required, and the token never sits on `github.io`.

1. `npm run build`
2. Copy the contents of `dist/` to `/config/www/wall/` on the Home Assistant host. That folder is served at `/local/wall/`.
3. Open `https://<your-home-assistant>/local/wall/` on the tablet and enter the URL and token there.

A sidebar panel can point at the same files:

```yaml
panel_iframe:
  wall_display:
    title: Wall Display
    url: /local/wall/index.html
    require_admin: false
```

### Recommended: a dedicated limited user

1. Settings → People → Add person. Do not make them an administrator.
2. Create the long-lived access token while signed in as that user (or from that user's profile).
3. Only the entities that user can see appear on the dashboard. A leaked token cannot administer Home Assistant.

Room chips come from the area, device, and entity registries. A restricted user who cannot call those websocket commands still gets lights and Sonos; room chips then fall back to the first word of the light name, and Sonos filtering uses player attributes only.

### GitHub Pages

The deployed site is https://boettch1806.github.io/redmi-wall-display/

The page origin and the Home Assistant origin differ, so Home Assistant must allow the browser to open the websocket. Add this to `configuration.yaml` and restart Home Assistant:

```yaml
http:
  cors_allowed_origins:
    - https://boettch1806.github.io
```

The value is the origin only, with no path. Nabu Casa URLs (`https://….ui.nabu.casa`) work as the Home Assistant URL in the settings form; the CORS entry is still set on your instance. A page served over HTTPS cannot connect to an `http://` Home Assistant URL except on localhost.

The production build sends a Content-Security-Policy that limits scripts to this origin. That does not make a public `github.io` origin a safe place for an administrator token.

## What the dashboard shows

- **Alarm.** `alarm_control_panel.alarmo` (see `ALARM_ENTITY_ID`) shows Unscharf, Scharfschaltung (Ausgangslauf), Abwesend, Zuhause, Nacht, Eintritt, and Alarm. The label is the live entity state. `arm_mode` and `next_state` are not used as the current state, and the exit-delay note is removed once Home Assistant leaves `arming` (also after a reload, and after a timeout if that update never arrives). Arming and disarming ask for the numeric code on a keypad. The code is not saved, not written to `localStorage`, and not put in the URL. The display shows dots instead of digits, and the value is dropped after the service call. A wrong disarm is easy to miss because Home Assistant can accept the call and leave the alarm armed, so the tile checks that the state actually changed.
- **Vacuum.** `vacuum.matrix10_ultra` shows Station, Reinigt, Pausiert, Fährt zurück, or Fehler, plus battery percent. While it is cleaning, the current room is shown. **Wartung fällig** appears when `binary_sensor.matrix10_ultra_maintenance` is on. Start, pause, and return to base follow the state. Room chips prefer the live `rooms` attribute and otherwise use `VACUUM_ROOMS` in `src/constants.js`. **Ausgewählte Räume reinigen** calls `dreame_vacuum.vacuum_clean_segment` with the segment ids in the order they were tapped. Shortcut buttons use each button entity's `name` attribute, with `VACUUM_SHORTCUTS` as the fallback label.
- **Climate.** Two Aqara temperature and humidity pairs, labelled **Innen** and **Aussen**. The names live in `CLIMATE_PLACES` in `src/constants.js`, so they can be changed to room names without touching the layout. Temperature is shown to one decimal; missing or `unavailable` / `unknown` values render as an em dash.
- **Lights.** Room chips use Home Assistant areas. Hue room or zone lights (for example `light.wohnzimmer`) are the card in "Alle Räume". Opening that room shows the bulbs instead, so the room group and the bulbs are not on screen together. **Alle Lichter ausschalten** turns off the lights in the current view, not every light in Home Assistant.
- **Scenes.** Nothing is sliced to an arbitrary first six. Pin favourites with the star; they stay in the sidebar (this browser only) and **Alle Szenen** lists the rest grouped by area.
- **Sonos.** A player counts as Sonos when `group_members` is a non-empty list, or when the entity/device registry says the platform is Sonos. Music Assistant copies of the same speaker are hidden. Players with an empty `group_members` list (Music Assistant wrappers of a HomePod, a Samsung Frame, a set-top box, and similar) are not shown.
- **Status.** A strip across the top stays quiet with **Alles ok**, or shows what needs attention: the door (`binary_sensor.aqara_door_and_window_sensor_tur`), smoke (`binary_sensor.aqara_smart_smoke_detector_eu_rauch`), Hue dimmer batteries under `input_number.batterie_warnschwelle` (the list in `BATTERY_ENTITIES` plus any other percent sensor with `device_class: battery`), aquarium fault flags, and UniFi devices whose state is not `connected`. Missing values stay out of the strip and render as an em dash elsewhere.
- **Presence.** `person.christian_boettger` and `person.patty` (initials, or `entity_picture` when Home Assistant has one), `binary_sensor.jemand_zuhause`, the Besuch toggle (`input_boolean.besuch`), and `sensor.besuch_gaeste_geraete`. The sidebar shows this under the clock. Coordinates are not read.
- **Forecast.** `weather.forecast_home_2` is the sidebar weather. The Haus tab subscribes with `weather/subscribe_forecast`. Hourly shows every second hour for the next twelve hours (time, icon, temperature, and precipitation only when it is above zero). Daily is a list of seven days with the min/max, precipitation, and wind. **Frost möglich** appears when a minimum is at or below 0 °C.
- **Aquarium.** Each Shelly outlet (`CO₂`, skimmer) is a name and a round power button. The button asks for confirmation before it changes. The tile header shows the pump fault (`input_boolean.aquarium_pumpe_storung`); the CO₂ and skimmer fault flags still feed the status strip.
- **Air.** The Electrolux purifier readings in `AIR_SENSORS` (PM1, PM2.5, PM10, TVOC, eCO₂, temperature, humidity, filter life and type), plus the dishwasher connectivity sensor. **Disconnected** is shown as **Getrennt**, not as a crash.
- **Shopping.** `todo.einkaufsliste` via `todo/item/subscribe` (or `todo/item/list`). Open items can be ticked off (`todo.update_item`) and new ones added (`todo.add_item`).
- **Network.** Client counts for CB Home, CB Gast, QL-18837, and Quickline, `counter.unifi_neue_gerate_im_gastnetz`, and the three UniFi device states.
- **Waste.** `calendar.abfuhrkalender_oberwil` for the next 14 days (`calendar/event/subscribe`, titles such as Kehricht, Papier, Karton, Grüngut, Metall, Sperrgut, Christbaum), with **Heute** / **Morgen** and the date. If that calendar is missing, the tile falls back to `sensor.nachste_abfuhr`, `sensor.nachste_abfuhr_arten`, and `sensor.abfuhr_morgen` (`keine` means nothing tomorrow).
- **Market.** `input_text.markt_btc_chf`, `input_text.markt_einschatzung` (Kaufen green, Abwarten amber), `input_text.markt_signale` (for example `1/6`), `input_text.markt_spacex`, `input_text.markt_anthropic`, `input_text.markt_stand`, and `input_text.markt_krypto_scan` (TradeIQ 4h scanner). The scan line is hidden when the helper is empty, `unknown`, or `unavailable`. `STRONG BUY` and `GATE OPEN` are green, `NEAR GATE` is amber, and a line with only `Stay out` or `Abwarten` stays neutral. An em dash means there is no value yet.
- **Fahrtenbuch.** BMW X6 (`wba11ey0109z79975`) and MINI Cooper SE (`wmw21gc07rta55096`) show place (`home` → Zuhause, `Arbeit` → Arbeit), a live **Unterwegs** badge, odometer, kilometres this month, last trip in Europe/Zurich, fuel or battery plus range, and door lock state. Each car has a leasing tracker from the live odometer: X6 from 2025-05-01 for 48 months at 15'000 km/year, MINI from 2026-02-01 for 48 months at 10'000 km/year. Under plan is green, over plan is amber. If a Home Assistant URL is saved, the tile can open `/fahrten-buch/fahrten` and `/fahrten-buch/mini` on that origin. No private URL is stored in the repository.
- **News.** `input_text.news_1` (newest) through `input_text.news_8`, each `Quelle · TT.MM. HH:MM · Titel`. The title may contain ` · `; only the first two separators are splits. Empty or dash entries are skipped. Titles wrap onto two lines.
- **Pages.** **Zuhause** keeps alarm, climate, the vacuum, and lights. **Haus** and **Aktuell** stack their tiles full width and scroll vertically: forecast, Fahrtenbuch, aquarium, air, waste, and network on Haus; market, all eight headlines, and the shopping list on Aktuell. The status strip stays visible on every page.
- **Connection.** The first attempt is retried with backoff (1s, 2s, 4s, … capped at 30s). The status reads **Verbinde…**, **Verbinde erneut…**, **Home Assistant Live**, or **Getrennt**, and a failed attempt shows the error on the main screen. Coming back online, or bringing the page to the foreground, triggers another attempt.
- **Screen.** The UI dims after three idle minutes, or after 45 seconds between 22:00 and 06:00. The first tap wakes it and does not press a control. The clock shifts by a pixel or two through the hour to reduce burn-in. The clock itself updates once a minute and does not redraw the rest of the page. Brightness and volume are sent when you release the slider.

## Kiosk mode on the Redmi Pad

The tablet is meant to stay on.

- **Fully Kiosk Browser** (Android) fits this well. Set the start URL to the dashboard, turn on fullscreen, keep the screen on, and start on boot. Fully can reload after errors; this app also reconnects when the tab becomes visible and when the network returns.
- Pinch-zoom is allowed. The page does not set `user-scalable=no`.
- Add the page to the home screen. The manifest supplies icons, and the production build registers a service worker that caches the app shell. A reload while the tablet is offline still opens the dashboard. Live states still need Home Assistant.
- The in-app night dim is for an always-on panel. Fully's own screensaver or screen-off is a better way to spare the panel overnight if you do not need the clock visible.

## Development

```bash
npm install
npm test
npm run dev
```

Open the app, choose the gear icon, and enter the Home Assistant HTTPS URL and a long-lived access token.

`npm run dev` and then `?demo=1` shows sample lights, weather, alarm, and climate states without connecting to Home Assistant. The preview does not contain an alarm code. It is compiled out of the production build.

## Build

```bash
npm run build
npm run preview
```

The production build is written to `dist/`. `vite.config.js` keeps `base: './'` so the GitHub Pages project site can load its assets. Deployment is `.github/workflows/deploy.yml` (`npm test`, then `npm run build`, then deploy the `dist/` artifact).
