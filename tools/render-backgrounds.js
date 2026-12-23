// Renders the depth stages of the background to bg/0.jpg ... bg/8.jpg, evenly
// spaced from just under the surface (0) to the midnight zone (8).
// The first two, which show the surface, are 12.5 and 20 hundredths of a screen
// further down than bg/surface.jpg, the picture the dive starts from: the dive slides
// that one up by as much (SINKS in index.html). Names as arguments render only those.
// Needs playwright-core and a Chromium it can launch (npx playwright install chromium,
// or CHROME), and ffmpeg and cjpeg to encode: full-colour JPEG (no chroma subsampling)
// keeps the dark gradients free of blocks.
const { chromium } = require('playwright-core');
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const STAGES = 9, DOWN = [.125, .2], only = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--allow-file-access-from-files', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const tmp = path.join(require('os').tmpdir(), 'abyss-stage.png');
  async function render(name, depth, down) {
    if (only.length && only.indexOf(name) === -1) return;
    await p.goto('file://' + path.join(__dirname, 'background.html') + '?' + depth + ',' + down);
    await p.waitForFunction(() => document.body.dataset.ready);
    await p.screenshot({ path: tmp });
    const out = path.join(__dirname, '..', 'bg', name + '.jpg');
    execSync('ffmpeg -loglevel error -y -i "' + tmp + '" -f image2pipe -vcodec ppm - | cjpeg -quality 90 -sample 1x1 -optimize > "' + out + '"');
    console.log('bg/' + name + '.jpg', fs.statSync(out).size);
  }
  await render('surface', 0, 0);
  for (let i = 0; i < STAGES; i++) await render(String(i), i / (STAGES - 1), DOWN[i] || 0);
  fs.unlinkSync(tmp);
  await b.close();
})();
