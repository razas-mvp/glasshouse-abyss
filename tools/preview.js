// Serves Abyss as Glasshouse would, with a stand-in window.Glasshouse,
// and photographs it. node preview.js [hour] [out.png] [keys...]
// Back is the remote's Back key (461), which a desktop keyboard does not have.
// A key written hold:Enter is held down for a second; move:x,y glides the
// pointer, click:x,y clicks and wait:ms waits. Env: WEATHER (a
// condition such as rainy), DAY (YYYY-MM-DD, default 2026-12-17), HASH,
// KEYWAIT, FRAMES, FONTS, CHROME (a Chromium to run), MEASURE (CSS
// selectors, comma-separated: prints each one's box, left top right bottom middle),
// LOCALE (the TV's language, such as lt or pt-BR), BATTERY (the remote's
// battery as Glasshouse sends it: a percentage such as 12, or high, mid or low)
// STORE (JSON: what Glasshouse keeps for the launcher at the start, such as
// '{"hiddenBubbles":{"channel":["c1"]}}') and LAYOUT (JSON: Glasshouse Home's
// shared layout of apps and inputs at the start, such as
// '{"hidden":{"app":["app1"]},"order":{"input":["HDMI_2"]}}').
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
  var page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, locale: process.env.LOCALE || 'en-GB' });
  var errors = [];
  page.on('pageerror', function (e) { errors.push(e.message); });
  page.on('console', function (m) { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(function (opts) {
    var hour = opts.hour, day = opts.day.split('-');
    var b = opts.battery, battery = !b ? null : /^\d+$/.test(b) ? { level: +b, step: null, low: +b <= 20 } : { level: null, step: b, low: b === 'low' };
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
    // Glasshouse Home's shared layout, as setHidden and setOrder change it; printed at the end.
    var layout = JSON.parse(opts.layout || '{}'), changed = [];
    layout.hidden = layout.hidden || {};
    layout.order = layout.order || {};
    window.layout = layout;
    var inputs = [{ id: 'HDMI_1', title: 'PlayStation 5', port: 1 }, { id: 'HDMI_2', title: 'Apple TV', port: 2 },
      { id: 'HDMI_3', title: 'Nintendo Switch', port: 3 }, { id: 'HDMI_4', title: 'HDMI 4', port: 4, unused: true },
      { id: 'usb:sandisk', title: 'SanDisk' }, { id: 'tv', title: 'Live TV', tuner: true }];
    function arranged(kind, list) {
      var ids = layout.order[kind] || [], hid = layout.hidden[kind] || [];
      return list.map(function (x, n) { return [ids.indexOf(x.id) === -1 ? ids.length + n : ids.indexOf(x.id), x]; })
        .sort(function (a, b) { return a[0] - b[0]; })
        .map(function (p) { var x = JSON.parse(JSON.stringify(p[1])); x.hidden = hid.indexOf(x.id) !== -1; return x; });
    }
    // Glasshouse says a changed layout at its next heartbeat (5 s, here 1 s).
    function later() { setTimeout(function () { changed.forEach(function (fn) { fn(); }); }, 1000); }
    window.Glasshouse = {
      version: 7,
      catalogue: function (cb) {
        setTimeout(function () {
          cb(null, { apps: arranged('app', apps.map(function (a, i) { return { id: 'app' + i, title: a[0], icon: tile(a[0], a[1]) }; })),
            inputs: arranged('input', inputs) });
        }, 20);
      },
      setHidden: function (kind, id, hidden, cb) {
        var list = layout.hidden[kind] || (layout.hidden[kind] = []), at = list.indexOf(id);
        if (hidden && at === -1) list.push(id);
        if (!hidden && at !== -1) list.splice(at, 1);
        later();
        cb && cb(null);
      },
      setOrder: function (kind, ids, cb) { layout.order[kind] = ids.slice(); later(); cb && cb(null); },
      channels: function (cb) { cb(null, [{ id: 'c1', number: '1', title: 'BBC One' }, { id: 'c2', number: '2', title: 'BBC Two' }]); },
      open: function (kind, id, cb) { window.opened.push(kind + ':' + id); cb(null); },
      isCovered: function () { return false; },
      onCovered: function () {}, onHome: function () {}, onChanged: function (fn) { changed.push(fn); }, onWheel: function () {},
      weather: function (cb) { cb(null, { condition: opts.weather, temp: 4.2, city: 'Vilnius' }); },
      // The heartbeat's readings every 5 s (1 s here); window.screenOff = true stands for the screen off.
      onBeat: function (fn) {
        setInterval(function () { fn({ covered: false, saver: false, screenOff: !!window.screenOff, weather: { condition: opts.weather, temp: 4.2, city: 'Vilnius' }, info: [], board: null, news: [], remoteBattery: battery }); }, 1000);
      },
      iptv: {
        favourites: function (cb) { cb(null, [{ id: 'ip1', number: '101', title: 'Sky News', logo: tile('Sky News', '#c8102e'), playable: true },
          { id: 'ip2', number: '102', title: 'Eurosport', logo: null, playable: true }, { id: 'ip3', number: '103', title: 'Broken', playable: false }]); },
        channels: function (cb) { cb(null, []); },
        guide: function (cb) { cb && cb(null); }
      },
      storage: (function () {
        var kept = JSON.parse(opts.store || '{}');
        return { get: function (k, cb) { cb(null, kept[k]); }, set: function (k, v, cb) { kept[k] = JSON.parse(JSON.stringify(v)); window.saved = kept; cb && cb(null); }, all: function (cb) { cb(null, kept); }, onChange: function () {} };
      })(),
      ha: {
        entities: function (cb) { cb(null, [{ id: 'light.lamp', name: 'Floor lamp', domain: 'light', state: 'on', active: true, valueText: 'On' }, { id: 'sensor.t', name: 'Living room', domain: 'sensor', readOnly: true, valueText: '21.5 °C' }]); },
        act: function (id, action, value, cb) { window.opened.push('ha:' + id); cb(null); }
      }
    };
  }, { hour: hour, day: process.env.DAY || '2026-12-17', weather: process.env.WEATHER || 'sunny', battery: process.env.BATTERY || '',
    store: process.env.STORE || '', layout: process.env.LAYOUT || '' });
  await page.goto('http://127.0.0.1:' + server.address().port + '/home/launcher/' + (process.env.HASH ? '#' + process.env.HASH : ''));
  await page.evaluate(function () { return document.fonts.ready; });
  await page.waitForTimeout(+(process.env.WAIT || 2600));
  for (var i = 0; i < keys.length; i++) {
    var xy = keys[i].split(':')[1];
    if (keys[i].indexOf('hold:') === 0) { await page.keyboard.down(keys[i].slice(5)); await page.waitForTimeout(1000); await page.keyboard.up(keys[i].slice(5)); }
    // move:x,y glides the pointer there; click:x,y clicks there; wait:ms waits.
    else if (keys[i].indexOf('move:') === 0) { await page.mouse.move(+xy.split(',')[0], +xy.split(',')[1], { steps: 25 }); continue; }
    else if (keys[i].indexOf('click:') === 0) await page.mouse.click(+xy.split(',')[0], +xy.split(',')[1]);
    else if (keys[i].indexOf('wait:') === 0) await page.waitForTimeout(+xy);
    else if (keys[i] === 'Back') await page.evaluate(function () {
      ['keydown', 'keyup'].forEach(function (type) {
        var e = new KeyboardEvent(type, { bubbles: true, cancelable: true });
        Object.defineProperty(e, 'keyCode', { get: function () { return 461; } });
        document.dispatchEvent(e);
      });
    });
    else await page.keyboard.press(keys[i]);
    await page.waitForTimeout(+(process.env.KEYWAIT || 500));
  }
  // FRAMES=n takes n pictures 0.6 s apart, out-1.png ... out-n.png, to see movement.
  var frames = +(process.env.FRAMES || 0);
  if (frames) for (var f = 1; f <= frames; f++) { await page.waitForTimeout(600); await page.screenshot({ path: out.replace(/\.png$/, '-' + f + '.png') }); }
  else await page.screenshot({ path: out });
  if (process.env.MEASURE) console.log(await page.evaluate(function (sel) { return sel.split(",").map(function (s) { var n = document.querySelector(s); if (!n) return s + " none"; var r = n.getBoundingClientRect(); return s + " " + [r.left, r.top, r.right, r.bottom, (r.top + r.bottom) / 2].map(function (v) { return Math.round(v * 10) / 10; }).join(" "); }).join("\n"); }, process.env.MEASURE));
  console.log(JSON.stringify({ errors: errors, opened: await page.evaluate('window.opened'), name: await page.evaluate("document.getElementById('name').textContent"), saved: await page.evaluate('window.saved || null'), layout: await page.evaluate('window.layout') }));
  await browser.close();
  server.close();
});
