/*
 * Shape of light (ADR 0082): for a TV that is a projector. Point it at the couch (or a bookcase, a door, the
 * Christmas tree), trace round it with the remote, one dot at a time, then light up just that shape: a glowing line,
 * running lights, a colour fill, a rainbow, sparkles, a halo or a sweep. The rest of the picture stays black, so the
 * projector throws light only where the shape is.
 *
 * Started from the Light show's picker with the remote alone. Tracing: the arrows move a bright cross (held, it
 * speeds up), OK puts a dot down, Back takes the last one away, and OK on the first dot closes the shape. Lit up:
 * ◀ ▶ another effect, ▲ ▼ another colour, OK shows the help, Back goes to the start, where the shape can be fixed or
 * traced again. One shape is kept on this TV (as fractions of the screen, so it fits any size); nothing is sent.
 *
 * No camera: a later step may let a phone's camera find the outline (ADR 0082). Plain ES5, one canvas; a TV that
 * Google TV marks as low power (BeyondTable.lowPower) draws at half size, 30 frames a second, without the wide glow.
 */
var LightShape = (function () {
  'use strict';

  var W = 1920, H = 1080;
  var KEY = 'beyond.lightshape';
  var MAX_DOTS = 40;
  // How close (screen pixels) the cross must be to the first dot for OK to close the shape.
  var CLOSE = 44;
  // A tap moves this far; a held arrow speeds up to FAST.
  var SLOW = 6, FAST = 52, REPEAT = 260;
  var VIOLET = '#6E3DDB', LILAC = '#9E7BFF', PAPER = '#F7F6F2';
  // Beyond's four dots: moss, ember, coral and blue.
  var DOTS = ['#2F7D6D', '#E8A33D', '#D85A30', '#378ADD'];

  function say(pt, en, es) { return typeof tr === 'function' ? tr(pt, en, es) : en; }

  // MARK: - The sums, apart from the screen (tests/lightshape.test.js)

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /**
   * How far the next press moves: SLOW for a tap, faster each time the same arrow comes again within REPEAT ms (a
   * held arrow repeats), up to FAST. Returns the new speed.
   */
  function speedUp(speed, sameKey, gap) {
    if (!sameKey || gap > REPEAT || !speed) return SLOW;
    return Math.min(FAST, Math.max(SLOW, speed * 1.3));
  }

  /** The cross moved by (dx, dy) times step, kept on the screen. */
  function move(p, dx, dy, step) {
    return {x: clamp(p.x + dx * step, 0, W), y: clamp(p.y + dy * step, 0, H)};
  }

  /** True when p is close enough to the first dot to close a shape of three dots or more. */
  function closes(p, pts) {
    if (pts.length < 3) return false;
    var dx = p.x - pts[0].x, dy = p.y - pts[0].y;
    return dx * dx + dy * dy <= CLOSE * CLOSE;
  }

  /** Is (x, y) inside the shape? (Even-odd, so a shape that crosses itself still answers.) */
  function inside(x, y, pts) {
    var hit = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var a = pts[i], b = pts[j];
      if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) hit = !hit;
    }
    return hit;
  }

  /** Lengths round the closed shape: cum[i] is how far along dot i is, total the whole way round. */
  function measure(pts) {
    var cum = [0], total = 0;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      total += Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y));
      cum.push(total);
    }
    return {cum: cum, total: total};
  }

  /** The point d along the closed shape (wrapping round), given measure(pts). */
  function along(pts, m, d) {
    if (!pts.length) return {x: 0, y: 0};
    if (m.total <= 0) return {x: pts[0].x, y: pts[0].y};
    d = ((d % m.total) + m.total) % m.total;
    for (var i = 0; i < pts.length; i++) {
      if (d <= m.cum[i + 1]) {
        var a = pts[i], b = pts[(i + 1) % pts.length], seg = m.cum[i + 1] - m.cum[i], f = seg > 0 ? (d - m.cum[i]) / seg : 0;
        return {x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f};
      }
    }
    return {x: pts[0].x, y: pts[0].y};
  }

  /** The box round the shape. */
  function box(pts) {
    var b = {x0: W, y0: H, x1: 0, y1: 0};
    for (var i = 0; i < pts.length; i++) {
      b.x0 = Math.min(b.x0, pts[i].x); b.y0 = Math.min(b.y0, pts[i].y);
      b.x1 = Math.max(b.x1, pts[i].x); b.y1 = Math.max(b.y1, pts[i].y);
    }
    return b;
  }

  /** n spots inside the shape for the sparkles, each with its own twinkle, from a fixed seed so they don't jump. */
  function sparkles(pts, n) {
    var b = box(pts), out = [], seed = 7, tries = 0;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    while (out.length < n && tries < n * 30) {
      tries++;
      var x = b.x0 + rnd() * (b.x1 - b.x0), y = b.y0 + rnd() * (b.y1 - b.y0);
      if (inside(x, y, pts)) out.push({x: x, y: y, phase: rnd() * 6.283, speed: 0.6 + rnd() * 1.4, size: 3 + rnd() * 6, dot: out.length % 4});
    }
    return out;
  }

  /** The shape as kept on the TV: fractions of the screen, four places, so it fits a TV of any size. */
  function pack(pts) {
    var out = [];
    for (var i = 0; i < pts.length; i++) out.push([Math.round(pts[i].x / W * 10000) / 10000, Math.round(pts[i].y / H * 10000) / 10000]);
    return JSON.stringify({v: 1, pts: out});
  }

  /** The kept shape back as screen points, or [] for nothing (or anything that isn't one). */
  function unpack(text) {
    try {
      var v = JSON.parse(text), out = [];
      if (!v || !v.pts || !v.pts.length) return [];
      for (var i = 0; i < v.pts.length && i < MAX_DOTS; i++) {
        var p = v.pts[i];
        if (!p || typeof p[0] !== 'number' || typeof p[1] !== 'number') return [];
        out.push({x: clamp(p[0], 0, 1) * W, y: clamp(p[1], 0, 1) * H});
      }
      return out.length >= 3 ? out : [];
    } catch (e) { return []; }
  }

  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }

  /** Between colours a and b (#rrggbb), f from 0 to 1, as rgba with alpha. */
  function mix(a, b, f, alpha) {
    var x = hex(a), y = hex(b);
    return 'rgba(' + Math.round(x[0] + (y[0] - x[0]) * f) + ',' + Math.round(x[1] + (y[1] - x[1]) * f) + ',' +
      Math.round(x[2] + (y[2] - x[2]) * f) + ',' + (alpha === undefined ? 1 : alpha) + ')';
  }

  // MARK: - Colours and effects

  var COLOURS = [
    {id: 'dots', name: function () { return say('As quatro cores', 'The four dots', 'Los cuatro colores'); }},
    {id: 'violet', hex: VIOLET, name: function () { return say('Roxo', 'Purple', 'Morado'); }},
    {id: 'lilac', hex: LILAC, name: function () { return say('Lilás', 'Lilac', 'Lila'); }},
    {id: 'ember', hex: DOTS[1], name: function () { return say('Âmbar', 'Amber', 'Ámbar'); }},
    {id: 'coral', hex: DOTS[2], name: function () { return say('Coral', 'Coral', 'Coral'); }},
    {id: 'blue', hex: DOTS[3], name: function () { return say('Azul', 'Blue', 'Azul'); }},
    {id: 'moss', hex: DOTS[0], name: function () { return say('Verde', 'Green', 'Verde'); }},
    {id: 'white', hex: PAPER, name: function () { return say('Branco quente', 'Warm white', 'Blanco cálido'); }}
  ];

  /** The colour now (t in ms), offset by k places along the four dots; the four dots drift slowly from one to the next. */
  function colourAt(ci, t, k, alpha) {
    var c = COLOURS[ci] || COLOURS[0];
    if (c.hex) return mix(c.hex, c.hex, 0, alpha);
    var s = t / 3000 + (k || 0), i = Math.floor(s), f = s - i;
    return mix(DOTS[((i % 4) + 4) % 4], DOTS[(((i + 1) % 4) + 4) % 4], f, alpha);
  }

  function path(c, pts) {
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.closePath();
  }

  /** A soft line: wide faint strokes under a sharp one. Light mode skips the widest. */
  function glowLine(c, S, colour, a, width) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    path(c, S.pts);
    if (!S.light) { c.strokeStyle = colour(0.12 * a); c.lineWidth = width * 7; c.stroke(); }
    c.strokeStyle = colour(0.3 * a); c.lineWidth = width * 3; c.stroke();
    c.strokeStyle = colour(a); c.lineWidth = width; c.stroke();
  }

  var EFFECTS = [
    {id: 'glow', icon: '✨', name: function () { return say('Linha brilhante', 'Glow line', 'Línea brillante'); },
      draw: function (c, S, t, ci) {
        var a = 0.75 + 0.25 * Math.sin(t / 700);
        glowLine(c, S, function (al) { return colourAt(ci, t, 0, al); }, a, 10);
      }},
    {id: 'chase', icon: '🏃', name: function () { return say('Luzes correndo', 'Running lights', 'Luces que corren'); },
      draw: function (c, S, t, ci) {
        glowLine(c, S, function (al) { return colourAt(ci, t, 0, al); }, 0.18, 6);
        var n = Math.max(12, Math.min(60, Math.round(S.m.total / 70))), gap = S.m.total / n, run = t * 0.25;
        for (var i = 0; i < n; i++) {
          var p = along(S.pts, S.m, run + i * gap), lit = i % 3 === 0;
          c.fillStyle = colourAt(ci, t, i % 4, lit ? 1 : 0.35);
          c.beginPath(); c.arc(p.x, p.y, lit ? 14 : 8, 0, 6.283); c.fill();
        }
      }},
    {id: 'fill', icon: '🎨', name: function () { return say('Cor por dentro', 'Colour fill', 'Color por dentro'); },
      draw: function (c, S, t, ci) {
        path(c, S.pts);
        c.fillStyle = colourAt(ci, t, 0, 0.55 + 0.35 * Math.sin(t / 1600));
        c.fill();
        glowLine(c, S, function (al) { return colourAt(ci, t, 0, al); }, 0.9, 5);
      }},
    {id: 'rainbow', icon: '🌈', name: function () { return say('Arco-íris', 'Rainbow', 'Arcoíris'); },
      draw: function (c, S, t, ci) {
        var b = S.box, wide = Math.max(1, b.x1 - b.x0), band = wide / 4, shift = (t * 0.12) % (band * 5);
        c.save();
        path(c, S.pts); c.clip();
        // Five bands sliding right, each wrapping back to the left, so the shape is always covered.
        for (var i = 0; i < 5; i++) {
          var x = b.x0 - band + (i * band + shift) % (band * 5);
          c.fillStyle = COLOURS[ci].hex ? colourAt(ci, t, 0, 0.35 + 0.5 * ((i + 5) % 2)) : colourAt(0, 0, i, 0.85);
          c.fillRect(x, b.y0, band + 1, b.y1 - b.y0);
        }
        c.restore();
        glowLine(c, S, function (al) { return mix(PAPER, PAPER, 0, al); }, 0.5, 4);
      }},
    {id: 'sparkle', icon: '⭐', name: function () { return say('Brilhinhos', 'Sparkles', 'Destellos'); },
      draw: function (c, S, t, ci) {
        glowLine(c, S, function (al) { return colourAt(ci, t, 0, al); }, 0.25, 4);
        for (var i = 0; i < S.stars.length; i++) {
          var s = S.stars[i], a = Math.max(0, Math.sin(t / 1000 * s.speed + s.phase));
          if (a < 0.05) continue;
          var r = s.size * (0.6 + a);
          c.fillStyle = colourAt(ci, t, s.dot, a);
          c.fillRect(s.x - r, s.y - 1.5, r * 2, 3);
          c.fillRect(s.x - 1.5, s.y - r, 3, r * 2);
          c.beginPath(); c.arc(s.x, s.y, r * 0.45, 0, 6.283); c.fill();
        }
      }},
    {id: 'halo', icon: '😇', name: function () { return say('Auréola', 'Halo', 'Aureola'); },
      draw: function (c, S, t, ci) {
        // Glow all round, then black over the inside: the light falls round the shape, never on whoever sits there.
        var a = 0.7 + 0.3 * Math.sin(t / 900);
        glowLine(c, S, function (al) { return colourAt(ci, t, 0, al); }, a, 18);
        path(c, S.pts);
        c.fillStyle = '#000';
        c.fill();
      }},
    {id: 'sweep', icon: '🔦', name: function () { return say('Varredura', 'Sweep', 'Barrido'); },
      draw: function (c, S, t, ci) {
        var b = S.box, wide = b.x1 - b.x0, f = (Math.sin(t / 1400) + 1) / 2, x = b.x0 + wide * f, w = Math.max(60, wide / 5);
        c.save();
        path(c, S.pts); c.clip();
        c.fillStyle = colourAt(ci, t, 0, 0.18);
        c.fillRect(b.x0, b.y0, wide, b.y1 - b.y0);
        c.fillStyle = colourAt(ci, t, 0, 0.5);
        c.fillRect(x - w, b.y0, w * 2, b.y1 - b.y0);
        c.fillStyle = colourAt(ci, t, 0, 0.9);
        c.fillRect(x - w / 4, b.y0, w / 2, b.y1 - b.y0);
        c.restore();
        glowLine(c, S, function (al) { return colourAt(ci, t, 0, al); }, 0.6, 5);
      }}
  ];

  // MARK: - Keeping the shape

  function load() {
    try { return unpack(window.localStorage.getItem(KEY)); } catch (e) { return []; }
  }

  function save(pts) {
    try { window.localStorage.setItem(KEY, pack(pts)); } catch (e) {}
  }

  // MARK: - The screen

  var shape = [], effect = 0, colour = 0;
  var start$ = null, canvas = null, c2 = null, raf = null, scale = 1, light = false, last = 0, hideAt = 0, label = null, help = null, live = null;

  function lowPower() {
    var b = window.BeyondTable;
    try { return !!(b && b.lowPower && b.lowPower()); } catch (e) { return false; }
  }

  function makeCanvas(l) {
    light = lowPower();
    scale = light ? 0.5 : 1;
    canvas = document.createElement('canvas');
    canvas.className = 'ls-canvas';
    canvas.width = W * scale; canvas.height = H * scale;
    l.appendChild(canvas);
    c2 = canvas.getContext('2d');
  }

  function later(f) {
    var r = window.requestAnimationFrame || window.webkitRequestAnimationFrame || function (g) { return setTimeout(g, 16); };
    raf = r(f);
  }

  function stopFrames() {
    if (raf) (window.cancelAnimationFrame || window.webkitCancelAnimationFrame || clearTimeout)(raf);
    raf = null; c2 = null; canvas = null; label = null; help = null; live = null;
  }

  function blank() {
    c2.setTransform(1, 0, 0, 1, 0, 0);
    c2.fillStyle = '#000';
    c2.fillRect(0, 0, canvas.width, canvas.height);
    c2.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function tell(node, text) {
    if (!node) return;
    node.textContent = text;
    UI.setClass(node, 'shown', true);
    hideAt = Date.now() + 5000;
  }

  // Tracing

  function traceHelp(pts, cur) {
    if (closes(cur, pts)) return say('OK fecha a forma', 'OK to close the shape', 'OK cierra la forma');
    if (!pts.length) return say('Leve a cruz até um canto do sofá e aperte OK', 'Move the cross to a corner of the couch and press OK', 'Lleva la cruz a una esquina del sofá y pulsa OK');
    if (pts.length < 3) return say('Siga em volta: OK põe o próximo ponto', 'Keep going round: OK puts the next dot down', 'Sigue alrededor: OK pone el siguiente punto');
    return say('Volte ao primeiro ponto e aperte OK para terminar', 'Come back to the first dot and press OK to finish', 'Vuelve al primer punto y pulsa OK para terminar');
  }

  function drawTrace(pts, cur) {
    blank();
    var c = c2, i;
    // Thin lines to the edges help aim when the cross is off the couch.
    c.fillStyle = 'rgba(158,123,255,0.25)';
    c.fillRect(0, cur.y - 1, W, 2);
    c.fillRect(cur.x - 1, 0, 2, H);
    if (pts.length) {
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(pts[0].x, pts[0].y);
      for (i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
      c.strokeStyle = PAPER; c.lineWidth = 6; c.stroke();
      // Where the next line would go, and the way back to the first dot.
      c.beginPath(); c.moveTo(pts[pts.length - 1].x, pts[pts.length - 1].y); c.lineTo(cur.x, cur.y);
      c.strokeStyle = 'rgba(158,123,255,0.8)'; c.lineWidth = 4; c.stroke();
      if (pts.length >= 3) {
        c.beginPath(); c.moveTo(cur.x, cur.y); c.lineTo(pts[0].x, pts[0].y);
        c.strokeStyle = 'rgba(158,123,255,0.3)'; c.lineWidth = 3; c.stroke();
      }
      for (i = 0; i < pts.length; i++) {
        c.fillStyle = i === 0 ? DOTS[1] : PAPER;
        c.beginPath(); c.arc(pts[i].x, pts[i].y, i === 0 ? 16 : 11, 0, 6.283); c.fill();
      }
      if (closes(cur, pts)) {
        c.strokeStyle = DOTS[1]; c.lineWidth = 5;
        c.beginPath(); c.arc(pts[0].x, pts[0].y, 34, 0, 6.283); c.stroke();
      }
    }
    // The cross: bright, so it shows on a grey couch.
    c.fillStyle = LILAC;
    c.fillRect(cur.x - 34, cur.y - 4, 68, 8);
    c.fillRect(cur.x - 4, cur.y - 34, 8, 68);
    c.fillStyle = PAPER;
    c.beginPath(); c.arc(cur.x, cur.y, 7, 0, 6.283); c.fill();
  }

  /** Tracing a shape, starting from start (a kept shape to fix, or nothing for a new one). */
  function trace(start) {
    var pts = start.slice(), cur = pts.length ? {x: pts[pts.length - 1].x, y: pts[pts.length - 1].y} : {x: W / 2, y: H / 2};
    var lastKey = 0, lastAt = 0, speed = 0, hint = null, count = null;
    function redraw() {
      if (!c2) return;
      drawTrace(pts, cur);
      hint.textContent = traceHelp(pts, cur);
      count.textContent = pts.length ? '● ' + pts.length : '';
    }
    UI.open({
      cls: 'bt-lightshape',
      build: function (l) {
        makeCanvas(l);
        hint = UI.el('div', 'ls-hint', l, '');
        count = UI.el('div', 'ls-count', l, '');
        UI.el('div', 'ls-keys', l, say('Setas movem  ·  OK põe um ponto  ·  Voltar tira o último',
          'Arrows move  ·  OK puts a dot  ·  Back takes the last one away', 'Flechas mueven  ·  OK pone un punto  ·  Atrás quita el último'));
        redraw();
      },
      key: function (k) {
        var dx = k === TV.keys.left ? -1 : k === TV.keys.right ? 1 : 0, dy = k === TV.keys.up ? -1 : k === TV.keys.down ? 1 : 0;
        if (dx || dy) {
          var now = Date.now();
          speed = speedUp(speed, k === lastKey, now - lastAt);
          lastKey = k; lastAt = now;
          cur = move(cur, dx, dy, speed);
          redraw();
          return true;
        }
        if (k === TV.keys.ok) {
          if (closes(cur, pts)) {
            shape = pts.slice();
            save(shape);
            UI.close();
            // The start underneath now offers Light up my shape and Fix my shape.
            if (start$) start$.rebuild();
            glow();
            return true;
          }
          if (pts.length >= MAX_DOTS) { UI.toast(say('Já são muitos pontos. Volte ao primeiro para terminar.', 'That\'s plenty of dots. Come back to the first one to finish.', 'Ya hay muchos puntos. Vuelve al primero para terminar.')); return true; }
          pts.push({x: cur.x, y: cur.y});
          redraw();
          return true;
        }
        return false;
      },
      back: function () {
        if (!pts.length) return false;
        pts.pop();
        redraw();
        return true;
      },
      closed: stopFrames
    });
  }

  // Lit up

  function lit() {
    return {pts: shape, m: measure(shape), box: box(shape), stars: sparkles(shape, light ? 30 : 60), light: light};
  }

  function nameNow() { return EFFECTS[effect].icon + '  ' + EFFECTS[effect].name() + '  ·  ' + COLOURS[colour].name(); }

  function glow() {
    var S = null;
    function frame() {
      if (!c2) return;
      var now = Date.now();
      // Light mode: 30 frames a second is plenty for slow glows.
      if (!light || now - last >= 30) {
        last = now;
        blank();
        EFFECTS[effect].draw(c2, S, now, colour);
        if (hideAt && now > hideAt) { UI.setClass(label, 'shown', false); UI.setClass(help, 'shown', false); hideAt = 0; }
      }
      later(frame);
    }
    live = UI.open({
      cls: 'bt-lightshape',
      build: function (l) {
        makeCanvas(l);
        S = lit();
        label = UI.el('div', 'ls-label', l, '');
        help = UI.el('div', 'ls-help shown', l, say('◀ ▶ outro efeito  ·  ▲ ▼ outra cor  ·  Voltar para mudar a forma',
          '◀ ▶ another effect  ·  ▲ ▼ another colour  ·  Back to change the shape', '◀ ▶ otro efecto  ·  ▲ ▼ otro color  ·  Atrás para cambiar la forma'));
        tell(label, nameNow());
      },
      key: function (k) {
        if (k === TV.keys.left || k === TV.keys.right) {
          effect = (effect + (k === TV.keys.right ? 1 : -1) + EFFECTS.length) % EFFECTS.length;
          tell(label, nameNow());
          return true;
        }
        if (k === TV.keys.up || k === TV.keys.down) {
          colour = (colour + (k === TV.keys.down ? 1 : -1) + COLOURS.length) % COLOURS.length;
          tell(label, nameNow());
          return true;
        }
        if (k === TV.keys.ok) { tell(label, nameNow()); UI.setClass(help, 'shown', true); return true; }
        return false;
      },
      closed: stopFrames
    });
    last = 0;
    frame();
  }

  /** The Shape of light button in the Light show: the start, where a kept shape lights up, or a new one is traced. */
  function open() {
    shape = load();
    start$ = UI.open({
      cls: 'bt-outside bt-party-pick bt-games bt-lights-pick',
      build: function (l, a) {
        var box2 = UI.el('div', 'bt-box', l);
        UI.el('div', 'sun', box2, '🛋');
        UI.heading(box2, say('Forma de luz', 'Shape of light', 'Forma de luz'),
          say('Para um projetor: contorne o sofá, ou qualquer coisa, e acenda só ele.',
            'For a projector: trace round the couch, or anything, and light up just that.',
            'Para un proyector: rodea el sofá, o lo que quieras, y enciende solo eso.'));
        var row = UI.el('div', 'bt-buttons cakes', box2);
        if (shape.length) {
          a.add(UI.button(row, '✨  ' + say('Acender a minha forma', 'Light up my shape', 'Encender mi forma'), null, 'primary'), function () { glow(); }, {first: true});
          a.add(UI.button(row, '✏️  ' + say('Ajustar a forma', 'Fix my shape', 'Ajustar la forma')), function () { trace(shape); });
          a.add(UI.button(row, '🛋  ' + say('Contornar de novo', 'Trace a new shape', 'Rodear de nuevo')), function () { trace([]); });
        } else {
          a.add(UI.button(row, '🛋  ' + say('Contornar uma forma', 'Trace a shape', 'Rodear una forma'), null, 'primary'), function () { trace([]); }, {first: true});
        }
        UI.el('div', 'bt-sub', box2, say(
          'Aponte o projetor para o sofá antes. A tela fica preta e a cruz anda com as setas: ponha um ponto em cada canto.',
          'Point the projector at the couch first. The screen goes dark and a cross moves with the arrows: put a dot on each corner.',
          'Apunta el proyector al sofá antes. La pantalla se pone negra y una cruz se mueve con las flechas: pon un punto en cada esquina.'));
        UI.el('div', 'bt-sub', box2, say(
          'Se o projetor mudar de lugar, escolha Ajustar a forma. A forma fica só nesta TV.',
          'If the projector moves, pick Fix my shape. The shape stays on this TV.',
          'Si el proyector se mueve, elige Ajustar la forma. La forma se queda en esta tele.'));
      },
      closed: function () { start$ = null; }
    });
  }

  function away() { if (live) live.close(); }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', function () { if (document.hidden) away(); });

  return {open: open, away: away, core: {speedUp: speedUp, move: move, closes: closes, inside: inside, measure: measure, along: along,
    box: box, sparkles: sparkles, pack: pack, unpack: unpack, mix: mix, colourAt: colourAt, EFFECTS: EFFECTS, COLOURS: COLOURS,
    SLOW: SLOW, FAST: FAST, W: W, H: H}};
})();
