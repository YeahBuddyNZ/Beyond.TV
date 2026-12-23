/*
 * Draws Beyond TV's own Christmas scenes (ADR 0089) as SVG and renders each to a JPEG in docs/art/christmas/, where
 * Art mode and the Christmas scenes screen (web/xmas.js) fetch them from GitHub Pages. It also writes
 * web/xmasscenes.js: where each scene's fairy lights, fire, sea and glow-worms are, so the TV can bring them to life
 * on top of the picture (twinkling lights, a flickering fire, falling snow) without redrawing the scene.
 * Usage: node tools/xmas_art.js   (needs Playwright with Chromium)
 *
 * Everything here is drawn by us in code, so it is ours to share. The top right corner stays quiet: the screensaver's
 * clock card sits there. Four scenes: a Kiwi beach under a pōhutukawa, a cosy fireplace and tree, a snowy night and a
 * kiwi in a Santa hat in the bush.
 *
 * The Light show's Christmas scenes (ADR 0121) dance to the music, so the parts that move (flames, stockings, the cat,
 * presents, gulls, the sleigh, the snowman, the kiwi) are marked with part(). Each scene is also drawn without them as
 * docs/art/christmas/<scene>-stage.jpg, and each part on its own as <scene>-<part>.png, cut to its size; web/xmasscenes.js
 * says where each one goes, where it swings from and how it moves.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.dirname(__dirname);
const W = 1920, H = 1080;
const DOTS = ['#2F7D6D', '#E8A33D', '#D85A30', '#378ADD'];
const WARM = ['#FFD27A', '#FF9A4A', '#FF6B5A', '#7FC4FF', '#B9A0FF', '#FFF3C4'];

function rng(seed) {
  return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}
const f1 = (n) => n.toFixed(1);

/**
 * A part of the picture that moves to the music (ADR 0121): drawn as usual in the full picture, left out of the stage,
 * and cut out on its own. (px, py) is where it swings or bounces from; m is how it moves on the TV: sway, hop, breathe,
 * flame, flap, fly, wash or tap (web/lights.js).
 */
function part(name, body, px, py, m) {
  return `<!--P ${name} ${Math.round(px)} ${Math.round(py)} ${m}-->${body}<!--/P-->`;
}

function stars(seed, n, maxY, colour, minX) {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (minX || 0) + r() * (W - (minX || 0)), y = r() * maxY, size = 0.6 + r() * r() * 2.6, o = 0.3 + r() * 0.7;
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${size.toFixed(2)}" fill="${colour}" opacity="${o.toFixed(2)}"/>`;
  }
  return s;
}

/** One glowing fairy light, recorded in lights so the TV can twinkle it. */
function bulb(lights, x, y, c, r) {
  r = r || 5;
  lights.push([Math.round(x), Math.round(y), c]);
  return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r * 3.4}" fill="${c}" opacity="0.32" filter="url(#blur6)"/>` +
    `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${c}"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${r * 0.4}" fill="#fff" opacity="0.8"/>`;
}

function star5(cx, cy, R, fill) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * 0.42 : R;
    d += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * rr) + ' ' + f1(cy + Math.sin(a) * rr);
  }
  return `<circle cx="${cx}" cy="${cy}" r="${R * 2.6}" fill="#FFE9A8" opacity="0.45" filter="url(#blur20)"/><path d="${d}z" fill="${fill || 'url(#gold)'}" stroke="#E2A93B" stroke-width="2"/>`;
}

/**
 * A decorated Christmas tree: tiers with soft scalloped edges, a gold garland, baubles in Beyond's dots and a string
 * of warm lights. Returns svg; pushes lights.
 */
function fir(lights, cx, base, h, seed, opts) {
  opts = opts || {};
  const r = rng(seed), tiers = 6, top = base - h;
  let s = `<ellipse cx="${cx}" cy="${base + 6}" rx="${h * 0.42}" ry="${h * 0.045}" fill="#000" opacity="0.28" filter="url(#blur6)"/>`;
  s += `<rect x="${cx - h * 0.035}" y="${base - h * 0.08}" width="${h * 0.07}" height="${h * 0.1}" fill="#5A3A22"/>`;
  if (opts.pot) s += `<path d="M${cx - h * 0.11} ${base - h * 0.03}h${h * 0.22}l-${h * 0.025} ${h * 0.1}h-${h * 0.17}z" fill="${opts.pot}"/>`;
  const rows = [];
  for (let i = 0; i < tiers; i++) {
    const t0 = top + i * h * 0.135, t1 = top + h * (0.2 + i * 0.145);
    const w = h * (0.1 + i * 0.07);
    rows.push({ t1, w });
    let d = `M${cx} ${f1(t0)}C${f1(cx + w * 0.4)} ${f1(t0 + (t1 - t0) * 0.5)} ${f1(cx + w * 0.8)} ${f1(t1 - 18)} ${f1(cx + w)} ${f1(t1)}`;
    const n = 5 + i;
    for (let k = 0; k < n; k++) {
      const x0 = cx + w - (2 * w) * k / n, x1 = cx + w - (2 * w) * (k + 1) / n;
      d += `Q${f1((x0 + x1) / 2)} ${f1(t1 + 16 + r() * 8)} ${f1(x1)} ${f1(t1 - (k === n - 1 ? 0 : 4))}`;
    }
    d += `C${f1(cx - w * 0.8)} ${f1(t1 - 18)} ${f1(cx - w * 0.4)} ${f1(t0 + (t1 - t0) * 0.5)} ${cx} ${f1(t0)}z`;
    s += `<path d="${d}" fill="url(#firg)"/>`;
    // Needles: short strokes along the bottom edge, lighter on the left where the light falls.
    for (let k = 0; k < 18 + i * 5; k++) {
      const x = cx - w * 0.92 + r() * w * 1.84, y = t1 - 6 - r() * (t1 - t0) * 0.55;
      const inside = Math.abs(x - cx) < w * ((y - t0) / (t1 - t0)) * 0.95;
      if (!inside) continue;
      s += `<path d="M${f1(x)} ${f1(y)}l${f1(-6 + r() * 12)} ${f1(10 + r() * 8)}" stroke="${x < cx ? '#4E9A6E' : '#1E4D36'}" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>`;
    }
  }
  // Garland and lights: sagging strands across each tier.
  for (let i = 1; i < tiers; i++) {
    const row = rows[i], y = row.t1 - h * 0.06, w = row.w * 0.82;
    s += `<path d="M${f1(cx - w)} ${f1(y - 26)}Q${cx} ${f1(y + 22)} ${f1(cx + w)} ${f1(y - 34)}" stroke="#F2C35B" stroke-width="3" fill="none" opacity="0.85"/>`;
    const n = 4 + i * 2;
    for (let k = 1; k < n; k++) {
      const t = k / n, x = (1 - t) * (1 - t) * (cx - w) + 2 * (1 - t) * t * cx + t * t * (cx + w);
      const yy = (1 - t) * (1 - t) * (y - 26) + 2 * (1 - t) * t * (y + 22) + t * t * (y - 34);
      s += bulb(lights, x, yy + 6, (opts.colours || WARM)[(k + i) % (opts.colours || WARM).length], h * 0.0085);
    }
  }
  // Baubles in the four dots.
  for (let i = 0; i < 6 + tiers * 2; i++) {
    const tier = 1 + Math.floor(r() * (tiers - 1)), row = rows[tier];
    const y = row.t1 - h * (0.015 + r() * 0.06), w = row.w * (0.25 + 0.6 * ((y - top) / h));
    const x = cx + (r() * 2 - 1) * w * 0.85, rad = h * (0.016 + r() * 0.008), c = DOTS[i % 4];
    s += `<line x1="${f1(x)}" y1="${f1(y - rad - 8)}" x2="${f1(x)}" y2="${f1(y - rad)}" stroke="#C9A24B" stroke-width="1.5"/>`;
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rad)}" fill="${c}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rad)}" fill="url(#bauble)"/>`;
  }
  s += star5(cx, top - h * 0.01, h * 0.055);
  lights.push([cx, Math.round(top - h * 0.01), '#FFE9A8', 1]);
  return s;
}

