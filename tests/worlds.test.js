// The kids' worlds (web/worldkit.js with bricks.js, tunes.js and dinos.js) without a screen: the words, every place
// played with random presses for a long while and drawn on a stand-in canvas, the kind rules (coins only go up),
// a save per person, notes left on a visit, and the Rainbow Gate between the worlds.
// node tests/worlds.test.js
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var store = {};
var people = [{id: 'k1', name: 'Aroha'}, {id: 'k2', name: 'Nikau'}];
var who = people[0];
var sandbox = {
  window: {localStorage: {getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }}},
  I18N: {lang: 'en'},
  tr: function (pt, en) { return en; },
  TV: {keys: {left: 37, up: 38, right: 39, down: 40, ok: 13, back: 461}},
  UI: {}, Math: Math, Date: Date, JSON: JSON, console: console, setTimeout: setTimeout
};
sandbox.window.I18N = sandbox.I18N;
sandbox.Scores = {who: function () { return who; }, people: function () { return people; }, solo: function () { return true; }};
sandbox.window.Scores = sandbox.Scores;
vm.createContext(sandbox);
var FILES = ['worldkit.js', 'candy.js', 'bricks.js', 'tunes.js', 'dinos.js', 'guides.js'].filter(function (f) { return fs.existsSync(path.join(__dirname, '..', 'web', f)); });
FILES.forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'web', f), 'utf8'), sandbox, {filename: f});
  // In a browser every script's globals are on window; Candy Land looks there for the gate.
  if (f === 'worldkit.js') sandbox.window.WorldKit = sandbox.WorldKit;
});
['Candy', 'Bricks', 'Tunes', 'Dinos'].forEach(function (n) { if (sandbox[n]) sandbox.window[n] = sandbox[n]; });
var K = sandbox.WorldKit, Guides = sandbox.Guides, travelled = null, travelledAs = null;
K.travel = function (to, after, as) { travelled = to; travelledAs = as; return true; };
var LEFT = 37, UP = 38, RIGHT = 39, DOWN = 40, OK = 13;

var failed = 0, passed = 0;
function check(name, ok) {
  if (ok) passed++;
  else { failed++; console.log('FAIL ' + name); }
}
var wseed = 5;
/** Walks the map with random arrows until it reaches place i (every place must be reachable). */
function walkTo(R, i) {
  var dirs = [LEFT, RIGHT, UP, DOWN];
  for (var g = 0; g < 300 && R.state().here !== i; g++) {
    wseed = (wseed * 16807) % 2147483647;
    R.press(dirs[wseed % 4]);
    for (var s = 0; s < 30; s++) R.step(0.03);
  }
  return R.state().here === i;
}
function five(t) { return Array.isArray(t) && t.length === 5 && t.every(function (s) { return typeof s === 'string' && s.length > 0; }); }
function noDash(t) { return t.every(function (s) { return s.indexOf('\u2014') < 0 && s.indexOf('\u2013') < 0; }); }

var bad = 0;
var ctx = new Proxy({}, {
  get: function (o, k) {
    if (k in o) return o[k];
    if (k === 'measureText') return function (s) { return {width: String(s).length * 12}; };
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return function () { return {addColorStop: function () {}}; };
    return function () { for (var i = 0; i < arguments.length; i++) if (typeof arguments[i] === 'number' && !isFinite(arguments[i])) bad++; };
  },
  set: function (o, k, v) { o[k] = v; return true; }
});

// The shared words.
for (var wk in K.words) check('kit word ' + wk + ' in five languages', five(K.words[wk]) && noDash(K.words[wk]));
K.cheers.concat(K.kind).forEach(function (t) { check('"' + t[1] + '" in five languages', five(t) && noDash(t)); });
K.worlds.forEach(function (w) { check(w.id + ' has a name in five languages', five(w.name) && noDash(w.name)); });
check('a person\'s key is per world', K.keyFor('bricks', {id: 'a b!'}) === 'btv.bricks.ab' && K.keyFor('tunes', null) === 'btv.tunes');
check('the same key as Candy Land', !sandbox.Candy || K.keyFor('candy', {id: 'k1'}) === sandbox.Candy.rules.keyOf({id: 'k1'}));

var GAMES = [{id: 'bricks', G: sandbox.Bricks}, {id: 'tunes', G: sandbox.Tunes}, {id: 'dinos', G: sandbox.Dinos}].filter(function (g) { return g.G; });
check('at least one world', GAMES.length > 0);

