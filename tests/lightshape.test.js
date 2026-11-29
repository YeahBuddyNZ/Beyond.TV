// Shape of light (web/lightshape.js) without a screen: moving the cross, closing the shape, inside or out, the way
// round, keeping the shape, and every effect in every colour drawn on a stand-in canvas so none of them throws:
// node tests/lightshape.test.js
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var sandbox = {window: {}, tr: function (pt, en) { return en; }, UI: {}, TV: {keys: {}}, Math: Math, Date: Date, JSON: JSON, console: console};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'web', 'lightshape.js'), 'utf8'), sandbox, {filename: 'lightshape.js'});
var S = sandbox.LightShape.core;

var failed = 0, passed = 0;
function check(name, ok) {
  if (ok) passed++;
  else { failed++; console.log('FAIL ' + name); }
}

// Speed: a tap is slow, a held arrow speeds up to the top and no further, a pause or another arrow starts slow again.
var sp = S.speedUp(0, false, 0);
check('a first tap moves the slow step', sp === S.SLOW);
for (var i = 0; i < 40; i++) sp = S.speedUp(sp, true, 80);
check('a held arrow reaches the top speed', sp === S.FAST);
check('a pause starts slow again', S.speedUp(sp, true, 900) === S.SLOW);
check('another arrow starts slow again', S.speedUp(sp, false, 50) === S.SLOW);

// The cross stays on the screen.
var p = S.move({x: 10, y: 10}, -1, -1, 50);
check('the cross stops at the top left', p.x === 0 && p.y === 0);
p = S.move({x: S.W - 5, y: S.H - 5}, 1, 1, 50);
check('the cross stops at the bottom right', p.x === S.W && p.y === S.H);

// A couch: a long box with arms.
var couch = [{x: 400, y: 500}, {x: 1500, y: 500}, {x: 1500, y: 850}, {x: 400, y: 850}];
check('two dots never close', !S.closes({x: 400, y: 500}, couch.slice(0, 2)));
check('OK on the first dot closes the shape', S.closes({x: 410, y: 510}, couch));
check('OK away from the first dot does not', !S.closes({x: 600, y: 600}, couch));
check('the middle of the couch is inside', S.inside(950, 700, couch));
check('above the couch is outside', !S.inside(950, 300, couch));
check('beside the couch is outside', !S.inside(1700, 700, couch));

// The way round.
var m = S.measure(couch);
check('the way round a box is its four sides', Math.abs(m.total - (1100 * 2 + 350 * 2)) < 1e-6);
var q = S.along(couch, m, 0);
check('along starts at the first dot', q.x === 400 && q.y === 500);
q = S.along(couch, m, 550);
check('half the top side is half way along it', Math.abs(q.x - 950) < 1e-6 && q.y === 500);
q = S.along(couch, m, m.total + 550);
check('along wraps round', Math.abs(q.x - 950) < 1e-6);
q = S.along(couch, m, -10);
check('along backwards wraps too', q.y > 500 && q.x === 400);

// Sparkles stay inside and don't jump about.
var stars = S.sparkles(couch, 60);
check('sixty sparkles fit inside the couch', stars.length === 60);
check('every sparkle is inside', stars.every(function (s) { return S.inside(s.x, s.y, couch); }));
check('the sparkles are the same each time', JSON.stringify(S.sparkles(couch, 60)) === JSON.stringify(stars));

// Kept on the TV as fractions, back the same.
var back = S.unpack(S.pack(couch));
check('a kept shape comes back', back.length === 4 && Math.abs(back[1].x - 1500) < 1 && Math.abs(back[2].y - 850) < 1);
check('nothing kept is no shape', S.unpack(null).length === 0);
check('rubbish kept is no shape', S.unpack('{"pts":[["a",1]]}').length === 0 && S.unpack('not json').length === 0);
check('two dots kept is no shape', S.unpack('{"v":1,"pts":[[0.1,0.1],[0.2,0.2]]}').length === 0);

// Colours.
check('mix halfway', S.mix('#000000', '#FFFFFF', 0.5, 1) === 'rgba(128,128,128,1)');
check('the four dots drift', S.colourAt(0, 0, 0, 1) !== S.colourAt(0, 1500, 0, 1));
check('a plain colour stays put', S.colourAt(1, 0, 0, 1) === S.colourAt(1, 99999, 0, 1));

// Every effect in every colour, many frames, on a stand-in canvas: none throws, and every one draws something.
function stand() {
  var calls = {n: 0};
  var c = {calls: calls};
  ['beginPath', 'moveTo', 'lineTo', 'closePath', 'stroke', 'fill', 'arc', 'fillRect', 'save', 'restore', 'clip', 'setTransform'].forEach(function (f) {
    c[f] = function () {
      for (var a = 0; a < arguments.length; a++) if (typeof arguments[a] === 'number' && !isFinite(arguments[a])) throw new Error(f + ' got ' + arguments[a]);
      calls.n++;
    };
  });
  return c;
}
var shapes = {couch: couch, triangle: [{x: 100, y: 100}, {x: 300, y: 100}, {x: 200, y: 260}],
  flat: [{x: 500, y: 500}, {x: 500, y: 500}, {x: 500, y: 500}]};
Object.keys(shapes).forEach(function (name) {
  var pts = shapes[name];
  [false, true].forEach(function (light) {
    var L = {pts: pts, m: S.measure(pts), box: S.box(pts), stars: S.sparkles(pts, 30), light: light};
    S.EFFECTS.forEach(function (e) {
      for (var ci = 0; ci < S.COLOURS.length; ci++) {
        var c = stand(), threw = null;
        try { for (var t = 0; t < 20000; t += 997) e.draw(c, L, t, ci); } catch (err) { threw = err; }
        check(e.id + ' on the ' + name + ' in ' + S.COLOURS[ci].id + (light ? ' (light)' : '') + ' draws without throwing' + (threw ? ': ' + threw.message : ''), !threw);
        check(e.id + ' on the ' + name + ' draws something', c.calls.n > 0);
      }
    });
  });
});

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
