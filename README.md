# Abyss

A Glasshouse home screen set in the deep sea. Apps, inputs, Live TV channels
and Home Assistant devices are bubbles on the left; the water follows the
clock, close to the sunlit surface at midday and down through the
twilight zone into the midnight zone at night, where the jellyfish glow: 5 m at
noon, 750 m at six, 1,500 m at midnight, about 125 m an hour, a little
every minute.

Near the surface the water shows the weather Glasshouse Home has: cloud dulls
the light, passing clouds cast shadows, rain rings the surface and lightning
flashes through it. On moonlit evenings and early mornings the moon's light
comes down through the surface, brightest at full moon. Sardines and sea
turtles pass in the sunlit zone, squid in the twilight zone and below, and
anglerfish in the midnight zone.

![Abyss on an LG C2 in the afternoon, 348 m down in the twilight zone](preview.png)

## Controls

- Up and down move through the bubbles; left and right change tab.
- OK opens the app, input or channel, or switches a Home Assistant device.
- Holding OK picks the bubble up: up and down move it, OK or Back puts it
  down. The order is kept on the TV.
- Back returns to the first bubble; Home comes back to the one last used.
- The Magic Remote's pointer and wheel work too.

## Installing

Run `tools/build.sh`, then upload `dist/abyss-<version>.zip` on the
dashboard's Home tab, under the custom launcher. The accent colour can be
changed under Home → Home customisation.

## Working on it

- `index.html` is all of Abyss. It is strict ES5 for Chromium 38
  (webOS 3 and 4): check it with Glasshouse's
  `scripts/check-es5.py index.html`.
- `bg/` holds nine stages of the water, surface (0) to deep (8), rendered from
  `tools/background.glsl` by `tools/render-backgrounds.js` (needs
  playwright-core, ffmpeg and cjpeg).
- `tools/preview.js [hour] [out.png] [keys…]` serves Abyss with a
  stand-in `window.Glasshouse` and photographs it. `WEATHER=rainy` and
  `DAY=2026-12-24` set the weather and the date (for the moon), and a key
  written `hold:Enter` is held for a second.

## Publishing to Community launchers

Push this folder to a GitHub repository, tag a release with the zip from
`tools/build.sh` attached, and open a pull request on
rorygallagher2024/glasshouse-catalog adding it to `registry.json` with the
printed sha256.

## Licence

MIT
