// Beyond TV linked to the Beyond website (web/sitelink.js, ADR 0101) without a screen: which kids' channels a kid
// sees before and after a grown-up chooses, what a bad answer from the site cannot do, and that the website's list,
// the web twin and the Android twin all agree on the built-in kids' list:
// node tests/sitelink.test.js
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var failed = 0, passed = 0;
function check(name, ok) {
  if (ok) passed++;
  else { failed++; console.log('FAIL ' + name); }
}
var root = path.join(__dirname, '..');

function linkWith(saved) {
  var store = {};
  if (saved) store['btv.site'] = JSON.stringify(saved);
  var sandbox = {window: {}, localStorage: {getItem: function (k) { return store[k] === undefined ? null : store[k]; }, setItem: function (k, v) { store[k] = v; }}, JSON: JSON, Math: Math, console: console, tr: function (pt, en) { return en; }, UI: {}, TV: {}};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root, 'web', 'sitelink.js'), 'utf8'), sandbox, {filename: 'sitelink.js'});
  return sandbox;
}
function ids(list) { return list.map(function (c) { return c.id; }).join(); }

var catalogue = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'live', 'channels.json'), 'utf8')).channels
  .filter(function (c) { return c.group === 'kids'; });
var all = catalogue.map(function (c) { return {id: c.id, name: c.name, group: 'kids'}; });

// Nobody chose: a kid gets only the built-in list, in the list's own order.
var fresh = linkWith(null).SiteLink;
check('unlinked TV is not paired', !fresh.paired());
var def = fresh.rules.KIDS_DEFAULT;
check('built-in list is short', def.length >= 3 && def.length <= 8 && def.length < all.length);
check('built-in list is all real kids channels', def.every(function (d) { return all.some(function (c) { return c.id === d; }); }));
check('a kid sees only the built-in list', fresh.kidsOnly(all).length === def.length && fresh.kidsOnly(all).every(function (c) { return def.indexOf(c.id) >= 0; }));

// A grown-up chose two: a kid sees those two, nothing else.
var chosen = linkWith({id: 'x', secret: 's', paired: true, kids: ['peppa', 'mr-bean']}).SiteLink;
check('chosen channels only', ids(chosen.kidsOnly(all)) === 'peppa,mr-bean');
// Chose none: a kid sees no channels (a choice, not a missing setting).
check('an empty choice is respected', linkWith({id: 'x', secret: 's', paired: true, kids: []}).SiteLink.kidsOnly(all).length === 0);
// Unlinked on the website (state cleared): back to the built-in list, never a stale choice.
check('a choice from an unpaired TV is ignored', linkWith({id: 'x', secret: 's', paired: false, kids: ['peppa']}).SiteLink.kidsOnly(all).length === def.length);
// Never chosen but linked: the built-in list.
check('linked, never chosen: built-in list', linkWith({id: 'x', secret: 's', paired: true, kids: null}).SiteLink.kidsOnly(all).length === def.length);

// What the site sends is cleaned: ids only, once each, never an object or a long list.
var clean = fresh.rules.cleanIds;
check('cleanIds keeps good ids once', clean(['bluey', 'bluey', 'peppa']).join() === 'bluey,peppa');
check('cleanIds drops junk', clean(['Bad Id', 5, null, '../x', 'ok']).join() === 'ok');
check('cleanIds caps at 120', clean(Array.apply(null, Array(300)).map(function (_, i) { return 'c' + i; })).length === 120);
check('cleanIds refuses non-lists', clean('bluey') === null && clean({length: 1}) === null && clean(null) === null);

// Live TV uses it: a kid's line-up and playable list are cut, an adult's is not.
var live = {window: {SiteLink: chosen}, tr: function (pt, en) { return en; }, UI: {}, TV: {}, JSON: JSON, Math: Math, console: console};
vm.createContext(live);
vm.runInContext(fs.readFileSync(path.join(root, 'web', 'livetv.js'), 'utf8'), live, {filename: 'livetv.js'});
var L = live.LiveTV.rules;
var rows = L.sources([]);
check('a kid line-up has only the allowed channels', ids(L.lineup(all, rows, null, true).filter(function (e) { return e.kind === 'channel'; }).map(function (e) { return e.channel; })) === 'peppa,mr-bean');
check('an adult line-up is not cut', L.lineup(all, rows, null, false).filter(function (e) { return e.kind === 'channel'; }).length === all.length);

// The three lists agree.
var site = fs.readFileSync(path.join(__dirname, '..', 'app', 'src', 'nz', 'gobeyond', 'tv', 'SiteLink.java'), 'utf8');
var javaList = (/KIDS_DEFAULT = \{([^}]*)\}/.exec(site) || [, ''])[1].replace(/[" \n]/g, '');
check('Android keeps the same built-in list', javaList === def.join(','));

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
