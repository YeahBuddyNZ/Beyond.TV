// Christmas on Beyond TV (web/festive.js, ADR 0083) without a screen: the season's days, the sleeps, the countdown
// line in every language, and the fairy lights. tests/FestiveTest.java checks Festive.java says the same.
// node tests/festive.test.js
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var sandbox = {Math: Math, Date: Date, window: {}};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'web', 'festive.js'), 'utf8'), sandbox, {filename: 'festive.js'});
var F = sandbox.Festive;

var failed = 0, passed = 0;
function check(name, ok) {
  if (ok) passed++;
  else { failed++; console.log('FAIL ' + name); }
}
function day(m, d) { return new Date(2026, m - 1, d, 12, 0, 0); }

check('not in November', !F.season(day(11, 30)));
check('on from 1 December', F.season(day(12, 1)));
check('on Christmas Day', F.season(day(12, 25)));
check('on Boxing Day', F.season(day(12, 26)));
check('off from 27 December', !F.season(day(12, 27)));
check('off in January', !F.season(day(1, 1)));
check('24 sleeps on the 1st', F.sleeps(day(12, 1)) === 24);
check('one sleep on Christmas Eve', F.sleeps(day(12, 24)) === 1);
check('no sleeps on the day', F.sleeps(day(12, 25)) === 0);
check('no countdown after', F.sleeps(day(12, 26)) === -1 && F.sleeps(day(6, 1)) === -1);

// The lines, as the home screen shows them. FestiveTest.java has the same table.
var want = [
  [12, 1, 'en', false, '🎄 24 sleeps till Christmas'],
  [12, 24, 'en', false, '🎄 One more sleep till Christmas!'],
  [12, 25, 'en', false, '🎄 Merry Christmas!'],
  [12, 25, 'en', true, '🎄 Meri Kirihimete! Merry Christmas'],
  [12, 26, 'en', true, '🎁 Happy Boxing Day'],
  [12, 10, 'de', false, '🎄 Noch 15 Mal schlafen bis Weihnachten'],
  [12, 10, 'pt', false, '🎄 Faltam 15 noites para o Natal'],
  [12, 10, 'es', false, '🎄 Faltan 15 noches para Navidad'],
  [12, 10, 'ru', false, '🎄 До Рождества ночей: 15'],
  [11, 30, 'en', false, '']
];
want.forEach(function (w) { check('line ' + w.join(' '), F.line(day(w[0], w[1]), w[2], w[3]) === w[4]); });

['pt', 'en', 'es', 'de', 'ru'].forEach(function (l) {
  for (var d = 1; d <= 26; d++) {
    var t = F.line(day(12, d), l, true);
    check(l + ' ' + d + ' has words', t.length > 3);
    check(l + ' ' + d + ' no em dash', t.indexOf(String.fromCharCode(0x2014)) < 0);
  }
});

// Turned off in Home Settings: nothing, even in the season.
sandbox.window.Prefs = {festive: function () { return false; }};
check('off when turned off', !F.on(day(12, 10)));
sandbox.window.Prefs = {festive: function () { return true; }};
check('on when on', F.on(day(12, 10)) && !F.on(day(7, 10)));

// The fairy lights: across the whole top, all four colours, hanging in the top 50 pixels.
var b = F.bulbs(28);
check('28 bulbs', b.length === 28);
check('left to right across the screen', b[0].x < 60 && b[27].x > 1860);
check('four colours in turn', b[0].c === 0 && b[1].c === 1 && b[2].c === 2 && b[3].c === 3 && b[4].c === 0);
check('in the top 50 pixels', b.every(function (x) { return x.y >= 10 && x.y <= 44; }));
check('same as FestiveTest.java', b[5].x + ',' + b[5].y === '377,30');
for (var i = 0; i < 28; i++) {
  for (var t = 0; t < 60; t += 0.37) {
    var v = F.twinkle(i, t);
    if (v < 0.35 || v > 1) { check('twinkle in range', false); break; }
  }
}
check('twinkles never all together', F.twinkle(0, 3) !== F.twinkle(1, 3));

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
