/*
 * Makes web/santamap.js, the dotted world map Santa watch draws (web/xmas.js, ADR 0089): the land as a grid of dots,
 * 120 across and 56 down, from 180° west to 180° east and 78° north to 62° south. One string per row, "1" for land.
 * From Natural Earth's land at 1:50m (public domain) through the world-atlas package (ISC), tested with d3-geo.
 * Usage: npm i world-atlas@2 topojson-client@3 d3-geo@3 somewhere, then NODE_PATH=<there>/node_modules node tools/santa_map.js
 */
const fs = require('fs');
const path = require('path');
const topo = require('topojson-client');
const land = topo.feature(require('world-atlas/land-50m.json'), 'land');

const COLS = 120, ROWS = 56, NORTH = 78, SOUTH = -62;
const { geoContains } = require('d3-geo');
function isLand(x, y) { return geoContains(land, [x, y]); }
const rows = [];
for (let r = 0; r < ROWS; r++) {
  let s = '';
  for (let c = 0; c < COLS; c++) {
    const lon0 = -180 + c * 360 / COLS, lat0 = NORTH - r * (NORTH - SOUTH) / ROWS;
    let hit = 0;
    for (const [a, b] of [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) {
      if (isLand(lon0 + a * 360 / COLS, lat0 - b * (NORTH - SOUTH) / ROWS)) hit++;
    }
    s += hit >= 2 ? '1' : '0';
  }
  rows.push(s);
}
const out = '/*\n * Made by tools/santa_map.js (ADR 0089): never edit by hand. The world as dots for Santa watch, ' + COLS + ' x ' + ROWS +
  ',\n * 180° W to 180° E, ' + NORTH + '° N to ' + -SOUTH + '° S. Land from Natural Earth (public domain). Plain ES5.\n */\n' +
  'var SantaMap = {cols: ' + COLS + ', rows: ' + ROWS + ', north: ' + NORTH + ', south: ' + SOUTH + ', land: ' + JSON.stringify(rows) + '};\n';
fs.writeFileSync(path.join(path.dirname(__dirname), 'web/santamap.js'), out);
console.log(rows.join('\n'));
