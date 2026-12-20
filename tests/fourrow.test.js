// Four in a row (web/fourrow.js, ADR 0118) without a screen: the rules, Kea the robot, two of you on one TV, and two
// TVs playing each other through a stand-in Beyond Family that keeps games the way server/tvWorlds.ts does.
// node tests/fourrow.test.js
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var failed = 0, passed = 0;
function check(name, ok) { if (ok) passed++; else { failed++; console.log('FAIL ' + name); } }
var LEFT = 37, RIGHT = 39, DOWN = 40, OK = 13;
function five(t) { return Array.isArray(t) && t.length === 5 && t.every(function (s) { return typeof s === 'string' && s.length > 0 && s.indexOf('\u2014') < 0; }); }

// MARK: - A stand-in Beyond Family for games

var games = [], waiting = [], ids = 0, tvs = {lounge: 'Lounge', bedroom: 'Nikau\'s room'};
function out(m, tv, after) {
  return {id: m.id, game: m.game, state: m.state, you: m.host === tv ? 'host' : m.guest === tv ? 'guest' : null, host: m.hostName, guest: m.guestName || '',
    moves: m.moves.filter(function (x) { return x.n > after; })};
}
function changed() { var w = waiting; waiting = []; w.forEach(function (f) { f(); }); }
function server(tv, method, p, body, done) {
  var m, g;
  if (method === 'POST' && p === '/tv/play') {
    games.forEach(function (x) { if (x.host === tv && x.state === 'open') x.state = 'over'; });
    g = {id: 'm' + (++ids), game: body.game, host: tv, hostName: body.member === 'T' ? 'Aroha' : tvs[tv], state: 'open', moves: []};
    games.push(g);
    return done(null, out(g, tv, 0));
  }
  if (method === 'GET' && (m = /^\/tv\/play\/open\?game=(\w+)$/.exec(p))) {
    return done(null, {games: games.filter(function (x) { return x.state === 'open' && x.host !== tv && x.game === m[1]; }).map(function (x) { return {id: x.id, game: x.game, host: x.hostName, tv: tvs[x.host]}; })});
  }
  if ((m = /^\/tv\/play\/(m\d+)(\/\w+)?(\?.*)?$/.exec(p))) {
    g = games.filter(function (x) { return x.id === m[1]; })[0];
    if (!g) return done({status: 404});
    var what = m[2] || '';
    if (what === '/join') {
      if (g.state !== 'open' || g.host === tv) return done({status: 409});
      g.guest = tv; g.guestName = body.member === 'M' ? 'Nikau' : tvs[tv]; g.state = 'on'; changed();
      return done(null, out(g, tv, 0));
    }
    var side = g.host === tv ? 'host' : g.guest === tv ? 'guest' : null;
    if (what === '/move') {
      if (!side) return done({status: 403});
      if (g.state !== 'on') return done({status: 409});
      g.moves.push({n: g.moves.length + 1, by: side, move: body.move, at: Date.now()}); changed();
      return done(null, out(g, tv, g.moves.length - 1));
    }
    if (what === '/end') { g.state = 'over'; changed(); return done(null, {ok: true}); }
    var after = Number((/after=(\d+)/.exec(p) || [])[1] || 0);
    var answer = function () { done(null, out(g, tv, after)); };
    // Waits for news like the real one, but never longer than a moment here.
    if (g.state !== 'over' && !g.moves.some(function (x) { return x.n > after; })) { var once = false, go = function () { if (!once) { once = true; answer(); } }; waiting.push(go); setTimeout(go, 40); return; }
    return answer();
  }
  done({status: 404});
}

// MARK: - A TV

function makeTv(name, linked, person) {
  var store = {}, said = [];
  var sandbox = {
    window: {localStorage: {getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }}},
    I18N: {lang: 'en'}, tr: function (pt, en) { return en; }, UI: {}, Math: Math, Date: Date, JSON: JSON, console: console,
    setTimeout: setTimeout, clearTimeout: clearTimeout, TV: {keys: {back: 461}}
  };
  sandbox.window.I18N = sandbox.I18N;
  var points = [];
  sandbox.Scores = sandbox.window.Scores = {who: function () { return person; }, solo: function (g, n) { points.push([g, n]); return true; }};
  sandbox.Family = sandbox.window.Family = {linked: function () { return linked; }, talk: function (m, p, b, d) { setTimeout(function () { server(name, m, p, b, d); }, 1); }};
  vm.createContext(sandbox);
  ['link.js', 'fourrow.js'].forEach(function (f) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'web', f), 'utf8'), sandbox, {filename: f});
    if (f === 'link.js') sandbox.window.Link = sandbox.Link;
  });
  return {R: sandbox.FourRow.rules, points: points};
}
function settle(ms) { return new Promise(function (r) { setTimeout(r, ms || 150); }); }
function fall(R) { for (var i = 0; i < 60; i++) R.step(0.05); }

