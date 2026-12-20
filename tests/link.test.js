// Notes and games between the house's TVs (web/link.js, ADR 0117), with two TVs and a stand-in Beyond Family that
// keeps notes, saves and games the way server/tvWorlds.ts does. A note Aroha leaves in Nikau's Dino World on the
// lounge TV is waiting for him on his bedroom TV, read out once, and read on both. A TV nobody linked keeps it all
// to itself, as before. node tests/link.test.js
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var failed = 0, passed = 0;
function check(name, ok) { if (ok) passed++; else { failed++; console.log('FAIL ' + name); } }
var LEFT = 37, UP = 38, RIGHT = 39, DOWN = 40, OK = 13;

var M = '11111111-1111-4111-8111-111111111111', T = '22222222-2222-4222-8222-222222222222';
var people = [{id: 'bf-' + M, name: 'Nikau', kid: true, family: M}, {id: 'bf-' + T, name: 'Aroha', kid: true, family: T}];

// MARK: - A stand-in Beyond Family, one household

var house = {notes: [], saves: [], matches: [], calls: []};
function server(tv, method, p, body, done) {
  house.calls.push(method + ' ' + p);
  var m;
  if (method === 'GET' && (m = /^\/tv\/worlds\/([a-z]+)$/.exec(p))) {
    var notes = house.notes.filter(function (n) { return n.world === m[1]; }).map(function (n) { return {id: n.ref, to: n.to, from: n.from, note: n.note, sticker: n.sticker, at: n.at, seen: n.seen}; });
    return done(null, {notes: notes, saves: house.saves.filter(function (s) { return s.world === m[1]; })});
  }
  if (method === 'POST' && (m = /^\/tv\/worlds\/([a-z]+)\/notes$/.exec(p))) {
    if (!house.notes.some(function (n) { return n.ref === body.ref; })) {
      var from = people.filter(function (x) { return x.family === body.from; })[0];
      house.notes.push({ref: body.ref, world: m[1], to: body.to, from: from ? from.name : '', note: body.note, sticker: body.sticker, at: Date.now(), seen: false});
    }
    return done(null, {ok: true});
  }
  if (method === 'POST' && (m = /^\/tv\/worlds\/notes\/([A-Za-z0-9]+)\/seen$/.exec(p))) {
    house.notes.forEach(function (n) { if (n.ref === m[1]) n.seen = true; });
    return done(null, {ok: true});
  }
  if (method === 'POST' && (m = /^\/tv\/worlds\/([a-z]+)\/save$/.exec(p))) {
    house.saves = house.saves.filter(function (s) { return !(s.world === m[1] && s.member === body.member); });
    house.saves.push({world: m[1], member: body.member, save: body.save, at: Date.now()});
    return done(null, {ok: true});
  }
  done({status: 404});
}

// MARK: - A TV: its own storage, its own people, the same house

function makeTv(name, linked) {
  var store = {}, who = people[0];
  var sandbox = {
    window: {localStorage: {getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }}},
    I18N: {lang: 'en'}, tr: function (pt, en) { return en; },
    TV: {keys: {left: 37, up: 38, right: 39, down: 40, ok: 13, back: 461}},
    UI: {}, Math: Math, Date: Date, JSON: JSON, console: console,
    // The save copy waits a few seconds on a real TV; here it goes at once.
    setTimeout: function (f) { f(); return 0; }, clearTimeout: function () {}
  };
  sandbox.window.I18N = sandbox.I18N;
  sandbox.Scores = {who: function () { return who; }, people: function () { return people; }, solo: function () { return true; }};
  sandbox.window.Scores = sandbox.Scores;
  sandbox.Family = sandbox.window.Family = {linked: function () { return linked; }, talk: function (m, p, b, d) { server(name, m, p, b, d); }};
  vm.createContext(sandbox);
  ['link.js', 'worldkit.js', 'candy.js', 'dinos.js'].forEach(function (f) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'web', f), 'utf8'), sandbox, {filename: f});
    if (f === 'link.js') sandbox.window.Link = sandbox.Link;
    if (f === 'worldkit.js') sandbox.window.WorldKit = sandbox.WorldKit;
  });
  sandbox.window.Candy = sandbox.Candy; sandbox.window.Dinos = sandbox.Dinos;
  return {store: store, sandbox: sandbox, as: function (p) { who = p; }, Link: sandbox.Link, R: sandbox.Dinos.rules};
}

var wseed = 5;
function walkTo(R, i) {
  var dirs = [LEFT, RIGHT, UP, DOWN];
  for (var g = 0; g < 300 && R.state().here !== i; g++) {
    wseed = (wseed * 16807) % 2147483647;
    R.press(dirs[wseed % 4]);
    for (var s = 0; s < 30; s++) R.step(0.03);
  }
  return R.state().here === i;
}
function placeIndex(R, id) { var at = -1; R.PLACES.forEach(function (p, i) { if (p.id === id) at = i; }); return at; }

// MARK: - The rules without a screen

var L = makeTv('lounge', true).Link;
check('a family member is their Beyond Family id', L.member(people[0]) === M && L.member({id: 'bf-' + T}) === T);
check('somebody only on this TV, or the whole family, has none', L.member({id: 'p1', name: 'Guest'}) === '' && L.member({id: 'together', together: true}) === '');
var r1 = L.ref(), r2 = L.ref();
check('a note\'s own name is made on the TV', /^[A-Za-z0-9]{16}$/.test(r1) && r1 !== r2);
var merged = L.mergeNotes([{from: 'Aroha', note: 1, sticker: 0, at: 5, seen: false, ref: 'aaaaaaaa'}],
  [{id: 'aaaaaaaa', to: M, from: 'Aroha', note: 1, sticker: 0, at: 5, seen: true}, {id: 'bbbbbbbb', to: M, from: 'Manaia', note: 2, sticker: 3, at: 9, seen: false}, {id: 'cccccccc', to: T, note: 0, sticker: 0, at: 9}], M, 12);