GAMES.forEach(function (g) {
  var R = g.G.rules, id = g.id, def = R.def;
  R.useContext(ctx);
  R.words().forEach(function (t, i) { check(id + ' word ' + i + ' in five languages', five(t) && noDash(t)); });
  R.PLACES.forEach(function (p) { check(id + ' ' + p.id + ' has a name and says what it is', five(p.name) && five(p.about) && noDash(p.name) && noDash(p.about)); });
  def.friends.forEach(function (f) { check(id + ' friend ' + f.id + ' has a kind', five(f.kind) && noDash(f.kind) && typeof f.name === 'string'); });
  def.hello.forEach(function (t) { check(id + ' hello has the name', five(t) && t.every(function (s) { return s.indexOf('{n}') >= 0; })); });
  check(id + ' has ten kind notes', def.notes.length === 10 && def.notes.every(function (t) { return five(t) && noDash(t); }));
  check(id + ' has stickers', def.stickers.length >= 4);
  check(id + ' friends come in order', def.friends.every(function (f, i) { return !i || f.at > def.friends[i - 1].at; }) && def.friends[0].at === 0);
  check(id + ' has a How to play guide', !!Guides && Guides.has(id));
  // Every place says what to do out loud as you go in (ADR 0115).
  R.PLACES.forEach(function (p) {
    if (p.kit) return;
    var t = typeof p.talk === 'function' ? p.talk({s: {}, L: function (x) { return x[1]; }}) : p.talk;
    check(id + ' ' + p.id + ' says what to do', typeof t === 'string' ? t.length > 10 : five(t) && noDash(t));
  });

  // Every place, played with random presses for a long while, with Back now and then; coins never go down.
  who = people[0];
  store = {};
  R.begin();
  check(id + ' starts on the map', R.state().scene === 'map' && R.state().key === 'btv.' + id + '.k1');
  var keys = [LEFT, RIGHT, UP, DOWN, OK, OK, OK], seed = 11, lastCoins = 0, down = false;
  function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  R.PLACES.forEach(function (p, pi) {
    if (p.id === 'gate') return;
    // Walk there: back to the map, then enter that place directly.
    while (R.state().scene !== 'map') R.back();
    var st = R.state();
    check(id + ' can walk to ' + p.id, walkTo(R, pi));
    R.press(OK);
    check(id + ' goes into ' + p.id, R.state().scene === p.id || p.id === 'visit' && (R.state().scene === 'visit' || R.state().scene === 'mail'));
    for (var n = 0; n < 1500; n++) {
      R.press(keys[Math.floor(rand() * keys.length)]);
      for (var f = 0; f < 3; f++) R.step(0.04 + rand() * 0.04);
      if (n % 7 === 0) R.render();
      if (R.state().save.coins < lastCoins) down = true;
      lastCoins = R.state().save.coins;
      if (R.state().scene === 'map' || R.state().scene === 'friend') { R.press(OK); R.press(OK); }
    }
    R.render();
  });
  check(id + ' coins never went down', !down);
  check(id + ' earned some coins', R.state().save.coins > 20);
  check(id + ' drew without a bad number', bad === 0);
  R.back(); R.back(); R.back();
  check(id + ' saved', JSON.parse(store['btv.' + id + '.k1']).coins === R.state().save.coins);

  // A save that is broken in every way comes back clean.
  store['btv.' + id + '.k1'] = JSON.stringify({coins: -5, friends: 'x', notes: [{note: 99, sticker: -1, from: 7}, null, 'x'], builds: 'no', models: [1], song: 'x', dinos: 7, eggs: {}});
  R.begin();
  var cs = R.state().save;
  check(id + ' broken save cleaned', cs.coins === 0 && cs.friends >= 1 && cs.notes.length === 1 && cs.notes[0].note === 0 && cs.notes[0].from === '');
  for (var t2 = 0; t2 < 200; t2++) { R.press(keys[t2 % keys.length]); R.step(0.05); R.render(); }
  check(id + ' plays on after a broken save', bad === 0);

  // A visit: Nikau leaves Aroha a note, and Aroha reads it first thing.
  store = {};
  who = people[0]; R.begin(); R.press(RIGHT); R.step(1); R.back();
  who = people[1]; R.begin();
  var vi = 0; R.PLACES.forEach(function (p, i) { if (p.id === 'visit') vi = i; });
  walkTo(R, vi);
  R.press(OK);
  check(id + ' visit lists Aroha', R.state().scene === 'visit' && R.state().visit.list.length === 1);
  R.press(RIGHT); R.press(OK); R.press(RIGHT); R.press(OK); R.press(OK);
  var left = JSON.parse(store['btv.' + id + '.k1']);
  check(id + ' note left in Aroha\'s save', left.notes.length === 1 && left.notes[0].from === 'Nikau' && left.notes[0].note === 1 && !left.notes[0].seen);
  check(id + ' the gate shows a note waiting', K.unseen(id, people[0]) === 1);
  who = people[0]; R.begin();
  check(id + ' Aroha reads it first', R.state().scene === 'mail');
  R.press(OK);
  check(id + ' then the map, note kept', R.state().scene === 'map' && R.state().save.notes[0].seen && JSON.parse(store['btv.' + id + '.k1']).notes[0].seen);

  // The Rainbow Gate lists the other worlds and says which to go to.
  var gi = 0; R.PLACES.forEach(function (p, i) { if (p.id === 'gate') gi = i; });
  check(id + ' can walk to the gate', walkTo(R, gi));
  R.press(OK);
  var gate = R.state().gate;
  check(id + ' gate lists the other worlds', R.state().scene === 'gate' && gate.list.length >= 1 && gate.list.every(function (e) { return e.world.id !== id; }));
  R.render();
  travelled = null; R.press(OK);
  check(id + ' gate goes to that world', travelled === gate.list[0].world.id && R.state().travelling === null);
  R.back();
});