function present(x, y, w, h, c, ribbon, name) {
  const g = `<g><ellipse cx="${x + w / 2}" cy="${y + h}" rx="${w * 0.6}" ry="10" fill="#000" opacity="0.25" filter="url(#blur6)"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="url(#boxshade)"/>
    <rect x="${x + w / 2 - 7}" y="${y}" width="14" height="${h}" fill="${ribbon}"/><rect x="${x}" y="${y + h * 0.3}" width="${w}" height="12" fill="${ribbon}" opacity="0.9"/>
    <path d="M${x + w / 2} ${y}c-22-26-44-6-24 4zM${x + w / 2} ${y}c22-26 44-6 24 4z" fill="${ribbon}" stroke="#0002" stroke-width="1"/></g>`;
  return name ? part(name, g, x + w / 2, y + h, 'hop') : g;
}

/** A pōhutukawa bloom: a pom-pom of crimson stamens with gold tips. */
function bloom(x, y, s, seed) {
  const r = rng(seed);
  let g = `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(2)})"><circle r="30" fill="#B3121F" opacity="0.35" filter="url(#blur6)"/>`;
  for (let i = 0; i < 34; i++) {
    const a = r() * Math.PI * 2, l = 16 + r() * 18, ex = Math.cos(a) * l, ey = Math.sin(a) * l * 0.85;
    g += `<path d="M0 0L${f1(ex)} ${f1(ey)}" stroke="${r() < 0.5 ? '#D7192A' : '#B8101F'}" stroke-width="2.2"/><circle cx="${f1(ex)}" cy="${f1(ey)}" r="2" fill="#F5C443"/>`;
  }
  return g + `<circle r="6" fill="#8E0E18"/></g>`;
}

function leafCluster(x, y, s, seed, dark) {
  const r = rng(seed);
  let g = `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(2)})">`;
  for (let i = 0; i < 9; i++) {
    const a = r() * 360, l = 0.8 + r() * 0.5;
    g += `<path transform="rotate(${a.toFixed(0)}) scale(${l.toFixed(2)})" d="M0 0q22-12 50 0q-28 12-50 0z" fill="${dark ? '#1E3F2A' : (r() < 0.5 ? '#2F5E3C' : '#3C7049')}"/>`;
  }
  return g + '</g>';
}

/** A seagull: a soft M. */
function gull(x, y, s, name) {
  const g = `<path transform="translate(${x} ${y}) scale(${s})" d="M-20 0q10-12 20 0q10-12 20 0" stroke="#3A3F4A" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return name ? part(name, g, x, y, 'flap') : g;
}

const DEFS = `
  <filter id="blur6" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="blur20" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="20"/></filter>
  <filter id="blur60" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="60"/></filter>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.07 0"/></filter>
  <linearGradient id="firg" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stop-color="#3E8A5E"/><stop offset="0.55" stop-color="#22603F"/><stop offset="1" stop-color="#163F2A"/></linearGradient>
  <radialGradient id="bauble" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity="0.75"/><stop offset="0.25" stop-color="#fff" stop-opacity="0.1"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1B8"/><stop offset="1" stop-color="#F2B640"/></linearGradient>
  <linearGradient id="boxshade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0.12"/><stop offset="1" stop-color="#000" stop-opacity="0.22"/></linearGradient>
`;

function svg(body, defs) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${DEFS}${defs || ''}</defs>${body}<rect width="${W}" height="${H}" filter="url(#grain)"/></svg>`;
}

// MARK: - 1. Christmas at the beach: a pōhutukawa in full bloom over a Kiwi beach on a summer afternoon.