check('a note from another TV arrives, newest first', merged.changed && merged.notes.length === 2 && merged.notes[0].ref === 'bbbbbbbb' && merged.notes[0].from === 'Manaia');
check('one read on another TV is read here', merged.notes[1].seen === true);
check('only the new unread ones pop up', merged.fresh === 1);
check('somebody else\'s notes stay theirs', merged.notes.every(function (n) { return n.ref !== 'cccccccc'; }));
check('nothing new is no change', !L.mergeNotes(merged.notes, [{id: 'bbbbbbbb', to: M, seen: false}], M, 12).changed);
var many = []; for (var i = 0; i < 20; i++) many.push({id: 'n' + (10000000 + i), to: M, note: 0, sticker: 0, at: i});
check('the TV keeps twelve at most', L.mergeNotes([], many, M, 12).notes.length === 12);

// MARK: - Two TVs, one house

// Nikau plays his Dino World on the bedroom TV, which keeps a copy with the house.
var bedroom = makeTv('bedroom', true), lounge = makeTv('lounge', true);
bedroom.as(people[0]);
bedroom.R.begin();
for (var k = 0; k < 40; k++) { bedroom.R.press([RIGHT, OK, LEFT, OK][k % 4]); bedroom.R.step(0.1); }
bedroom.R.back();
var milosCopy = house.saves.filter(function (s) { return s.member === M && s.world === 'dinos'; })[0];
check('the bedroom TV keeps a copy of Nikau\'s world with the house', !!milosCopy && typeof milosCopy.save.coins === 'number');
check('without its notes', milosCopy && milosCopy.save.notes === undefined);

// Aroha, on the lounge TV, where Nikau has never played: his world is there to visit.
lounge.as(people[1]);
lounge.R.begin();
walkTo(lounge.R, placeIndex(lounge.R, 'visit'));
lounge.R.press(OK);
var list = lounge.R.state().visit.list;
check('the lounge TV can visit Nikau, who only played in his room', lounge.R.state().scene === 'visit' && list.length === 1 && list[0].person.name === 'Nikau');
lounge.R.press(RIGHT); lounge.R.press(OK); lounge.R.press(RIGHT); lounge.R.press(OK); lounge.R.press(OK);
var sent = house.notes.filter(function (n) { return n.to === M && n.world === 'dinos'; });
check('her note goes to the house', sent.length === 1 && sent[0].from === 'Aroha' && sent[0].note === 1 && !sent[0].seen);

// Nikau opens his world on the bedroom TV: the note is waiting, and said first.
bedroom.as(people[0]);
bedroom.R.begin();
check('Nikau hears Aroha\'s note on his own TV', bedroom.R.state().scene === 'mail' && bedroom.R.state().mail.list[0].from === 'Aroha');
bedroom.R.press(OK);
check('then it\'s read, on his TV and with the house', bedroom.R.state().save.notes[0].seen && house.notes[0].seen);
bedroom.R.back();
bedroom.R.begin();
check('it doesn\'t pop up twice', bedroom.R.state().scene === 'map' && bedroom.R.state().save.notes.length === 1);

// Aroha's copy on the lounge TV hears it was read, and the note isn't doubled up.
lounge.as(people[0]);
lounge.R.begin();
var lc = lounge.R.state().save.notes;
check('one note, read on the lounge TV too', lc.length === 1 && lc[0].seen && lounge.R.state().scene === 'map');

// Lolly Land the same way: Nikau plays it in his room, Aroha leaves him a note from the lounge.
function candyWalk(C, at) {
  for (var g = 0; g < 40 && C.state().here !== at; g++) {
    var from = C.PLACES[C.state().here], to = C.PLACES[at], dx = to.x - from.x, dy = to.y - from.y;
    C.press(Math.abs(dx) > Math.abs(dy) || g % 3 === 2 ? (dx > 0 ? RIGHT : LEFT) : (dy > 0 ? DOWN : UP));
    for (var q = 0; q < 50; q++) C.step(1 / 60);
  }
  return C.state().here === at;
}
var BC = bedroom.sandbox.Candy.rules, LC = lounge.sandbox.Candy.rules;
bedroom.as(people[0]); BC.begin(); BC.state().save.sparkles = 12; BC.back();
check('Nikau\'s Lolly Land copy is with the house', house.saves.some(function (s) { return s.member === M && s.world === 'candy' && s.save.sparkles === 12; }));
lounge.as(people[1]); LC.begin();
check('Aroha walks to Visit', candyWalk(LC, 7));
LC.press(OK);
check('Lolly Land lists Nikau from the house', LC.state().scene === 'visit' && LC.state().visit.list.length === 1 && LC.state().visit.list[0].save.sparkles === 12);
LC.press(RIGHT); LC.press(OK); LC.press(RIGHT); LC.press(OK); LC.press(RIGHT); LC.press(OK);
check('her Lolly Land note goes to the house', house.notes.some(function (n) { return n.world === 'candy' && n.to === M && n.from === 'Aroha'; }));
bedroom.as(people[0]); BC.begin();
check('and Nikau hears it in his room', BC.state().scene === 'mail' && BC.state().mail.list[0].from === 'Aroha');

// MARK: - A TV nobody linked keeps it to itself

house.calls = [];
var alone = makeTv('alone', false);
alone.as(people[1]);
alone.R.begin();
alone.R.back();
check('a TV nobody linked never calls Beyond Family', house.calls.length === 0);

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
