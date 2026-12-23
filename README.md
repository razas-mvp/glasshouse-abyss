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

When the Magic Remote's battery runs low (20%, or Low on a remote that only
reports High, Medium or Low), Abyss shows it in orange beside the weather, and
a line at the bottom says so the first time. The **Remote battery bubble**
switch turns this off. Abyss only hears about the battery when Glasshouse
Home's own **Remote battery** setting is When low (the default) or Always;
with it Off, there is no warning.

Abyss speaks the TV's language where it has a translation (18 languages, the
same as the dashboard's), and English otherwise.

When the TV comes on, with or without Quick Start, the view starts at the
surface (moonlit at night) and sinks to the hour's depth before the tabs and
bubbles come in. An arrow, OK or Back arrives at once.

![Abyss on an LG C2 in the afternoon, 468 m down in the twilight zone](preview.png)

## Controls

- Up and down move through the bubbles; left and right change tab, the old
  column sinking away and the new one rising in its place.
- OK opens the app, input or channel, or switches a Home Assistant device.
- Opening something, its bubble rises away towards the surface.
- Holding OK on a bubble starts arranging: the whole list shows, with the
  hidden bubbles faded in their places. There, OK picks the selected bubble
  up: up and down move it, left or right hides it or shows it again, and OK
  or Back puts it down. Back, changing tab, opening the settings or 30
  seconds without a key end arranging, and the hidden bubbles go.
- The last bubble showing in a tab cannot be hidden, so the tab never
  disappears.
- Apps and inputs share their order and hiding with the dashboard's Home tab:
  moving or hiding one on the TV changes it there, and the other way round.
- Back returns to the first bubble; Home comes back to the one last used.
- The button at the end of the tab bar opens Launcher settings: press right
  past the last tab and OK, or point at it. The coloured buttons are left to
  Glasshouse and whatever you map them to. Left and right switch between its
  two tabs: **Scene** (the depth, passing sea life, rare visitors, the dive
  when the TV turns on, the sea floor, the weather in the water, the
  pointer's trail and the depth gauge) and **Status** (the clock, the weather
  bubble and the remote battery bubble beside the date). OK flips a switch;
  on **Depth** and **Clock** it moves on to the next choice. Depth follows the
  clock, or stays in the sunlit, twilight or midnight zone or on the sea
  floor all day. Clock is Automatic (12 or 24 hours, as the TV's language
  writes the time), 12-hour or 24-hour. Up to seven rows show at once; more
  scroll.
  They are kept on the TV, and are the same ones the dashboard shows under
  Home → Home customisation → Launcher settings: a change on either side
  shows on the other.
- The Magic Remote's pointer and wheel work too.

## Installing

Abyss needs:

- **webOS 9 or later.** It is a heavy scene, drawn at full resolution, and
  older TVs with slower processors could crash.
- **Glasshouse 0.184.0 or later.** Abyss uses the whole launcher kit 7
  (heartbeat, storage and its onChange, IPTV, Home Assistant, the wheel, and
  the shared order and hiding of apps and inputs). On an older Glasshouse it
  shows a line saying so.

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
  grid, `gap` or custom properties).
- Its words are in two tables: `TEXT` (the tabs, zones, hints and messages,
  in the order of `TEXT_KEYS`) and `WORDS` (the settings panel, matching each
  setting's label and help in `launcher.json` without the final full stop). A
  new setting goes in `SETTINGS`, `WORDS` and `launcher.json`.
- `tools/check.js` checks `launcher.json`, that every language is in both
  tables and in `launcher.json` with every entry, that `WORDS` matches
  `launcher.json`, that the backgrounds are there, and ES5 with Glasshouse's
  `scripts/check-es5.py` (from `../glasshouse`, or set `GLASSHOUSE`).
  `tools/build.sh` runs it first and stops if anything is wrong. It then
  packs a copy, prints the size and the sha256, and for a release warns about
  uncommitted changes or an existing tag for the version.
- `bg/` holds nine stages of the water, surface (0) to deep (8), rendered from
  `tools/background.glsl` by `tools/render-backgrounds.js` (needs
  playwright-core, ffmpeg and cjpeg), and `surface.jpg`, the
  surface that the dive starts from.
- `tools/preview.js [hour] [out.png] [keys…]` serves Abyss with a
  stand-in `window.Glasshouse` and photographs it. `WEATHER=rainy` and
  `DAY=2026-12-24` set the weather and the date (for the moon), a key
  written `hold:Enter` is held for a second, `Back` is the remote's Back key,
  `CHROME` names the Chromium to run, and `MEASURE='#tabs,#clock'` prints where those elements sit.
  `LOCALE=lt` sets the language, `BATTERY=12` (or `high`, `mid`, `low`) the
  remote's battery, `STORE='{"hiddenBubbles":{"channel":["c1"]}}'` sets what
  Glasshouse keeps for the launcher at the start, and
  `LAYOUT='{"hidden":{"app":["app1"]}}'` Glasshouse Home's shared layout of
  apps and inputs (`hidden` and `order`, by `app` and `input`). It needs playwright-core
  (`npm install playwright-core`, then
  `npx playwright install chromium-headless-shell`, or `CHROME`).

## Publishing to Community launchers

Push this folder to a GitHub repository, tag a release with the zip from
`tools/build.sh` attached, and open a pull request on
rorygallagher2024/glasshouse-catalog adding it to `registry.json` with the
printed sha256. Copy `launcher.json`'s `requires` into the entry as well.

## Licence

MIT