function beach() {
  const lights = [];
  const r = rng(21);
  const defs = `
    <linearGradient id="bsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5FB2EA"/><stop offset="0.55" stop-color="#A9DBF5"/><stop offset="1" stop-color="#FCE7C4"/></linearGradient>
    <linearGradient id="bsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1C7FB3"/><stop offset="0.5" stop-color="#2AA3C6"/><stop offset="1" stop-color="#5DD0D2"/></linearGradient>
    <linearGradient id="bsand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4DDB0"/><stop offset="1" stop-color="#E2BE86"/></linearGradient>
    <radialGradient id="bsun"><stop offset="0" stop-color="#FFFBE8"/><stop offset="0.25" stop-color="#FFF1BC" stop-opacity="0.9"/><stop offset="1" stop-color="#FFE7A0" stop-opacity="0"/></radialGradient>
    <linearGradient id="bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3B2A20"/><stop offset="0.5" stop-color="#5E4433"/><stop offset="1" stop-color="#3A281D"/></linearGradient>
    <linearGradient id="isl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5C8E8C"/><stop offset="1" stop-color="#7FAFB0"/></linearGradient>`;
  let s = `<rect width="${W}" height="${H}" fill="url(#bsky)"/>`;
  s += `<circle cx="1180" cy="330" r="320" fill="url(#bsun)"/>`;
  // Soft clouds, low on the horizon.
  for (const [x, y, k] of [[760, 520, 1.2], [1500, 470, 0.9], [1050, 560, 0.7]]) {
    s += `<g opacity="0.85" filter="url(#blur6)"><ellipse cx="${x}" cy="${y}" rx="${140 * k}" ry="${30 * k}" fill="#fff"/><ellipse cx="${x + 60 * k}" cy="${y - 20 * k}" rx="${80 * k}" ry="${34 * k}" fill="#fff"/><ellipse cx="${x - 70 * k}" cy="${y - 10 * k}" rx="${60 * k}" ry="${24 * k}" fill="#fff"/></g>`;
  }
  // A volcanic island and a far headland.
  s += `<path d="M1180 640C1260 610 1330 560 1420 556C1510 560 1580 612 1680 640z" fill="url(#isl)" opacity="0.9"/>`;
  s += `<path d="M1600 640c80-30 180-60 320-62v62z" fill="#6E9C98" opacity="0.8"/>`;
  s += `<rect y="640" width="${W}" height="250" fill="url(#bsea)"/>`;
  // Sun glitter on the water.
  for (let i = 0; i < 70; i++) {
    const y = 646 + r() * r() * 160, x = 1180 + (r() * 2 - 1) * (40 + (y - 640) * 2.2), w = 10 + r() * 34;
    s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="2.4" rx="1.2" fill="#FFFBE6" opacity="${(0.4 + r() * 0.5).toFixed(2)}"/>`;
  }
  for (let i = 0; i < 26; i++) {
    const y = 680 + r() * 180, x = r() * W;
    s += `<path d="M${f1(x)} ${f1(y)}q18-6 36 0" stroke="#E8FAFF" stroke-width="2" fill="none" opacity="0.5"/>`;
  }
  // Waves breaking on the shore, then wet and dry sand.
  s += `<path d="M0 830C300 800 600 860 960 836S1600 800 1920 830V1080H0z" fill="#CFE9DF"/>`;
  s += part('foam', `<path d="M0 846C320 818 640 872 980 850S1620 818 1920 846" stroke="#fff" stroke-width="7" fill="none" opacity="0.9"/>`, 960, 846, 'wash');
  s += `<path d="M0 858C320 834 640 890 980 866S1620 832 1920 862V1080H0z" fill="#D8BE8E"/>`;
  s += `<path d="M0 880C360 860 700 910 1010 892S1640 860 1920 884V1080H0z" fill="url(#bsand)"/>`;
  for (let i = 0; i < 500; i++) s += `<circle cx="${f1(r() * W)}" cy="${f1(890 + r() * 190)}" r="${f1(0.8 + r() * 1.6)}" fill="${r() < 0.5 ? '#C9A46E' : '#FFF4DA'}" opacity="0.55"/>`;
  // Gulls.
  s += gull(900, 300, 1.3, 'gull1') + gull(980, 260, 1, 'gull2') + gull(1530, 220, 0.9, 'gull3') + gull(1610, 250, 0.7, 'gull4');
  // On the sand: a towel, jandals, a chilly bin and a sandcastle in a Santa hat.
  s += `<g transform="translate(1180 950) rotate(-6)"><rect x="-150" y="-40" width="300" height="96" rx="8" fill="#378ADD"/><rect x="-150" y="-12" width="300" height="16" fill="#FFF6E0"/><rect x="-150" y="24" width="300" height="10" fill="#E8A33D"/></g>`;
  s += part('jandal1', `<g transform="translate(1440 990) rotate(14)"><ellipse rx="24" ry="52" fill="#D85A30"/><path d="M0 -26l-14 22M0 -26l14 22" stroke="#FFF6E0" stroke-width="5" stroke-linecap="round"/></g>`, 1440, 1040, 'tap');
  s += part('jandal2', `<g transform="translate(1500 1000) rotate(24)"><ellipse rx="24" ry="52" fill="#D85A30"/><path d="M0 -26l-14 22M0 -26l14 22" stroke="#FFF6E0" stroke-width="5" stroke-linecap="round"/></g>`, 1500, 1050, 'tap');
  s += part('chillybin', `<g><ellipse cx="1660" cy="1006" rx="110" ry="14" fill="#000" opacity="0.2" filter="url(#blur6)"/><rect x="1560" y="900" width="200" height="104" rx="14" fill="#2F7D6D"/><rect x="1550" y="884" width="220" height="34" rx="12" fill="#FFF6E0"/><rect x="1630" y="868" width="60" height="18" rx="9" fill="#FFF6E0"/><rect x="1560" y="900" width="200" height="104" rx="14" fill="url(#boxshade)"/></g>`, 1660, 1004, 'hop');
  // Sandcastle.
  s += part('castle', `<g transform="translate(860 960)"><ellipse cy="40" rx="130" ry="16" fill="#000" opacity="0.18" filter="url(#blur6)"/>
    <path d="M-110 40v-70h40v-20h20v20h20v-60h60v60h20v-20h20v20h40v70z" fill="#E6C48C"/>
    <path d="M-110 40v-70h40v-20h20v20h20v-60h60v60h20v-20h20v20h40v70z" fill="url(#boxshade)"/>
    <rect x="-12" y="-6" width="24" height="46" rx="12" fill="#B9935C"/>
    <path d="M-34 -78q34-70 74-40q-26-6-30 30z" fill="#D8303A"/><rect x="-36" y="-84" width="74" height="14" rx="7" fill="#FFF8EE"/><circle cx="40" cy="-118" r="11" fill="#FFF8EE"/></g>`, 860, 1000, 'breathe');
  // A little potted tree, lit, beside the towel.
  s += fir(lights, 1010, 930, 250, 31, { pot: '#E8A33D' });
  // The pōhutukawa: a great leaning trunk from the left with arms reaching over the sand.
  s += `<path d="M-60 1080C40 940 120 820 150 640C170 520 120 420 60 300L120 290C190 420 240 520 230 650C220 760 180 900 150 1080z" fill="url(#bark)"/>`;
  s += `<path d="M190 560C300 470 420 420 560 400L566 432C440 456 330 510 216 610z" fill="url(#bark)"/>`;
  s += `<path d="M150 700C260 680 360 700 440 760L428 784C350 736 260 720 160 736z" fill="url(#bark)"/>`;
  s += `<path d="M110 360C70 260 20 190 -40 140L-10 116C60 170 110 240 150 340z" fill="url(#bark)"/>`;
  s += `<path d="M120 900c10-120 40-220 60-320" stroke="#2A1D16" stroke-width="5" fill="none" opacity="0.6"/>`;
  // Canopy: deep green leaf clusters, then the crimson blooms on top.
  const canopy = [];
  for (let i = 0; i < 150; i++) {
    const a = r(), x = -40 + a * 720 * (0.4 + 0.6 * r()), y = -30 + r() * 520 + (x > 400 ? (x - 400) * 0.25 : 0);
    if (x > 760) continue;
    canopy.push([x, y]);
    s += leafCluster(x, y, 0.9 + r() * 0.9, 100 + i, r() < 0.3);
  }
  for (let i = 0; i < 26; i++) s += leafCluster(380 + r() * 160, 720 + r() * 90, 0.7 + r() * 0.5, 400 + i, r() < 0.4);
  for (let i = 0; i < 90; i++) {
    const p = canopy[Math.floor(r() * canopy.length)];
    s += bloom(p[0] + (r() * 40 - 20), p[1] + (r() * 40 - 20), 0.8 + r() * 0.7, 600 + i);
  }
  for (let i = 0; i < 12; i++) s += bloom(390 + r() * 160, 700 + r() * 90, 0.6 + r() * 0.4, 800 + i);
  // Fallen stamens on the sand: the red carpet a pōhutukawa leaves in December.
  for (let i = 0; i < 160; i++) {
    const x = 60 + r() * 640, y = 900 + r() * 170, a = r() * Math.PI;
    s += `<path d="M${f1(x)} ${f1(y)}l${f1(Math.cos(a) * 9)} ${f1(Math.sin(a) * 4)}" stroke="#C8192A" stroke-width="2" opacity="0.8"/>`;
  }
  return { file: 'beach', svg: svg(s, defs), lights, fx: { glitter: [1180, 640, 900] } };
}

// MARK: - 2. By the fire: a cosy lounge at night with a fire going, stockings and the tree all lit up.

function fireside() {
  const lights = [];
  const r = rng(51);
  const defs = `
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A1F2A"/><stop offset="1" stop-color="#5B2B2E"/></linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B4127"/><stop offset="1" stop-color="#3E2516"/></linearGradient>
    <radialGradient id="fireglow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFB347" stop-opacity="0.75"/><stop offset="0.5" stop-color="#FF7A2E" stop-opacity="0.25"/><stop offset="1" stop-color="#FF7A2E" stop-opacity="0"/></radialGradient>
    <linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF5A1F"/><stop offset="0.5" stop-color="#FFA23A"/><stop offset="1" stop-color="#FFE38A"/></linearGradient>
    <linearGradient id="stone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8C7E74"/><stop offset="1" stop-color="#6E625A"/></linearGradient>
    <linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0D0C18"/><stop offset="1" stop-color="#2C2458"/></linearGradient>
    <radialGradient id="vignette" cx="50%" cy="55%" r="75%"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient>
    <pattern id="paper" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="none"/><path d="M30 6l6 10-6 10-6-10z" fill="#E8A33D" opacity="0.08"/></pattern>`;
  let s = `<rect width="${W}" height="${H}" fill="url(#wall)"/><rect width="${W}" height="800" fill="url(#paper)"/>`;
  s += `<rect y="770" width="${W}" height="16" fill="#2A1712"/><rect y="786" width="${W}" height="294" fill="url(#floor)"/>`;
  for (let i = 0; i < 14; i++) s += `<path d="M${960 + (i - 7) * 70} 786L${960 + (i - 7) * 230} 1080" stroke="#2C190F" stroke-width="2" opacity="0.6"/>`;
  for (const y of [830, 890, 970, 1060]) s += `<path d="M0 ${y}H${W}" stroke="#2C190F" stroke-width="2" opacity="0.4"/>`;
  // A window at night, with stars and a crescent moon.
  s += `<rect x="140" y="160" width="300" height="400" rx="6" fill="#4A2A1C"/><rect x="160" y="180" width="260" height="360" fill="url(#win)"/>`;
  s += `<g clip-path="inset(0)">${stars(61, 40, 360, '#E9E2FF').replace(/cx="([\d.]+)" cy="([\d.]+)"/g, (m, x, y) => `cx="${f1(160 + (+x) / W * 260)}" cy="${f1(180 + +y)}"`)}</g>`;
  s += `<circle cx="350" cy="260" r="34" fill="#FFF3CF"/><circle cx="366" cy="250" r="30" fill="#141228"/>`;
  s += `<path d="M290 180v360M160 360h260" stroke="#4A2A1C" stroke-width="12"/>`;
  s += `<path d="M120 150h340" stroke="#2A1712" stroke-width="10" stroke-linecap="round"/><path d="M130 156c20 140 10 300 40 420h-40z" fill="#7B2D3A"/><path d="M450 156c-20 140-10 300-40 420h40z" fill="#7B2D3A"/>`;
  // The fireplace.
  const fx = 840, fy = 770;
  s += `<circle cx="${fx}" cy="${fy - 120}" r="520" fill="url(#fireglow)"/>`;
  s += `<rect x="${fx - 300}" y="${fy - 470}" width="600" height="470" fill="url(#stone)"/>`;
  for (let y = fy - 460; y < fy; y += 46) for (let x = fx - 300 + ((y / 46) % 2) * 40; x < fx + 300; x += 80) s += `<rect x="${x + 2}" y="${y + 2}" width="76" height="42" rx="6" fill="#000" opacity="${(0.05 + r() * 0.1).toFixed(2)}"/>`;
  s += `<rect x="${fx - 340}" y="${fy - 500}" width="680" height="40" rx="6" fill="#5A3622"/><rect x="${fx - 340}" y="${fy - 500}" width="680" height="10" fill="#7A4D32"/>`;
  s += `<path d="M${fx - 170} ${fy}V${fy - 220}Q${fx} ${fy - 330} ${fx + 170} ${fy - 220}V${fy}z" fill="#1A0E0A"/>`;
  s += `<ellipse cx="${fx}" cy="${fy - 60}" rx="150" ry="70" fill="#FF8A2E" opacity="0.4" filter="url(#blur20)"/>`;
  s += `<g><rect x="${fx - 120}" y="${fy - 46}" width="240" height="30" rx="15" fill="#5A3622" transform="rotate(-6 ${fx} ${fy - 30})"/><rect x="${fx - 110}" y="${fy - 40}" width="220" height="28" rx="14" fill="#4A2C1B" transform="rotate(8 ${fx} ${fy - 30})"/></g>`;
  [[-60, 150, 60], [0, 200, 80], [60, 140, 60], [-20, 110, 50], [30, 120, 50]].forEach(([dx, h, wd], i) => {
    s += part('flame' + (i + 1), `<path d="M${fx + dx - wd} ${fy - 30}C${fx + dx - wd} ${fy - 30 - h * 0.5} ${fx + dx - wd * 0.2} ${fy - 30 - h * 0.6} ${fx + dx} ${fy - 30 - h}C${fx + dx + wd * 0.3} ${fy - 30 - h * 0.6} ${fx + dx + wd} ${fy - 30 - h * 0.45} ${fx + dx + wd} ${fy - 30}z" fill="url(#flame)" opacity="0.9"/>`, fx + dx, fy - 30, 'flame');
  });
  s += `<rect x="${fx - 190}" y="${fy}" width="380" height="24" fill="#3A2A22"/>`;
  // Garland along the mantel with lights, stockings in Beyond's four colours, two candles.
  const my = fy - 460;
  s += `<path d="M${fx - 330} ${my}Q${fx - 165} ${my + 50} ${fx} ${my}Q${fx + 165} ${my + 50} ${fx + 330} ${my}" stroke="#2D6B45" stroke-width="22" fill="none" stroke-linecap="round"/>`;
  for (let i = 0; i < 18; i++) {
    const t = (i + 0.5) / 18, seg = t < 0.5 ? t * 2 : (t - 0.5) * 2, x0 = t < 0.5 ? fx - 330 : fx, x = x0 + seg * 330;
    const y = my + 2 * (1 - seg) * seg * 50;
    s += bulb(lights, x, y + 6, WARM[i % WARM.length], 5);
  }
  DOTS.forEach((c, i) => {
    const x = fx - 225 + i * 150, y = my + 40;
    s += part('stocking' + (i + 1), `<g transform="translate(${x} ${y}) scale(0.78)"><path d="M-26 0h52v110q0 30 30 34q34 6 30 30q-6 30-60 20q-52-10-52-74z" fill="${c}"/><path d="M-26 0h52v110q0 30 30 34q34 6 30 30q-6 30-60 20q-52-10-52-74z" fill="url(#boxshade)"/><rect x="-32" y="-8" width="64" height="30" rx="8" fill="#FFF8EE"/></g>`, x, y - 6, 'sway');
  });
  for (const x of [fx - 300, fx + 290]) s += `<rect x="${x - 10}" y="${my - 90}" width="20" height="70" rx="4" fill="#FFF3DE"/><ellipse cx="${x}" cy="${my - 104}" rx="7" ry="14" fill="#FFD27A"/><circle cx="${x}" cy="${my - 104}" r="34" fill="#FFD27A" opacity="0.35" filter="url(#blur6)"/>`;
  lights.push([fx - 300, my - 104, '#FFD27A', 1], [fx + 290, my - 104, '#FFD27A', 1]);
  // A rug, an armchair with a blanket and a sleeping cat.
  s += `<ellipse cx="${fx}" cy="930" rx="460" ry="90" fill="#7E2F3A"/><ellipse cx="${fx}" cy="930" rx="420" ry="74" fill="none" stroke="#E8A33D" stroke-width="6" opacity="0.6"/>`;
  s += part('cat', `<g transform="translate(${fx - 30} 900)"><ellipse rx="70" ry="30" fill="#E3A15B"/><circle cx="58" cy="-12" r="26" fill="#E3A15B"/><path d="M44 -32l6 -20 10 16zM66 -34l8 -18 6 18z" fill="#E3A15B"/><path d="M-60 6q-40 10-30 30" stroke="#E3A15B" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M50 -12q6 4 12 0M64 -12q6 4 12 0" stroke="#5A3622" stroke-width="2.5" fill="none"/><path d="M-30 -20q20-10 40 0" stroke="#C9844A" stroke-width="5" fill="none"/></g>`, fx - 30, 930, 'breathe');
  s += `<g transform="translate(250 760)"><rect x="-130" y="-40" width="260" height="200" rx="40" fill="#2F7D6D"/><rect x="-160" y="-150" width="80" height="250" rx="40" fill="#276A5C"/><rect x="80" y="-150" width="80" height="250" rx="40" fill="#276A5C"/><rect x="-110" y="-240" width="220" height="230" rx="50" fill="#2F7D6D"/><path d="M-100 -40h200l-20 170h-160z" fill="#E8A33D" opacity="0.9"/><path d="M-100 0h200M-96 40h192M-92 80h184" stroke="#FFF3DE" stroke-width="5" opacity="0.6"/></g>`;
  // The tree, big and bright, with presents underneath.
  s += fir(lights, 1460, 860, 640, 57);
  s += present(1230, 790, 130, 90, '#D85A30', '#FFF3DE', 'present1') + present(1350, 820, 100, 64, '#378ADD', '#F2C35B', 'present2') + present(1560, 800, 120, 84, '#2F7D6D', '#F2C35B', 'present3') + present(1670, 830, 90, 56, '#B9A0FF', '#FFF3DE', 'present4') + present(1440, 838, 80, 50, '#E8A33D', '#D85A30', 'present5');
  s += `<rect width="${W}" height="${H}" fill="url(#vignette)"/>`;
  return { file: 'fireside', svg: svg(s, defs), lights, fx: { fire: [fx, fy - 30, 340, 220] } };
}

// MARK: - 3. A snowy night: a cabin with its windows lit, pines in snow, Santa's sleigh across the moon.

function snow() {
  const lights = [];
  const r = rng(71);
  const defs = `
    <linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0D0C18"/><stop offset="0.55" stop-color="#2C2458"/><stop offset="1" stop-color="#5A4A9A"/></linearGradient>
    <radialGradient id="nmoon" cx="40%" cy="38%" r="65%"><stop offset="0" stop-color="#FFFDF2"/><stop offset="1" stop-color="#E9E0C4"/></radialGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#E9E2FF" stop-opacity="0.45"/><stop offset="1" stop-color="#E9E2FF" stop-opacity="0"/></radialGradient>
    <linearGradient id="snow1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9C6EE"/><stop offset="1" stop-color="#8E88C8"/></linearGradient>
    <linearGradient id="snow2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2F0FF"/><stop offset="1" stop-color="#B9B3E6"/></linearGradient>
    <radialGradient id="winglow"><stop offset="0" stop-color="#FFC861" stop-opacity="0.65"/><stop offset="1" stop-color="#FFC861" stop-opacity="0"/></radialGradient>`;
  let s = `<rect width="${W}" height="${H}" fill="url(#nsky)"/>`;
  s += stars(73, 260, 640, '#E9E2FF');
  s += `<circle cx="560" cy="300" r="300" fill="url(#halo)"/><circle cx="560" cy="300" r="140" fill="url(#nmoon)"/>`;
  s += `<circle cx="520" cy="270" r="20" fill="#DCD2B0" opacity="0.5"/><circle cx="610" cy="340" r="28" fill="#DCD2B0" opacity="0.45"/><circle cx="590" cy="250" r="10" fill="#DCD2B0" opacity="0.5"/>`;
  // Santa's sleigh and reindeer crossing the moon.
  const deer = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0q14-6 30 0l6 -10 4 4 -4 8q4 2 2 8l-6 2 4 14-4 0-4-12h-20l-4 12h-4l2-14q-10-4-6-12z" fill="#17142A"/><path d="M36 -10l-2 -8M36 -10l6 -6M38 -14l4 -2" stroke="#17142A" stroke-width="2"/></g>`;
  s += part('sleigh', `<g transform="translate(380 320) rotate(-8)">${deer(0, 0)}${deer(52, -6)}${deer(104, -12)}${deer(156, -18)}
    <path d="M-12 6Q-40 10 -60 8" stroke="#17142A" stroke-width="2"/>
    <path d="M-150 -6h80q10 0 10 14v12h-76q-20 0-24-14z" fill="#17142A"/><path d="M-158 26h100q12 0 14 -8" stroke="#17142A" stroke-width="4" fill="none"/>
    <circle cx="-110" cy="-16" r="12" fill="#17142A"/><path d="M-128 -14q16 -26 36 -6z" fill="#17142A"/><circle cx="-80" cy="-14" r="10" fill="#17142A"/></g>`, 380, 320, 'fly');
  lights.push([548, 300, '#FF6B5A']);
  // Far hills, forest, near hills.
  s += `<path d="M0 640C260 590 520 620 760 600S1300 560 1920 610V1080H0z" fill="url(#snow1)" opacity="0.7"/>`;
  const pine = (x, y, h, snowy, dark) => {
    let g = `<g transform="translate(${f1(x)} ${f1(y)})"><rect x="${f1(-h * 0.03)}" y="${f1(-h * 0.1)}" width="${f1(h * 0.06)}" height="${f1(h * 0.12)}" fill="#2A1D2E"/>`;
    for (let i = 0; i < 4; i++) {
      const t = -h + i * h * 0.2, w = h * (0.16 + i * 0.08), b = t + h * 0.38;
      g += `<path d="M0 ${f1(t)}L${f1(w)} ${f1(b)}H${f1(-w)}z" fill="${dark}"/>`;
      if (snowy) g += `<path d="M0 ${f1(t)}L${f1(w * 0.6)} ${f1(t + h * 0.22)}q${f1(-w * 0.3)} -8 ${f1(-w * 0.6)} 4q${f1(-w * 0.3)} -10 ${f1(-w * 0.6)} -4z" fill="#F2F0FF" opacity="0.92"/>`;
    }
    return g + '</g>';
  };
  for (let i = 0; i < 40; i++) s += pine(r() * W, 640 + r() * 30, 70 + r() * 60, true, '#24305A');
  s += `<path d="M0 720C300 680 700 730 1000 700S1600 660 1920 700V1080H0z" fill="url(#snow1)"/>`;
  for (let i = 0; i < 22; i++) { const x = r() * W; if (x > 900 && x < 1500) continue; s += pine(x, 716 + r() * 30, 140 + r() * 90, true, '#1D2A4E'); }
  // The cabin.
  const cx = 1180, cy = 780;
  s += `<circle cx="${cx}" cy="${cy}" r="300" fill="url(#winglow)"/>`;
  s += `<path d="M${cx - 220} ${cy}v-170l220 -150 220 150v170z" fill="#5A2E2A"/>`;
  for (let y = cy - 160; y < cy; y += 26) s += `<path d="M${cx - 220} ${y}h440" stroke="#3E1E1C" stroke-width="3" opacity="0.6"/>`;
  s += `<path d="M${cx - 270} ${cy - 160}L${cx} ${cy - 350}L${cx + 270} ${cy - 160}" stroke="#F2F0FF" stroke-width="44" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
  s += `<rect x="${cx + 110}" y="${cy - 360}" width="50" height="110" fill="#3E2A2E"/><rect x="${cx + 100}" y="${cy - 372}" width="70" height="20" rx="8" fill="#F2F0FF"/>`;
  for (let i = 0; i < 5; i++) s += `<circle cx="${cx + 140 + i * 26 + r() * 10}" cy="${cy - 400 - i * 48}" r="${18 + i * 7}" fill="#B9B3E6" opacity="${(0.35 - i * 0.05).toFixed(2)}" filter="url(#blur6)"/>`;
  for (const wx of [cx - 150, cx + 70]) {
    s += `<rect x="${wx}" y="${cy - 130}" width="80" height="80" rx="4" fill="#FFC861"/><rect x="${wx}" y="${cy - 130}" width="80" height="80" rx="4" fill="#FF9A3C" opacity="0.3"/><path d="M${wx + 40} ${cy - 130}v80M${wx} ${cy - 90}h80" stroke="#5A2E2A" stroke-width="6"/><path d="M${wx - 6} ${cy - 50}h92" stroke="#F2F0FF" stroke-width="10" stroke-linecap="round"/>`;
    lights.push([wx + 40, cy - 90, '#FFC861', 2]);
  }
  s += `<rect x="${cx - 36}" y="${cy - 120}" width="72" height="120" rx="6" fill="#2F7D6D"/><circle cx="${cx}" cy="${cy - 88}" r="22" fill="none" stroke="#2D6B45" stroke-width="10"/><circle cx="${cx}" cy="${cy - 110}" r="6" fill="#D85A30"/>`;
  // Lights along the eaves.
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, x = cx - 250 + t * 500, y = (t < 0.5 ? cy - 160 - t * 2 * 180 : cy - 340 + (t - 0.5) * 2 * 180) + 26;
    s += bulb(lights, x, y, DOTS[i % 4] === '#2F7D6D' ? '#7FE0B0' : DOTS[i % 4], 5);
  }
  // Near snow, with a path to the door and soft blue shadows.
  s += `<path d="M0 820C400 790 800 840 1200 800S1700 780 1920 800V1080H0z" fill="url(#snow2)"/>`;
  // A lit pine by the cabin.
  s += fir(lights, 1560, 860, 300, 77, { colours: ['#FFD27A', '#FF6B5A', '#7FC4FF', '#7FE0B0'] });
  s += `<path d="M1430 860q130-30 260 0" stroke="#F2F0FF" stroke-width="16" stroke-linecap="round" fill="none"/>`;
  s += `<path d="M${cx - 40} ${cy + 10}C${cx - 60} 900 ${cx - 260} 980 ${cx - 420} 1080H${cx - 120}C${cx - 40} 980 ${cx + 20} 900 ${cx + 40} ${cy + 10}z" fill="#ABA4DD" opacity="0.6"/>`;
  for (let i = 0; i < 14; i++) s += pine(r() < 0.5 ? r() * 700 : 1700 + r() * 220, 900 + r() * 150, 200 + r() * 120, true, '#18203F');
  // A snowman.
  s += part('snowman', `<g transform="translate(420 930)"><ellipse cy="70" rx="90" ry="14" fill="#8E88C8" opacity="0.6"/><circle cy="20" r="70" fill="#F7F6FF"/><circle cy="-80" r="50" fill="#F7F6FF"/><circle cy="-160" r="36" fill="#F7F6FF"/><path d="M-4 -160l40 6-40 6z" fill="#E8A33D"/><circle cx="-12" cy="-172" r="5" fill="#22221F"/><circle cx="12" cy="-172" r="5" fill="#22221F"/><path d="M-40 -126q40 20 80 0v20q-40 14-80 0z" fill="#D85A30"/><path d="M22 -112v50h20v-46z" fill="#D85A30"/><path d="M-30 -196h60l-6 -50h-48z" fill="#22221F"/><rect x="-44" y="-200" width="88" height="10" rx="4" fill="#22221F"/><path d="M50 -80l70 -40M-50 -80l-70 -30" stroke="#5A3A22" stroke-width="7" stroke-linecap="round"/><circle cy="-80" r="6" fill="#22221F"/><circle cy="-56" r="6" fill="#22221F"/></g>`, 420, 1000, 'sway');
  // Snowflakes resting in the air (the TV adds falling ones).
  for (let i = 0; i < 160; i++) s += `<circle cx="${f1(r() * W)}" cy="${f1(r() * H)}" r="${f1(1 + r() * 3)}" fill="#fff" opacity="${(0.3 + r() * 0.5).toFixed(2)}"/>`;
  return { file: 'snow', svg: svg(s, defs), lights, fx: { snow: 1 } };
}

// MARK: - 4. Kiwi in the bush: a kiwi in a Santa hat under ponga ferns strung with lights, glow-worms all round.

function kiwi() {
  const lights = [];
  const r = rng(91);
  const defs = `
    <linearGradient id="ksky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1A1E"/><stop offset="0.6" stop-color="#14343A"/><stop offset="1" stop-color="#1D4A47"/></linearGradient>
    <radialGradient id="kmoon"><stop offset="0" stop-color="#E9F7EF" stop-opacity="0.5"/><stop offset="1" stop-color="#E9F7EF" stop-opacity="0"/></radialGradient>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E3A2C"/><stop offset="1" stop-color="#0E1F17"/></linearGradient>
    <radialGradient id="kbody" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#9A7650"/><stop offset="1" stop-color="#5C4126"/></radialGradient>
    <radialGradient id="pool"><stop offset="0" stop-color="#FFD27A" stop-opacity="0.45"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>`;
  let s = `<rect width="${W}" height="${H}" fill="url(#ksky)"/>`;
  s += stars(93, 160, 420, '#E9F7EF');
  s += `<circle cx="560" cy="190" r="260" fill="url(#kmoon)"/><circle cx="560" cy="190" r="66" fill="#F4FAF2"/>`;
  // Layers of bush: far canopy silhouettes.
  const canopyLayer = (y, col, seed, n) => { const q = rng(seed); let g = ''; for (let i = 0; i < n; i++) { const x = q() * W, rad = 60 + q() * 90; g += `<circle cx="${f1(x)}" cy="${f1(y + q() * 40)}" r="${f1(rad)}" fill="${col}"/>`; } return g + `<rect y="${y + 30}" width="${W}" height="${H - y}" fill="${col}"/>`; };
  s += canopyLayer(520, '#123029', 95, 30);
  s += canopyLayer(640, '#0F2721', 96, 26);
  // A ponga (silver tree fern): a trunk with fronds arching out.
  const ponga = (x, y, h, k, seed, lit, fronds) => {
    const q = rng(seed), cy = y - h;
    let g = h > 20 ? `<path d="M${x - 14 * k} ${y}C${x - 10 * k} ${y - h * 0.5} ${x - 6 * k} ${y - h * 0.8} ${x} ${cy}C${x + 6 * k} ${y - h * 0.8} ${x + 10 * k} ${y - h * 0.5} ${x + 14 * k} ${y}z" fill="#2B1F17"/>` : '';
    if (h > 20) for (let yy = cy + 20; yy < y; yy += 18 * k) g += `<path d="M${x - 10 * k} ${yy}q${10 * k} 6 ${20 * k} 0" stroke="#3E2D21" stroke-width="${3 * k}" fill="none"/>`;
    const n = fronds || 13;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI + (i + 0.5) / n * Math.PI + (q() - 0.5) * 0.15, len = (230 + q() * 70) * k;
      const dx0 = Math.cos(a), up = -Math.sin(a);
      const mx = x + dx0 * len * 0.55, my = cy - len * (0.22 + 0.35 * up);
      const ex = x + dx0 * len * (1 - 0.35 * up), ey = cy + len * (0.42 - 0.72 * up);
      g += `<path d="M${x} ${cy}Q${f1(mx)} ${f1(my)} ${f1(ex)} ${f1(ey)}" stroke="#2F6B45" stroke-width="${3 * k}" fill="none"/>`;
      for (let t = 0.1; t < 0.98; t += 0.045) {
        const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * mx + t * t * ex, py = (1 - t) * (1 - t) * cy + 2 * (1 - t) * t * my + t * t * ey;
        const tx = 2 * (1 - t) * (mx - x) + 2 * t * (ex - mx), ty = 2 * (1 - t) * (my - cy) + 2 * t * (ey - my), dl = Math.hypot(tx, ty);
        const ux = tx / dl, uy = ty / dl, nx = -uy, ny = ux, l = (Math.sin(Math.PI * Math.min(1, t * 1.3)) * 30 + 6) * k;
        const c = q() < 0.5 ? '#3F8A56' : '#2E6E44';
        g += `<path d="M${f1(px)} ${f1(py)}q${f1(nx * l * 0.5 + ux * l * 0.2)} ${f1(ny * l * 0.5 + uy * l * 0.2 + l * 0.15)} ${f1(nx * l + ux * l * 0.35)} ${f1(ny * l + uy * l * 0.35 + l * 0.4)}M${f1(px)} ${f1(py)}q${f1(-nx * l * 0.5 + ux * l * 0.2)} ${f1(-ny * l * 0.5 + uy * l * 0.2 + l * 0.15)} ${f1(-nx * l + ux * l * 0.35)} ${f1(-ny * l + uy * l * 0.35 + l * 0.4)}" stroke="${c}" stroke-width="${3 * k}" stroke-linecap="round" fill="none"/>`;
        if (lit && q() < 0.13) g += bulb(lights, px, py + 4 * k, WARM[Math.floor(q() * WARM.length)], 4.5 * k);
      }
    }
    return g;
  };
  s += ponga(240, 760, 360, 0.9, 101, false);
  s += ponga(1700, 740, 330, 0.85, 102, false);
  s += `<rect y="760" width="${W}" height="320" fill="url(#ground)"/>`;
  // Glow-worms: tiny blue-green lights on the bank.
  for (let i = 0; i < 120; i++) {
    const x = r() * W, y = 470 + r() * 330;
    if (x > 600 && x < 1400 && y < 700) continue;
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1.2 + r() * 1.4)}" fill="#8FFFF0" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
    if (i % 3 === 0) lights.push([Math.round(x), Math.round(y), '#8FFFF0', 3]);
  }
  // The Christmas ponga: a tree fern in the middle, lit with fairy lights and a star on top.
  s += ponga(960, 800, 320, 1.2, 103, true, 15);
  s += star5(960, 440, 30);
  lights.push([960, 440, '#FFE9A8', 1]);
  // Ground ferns and a fallen log at the front.
  s += ponga(110, 1040, 0, 1.1, 121, false, 9) + ponga(1830, 1040, 0, 1.1, 122, false, 9) + ponga(400, 1070, 0, 0.7, 123, false, 8) + ponga(1500, 1080, 0, 0.75, 124, false, 8);
  s += `<path d="M1180 990c60-30 260-30 380 -6q30 10 0 30c-120 24-320 26-380 2q-20-14 0-26z" fill="#3A2A1E"/><ellipse cx="1560" cy="1000" rx="18" ry="22" fill="#5A4430"/><ellipse cx="1560" cy="1000" rx="10" ry="12" fill="#3A2A1E"/>`;
  // The kiwi, in a Santa hat, beside a present, in a pool of warm light from the tree.
  const kx = 780, ky = 900;
  s += `<ellipse cx="${kx + 60}" cy="${ky + 40}" rx="300" ry="60" fill="url(#pool)"/>`;
  s += part('kiwi', `<g transform="translate(${kx} ${ky})">
    <ellipse cy="108" rx="120" ry="16" fill="#000" opacity="0.35" filter="url(#blur6)"/>
    <path d="M-30 60l-8 44h-24M-38 104l-6 6M14 60l6 44h24M20 104l4 6" stroke="#C9A06A" stroke-width="8" stroke-linecap="round" fill="none"/>
    <ellipse rx="110" ry="80" fill="url(#kbody)"/>
    ${(() => { const q = rng(201); return Array.from({ length: 90 }, () => { const a = q() * Math.PI * 2, d = Math.sqrt(q()) * 0.9; return `<path d="M${f1(Math.cos(a) * 100 * d)} ${f1(Math.sin(a) * 72 * d)}l${f1(-6 + q() * 4)} ${f1(8 + q() * 6)}" stroke="#4A321C" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>`; }).join(''); })()}
    <circle cx="96" cy="-46" r="40" fill="url(#kbody)"/>
    <path d="M128 -40Q210 -10 262 30" stroke="#E2C48E" stroke-width="10" stroke-linecap="round" fill="none"/>
    <circle cx="112" cy="-54" r="6" fill="#121212"/><circle cx="114" cy="-56" r="2" fill="#fff"/>
    <path d="M70 -76Q90 -150 170 -150Q130 -110 132 -80z" fill="#D8303A"/>
    <rect x="60" y="-88" width="84" height="20" rx="10" fill="#FFF8EE"/><circle cx="176" cy="-150" r="14" fill="#FFF8EE"/>
  </g>`, kx, ky + 108, 'hop');
  s += present(560, 930, 120, 84, '#D85A30', '#F2C35B', 'present1') + present(1040, 950, 96, 66, '#378ADD', '#FFF3DE', 'present2');
  return { file: 'kiwi', svg: svg(s, defs), lights, fx: { glow: 1 } };
}

const SCENES = [beach, fireside, snow, kiwi];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 4 / 3 });
  const dir = path.join(ROOT, 'docs/art/christmas');
  fs.mkdirSync(dir, { recursive: true });
  const meta = [];
  // The stage and the parts are for the TV's own 1920 x 1080 canvas: drawn at that size, pixel for pixel.
  const flat = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const PART = /<!--P (\S+) (-?\d+) (-?\d+) (\w+)-->([\s\S]*?)<!--\/P-->/g;
  for (const make of SCENES) {
    const sc = make();
    await page.setContent(`<html><body style="margin:0">${sc.svg}</body></html>`);
    await page.screenshot({ path: path.join(dir, sc.file + '.jpg'), type: 'jpeg', quality: 86 });
    await flat.setContent(`<html><body style="margin:0">${sc.svg.replace(PART, '')}</body></html>`);
    await flat.screenshot({ path: path.join(dir, sc.file + '-stage.jpg'), type: 'jpeg', quality: 82 });
    const defs = sc.svg.match(/<defs>[\s\S]*?<\/defs>/)[0], parts = [];
    for (const m of sc.svg.matchAll(PART)) {
      const [, name, px, py, move, body] = m;
      await flat.setContent(`<html><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${defs}<g id="p">${body}</g></svg></body></html>`);
      // getBBox leaves out strokes and soft shadows, so a margin round it keeps them.
      const b = await flat.evaluate(() => { const r = document.getElementById('p').getBBox(); return [r.x, r.y, r.width, r.height]; });
      const x = Math.max(0, Math.floor(b[0] - 24)), y = Math.max(0, Math.floor(b[1] - 24));
      const w = Math.min(W, Math.ceil(b[0] + b[2] + 24)) - x, h = Math.min(H, Math.ceil(b[1] + b[3] + 24)) - y;
      await flat.screenshot({ path: path.join(dir, `${sc.file}-${name}.png`), clip: { x, y, width: w, height: h }, omitBackground: true });
      parts.push([name, x, y, w, h, +px, +py, move]);
    }
    meta.push({ id: sc.file, lights: sc.lights, fx: sc.fx, parts });
    console.log('drew', sc.file, sc.lights.length, 'lights', parts.length, 'parts');
  }
  await browser.close();
  const js = '/*\n * Made by tools/xmas_art.js (ADR 0089): never edit by hand, run the tool again. Where each Christmas scene\'s lights,\n' +
    ' * fire, sea and glow-worms are, in 1920 x 1080, so web/xmas.js can bring the picture to life, and the parts the Light show\n' +
    ' * moves to the music (ADR 0121): [name, x, y, width, height, swing x, swing y, how it moves]. Plain ES5.\n */\n' +
    'var XmasScenes = ' + JSON.stringify(meta) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'web/xmasscenes.js'), js);
})();
