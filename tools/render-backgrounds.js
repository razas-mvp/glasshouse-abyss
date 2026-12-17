// Renders the depth stages of the background to bg/0.jpg ... bg/8.jpg, evenly
// spaced from just under the surface (0) to the midnight zone (8).
// Needs playwright-core and a Chromium it can launch (npx playwright install chromium),
// and ffmpeg and cjpeg to encode: full-colour JPEG (no chroma subsampling) keeps the
// dark gradients free of blocks.
const { chromium } = require('playwright-core');
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const STAGES = 9;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const tmp = path.join(require('os').tmpdir(), 'abyss-stage.png');
  for (let i = 0; i < STAGES; i++) {
    const depth = i / (STAGES - 1);
    await p.goto('file://' + path.join(__dirname, 'background.html') + '?' + depth);
    await p.waitForFunction(() => document.body.dataset.ready);
    await p.screenshot({ path: tmp });
    const out = path.join(__dirname, '..', 'bg', i + '.jpg');
    execSync('ffmpeg -loglevel error -y -i "' + tmp + '" -f image2pipe -vcodec ppm - | cjpeg -quality 90 -sample 1x1 -optimize > "' + out + '"');
    console.log('bg/' + i + '.jpg', fs.statSync(out).size);
  }
  fs.unlinkSync(tmp);
  await b.close();
})();
