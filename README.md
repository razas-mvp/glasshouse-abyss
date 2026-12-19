# Abyss

A Glasshouse home screen set in the deep sea. Apps, inputs, Live TV channels
(the tuner's, then your starred IPTV channels) and Home Assistant devices are
bubbles on the left; the water follows the clock, close to the sunlit surface
at midday and down through the twilight zone into the midnight zone at night,
where the jellyfish glow: 5 m at noon, 750 m at six, 1,500 m at midnight,
about 125 m an hour, a little every minute.

Near the surface the water shows the weather Glasshouse Home has: cloud dulls
the light, passing clouds cast shadows, rain rings the surface and lightning
flashes through it. On moonlit evenings and early mornings the moon's light
comes down through the surface, brightest at full moon. Sardines and sea
turtles pass in the sunlit zone, squid in the twilight zone and below, and
anglerfish in the midnight zone; now and then a manta ray glides over near the
surface, a pod of dolphins arcs past around midday, a humpback whale passes
through the twilight zone, or a siphonophore trails its long glowing chain
through the midnight zone. In the deepest hour around midnight the sea floor
rises into view, with a hydrothermal vent glowing among tube worms.

The Magic Remote's pointer stirs the water: it leaves a trail of glowing
plankton.

When the TV comes on, with or without Quick Start, the view starts at the
surface (moonlit at night) and sinks to the hour's depth before the tabs and
bubbles come in. Any key arrives at once.

![Abyss on an LG C2 in the afternoon, 468 m down in the twilight zone](preview.png)

## Controls

- Up and down move through the bubbles; left and right change tab, the old
  column sinking away and the new one rising in its place.
- OK opens the app, input or channel, or switches a Home Assistant device.
- Opening something, its bubble rises away towards the surface.
- Holding OK picks the bubble up: up and down move it, OK or Back puts it
  down. The order is kept on the TV.
- Back returns to the first bubble; Home comes back to the one last used.
- The button at the end of the tab bar opens Launcher settings: press right
  past the last tab and OK, or point at it. The coloured buttons are left to
  Glasshouse and whatever you map them to. There are switches for passing sea
  life, rare visitors, the dive when the TV turns on, the sea floor, the
  weather and the pointer's trail. They are kept on the TV, and are the same
  ones the dashboard shows under Home → Home customisation → Launcher
  settings: a change on either side shows on the other.
- The Magic Remote's pointer and wheel work too.

## Installing

Abyss needs:

- **webOS 9 or later.** It is a heavy scene, drawn at full resolution, and
  older TVs with slower processors could crash.
- **Glasshouse 0.181.0 or later.** Abyss uses the whole launcher kit 5
  (heartbeat, storage and its onChange, IPTV, Home Assistant and the wheel).
  On an older Glasshouse it shows a line saying so.

Both are declared under `requires` in `launcher.json`, so the community
catalog does not offer Abyss to a TV that does not meet them. Glasshouse checks
the webOS version, and from 0.182 the Glasshouse version too.

Abyss is in Glasshouse's community catalog: on the dashboard's Home tab choose
Custom, open Community launchers and install Abyss. To install your own build,
run `tools/build.sh`, then upload `dist/abyss-<version>.zip` under the custom
launcher. The accent colour can be
changed under Home → Home customisation.

## Working on it

- `index.html` is all of Abyss. It is written for webOS 9 and later, and kept
  to ES5 as Glasshouse's launcher guide asks (no `fetch`, `Map`, `Set`, CSS
  grid, `gap` or custom properties): check it with Glasshouse's
  `scripts/check-es5.py index.html`.
- `bg/` holds nine stages of the water, surface (0) to deep (8), rendered from
  `tools/background.glsl` by `tools/render-backgrounds.js` (needs
  playwright-core, ffmpeg and cjpeg).
- `tools/preview.js [hour] [out.png] [keys…]` serves Abyss with a
  stand-in `window.Glasshouse` and photographs it. `WEATHER=rainy` and
  `DAY=2026-12-24` set the weather and the date (for the moon), a key
  written `hold:Enter` is held for a second, `CHROME` names the Chromium to
  run, and `MEASURE='#tabs,#clock'` prints where those elements sit.

## Publishing to Community launchers

Push this folder to a GitHub repository, tag a release with the zip from
`tools/build.sh` attached, and open a pull request on
rorygallagher2024/glasshouse-catalog adding it to `registry.json` with the
printed sha256. Copy `launcher.json`'s `requires` into the entry as well.

## Licence

MIT
