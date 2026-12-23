// Checks Abyss before it is packed (tools/build.sh runs it): launcher.json,
// the translations in it and in index.html, the files the TV needs, and ES5.
// node tools/check.js — prints what is wrong and exits 1, or prints a summary.
// Env: GLASSHOUSE, a Glasshouse checkout for its scripts/check-es5.py
// (default ../glasshouse beside this folder).
var fs = require('fs'), path = require('path'), vm = require('vm'), child = require('child_process');
var ROOT = path.join(__dirname, '..');
var problems = [], notes = [];
function fail(text) { problems.push(text); }
function read(name) { return fs.readFileSync(path.join(ROOT, name), 'utf8'); }
function same(a, b) { return JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort()); }

// ---- launcher.json
var manifest = null;
try { manifest = JSON.parse(read('launcher.json')); } catch (e) { fail('launcher.json does not parse: ' + e.message); }
var langs = [];
if (manifest) {
  if (!/^\d+\.\d+\.\d+$/.test(manifest.version || '')) fail('launcher.json: version "' + manifest.version + '" is not MAJOR.MINOR.PATCH');
  if (!manifest.main || !fs.existsSync(path.join(ROOT, manifest.main))) fail('launcher.json: main "' + manifest.main + '" is missing');
  if (!manifest.requires || !manifest.requires.webos || !manifest.requires.glasshouse) fail('launcher.json: requires needs webos and glasshouse');
  if (!/^#[0-9a-f]{6}$/i.test(manifest.accent || '')) fail('launcher.json: accent is not a #rrggbb colour');
  if (!manifest.name || !manifest.name.en) fail('launcher.json: name.en is missing');
  if (!manifest.description || !manifest.description.en) fail('launcher.json: description.en is missing');
  var keys = {};
  (manifest.settings || []).forEach(function (s, i) {
    var where = 'launcher.json setting ' + (s.key || '#' + i);
    if (!s.key || keys[s.key]) fail(where + ': no key, or a key used twice');
    keys[s.key] = true;
    if (s.type === 'select') {
      var values = (s.options || []).map(function (o) { return o.value; });
      if (values.length < 2 || values.indexOf(s.default) === -1) fail(where + ': expected a select with two or more options and one of them as its default');
    } else if (s.type !== 'toggle' || typeof s.default !== 'boolean') fail(where + ': expected a toggle with a true or false default, or a select');
    ['label', 'help'].forEach(function (field) {
      var have = Object.keys(s[field] || {});
      if (!langs.length) langs = have;
      if (!same(have, langs)) fail(where + ': ' + field + ' has ' + have.length + ' languages, not the same ' + langs.length + ' as the first setting (missing: ' +
        langs.filter(function (l) { return have.indexOf(l) === -1; }).join(', ') + ')');
      have.forEach(function (l) { if (!String(s[field][l]).trim()) fail(where + ': ' + field + '.' + l + ' is empty'); });
    });
  });
}

// ---- index.html: its SETTINGS, WORDS and TEXT tables beside launcher.json.
var html = read('index.html');
function table(name, start, end) {
  var a = html.indexOf(start), b = html.indexOf(end, a);
  if (a === -1 || b === -1) { fail('index.html: cannot find ' + name); return null; }
  try { return vm.runInNewContext('(' + html.slice(a + start.length, b).replace(/^[\s\S]*?=\s*/, '').replace(/;\s*$/, '') + ')'); }
  catch (e) { fail('index.html: ' + name + ' does not parse: ' + e.message); return null; }
}
var SETTINGS = [];
try {
  var at = html.indexOf('var SETTINGS = ');
  SETTINGS = vm.runInNewContext(html.slice(at + 15, html.indexOf('];', at) + 1));
} catch (e) { fail('index.html: cannot read SETTINGS: ' + e.message); }
var WORDS = table('WORDS', '// WORDS>', '// <WORDS');
var TEXT = table('TEXT', '// TEXT>', '// <TEXT');
var TEXT_KEYS = vm.runInNewContext(html.match(/var TEXT_KEYS = (\[[\s\S]*?\]);/)[1]);
function bare(s) { return String(s).replace(/\.$/, ''); }
if (manifest) {
  var mkeys = manifest.settings.map(function (s) { return s.key; });
  var hkeys = SETTINGS.map(function (s) { return s[0]; });
  if (mkeys.join() !== hkeys.join()) fail('index.html SETTINGS keys (' + hkeys.join(', ') + ') differ from launcher.json (' + mkeys.join(', ') + ')');
  manifest.settings.forEach(function (s, i) {
    var row = SETTINGS[i];
    if (!row || row[0] !== s.key) return;
    if (row[1] !== s.label.en) fail(s.key + ': English label differs: index.html "' + row[1] + '", launcher.json "' + s.label.en + '"');
    if (row[2] !== bare(s.help.en)) fail(s.key + ': English help differs: index.html "' + row[2] + '", launcher.json "' + s.help.en + '"');
    // A select's choices: the same values in the same order, each labelled in
    // launcher.json with its TEXT message in every language.
    var options = row[4] || [];
    if (s.type === 'select' ? options.map(function (o) { return o[0]; }).join() !== s.options.map(function (o) { return o.value; }).join() : options.length)
      return fail(s.key + ': choices in index.html SETTINGS differ from launcher.json');
    if (TEXT) options.forEach(function (o, n) {
      var at = TEXT_KEYS.indexOf(o[1]);
      if (at === -1) return fail(s.key + ': choice ' + o[0] + ' names ' + o[1] + ', which is not in TEXT_KEYS');
      Object.keys(TEXT).forEach(function (l) {
        if (s.options[n].label[l] !== TEXT[l][at]) fail(s.key + ': choice ' + o[0] + ' in ' + l + ' is "' + s.options[n].label[l] + '" in launcher.json, "' + TEXT[l][at] + '" in TEXT');
      });
    });
  });
  if (WORDS) {
    var others = langs.filter(function (l) { return l !== 'en'; });
    if (!same(Object.keys(WORDS), others)) fail('index.html WORDS languages (' + Object.keys(WORDS).join(', ') + ') differ from launcher.json (' + others.join(', ') + ')');
    Object.keys(WORDS).forEach(function (l) {
      var w = WORDS[l];
      if (w.length !== 2 + 2 * manifest.settings.length) return fail('WORDS ' + l + ': ' + w.length + ' entries, expected ' + (2 + 2 * manifest.settings.length));
      manifest.settings.forEach(function (s, i) {
        if (s.label[l] !== undefined && w[2 + i * 2] !== s.label[l]) fail('WORDS ' + l + ' ' + s.key + ' label differs from launcher.json: "' + w[2 + i * 2] + '" / "' + s.label[l] + '"');
        if (s.help[l] !== undefined && w[3 + i * 2] !== bare(s.help[l])) fail('WORDS ' + l + ' ' + s.key + ' help differs from launcher.json: "' + w[3 + i * 2] + '" / "' + s.help[l] + '"');
      });
    });
  }
  if (TEXT) {
    if (!same(Object.keys(TEXT), langs)) fail('index.html TEXT languages (' + Object.keys(TEXT).join(', ') + ') differ from launcher.json (' + langs.join(', ') + ')');
    Object.keys(TEXT).forEach(function (l) {
      var t = TEXT[l];
      if (t.length !== TEXT_KEYS.length) return fail('TEXT ' + l + ': ' + t.length + ' entries, expected ' + TEXT_KEYS.length);
      t.forEach(function (s, i) { if (!String(s).trim()) fail('TEXT ' + l + ' ' + TEXT_KEYS[i] + ' is empty'); });
      if (t[TEXT_KEYS.indexOf('cannotOpen')].indexOf('%s') === -1) fail('TEXT ' + l + ' cannotOpen has no %s for the name');
    });
  }
}

// ---- The water's nine pictures, and nothing referenced that is not there.
for (var b = 0; b <= 8; b++) if (!fs.existsSync(path.join(ROOT, 'bg', b + '.jpg'))) fail('bg/' + b + '.jpg is missing');
if (!fs.existsSync(path.join(ROOT, 'bg', 'surface.jpg'))) fail('bg/surface.jpg is missing');

// ---- ES5, as Glasshouse's launcher guide asks.
var gh = process.env.GLASSHOUSE || path.join(ROOT, '..', 'glasshouse');
var es5 = path.join(gh, 'scripts', 'check-es5.py');
if (fs.existsSync(es5)) {
  var r = child.spawnSync('python3', [es5, path.join(ROOT, 'index.html')], { encoding: 'utf8' });
  if (r.status !== 0) fail('ES5 check failed:\n' + (r.stdout || '') + (r.stderr || ''));
  else notes.push((r.stdout || '').trim());
} else notes.push('ES5 not checked: no ' + es5 + ' (set GLASSHOUSE to a Glasshouse checkout)');

if (problems.length) {
  console.error('Abyss check found ' + problems.length + ' problem' + (problems.length > 1 ? 's' : '') + ':\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('Abyss ' + manifest.version + ' checked: ' + manifest.settings.length + ' settings and ' + TEXT_KEYS.length + ' messages in ' + langs.length + ' languages.');
notes.forEach(function (n) { console.log(n); });