// MARK: - The rules

var R = makeTv('x', false, null).R;
for (var w in R.WORDS) check('"' + R.WORDS[w][1] + '" in five languages', five(R.WORDS[w]));
var b = R.empty();
check('seven across, six up', b.length === 7 && b[0].length === 6);
for (var i = 0; i < 6; i++) R.drop(b, 0, i % 2);
check('a full column takes no more', R.landing(b, 0) === -1 && R.drop(b, 0, 0) === -1 && R.landing(b, 9) === -1 && R.landing(b, 1.5) === -1);
check('no four yet', R.line(b) === null);
b = R.empty(); [0, 1, 2, 3].forEach(function (c) { R.drop(b, c, 1); });
check('four across', !!R.line(b) && R.line(b).length === 4);
b = R.empty(); for (i = 0; i < 4; i++) R.drop(b, 5, 0);
check('four up', !!R.line(b));
b = R.empty(); R.drop(b, 0, 0); R.drop(b, 1, 1); R.drop(b, 1, 0); R.drop(b, 2, 1); R.drop(b, 2, 1); R.drop(b, 2, 0); R.drop(b, 3, 1); R.drop(b, 3, 1); R.drop(b, 3, 1); R.drop(b, 3, 0);
check('four slanting up', !!R.line(b));
b = R.empty(); R.drop(b, 3, 0); R.drop(b, 2, 1); R.drop(b, 2, 0); R.drop(b, 1, 1); R.drop(b, 1, 1); R.drop(b, 1, 0); R.drop(b, 0, 1); R.drop(b, 0, 1); R.drop(b, 0, 1); R.drop(b, 0, 0);
check('four slanting down', !!R.line(b));
b = R.empty(); for (var c = 0; c < 7; c++) for (var r = 0; r < 6; r++) b[c][r] = ((c >> 1) + r) % 2;
check('a full board is full', R.full(b));
var s = 5; function rnd() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
b = R.empty(); [0, 1, 2].forEach(function (c) { R.drop(b, c, 1); });
check('Kea takes a win', R.robot(b, 1, rnd, 0) === 3);
b = R.empty(); [4, 5, 6].forEach(function (c) { R.drop(b, c, 0); });
check('Kea stops yours', R.robot(b, 1, rnd, 0) === 3);
check('whose turn: the starter first', R.turnOf(R.empty(), 1) === 1 && R.turnOf(b, 0) === 1);

// Kea against random presses, many times: always a legal move, always an end.
var ended = 0;
for (var game = 0; game < 40; game++) {
  b = R.empty(); var side = game % 2, guard = 0;
  while (!R.line(b) && !R.full(b) && guard++ < 50) { var col = side ? R.robot(b, 1, rnd, 0.3) : Math.floor(rnd() * 7); if (R.landing(b, col) >= 0) { R.drop(b, col, side); side = 1 - side; } }
  if (R.line(b) || R.full(b)) ended++;
}
check('every game against Kea ends', ended === 40);

// MARK: - On one TV

