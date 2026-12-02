// Beyond™ Christmas (web/xmas.js, ADR 0089) without a screen: Santa's route and where he is, when he reaches this
// house, the advent doors and their surprises, the scenes' lights, the dotted map and the words in five languages.
// TZ=Pacific/Auckland node tests/xmas.test.js (any time zone works; the house's midnight follows the TV's clock)
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var sandbox = {window: {localStorage: {getItem: function () { return null; }, setItem: function () {}}}, I18N: {lang: 'en'},
  Math: Math, Date: Date, JSON: JSON, String: String, Object: Object, Number: Number, console: console};
vm.createContext(sandbox);
['santamap.js', 'xmasscenes.js', 'xmas.js'].forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'web', f), 'utf8'), sandbox, {filename: f});
});
var R = sandbox.Xmas.rules, M = sandbox.SantaMap;

var failed = 0, passed = 0;
function check(name, ok) {
  if (ok) passed++;
  else { failed++; console.log('FAIL ' + name); }
}
var HOUR = 3600000, MIN = 60000;

// The route: Aotearoa first, then west round the world, each place at about its own midnight.
var r = R.route(2026);
check('every stop is on the route', r.length === R.stops.length);
check('Gisborne is the first stop', r[0].name === 'Gisborne');
check('the first seven stops are in New Zealand', r.slice(0, 7).every(function (s) { return [13].indexOf(R.stops.filter(function (x) { return x[0] === s.name; })[0][3]) >= 0; }));
check('Pago Pago is the last stop', r[r.length - 1].name === 'Pago Pago');
var auck = r.filter(function (s) { return s.name === 'Auckland'; })[0];
check('Auckland at midnight NZ time', auck.at - Date.UTC(2026, 11, 24, 11) >= 0 && auck.at - Date.UTC(2026, 11, 24, 11) < HOUR);
check('London at midnight UK time', r.filter(function (s) { return s.name === 'London'; })[0].at === Date.UTC(2026, 11, 25, 0));
var ordered = true;
for (var i = 1; i < r.length; i++) if (r[i].at < r[i - 1].at) ordered = false;
check('stops in time order', ordered);
check('the stops are real places on the map', R.stops.every(function (s) { return Math.abs(s[1]) <= 90 && Math.abs(s[2]) <= 180 && s[3] >= -12 && s[3] <= 14; }));

// Where Santa is.
var leave = r[0].at - HOUR;
var ready = R.santa(Date.UTC(2026, 11, 2, 7));
check('at the North Pole on 2 December', ready.phase === 'ready' && ready.delivered === 0 && ready.leave === leave);
check('still getting ready a minute before take-off', R.santa(leave - MIN).phase === 'ready');
var off = R.santa(leave + 30 * MIN);
check('flying half an hour after take-off, to Gisborne', off.phase === 'flying' && off.next.name === 'Gisborne' && off.visited === 0 && off.delivered > 0);
var at = R.santa(auck.at + MIN);
check('delivering in Auckland just after midnight there', at.stop && at.stop.name === 'Auckland');
var mid = R.santa(Date.UTC(2026, 11, 24, 23));
check('over Europe or Africa on the way', mid.phase === 'flying' && mid.lon > -30 && mid.lon < 60);
check('presents only go up', R.santa(Date.UTC(2026, 11, 25, 3)).delivered > mid.delivered);
check('between his last stop and next', mid.prev.at <= Date.UTC(2026, 11, 24, 23) && mid.next.at > Date.UTC(2026, 11, 24, 23));
var done = R.santa(Date.UTC(2026, 11, 25, 13));
check('home again after Pago Pago', done.phase === 'home' && done.delivered === R.santa(Date.UTC(2026, 11, 26)).delivered);
check('January still counts last Christmas', R.santa(Date.UTC(2027, 0, 1)).phase === 'home');

// This house: midnight starting Christmas Day on the TV's own clock.
var house = R.home(new Date(2026, 11, 20, 12).getTime());
check('Santa reaches the house at midnight on Christmas Eve', new Date(house).getDate() === 25 && new Date(house).getHours() === 0 && new Date(house).getMonth() === 11);
check('countdown in days and hours', R.until(house, house - (3 * 24 + 4) * HOUR) === '3 days 4 hours');
check('one day', R.until(house, house - 25 * HOUR) === '1 day 1 hour');
check('hours and minutes on the night', R.until(house, house - (5 * 60 + 12) * MIN) === '5 h 12 min');
check('never less than a minute', R.until(house, house - 10000) === '1 min' && R.until(house, house + HOUR) === '1 min');

