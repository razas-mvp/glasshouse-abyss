// Serves Abyss as Glasshouse would, with a stand-in window.Glasshouse,
// and photographs it. node preview.js [hour] [out.png] [keys...]
// A key written hold:Enter is held down for a second. Env: WEATHER (a
// condition such as rainy), DAY (YYYY-MM-DD, default 2026-12-17), HASH,
// KEYWAIT, FRAMES, FONTS.
var http = require('http'), fs = require('fs'), path = require('path');
var chromium = require('playwright-core').chromium;
var ROOT = path.join(__dirname, '..');
var FONTS = process.env.FONTS || path.join(process.env.HOME, 'Desktop/Projects/glasshouse/server/assets/fonts');
var hour = parseFloat(process.argv[2] || '23.5'), out = process.argv[3] || path.join(ROOT, 'preview.png');
var keys = process.argv.slice(4);
var TYPES = { '.html': 'text/html', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.json': 'application/json' };
var server = http.createServer(function (req, res) {
  var url = req.url.split('?')[0], file;
  if (url.indexOf('/home/launcher/') === 0) file = path.join(ROOT, url.slice(15) || 'index.html');
  else if (url.indexOf('/assets/fonts/') === 0) file = path.join(FONTS, url.slice(14));
  fs.readFile(file || '', function (err, data) {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(0, async function () {
  var browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  var page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  var errors = [];
  page.on('pageerror', function (e) { errors.push(e.message); });
  page.on('console', function (m) { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(function (opts) {
    var hour = opts.hour, day = opts.day.split('-');
    var RealDate = Date, fixed = new RealDate(+day[0], day[1] - 1, +day[2], Math.floor(hour), Math.round(hour % 1 * 60)).getTime(), start = RealDate.now();
    window.Date = function (v) { return arguments.length ? new RealDate(v) : new RealDate(fixed + RealDate.now() - start); };
    Date.UTC = RealDate.UTC;
    Date.now = function () { return fixed + RealDate.now() - start; };
    Date.prototype = RealDate.prototype;
    function tile(title, colour) {
      var c = document.createElement('canvas'); c.width = c.height = 160;
      var x = c.getContext('2d'); x.fillStyle = colour; x.fillRect(0, 0, 160, 160);
      x.fillStyle = '#fff'; x.font = 'bold 70px sans-serif'; x.textAlign = 'center'; x.fillText(title[0], 80, 105);
      return c.toDataURL();
    }
    var apps = [['YouTube', '#e62117'], ['Netflix', '#111'], ['Plex', '#1f1f1f'], ['Spotify', '#1db954'], ['Twitch', '#9146ff'], ['Browser', '#2a6fdb'], ['Kodi', '#17b2e7']];
    window.opened = [];
    window.Glasshouse = {
      version: 4,
      catalogue: function (cb) {
        setTimeout(function () {
          cb(null, { apps: apps.map(function (a, i) { return { id: 'app' + i, title: a[0], icon: tile(a[0], a[1]) }; }),
            inputs: [{ id: 'hdmi1', title: 'PlayStation', port: 1 }, { id: 'hdmi2', title: 'HDMI 2', port: 2, unused: true }, { id: 'tv', title: 'Live TV', tuner: true }] });
        }, 20);
      },
      channels: function (cb) { cb(null, [{ id: 'c1', number: '1', title: 'BBC One' }, { id: 'c2', number: '2', title: 'BBC Two' }]); },
      open: function (kind, id, cb) { window.opened.push(kind + ':' + id); cb(null); },
      isCovered: function () { return false; },
      onCovered: function () {}, onHome: function () {}, onChanged: function () {},
      weather: function (cb) { cb(null, { condition: opts.weather, temp: 4.2, city: 'Vilnius' }); },
      storage: (function () {
        var kept = {};
        return { get: function (k, cb) { cb(null, kept[k]); }, set: function (k, v, cb) { kept[k] = JSON.parse(JSON.stringify(v)); window.saved = kept; cb && cb(null); }, all: function (cb) { cb(null, kept); } };
      })(),
      ha: {
        entities: function (cb) { cb(null, [{ id: 'light.lamp', name: 'Floor lamp', domain: 'light', state: 'on', active: true, valueText: 'On' }, { id: 'sensor.t', name: 'Living room', domain: 'sensor', readOnly: true, valueText: '21.5 °C' }]); },
        act: function (id, action, value, cb) { window.opened.push('ha:' + id); cb(null); }
      }
    };
  }, { hour: hour, day: process.env.DAY || '2026-12-17', weather: process.env.WEATHER || 'sunny' });
  await page.goto('http://127.0.0.1:' + server.address().port + '/home/launcher/' + (process.env.HASH ? '#' + process.env.HASH : ''));
  await page.evaluate(function () { return document.fonts.ready; });
  await page.waitForTimeout(+(process.env.WAIT || 2600));
  for (var i = 0; i < keys.length; i++) {
    if (keys[i].indexOf('hold:') === 0) { await page.keyboard.down(keys[i].slice(5)); await page.waitForTimeout(1000); await page.keyboard.up(keys[i].slice(5)); }
    else await page.keyboard.press(keys[i]);
    await page.waitForTimeout(+(process.env.KEYWAIT || 500));
  }
  // FRAMES=n takes n pictures 0.6 s apart, out-1.png ... out-n.png, to see movement.
  var frames = +(process.env.FRAMES || 0);
  if (frames) for (var f = 1; f <= frames; f++) { await page.waitForTimeout(600); await page.screenshot({ path: out.replace(/\.png$/, '-' + f + '.png') }); }
  else await page.screenshot({ path: out });
  console.log(JSON.stringify({ errors: errors, opened: await page.evaluate('window.opened'), name: await page.evaluate("document.getElementById('name').textContent"), saved: await page.evaluate('window.saved || null') }));
  await browser.close();
  server.close();
});