(async function () {
  var one = makeTv('one', false, {id: 'bf-M', name: 'Nikau', kid: true}).R;
  var bad = 0;
  var ctx = new Proxy({}, {get: function (o, k) { if (k in o) return o[k]; if (k === 'measureText') return function (t) { return {width: String(t).length * 14}; };
    return function () { for (var a = 0; a < arguments.length; a++) if (typeof arguments[a] === 'number' && !isFinite(arguments[a])) bad++; }; }, set: function (o, k, v) { o[k] = v; return true; }});
  one.useContext(ctx);
  one.begin();
  check('three pictures to pick from, said out loud', one.state().scene === 'pick' && /How shall we play/.test(one.said()));
  one.render();
  one.press(RIGHT);
  check('each picture says what it is', one.said() === 'Two of us here');
  one.press(OK);
  check('two of us: the board, and whose turn', one.state().scene === 'play' && /Your turn, Nikau/.test(one.said()));
  one.press(OK); fall(one); one.render();
  check('the disc lands at the bottom', one.state().board[3][0] === 0);
  check('then the other colour\'s turn, on the same remote', /Your turn, Player 2/.test(one.said()));
  // Nikau builds four up the middle, Player 2 plays beside him.
  for (var t = 0; t < 3; t++) { one.press(RIGHT); one.press(OK); fall(one); one.press(LEFT); one.press(OK); fall(one); }
  check('four in a row wins, said out loud', one.state().scene === 'over' && /Nikau wins/.test(one.said()));
  one.render();
  one.press(OK);
  check('OK plays again, the other colour first', one.state().scene === 'play' && one.state().starter === 1);
  check('Back goes to the pictures', one.back() === true && one.state().scene === 'pick');
  check('and from there out of the game', one.back() === false);
  check('nothing drawn with a bad number', bad === 0);

  // Against Kea: it moves by itself.
  one.begin(); one.press(OK);
  check('against Kea', one.state().mode === 'robot' && one.state().names[1] === 'Kea');
  one.press(OK); fall(one);
  await settle(1100); fall(one);
  var discs = 0; one.state().board.forEach(function (col) { col.forEach(function (x) { if (x >= 0) discs++; }); });
  check('Kea answers', discs === 2 && /Your turn/.test(one.said()));

  // Another TV, on a TV nobody linked: says how to set it up, and calls nobody.
  one.begin(); one.press(LEFT); one.press(OK);
  check('not linked: a grown-up links it in Settings', one.state().scene === 'note' && /links this TV to Beyond Family/.test(one.said()));
  one.press(OK);
  check('OK goes back to the pictures', one.state().scene === 'pick');

  // MARK: - Two TVs

  var lounge = makeTv('lounge', true, {id: 'bf-T', name: 'Aroha', kid: true, family: 'T'}), bedroom = makeTv('bedroom', true, {id: 'bf-M', name: 'Nikau', kid: true, family: 'M'});
  var A = lounge.R, B = bedroom.R;
  A.begin(); A.press(LEFT); A.press(OK);
  await settle();
  check('the first TV waits for the other', A.state().scene === 'wait' && A.state().role === 'host' && /Waiting for the other TV/.test(A.said()));
  B.begin(); B.press(LEFT); B.press(OK);
  await settle(300);
  check('the second TV joins it', B.state().scene === 'play' && B.state().role === 'guest');
  check('and the first one starts too', A.state().scene === 'play');
  check('each TV knows who it plays', A.state().names[1] === 'Nikau' && B.state().names[0] === 'Aroha');
  check('Aroha goes first', /Your turn, Aroha/.test(A.said()) && /Aroha's turn/.test(B.said()));
  B.press(OK); fall(B);
  check('it isn\'t Nikau\'s turn yet: nothing drops', B.state().board[3][0] === -1);
  // Aroha plays up the middle, Nikau beside her.
  for (var turn = 0; turn < 4; turn++) {
    A.press(OK); fall(A);
    await settle(); fall(B);
    if (A.state().scene === 'over') break;
    B.press(LEFT); B.press(OK); fall(B);
    await settle(); fall(A);
  }
  check('every move reached the other TV', JSON.stringify(A.state().board) === JSON.stringify(B.state().board));
  check('Aroha wins on both TVs', A.state().scene === 'over' && B.state().scene === 'over' && /Aroha wins/.test(A.said()) && /Aroha wins/.test(B.said()));
  check('a win against another TV goes on her scoreboard', lounge.points.length === 1 && bedroom.points.length === 0);
  B.press(OK);
  await settle();
  check('OK on either TV starts the next one on both', A.state().scene === 'play' && B.state().scene === 'play' && A.state().round === 1 && B.state().round === 1);
  check('Nikau goes first this time', /Your turn, Nikau/.test(B.said()));
  B.back();
  await settle(300);
  check('leaving on one TV ends it on the other', A.state().scene === 'note' && /other TV left/.test(A.said()));

  // Both pressed at the same moment: both open a game, and one joins the other.
  games = [];
  A.begin(); B.begin();
  A.press(LEFT); B.press(LEFT); A.press(OK); B.press(OK);
  await settle(3600);
  check('pressed together, they still find each other', A.state().scene === 'play' && B.state().scene === 'play');
  A.back(); await settle(200);

  console.log(passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})();