// The advent calendar.
function day(m, d) { return new Date(2026, m - 1, d, 9).getTime(); }
check('no doors in November', !R.canOpen(1, day(11, 30)));
check('door 1 on 1 December', R.canOpen(1, day(12, 1)) && !R.canOpen(2, day(12, 1)));
check('earlier doors can catch up', R.canOpen(3, day(12, 10)));
check('door 24 on Christmas Eve', R.canOpen(24, day(12, 24)) && !R.canOpen(24, day(12, 23)));
check('next door is the first one not opened', R.nextDoor({opened: {2026: [1, 2]}}, day(12, 5)) === 3);
check('no next door when today\'s are all open', R.nextDoor({opened: {2026: [1, 2]}}, day(12, 2)) === 0);
check('each year starts again', R.nextDoor({opened: {2025: [1, 2]}}, day(12, 2)) === 1);
check('24 surprises', R.days.length === 24);
check('the doors sit in a mixed-up order, each once', R.order.length === 24 && R.order.slice().sort(function (a, b) { return a - b; }).join() === Array.apply(null, {length: 24}).map(function (_, i) { return i + 1; }).join());
check('every riddle has an answer', R.days.every(function (d) { return d.k !== 'riddle' || (d.a && d.a.length === 5); }));
var mum = [{name: 'Aroha', kid: true}, {name: 'Mum', parent: 'mum'}];
check('Mum is named on her doors', R.words(4, mum).text.indexOf('Mum') >= 0 && R.words(4, mum).text.indexOf('queen of the house') >= 0);
check('the grown-ups when there is no Mum', R.words(4, [{name: 'Dad', parent: 'dad'}]).text.indexOf('the grown-ups') >= 0);
check('no placeholder left in any door', R.days.every(function (d, i) { return R.words(i + 1, mum).text.indexOf('{') < 0; }));

// Words: all five languages, and never an em dash.
var all = R.all(), short = all.filter(function (w) { return !w || w.length !== 5 || w.some(function (x) { return !x && x !== 0; }); });
check('every line in five languages (' + short.length + ' short)', short.length === 0);
var dash = JSON.stringify(all).indexOf('\u2014') >= 0 || fs.readFileSync(path.join(__dirname, '..', 'web', 'xmas.js'), 'utf8').indexOf('\u2014') >= 0;
check('no em dashes', !dash);

// The scenes and the map.
var scenes = sandbox.XmasScenes;
check('four scenes, each with its lights', scenes.length === 4 && scenes.every(function (s) { return s.lights.length > 20; }));
check('every scene has a picture', R.scenes.every(function (s) { return fs.existsSync(path.join(__dirname, '..', 'docs', 'art', 'christmas', s.id + '.jpg')); }));
check('every light is on the screen', scenes.every(function (s) { return s.lights.every(function (p) { return p[0] >= 0 && p[0] <= 1920 && p[1] >= 0 && p[1] <= 1080; }); }));
var seasons = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'art', 'seasons.json'), 'utf8')).seasons;
var xmas = seasons.filter(function (s) { return s.id === 'christmas'; })[0];
check('Art mode shows the same four scenes', xmas.art.length === 4 && xmas.art.every(function (a) { return fs.existsSync(path.join(__dirname, '..', 'docs', 'art', a.file)); }));
check('the map is the right size', M.land.length === M.rows && M.land.every(function (row) { return row.length === M.cols && /^[01]+$/.test(row); }));
function land(lat, lon) { return M.land[Math.floor((M.north - lat) / (M.north - M.south) * M.rows)].charAt(Math.floor((lon + 180) / 360 * M.cols)) === '1'; }
check('Australia is land and the Pacific is sea', land(-25, 134) && !land(-30, -140));
check('Africa is land and the Atlantic is sea', land(5, 20) && !land(30, -40));

console.log((failed ? 'FAILED ' : 'ok ') + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