// Candy Land has the gate too, and it goes to the other worlds from there.
var C = sandbox.Candy.rules;
C.useContext(ctx);
var cg = -1; C.PLACES.forEach(function (p, i) { if (p.id === 'gate') cg = i; });
check('Candy Land has the Rainbow Gate', cg >= 0);
who = people[0]; store = {};
C.begin();
check('Candy Land can walk to the gate', walkTo(C, cg));
C.press(OK);
check('Candy Land opens the gate', C.state().scene === 'gate' && C.state().gate.list.length === GAMES.length);
C.render();
check('Candy Land draws the gate', bad === 0);
C.press(OK);
check('Candy Land travels', C.state().travelling === GAMES[0].id);
C.back();
check('Back from the gate goes to the map', C.state().scene === 'map');

// The Dino World, for a child who can't read yet (ADR 0115): it says each place and what to do, then says it again
// when nothing is pressed for a while.
(function () {
  var D = sandbox.Dinos;
  if (!D) return;
  var R = D.rules;
  check('Dino World is for children who can\'t read', R.def.young === true);
  check('Brick and Music World are not', (!sandbox.Bricks || !sandbox.Bricks.rules.def.young) && (!sandbox.Tunes || !sandbox.Tunes.rules.def.young));
  who = people[0]; store = {};
  R.begin();
  while (R.state().scene !== 'map') R.back();
  R.press(RIGHT);
  for (var i = 0; i < 30; i++) R.step(0.03);
  var said = R.state().said, p = R.PLACES[R.state().here];
  check('arriving says the place, what it is and which button', said.indexOf(p.name[1]) >= 0 && said.indexOf(p.about[1]) >= 0 && said.indexOf('middle button') >= 0);
  walkTo(R, 0); R.press(OK);
  check('going in says what to do', R.state().scene === 'dig' && R.state().said.indexOf('arrows') >= 0);
  for (i = 0; i < 100; i++) R.step(0.05);
  check("the help fades", R.state().said === "");
  for (i = 0; i < 90; i++) R.step(0.05);
  check('quiet for a while: it says what to do again', R.state().said.indexOf('arrows') >= 0);
  // Five empty digs: a bone sparkles.
  var s = R.state().place, misses = 0;
  for (i = 0; i < s.cells.length && misses < 5; i++) {
    if (s.cells[i].bone) continue;
    s.cx = i % 10; s.cy = Math.floor(i / 10); R.press(OK); misses++;
  }
  check('after five empty digs, a bone sparkles', s.hint >= 0 && s.cells[s.hint].bone && !s.cells[s.hint].dug);
  R.render();
})();

