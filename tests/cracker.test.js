// Christmas crackers (web/cracker.js, ADR 0120) without a screen: every joke turns up before any comes round again,
// a cracker always holds a crown, a toy and a joke, the words are in five languages and there are no em dashes.
// node tests/cracker.test.js
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var file = path.join(__dirname, '..', 'web', 'cracker.js');
var sandbox = {window: {localStorage: {getItem: function () { return null; }, setItem: function () {}}}, I18N: {lang: 'en'},
  Math: Math, JSON: JSON, String: String, Object: Object, console: console};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, {filename: 'cracker.js'});
var R = sandbox.Cracker.rules;

var failed = 0, passed = 0;
function check(name, ok) {
  if (ok) passed++;
  else { failed++; console.log('FAIL ' + name); }
}

check('a good box of jokes', R.jokes.length >= 20);
check('a dozen toys and six crowns', R.toys.length >= 12 && R.crowns.length === 6);
check('three tugs to pull', R.tugs === 3);

// A whole box: every joke once, whatever the random numbers say.
var seen = [], got = {}, i, n;
for (i = 0; i < R.jokes.length; i++) {
  n = R.nextJoke(seen, Math.random());
  got[n.joke] = true;
  seen = n.seen;
}
check('every joke turns up once before any comes round again', Object.keys(got).length === R.jokes.length);
check('the last one in the box says so', n.last === true);
var after = R.nextJoke(seen, 0);
check('the box fills up again', after.seen.length === 1 && after.fresh === true);
check('and the joke just told is not the first one back', after.joke !== seen[seen.length - 1]);
check('rnd at the very top still picks a joke', R.nextJoke([], 0.9999999).joke === R.jokes.length - 1 && R.nextJoke([], 1).joke === R.jokes.length - 1);

var rolls = [0.2, 0.5, 0.99], k = 0;
var c = R.insides([], function () { return rolls[k++ % rolls.length]; });
check('a cracker holds a crown, a toy and a joke', c.crown >= 0 && c.crown < R.crowns.length && c.toy >= 0 && c.toy < R.toys.length && c.joke >= 0 && c.joke < R.jokes.length);

// Words.
var all = R.all(), short = all.filter(function (w) { return !w || w.length !== 5 || w.some(function (x) { return !x; }); });
check('every line in five languages (' + short.length + ' short)', short.length === 0);
check('no em dashes', fs.readFileSync(file, 'utf8').indexOf('\u2014') < 0);
check('every joke has a setup and a punchline that differ', R.jokes.every(function (j) { return j.q[1] !== j.a[1] && /\?$/.test(j.q[1]); }));
check('no joke twice', R.jokes.map(function (j) { return j.q[1]; }).filter(function (q, i, a) { return a.indexOf(q) !== i; }).length === 0);

// On every TV: loaded by both pages and copied into the APK.
['index.html', 'table.html'].forEach(function (p) {
  var html = fs.readFileSync(path.join(__dirname, '..', 'web', p), 'utf8');
  check(p + ' loads cracker.js after xmas.js', html.indexOf('cracker.js') > html.indexOf('xmas.js') && html.indexOf('xmas.js') > 0);
});
check('build.sh copies it into the APK', fs.readFileSync(path.join(__dirname, '..', 'build.sh'), 'utf8').indexOf(' cracker.js ') > 0);

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