// The volcano wakes once the other four Dino World games are played, and every game has levels (ADR 0116).
(function () {
  var D = sandbox.Dinos;
  if (!D) return;
  var R = D.rules, vi = -1;
  R.PLACES.forEach(function (p, i) { if (p.id === 'volcano') vi = i; });
  check('the Dino World has a volcano', vi >= 0);
  check('levels go 1 to 5, up every two goes', R.level(0) === 1 && R.level(1) === 1 && R.level(2) === 2 && R.level(8) === 5 && R.level(50) === 5);
  who = people[0]; store = {};
  R.begin();
  while (R.state().scene !== 'map') R.back();
  check('the volcano starts asleep', !R.volcanoAwake(R.state().save));
  walkTo(R, vi);
  for (var i = 0; i < 30; i++) R.step(0.03);
  check('arriving at the sleeping volcano says how to wake it', R.state().said.indexOf('asleep') >= 0);
  R.press(OK);
  check('a sleeping volcano can\'t be gone into', R.state().scene === 'map');
  R.render();
  check('the sleeping volcano draws', bad === 0);
  var sv = R.state().save;
  sv.digs = 1; sv.dashes = 1; sv.webs = 1;
  // Hatch an egg: the fourth game, which wakes the volcano.
  walkTo(R, 3); R.press(OK);
  check('in the nest', R.state().scene === 'nest');
  for (i = 0; i < 12 && !sv.hatched; i++) R.press(OK);
  check('an egg hatched', sv.hatched === 1);
  check('the volcano woke and said so', R.volcanoAwake(sv) && sv.volcanoSeen && R.state().said.indexOf('volcano has woken') >= 0);
  while (R.state().scene !== 'map') R.back();
  R.render();
  walkTo(R, vi); R.press(OK);
  check('the awake volcano can be gone into', R.state().scene === 'volcano' && R.state().said.indexOf('basket') >= 0);
  var g = R.state().place, coins = sv.coins;
  // Stand under every gem: move to its lane as it comes down.
  for (i = 0; i < 1200 && !g.done; i++) {
    var next = null;
    for (var n = 0; n < g.things.length; n++) if (!next || g.things[n].k > next.k) next = g.things[n];
    if (next && next.lane < g.lane) R.press(LEFT); else if (next && next.lane > g.lane) R.press(RIGHT);
    R.step(0.05);
    if (i % 9 === 0) R.render();
  }
  check('Volcano Catch ends', g.done && sv.volcanos === 1);
  check('gems were caught', g.got > 5 && sv.coins > coins);
  check('Volcano Catch draws', bad === 0);
  R.press(OK);
  check('OK plays the volcano again', R.state().scene === 'volcano' && !R.state().place.done);
  // A second go is level 2, said out loud.
  sv.volcanos = 1;
  var h = R.state().place; h.t = 99; h.things = [];
  R.step(0.05);
  check('two goes: level up, said out loud', sv.volcanos === 2 && R.state().said.indexOf('Level 2') >= 0);
  R.press(OK);
  check('level 2 is a bit quicker', R.state().place.lvl === 2);
  R.render();
  // Webs count when they're finished, not when you leave.
  while (R.state().scene !== 'map') R.back();
  var webs = sv.webs;
  walkTo(R, 2); R.press(OK); R.back();
  check('leaving a web unfinished doesn\'t count it', sv.webs === webs);
  check('a saved volcano comes back', JSON.parse(store['btv.dinos.k1']).volcanos === 2 && R.tidy(JSON.parse(store['btv.dinos.k1'])).volcanoSeen === true);
})();

// The mailbox stands out, with how many notes are waiting.
(function () {
  GAMES.forEach(function (g) {
    var R = g.G.rules;
    who = people[0]; store = {};
    store['btv.' + g.id + '.k1'] = JSON.stringify({coins: 5, friends: 1, notes: [{from: 'Nikau', note: 1, sticker: 0, at: 1, seen: true}, {from: 'Nikau', note: 2, sticker: 1, at: 2, seen: false}]});
    R.begin();
    while (R.state().scene !== 'map') R.back();
    for (var i = 0; i < 20; i++) { R.step(0.05); R.render(); }
    check(g.id + ' draws the big mailbox', bad === 0);
  });
})();

// Visiting another world keeps your own character (ADR 0116).
(function () {
  var D = sandbox.Dinos, B = sandbox.Bricks;
  if (!D || !B) return;
  who = people[0]; store = {};
  D.rules.begin(null, 'bricks');
  check('a visitor from Brick World stays themselves', D.rules.state().guest === 'bricks');
  for (var i = 0; i < 20; i++) { D.rules.step(0.05); D.rules.render(); }
  check('the visitor draws', bad === 0);
  var gi = 0; D.rules.PLACES.forEach(function (p, n) { if (p.id === 'gate') gi = n; });
  while (D.rules.state().scene !== 'map') D.rules.back();
  walkTo(D.rules, gi); D.rules.press(OK); travelled = null; travelledAs = null; D.rules.press(OK);
  check('going on through the gate keeps who you are', travelledAs === 'bricks');
  D.rules.back();
  D.rules.begin();
  check('at home you are yourself', D.rules.state().guest === null);
  D.rules.begin(null, 'dinos');
  check('your own world is not a visit', D.rules.state().guest === null);
  var C = sandbox.Candy.rules;
  C.begin(null, 'dinos');
  check('Candy Land keeps a visitor too', C.guest() === 'dinos');
  for (i = 0; i < 20; i++) { C.step(0.05); C.render(); }
  check('a visitor in Candy Land draws', bad === 0);
  check('a character draws from any world', K.character(ctx, 'candy', 100, 100, 0.4, 1, 1, false) && K.character(ctx, 'tunes', 100, 100, 0.4, 1, 1, true));
  C.back();
})();

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
