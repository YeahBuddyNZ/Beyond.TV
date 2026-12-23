/*
 * Light show (ADR 0041, made a real visualiser by ADR 0044): the room's music drawn as light, full screen, started
 * from Games with the remote. It only moves to real sound: the family's own music (Beyond Music, shuffled), the room
 * through a microphone where the TV has one (a USB microphone or webcam usually), or on Google TV the TV's own sound,
 * so music playing in Spotify or YouTube Music can be drawn. With no sound the looks lie flat and still and say what
 * would wake them. Calm lights is the one choice with no sound at all: Beyond's four dots drifting slowly, no beat.
 * The sound is only read as how loud each pitch is and the shape of the wave, frame by frame, on the TV: never
 * recorded, kept or sent.
 *
 * Thirty-eight looks, changed with left and right: Bars, Sound wave, Ring of light, Shooting stars, and since ADR 0070
 * Fireworks, Dance floor, Tunnel, Kaleidoscope, Lava lamp and Galaxy, Piano notes (ADR 0071), gobeyond.nz's Beyond core,
 * Constellations and Circuit board with Southern lights, Warp speed, Hologram globe and Koru (ADR 0103), the wild
 * ones to shout and sing into, Dragon's breath, Volcano, T-rex stomp, Thunderstorm, Voice rocket, Talking robot and Deep sea
 * (ADR 0104), Kyle's own picks Wind turbines, Wall of fire (ADR 0107), Party people, Great white, Santa's sleigh, Snowflakes and
 * Present pop (ADR 0105), the Chicken jump game (ADR 0106), Christmas tree (ADR 0083), and in December Beyond™ Christmas's
 * four scenes dancing (ADR 0121), with Christmas carols on the piano (carols.js) as a sound of their own. Up hearts a look for whoever is watching (their
 * favourites come first), down shows every look in a row. OK skips to the next song, Back leaves. A TV that can't keep up drops to the light mode by itself (half the pixels, fewer bars, no glow);
 * Google TV says so up front on its older and 1 GB TVs.
 *
 * LG and Samsung run it on the home screen; Google TV in TableActivity's WebView (start "lights"), where the music
 * comes through the TV's own relay (BeyondTable.music), the microphone and the TV's sound are asked for by the app
 * (BeyondTable.ask) and the TV's sound comes from Android's Visualizer (TvSound.java, BeyondTable.tvFft and tvWave).
 * Shape of light (lightshape.js, ADR 0082), for a projector, starts from this picker too.
 * Plain ES5, one canvas.
 */
var Lights = (function () {
  'use strict';

  var W = 1920, H = 1080;
  var VOID = '#0D0C18', PAPER = '#F7F6F2', VIOLET = '#6E3DDB', LILAC = '#9E7BFF', EMBER = '#E8A33D';
  // Beyond's four dots: moss, ember, coral and blue.
  var DOTS = ['#2F7D6D', '#E8A33D', '#D85A30', '#378ADD'];
  var FFT = 2048;
  // Under this (0 to 1, after the steady hum is taken away) a pitch counts as nothing: hiss and a quiet room stay dark.
  var GATE = 0.12;
  // How fast the steady hum is learnt (per frame), and the most of it ever taken away.
  var CREEP = 0.0004, HUM_MAX = 0.25;

  function say(pt, en, es) { return typeof tr === 'function' ? tr(pt, en, es) : en; }

  // MARK: - The sums, apart from the screen (tests/lights.test.js)

  /**
   * The noise gate: turns one frame of 0 to 255 levels into 0 to 1, taking away what stays the same frame after frame
   * (a fridge, the TV's own hiss, learnt slowly per pitch) and anything under GATE. Silence gives zeros, flat out gives
   * ones. One per sound, since it remembers the hum.
   */
  function gate(n) {
    var hum = new Float32Array(n), out = new Float32Array(n);
    return function (raw, len) {
      len = Math.min(len || raw.length, n);
      for (var i = 0; i < len; i++) {
        var v = raw[i] / 255, h = hum[i] + CREEP;
        if (v < h) h = v;
        hum[i] = h;
        var take = (h < HUM_MAX ? h : HUM_MAX) + GATE, x = v - take;
        out[i] = x > 0 ? x / (1 - take) : 0;
      }
      return out;
    };
  }

  /** The average of bins a to b (fractions allowed), or nothing. */
  function span(lv, a, b) {
    a = Math.max(0, Math.floor(a)); b = Math.max(a + 1, Math.ceil(b));
    var s = 0;
    for (var i = a; i < b; i++) s += lv[i] || 0;
    return s / (b - a);
  }

  /**
   * How loud the lows (30 to 250 Hz), the middle (to 2 kHz) and the highs (to 10 kHz) are, each 0 to 1, from one gated
   * frame of len bins spread evenly up to nyq Hz.
   */
  function bands(lv, len, nyq) {
    var k = len / nyq;
    var bass = span(lv, 30 * k, 250 * k), mid = span(lv, 250 * k, 2000 * k), high = span(lv, 2000 * k, Math.min(len, 10000 * k));
    return {bass: bass, mid: mid, high: high, level: (bass * 2 + mid + high) / 4};
  }

  /**
   * The bars' pitches, spaced the way ears hear them (each bar the same step in pitch, from lo to hi Hz), as bin
   * ranges {a, b} plus the middle bin c, for len bins up to nyq Hz. Low bars narrower than a bin read between bins.
   */
  function logBands(len, nyq, count, lo, hi) {
    lo = lo || 40; hi = Math.min(hi || 14000, nyq);
    var out = [], k = len / nyq, ratio = hi / lo;
    for (var i = 0; i < count; i++) {
      var f0 = lo * Math.pow(ratio, i / count), f1 = lo * Math.pow(ratio, (i + 1) / count);
      var a = f0 * k, b = f1 * k;
      out.push({a: Math.floor(a), b: Math.max(Math.floor(a) + 1, Math.ceil(b)), c: Math.min(len - 1, (a + b) / 2), narrow: b - a < 1.5});
    }
    return out;
  }

  /** Each bar's level, 0 to 1: the loudest bin in its range, or for a narrow low bar the level between its bins. */
  function barLevels(lv, ranges, out) {
    for (var i = 0; i < ranges.length; i++) {
      var r = ranges[i], v = 0;
      if (r.narrow) {
        var j = Math.floor(r.c), f = r.c - j;
        v = (lv[j] || 0) * (1 - f) + (lv[j + 1] || 0) * f;
      } else {
        for (var x = r.a; x < r.b; x++) if (lv[x] > v) v = lv[x];
      }
      out[i] = v;
    }
    return out;
  }

  /** Bars that jump up with the music and fall back gently, with a peak cap that hangs, then drops. */
  function follow(val, peak, target) {
    for (var i = 0; i < target.length; i++) {
      var t = target[i], v = val[i];
      val[i] = v + (t - v) * (t > v ? 0.6 : 0.16);
      peak[i] = val[i] > peak[i] ? val[i] : Math.max(0, peak[i] - 0.012);
    }
  }

  /**
   * A beat: the lows jump well above their recent average. Never twice inside a quarter of a second, and never in
   * near silence, so a quiet room doesn't flash.
   */
  function beats() {
    var avg = 0, last = -1e9;
    return function (bass, now) {
      var hit = bass > 0.2 && bass > avg * 1.35 + 0.05 && now - last > 250;
      avg = avg * 0.92 + bass * 0.08;
      if (hit) last = now;
      return hit;
    };
  }

  /** Quiet: true once there has been next to no sound for two seconds; any real sound ends it straight away. */
  function quiet() {
    var since = null;
    return function (level, now) {
      if (level > 0.03) { since = null; return false; }
      if (since === null) since = now;
      return now - since >= 2000;
    };
  }

  /** A fair shuffle (Fisher and Yates). rand is Math.random unless a test gives its own. */
  function shuffle(list, rand) {
    rand = rand || Math.random;
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1)), x = a[i];
      a[i] = a[j]; a[j] = x;
    }
    return a;
  }

  /** Light mode once the frames take too long: the average of the last ones over 24 ms (under about 40 a second). */
  function tooSlow(times) {
    if (times.length < 60) return false;
    var s = 0;
    for (var i = 0; i < times.length; i++) s += times[i];
    return s / times.length > 24;
  }

  /** A Java string of chars 0 to 255 (BeyondTable.tvFft and tvWave) into bytes; the length it filled. */
  function unpack(s, out) {
    var n = Math.min(s ? s.length : 0, out.length);
    for (var i = 0; i < n; i++) out[i] = s.charCodeAt(i) & 255;
    return n;
  }

  /**
   * The note being played (ADR 0071): the strongest pitch from 60 Hz to 2.1 kHz in one gated frame (each bin helped by
   * its second and third harmonics, so a note isn't taken for its own overtone), made exact from the wave by
   * autocorrelation. Its frequency in Hz, or 0 when nothing is clear enough to name.
   */
  var ACF = new Float32Array(160);
  function pitch(lv, len, nyq, wave) {
    var per = nyq / len, lo = Math.max(1, Math.floor(60 / per)), hi = Math.min(len - 2, Math.ceil(2100 / per)), best = 0, at = 0;
    for (var k = lo; k <= hi; k++) {
      var v = lv[k];
      if (v < 0.15) continue;
      var sc = v + (2 * k < len ? 0.6 * lv[2 * k] : 0) + (3 * k < len ? 0.4 * lv[3 * k] : 0);
      if (sc > best) { best = sc; at = k; }
    }
    if (!at) return 0;
    var a = lv[at - 1], b = lv[at], c = lv[at + 1], d = a - 2 * b + c;
    var f = (at + (d ? 0.5 * (a - c) / d : 0)) * per;
    if (!wave || wave.length < 256) return f;
    // The wave: the lag of the strongest echo near one cycle of that pitch gives the pitch to a fraction of a semitone.
    var sr = nyq * 2, n = wave.length, lag0 = sr / f, l0 = Math.max(2, Math.floor(lag0 * 0.94)), l1 = Math.min(n >> 1, Math.ceil(lag0 * 1.06));
    var bl = 0, bv = -1e18, vals = ACF;
    for (var lag = l0; lag <= l1; lag++) {
      var sum = 0;
      for (var i = 0; i + lag < n; i++) sum += (wave[i] - 128) * (wave[i + lag] - 128);
      sum /= n - lag;
      if (lag - l0 < vals.length) vals[lag - l0] = sum;
      if (sum > bv) { bv = sum; bl = lag; }
    }
    if (bv <= 0 || bl === l0 || bl === l1 || bl - l0 + 1 >= vals.length) return f;
    var j = bl - l0, p0 = vals[j - 1], p1 = vals[j], p2 = vals[j + 1], dd = p0 - 2 * p1 + p2;
    return sr / (bl + (dd ? 0.5 * (p0 - p2) / dd : 0));
  }

  /** A frequency as a note: {midi, step (0 is C), octave}, the nearest semitone to A 440. */
  function noteOf(f) {
    if (!(f > 0)) return null;
    var midi = Math.round(69 + 12 * Math.log(f / 440) / Math.LN2);
    return {midi: midi, step: ((midi % 12) + 12) % 12, octave: Math.floor(midi / 12) - 1};
  }

  /** The twelve note names in the language on screen (C to B; German says H for B, Portuguese and Spanish Do Re Mi). */
  function noteNames() {
    return say('Dó,Dó♯,Ré,Ré♯,Mi,Fá,Fá♯,Sol,Sol♯,Lá,Lá♯,Si', 'C,C♯,D,D♯,E,F,F♯,G,G♯,A,A♯,B', 'Do,Do♯,Re,Re♯,Mi,Fa,Fa♯,Sol,Sol♯,La,La♯,Si').split(',');
  }

  /**
   * A microphone that's asleep (ADR 0050): true once it has given exact silence for three seconds from the start. A
   * real microphone always hisses a little, even in a quiet room; the remote's gives nothing at all unless its button
   * is held. peak is the loudest sample lately, 0 to 1, or below 0 when this TV can't say (then never asleep).
   */
  function sleepy(ms) {
    var start = null, heard = false;
    ms = ms || 3000;
    return function (peak, now) {
      if (heard || peak < 0) return false;
      if (start === null) start = now;
      if (peak > 0.0001) { heard = true; return false; }
      return now - start >= ms;
    };
  }

  var SLOW = 60, FAST = 180;
  function steady(bpm) { return Math.max(SLOW, Math.min(FAST, Math.round(bpm))); }

  /**
   * Tap along (Keep the beat): each OK press is a tap; from the second, the speed of the last few taps in beats a
   * minute, else 0. A pause of over two seconds starts counting again.
   */
  function tapper() {
    var taps = [];
    return function (now) {
      if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
      taps.push(now);
      if (taps.length > 5) taps.shift();
      if (taps.length < 2) return 0;
      return steady(60000 / ((taps[taps.length - 1] - taps[0]) / (taps.length - 1)));
    };
  }

  // Keep the beat's chords, two bars each: A minor, G, F, G.
  var CHORDS = [[220, 262, 330], [196, 247, 294], [175, 220, 262], [196, 247, 294]];

  /**
   * Keep the beat (ADR 0050): a made-up band for TVs with nothing to hear, picked on purpose and kept in time by the
   * person tapping OK. ms since the first beat at bpm fills freq (0 to 255 per pitch, bins up to nyq Hz) and wave the
   * way real music would: a kick on every beat, a snare on two and four, a hi-hat on every half beat, and a chord that
   * moves every two bars. Every look reads it like any other sound.
   */
  function beatFrame(ms, bpm, freq, wave, bins, nyq) {
    var pos = ms * bpm / 60000, n = Math.floor(pos), ph = pos - n, half = pos * 2 % 1;
    var kick = Math.exp(-ph * 7), snare = n % 2 ? Math.exp(-ph * 9) : 0, hat = Math.exp(-half * 16), pad = Math.exp(-half * 3);
    var notes = CHORDS[Math.floor(pos / 8) % CHORDS.length], per = nyq / bins, i, k, v, f;
    for (k = 0; k < bins; k++) {
      f = k * per; v = 0;
      if (f > 30 && f < 170) v = 250 * kick * (1 - Math.abs(Math.log(f / 60)) * 0.35);
      if (f > 180 && f < 3000 && snare) v = Math.max(v, 205 * snare * (0.65 + Math.random() * 0.35));
      if (f > 4000 && f < 13000) v = Math.max(v, 185 * hat * (0.55 + Math.random() * 0.45));
      for (i = 0; i < notes.length; i++) {
        var d = Math.abs(f - notes[i]) / per, d2 = Math.abs(f - notes[i] * 2) / per;
        if (d < 2) v = Math.max(v, 175 * pad * (1 - d / 2.5));
        if (d2 < 2) v = Math.max(v, 130 * pad * (1 - d2 / 2.5));
      }
      freq[k] = v > 255 ? 255 : v > 0 ? v : 0;
    }
    var t0 = ms / 1000, step = 1 / (nyq * 2);
    for (i = 0; i < wave.length; i++) {
      var t = t0 + i * step;
      var s = Math.sin(2 * Math.PI * 55 * t) * kick * 0.7 + Math.sin(2 * Math.PI * notes[0] * t) * pad * 0.2
        + (snare ? (Math.random() - 0.5) * snare * 0.3 : 0);
      wave[i] = Math.max(0, Math.min(255, Math.round(128 + s * 127)));
    }
  }

  /**
   * Movement in front of the camera (ADR 0050): two small grey frames (w by h, 0 to 255) compared cell by cell in a
   * cols by rows grid. Fills out with each cell's change, 0 to 1 (0 under the noise a still room gives), and returns
   * how much of the picture moved, 0 to 1. Mirrored, so a hand waved on the left ripples the left of the screen.
   */
  function motion(prev, cur, w, h, cols, rows, out) {
    var cw = w / cols, ch = h / rows, moved = 0;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x0 = Math.floor(c * cw), x1 = Math.floor((c + 1) * cw), y0 = Math.floor(r * ch), y1 = Math.floor((r + 1) * ch), s = 0, n = 0;
        for (var y = y0; y < y1; y++) {
          for (var x = x0; x < x1; x++) {
            var d = cur[y * w + x] - prev[y * w + x];
            s += d < 0 ? -d : d; n++;
          }
        }
        var v = n ? s / n : 0, cell = r * cols + (cols - 1 - c);
        // Camera noise and a flickering light stay under 14 levels in a cell; a hand goes well over.
        out[cell] = v > 14 ? Math.min(1, (v - 14) / 40) : 0;
        if (out[cell]) moved++;
      }
    }
    return moved / (cols * rows);
  }

  // MARK: - Sound

  var actx = null, analyser = null, audio = null, mic = null, source = '';
  var songs = [], at = 0, base = null, beat = null, hush = null, onSong = null, tvAt = 0;
  // Listen to the room: on Google TV the app reads the microphone itself (roomNative); elsewhere the browser does.
  var roomNative = false, micKind = '', fbuf = null, asleep = null;
  // Keep the beat: how fast, and when its first beat fell.
  var bpm = 120, beatStart = 0, tap = null, usbMic = false;
  // This frame's sound: raw levels and wave, how many bins, and the top pitch they reach.
  var freq = new Uint8Array(FFT / 2), wave = new Uint8Array(FFT), bins = FFT / 2, nyq = 22050, clean = null;

  function context() {
    if (actx) return actx;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { actx = new C(); } catch (e) { actx = null; }
    return actx;
  }

  function hook(node, toSpeakers) {
    var c = context();
    if (!c) return false;
    analyser = c.createAnalyser();
    analyser.fftSize = FFT;
    analyser.smoothingTimeConstant = 0.78;
    // The same scale as TvSound.fft, so every look reads the same whichever way the sound comes in.
    analyser.minDecibels = -85;
    analyser.maxDecibels = -20;
    bins = analyser.frequencyBinCount;
    freq = new Uint8Array(bins);
    wave = new Uint8Array(analyser.fftSize);
    nyq = c.sampleRate / 2;
    node.connect(analyser);
    if (toSpeakers) analyser.connect(c.destination);
    if (c.state === 'suspended' && c.resume) c.resume();
    return true;
  }

  /** Where Beyond Music answers: Google TV's relay, or the address the home screen found. */
  function musicBase() {
    var b = window.BeyondTable;
    if (b && b.music) return b.music() || null;
    return window.Music && Music.base ? Music.base() : null;
  }

  function hasMusic() { return !!musicBase(); }

  /** A microphone this TV might let us listen with. Google TV says itself; elsewhere, whether the browser can ask. */
  function canListen() {
    var b = window.BeyondTable;
    if (b) return !!(b.canListen && b.canListen());
    return !!((navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || navigator.webkitGetUserMedia);
  }

  /** The TV's own sound: Google TV only. */
  function canHearTv() {
    var b = window.BeyondTable;
    return !!(b && b.canHearTv && b.canHearTv());
  }

  function getJson(url, done) {
    var x = new XMLHttpRequest(), over = false;
    try { x.open('GET', url, true); } catch (e) { done(null); return; }
    x.timeout = 8000;
    x.onreadystatechange = function () {
      if (x.readyState !== 4 || over) return;
      over = true;
      var json = null;
      try { json = JSON.parse(x.responseText); } catch (e) {}
      done(x.status === 200 ? json : null);
    };
    x.ontimeout = x.onerror = function () { if (!over) { over = true; done(null); } };
    x.send(null);
  }

  function playMusic(done) {
    base = musicBase();
    if (!base) { done(false); return; }
    getJson(base + '/api/library', function (lib) {
      var tracks = lib && lib.tracks || [];
      if (!tracks.length) { done(false); return; }
      songs = shuffle(tracks).slice(0, 300);
      at = 0;
      audio = document.createElement('audio');
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.onended = function () { next(); };
      audio.onerror = function () { setTimeout(next, 500); };
      var c = context();
      if (!c || !hook(c.createMediaElementSource(audio), true)) { done(false); return; }
      source = 'music';
      play();
      done(true);
    });
  }

  function play() {
    if (!audio || !songs.length) return;
    var s = songs[at % songs.length];
    audio.src = base + '/api/play/' + s.id;
    try { var p = audio.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    if (onSong) onSong(s);
  }

  function next() {
    if (source !== 'music') return;
    at = (at + 1) % songs.length;
    play();
  }

  /**
   * Christmas carols on the piano (carols.js, ADR 0121): the TV plays them itself, through the analyser to the
   * speakers, so the looks dance to them with no microphone.
   */
  function hasCarols() { return typeof window !== 'undefined' && !!window.Carols; }

  function playCarols(done) {
    var c = context();
    if (!c || !hasCarols()) { done(false); return; }
    var into = c.createGain();
    if (!hook(into, true)) { done(false); return; }
    source = 'carols';
    var lang = window.I18N && I18N.lang;
    Carols.start(c, into, function (song, n, of) {
      // Which of how many, so it is plain there are more to come with OK.
      if (onSong) onSong({title: '🎹  ' + Carols.name(song, lang) + (of ? '   ' + n + ' / ' + of : ''), artist: say('OK para a próxima', 'OK for the next one', 'OK para la siguiente')});
    });
    done(true);
  }

  function getMic(ok, fail) {
    var md = navigator.mediaDevices;
    var want = {audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}, video: false};
    if (md && md.getUserMedia) md.getUserMedia(want).then(ok, fail);
    else if (navigator.webkitGetUserMedia) navigator.webkitGetUserMedia({audio: true}, ok, fail);
    else fail();
  }

  /** Google TV asks "Allow Beyond TV to record audio?" first; then go(). Elsewhere go() straight away. */
  function allowed(go, done) {
    var b = window.BeyondTable;
    if (b && b.ask) { asked = function (yes) { asked = null; if (yes) go(); else done(false); }; b.ask(); }
    else go();
  }

  function listen(done) {
    var b = window.BeyondTable;
    if (b && b.roomStart) {
      allowed(function () {
        var got = '';
        try { got = b.roomStart() || ''; } catch (e) { got = ''; }
        if (!got) { done(false); return; }
        micKind = got; usbMic = got === 'usb';
        try { nyq = b.roomNyquist() || 24000; } catch (e) { nyq = 24000; }
        bins = FFT / 2;
        freq = new Uint8Array(bins);
        wave = new Uint8Array(FFT);
        tvAt = 0;
        roomNative = true;
        source = 'room';
        done(true);
      }, done);
      return;
    }
    allowed(function () {
      getMic(function (stream) {
        var c = context();
        // Never to the speakers: the room is already loud enough, and it would howl.
        if (!c || !hook(c.createMediaStreamSource(stream), false)) { stopStream(stream); done(false); return; }
        mic = stream;
        source = 'room';
        fbuf = analyser.getFloatTimeDomainData ? new Float32Array(analyser.fftSize) : null;
        done(true);
      }, function () { done(false); });
    }, done);
  }

  function hearTv(done) {
    allowed(function () {
      var b = window.BeyondTable, ok = false;
      try { ok = !!b.tvStart(); } catch (e) { ok = false; }
      if (!ok) { done(false); return; }
      bins = FFT / 2;
      freq = new Uint8Array(bins);
      wave = new Uint8Array(FFT);
      try { nyq = b.tvNyquist() || 22050; } catch (e) { nyq = 22050; }
      tvAt = 0;
      source = 'tv';
      done(true);
    }, done);
  }

  /** The loudest sample lately, 0 to 1, for telling an asleep microphone from a quiet room; -1 when we can't tell. */
  function micPeak() {
    if (roomNative) { try { return window.BeyondTable.roomPeak(); } catch (e) { return -1; } }
    if (!analyser || !fbuf) return -1;
    analyser.getFloatTimeDomainData(fbuf);
    var p = 0;
    for (var i = 0; i < fbuf.length; i++) { var v = fbuf[i] < 0 ? -fbuf[i] : fbuf[i]; if (v > p) p = v; }
    return p;
  }

  /** Keep the beat: the made-up band takes over, at the speed last set. */
  function keepBeat() {
    silence();
    bins = FFT / 2; freq = new Uint8Array(bins); wave = new Uint8Array(FFT); nyq = 22050;
    source = 'beat';
    beatStart = 0;
    tap = tapper();
  }

  // Google TV's answer to its own "Allow Beyond TV to record audio?" (TableActivity calls Lights.answer).
  var asked = null;
  function answer(yes) { if (asked) asked(!!yes); }

  function stopStream(s) {
    try { var t = s.getTracks(); for (var i = 0; i < t.length; i++) t[i].stop(); } catch (e) {}
  }

  function silence() {
    if (source === 'carols' && hasCarols()) Carols.stop();
    if (audio) { try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) {} }
    if (mic) stopStream(mic);
    if (analyser) { try { analyser.disconnect(); } catch (e) {} }
    if (source === 'tv') { try { window.BeyondTable.tvStop(); } catch (e) {} }
    if (roomNative) { try { window.BeyondTable.roomStop(); } catch (e) {} }
    audio = null; mic = null; analyser = null; songs = []; source = ''; onSong = null; roomNative = false; fbuf = null; micKind = '';
    if (actx && actx.suspend) { try { actx.suspend(); } catch (e) {} }
  }

  /** This frame's sound into freq and wave. Nothing to hear gives silence: zeros, and a flat wave. */
  function hear(now) {
    var i;
    // Keep the beat lies still until the first OK: no tap, no beat (Kyle 24/11/2026: "There is no sound but it's
    // showing it moving").
    if (source === 'beat' && beatStart) { beatFrame(now - beatStart, bpm, freq, wave, bins, nyq); return; }
    if (analyser) {
      analyser.getByteFrequencyData(freq);
      analyser.getByteTimeDomainData(wave);
      return;
    }
    if (source === 'tv' || roomNative) {
      // The Visualizer only has a new frame about 20 times a second: no point asking the bridge more often.
      if (now - tvAt < 30) return;
      tvAt = now;
      var b = window.BeyondTable, n = 0, m = 0;
      try {
        if (roomNative) { n = unpack(b.roomFft(), freq); m = unpack(b.roomWave(), wave); }
        else { n = unpack(b.tvFft(), freq); m = unpack(b.tvWave(), wave); }
      } catch (e) {}
      // The TV says how many pitches it measures (half its capture size); the bins spread over those only.
      if (n) bins = n;
      for (i = n; i < freq.length; i++) freq[i] = 0;
      for (i = m; i < wave.length; i++) wave[i] = 128;
      return;
    }
    for (i = 0; i < freq.length; i++) freq[i] = 0;
    for (i = 0; i < wave.length; i++) wave[i] = 128;
  }

  // MARK: - Wave to make ripples (ADR 0050)

  // The camera's picture is shrunk to 64 by 36 grey dots and compared with the one before, in a 16 by 9 grid. Nothing
  // is shown, kept or sent: two tiny frames live in memory and each is overwritten by the next.
  var CAM_W = 64, CAM_H = 36, COLS = 16, ROWS = 9;
  var waveOn = false, cam = null, camVideo = null, camCanvas = null, camCtx = null, camPrev = null, camCur = null, camAt = 0,
    camFilled = false, camAsked = null, camSeen = false;
  var cells = new Float32Array(COLS * ROWS), cellAt = [], ripples = [];

  // LG and Samsung: whether a camera is plugged in, asked once without opening it (no question on screen).
  try {
    if (!window.BeyondTable && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then(function (list) {
        for (var i = 0; i < list.length; i++) if (list[i].kind === 'videoinput') camSeen = true;
      }, function () {});
    }
  } catch (e) {}

  /** A camera to wave at: Google TV says itself; elsewhere one showed up in the browser's list. */
  function canWatch() {
    var b = window.BeyondTable;
    if (b) return !!(b.canWatch && b.canWatch());
    return camSeen;
  }

  // Google TV's answer to its own "Allow Beyond TV to take pictures and record video?" (TableActivity).
  function cameraAnswer(yes) { if (camAsked) camAsked(!!yes); }

  function startCamera(done) {
    var b = window.BeyondTable;
    function go() {
      var md = navigator.mediaDevices, want = {audio: false, video: {width: 320, height: 180, facingMode: 'user'}};
      function ok(stream) {
        if (!layer) { stopStream(stream); return; }
        cam = stream;
        camVideo = document.createElement('video');
        camVideo.muted = true;
        camVideo.setAttribute('playsinline', '');
        camVideo.className = 'li-cam';
        if ('srcObject' in camVideo) camVideo.srcObject = stream;
        else camVideo.src = (window.URL || window.webkitURL).createObjectURL(stream);
        layer.appendChild(camVideo);
        try { var p = camVideo.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
        camCanvas = document.createElement('canvas');
        camCanvas.width = CAM_W; camCanvas.height = CAM_H;
        camCtx = camCanvas.getContext('2d');
        camPrev = new Uint8Array(CAM_W * CAM_H); camCur = new Uint8Array(CAM_W * CAM_H); camFilled = false;
        done(true);
      }
      if (md && md.getUserMedia) md.getUserMedia(want).then(ok, function () { done(false); });
      else if (navigator.webkitGetUserMedia) navigator.webkitGetUserMedia(want, ok, function () { done(false); });
      else done(false);
    }
    if (b && b.askCamera) { camAsked = function (yes) { camAsked = null; if (yes) go(); else done(false); }; b.askCamera(); }
    else go();
  }

  function stopCamera() {
    if (cam) stopStream(cam);
    if (camVideo && camVideo.parentNode) camVideo.parentNode.removeChild(camVideo);
    cam = null; camVideo = null; camCtx = null; camCanvas = null; camPrev = null; camCur = null; ripples = []; cellAt = [];
  }

  /** About twelve times a second: the newest small frame against the last, and a ripple where a hand moved. */
  function watch(now) {
    if (!camCtx || !camVideo || camVideo.readyState < 2 || now - camAt < 80) return;
    camAt = now;
    var px;
    try {
      camCtx.drawImage(camVideo, 0, 0, CAM_W, CAM_H);
      px = camCtx.getImageData(0, 0, CAM_W, CAM_H).data;
    } catch (e) { return; }
    var swap = camPrev; camPrev = camCur; camCur = swap;
    for (var i = 0, j = 0; i < camCur.length; i++, j += 4) camCur[i] = (px[j] * 77 + px[j + 1] * 150 + px[j + 2] * 29) >> 8;
    if (!camFilled) { camFilled = true; return; }
    motion(camPrev, camCur, CAM_W, CAM_H, COLS, ROWS, cells);
    var born = 0, most = light ? 12 : 28;
    for (var c = 0; c < cells.length && born < 2 && ripples.length < most; c++) {
      if (!cells[c] || now - (cellAt[c] || 0) < 350) continue;
      cellAt[c] = now;
      born++;
      ripples.push({x: (c % COLS + 0.5) * W / COLS, y: (Math.floor(c / COLS) + 0.5) * H / ROWS, r: 8, life: 1, v: cells[c], c: DOTS[c % 4]});
    }
  }

  /** The ripples over whatever look is on: they spread faster and wider the louder the music, and flash on a beat. */
  function drawRipples(f) {
    if (!ripples.length) return;
    var lvl = f.b.level;
    c2.globalCompositeOperation = 'source-over';
    for (var i = ripples.length - 1; i >= 0; i--) {
      var p = ripples[i];
      p.r += 5 + lvl * 22 + (f.hit ? 10 : 0);
      p.life -= 0.016;
      if (p.life <= 0) { ripples.splice(i, 1); continue; }
      var wide = (3 + p.v * 8) * (0.7 + lvl);
      c2.beginPath();
      c2.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      if (!light) {
        c2.globalAlpha = p.life * 0.22;
        c2.strokeStyle = p.c;
        c2.lineWidth = wide * 4;
        c2.stroke();
      }
      c2.globalAlpha = p.life * 0.9;
      c2.strokeStyle = f.hit ? EMBER : p.c;
      c2.lineWidth = wide;
      c2.stroke();
    }
    c2.globalAlpha = 1;
  }

  // MARK: - The looks

  var c2 = null, light = false, stars = [], spin = 0, flash = 0;
  // The newer looks: rockets, the tunnel's frames, a shared counter for colours, and how far a look has turned or flown.
  var rockets = [], rings = [], count = 0, twist = 0, gap = 0;
  // Piano notes: the note on show, one that may replace it, how long it has held, the fade, the last few, the names.
  var keyNow = null, keyNext = null, keyHeld = 0, keyFade = 0, keyTrail = [], keyNames = null;
  function resetLooks() { stars = []; rockets = []; rings = []; twist = 0; gap = 0; keyNow = null; keyNext = null; keyHeld = 0; keyFade = 0; keyTrail = []; keyNames = null;
    coreSpin = 0; ringSpin = 0; blasts = []; floorZ = 0; auroraT = 0; globeSpin = 0; scanY = 0; koruSway = 0; layOut(); resetWild(); resetMore(); resetXmas(); }

  // The lava lamp's blobs and the galaxy's stars, laid out once (a fixed seed, so every TV draws the same galaxy).
  var BLOBS = [], GALAXY = [];
  (function () {
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var cs = [DOTS[0], DOTS[1], DOTS[2], DOTS[3], VIOLET, LILAC];
    for (var i = 0; i < 6; i++) BLOBS.push({x: 260 + i * 280, sp: 0.6 + rnd() * 0.8, ph: rnd() * 6.28, r: 90 + rnd() * 70, c: cs[i]});
    for (i = 0; i < 360; i++) GALAXY.push({arm: i % 4, t: rnd(), ja: (rnd() - 0.5) * 0.5, jr: (rnd() - 0.5) * 40});
  })();
  var val = null, peak = null, target = null, ranges = null, rangeKey = '';

  // MARK: - What the gobeyond.nz looks share (ADR 0103)

  var ICE = '#8FF3FF';
  // The planets' colours, as on gobeyond.nz/progress.
  var CREW = ['#FF5D73', '#FFB020', '#3DDC97', '#4CC9F0', '#A78BFA', '#FF7AD9'];
  var coreSpin = 0, ringSpin = 0, blasts = [], floorZ = 0, auroraT = 0, globeSpin = 0, scanY = 0, koruSway = 0, orbCos = 1, orbSin = 0;
  var TIP_C = Math.cos(0.42), TIP_S = Math.sin(0.42);
  var ORBIT = [], ORDER = [], ICOP = [], STARFIELD = [], WARP = [], SKY = [], HILLS = [], CIRCUIT = {traces: [], hexes: []};
  var warpSeed = 11;
  function warpRnd() { warpSeed = (warpSeed * 16807) % 2147483647; return warpSeed / 2147483647; }
  // The twelve corners and twenty faces of an icosahedron, the Beyond core's shape.
  var ICO = (function () {
    var g = (1 + Math.sqrt(5)) / 2, l = Math.sqrt(1 + g * g), v = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]];
    for (var i = 0; i < 12; i++) { v[i] = [v[i][0] / l, v[i][1] / l, v[i][2] / l]; ICOP.push([0, 0, 0]); }
    return v;
  })();
  var FACES = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  function farFirst(m, q) { return q.z - m.z; }

  /** Lays the gobeyond.nz looks out again from fixed seeds, so every TV draws the same sky, board and stars. */
  function layOut() {
    var seed = 1626;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var i, k;
    ORBIT = []; for (i = 0; i < 81; i++) ORBIT.push({x: 0, y: 0, z: 0, r: 0, c: '', a: 0, g: 0});
    STARFIELD = [];
    for (i = 0; i < 96; i++) STARFIELD.push({x: rnd() * W, y: rnd() * H * 0.62, vx: (rnd() - 0.5) * 1.2, vy: (rnd() - 0.5) * 1.2, r: 1.4 + rnd() * 2.6});
    WARP = []; warpSeed = 11;
    for (i = 0; i < 260; i++) WARP.push({x: (warpRnd() - 0.5) * 2400, y: (warpRnd() - 0.5) * 1400, z: 20 + warpRnd() * 1580});
    SKY = [];
    for (i = 0; i < 140; i++) SKY.push({x: rnd() * W, y: rnd() * H * 0.7, r: 0.8 + rnd() * 1.8, a: 0.2 + rnd() * 0.6});
    HILLS = [];
    for (i = 0; i <= 24; i++) HILLS.push(i * W / 24, H * 0.8 - Math.abs(Math.sin(i * 0.55 + 1)) * 140 - rnd() * 40);
    // The circuit: bundles of parallel traces come in from the right, jog at 45 degrees and fray out before the left.
    CIRCUIT = {traces: [], hexes: []};
    for (k = 0; k < 8; k++) {
      var lanes = 2 + Math.floor(rnd() * 4), y0 = (H / 8) * (k + 0.25 + rnd() * 0.5), jogs = [], x = W, up = rnd() < 0.5 ? -1 : 1;
      while (x > 700) { var run = 120 + rnd() * 260, dy = (40 + rnd() * 80) * up; jogs.push(run, dy); x -= run + Math.abs(dy); up = -up; }
      for (var l = 0; l < lanes; l++) {
        var px = W + 20, py = y0 + l * 18, pts = [px, py], len = 0, stop = 520 + rnd() * 700 + l * 60;
        for (var j = 0; j < jogs.length && px > stop; j += 2) {
          var nx = Math.max(stop, px - jogs[j]); len += px - nx; px = nx; pts.push(px, py);
          if (px <= stop) break;
          var d = Math.abs(jogs[j + 1]), dir = jogs[j + 1] > 0 ? 1 : -1;
          px -= d; py += d * dir; len += d * Math.SQRT2; pts.push(px, py);
        }
        var t = {pts: pts, len: len, band: (k + l) % 8, hexEnd: rnd() < 0.4, pulse: (k * 5 + l) % 3 === 0, speed: 0.6 + rnd() * 0.8, at: rnd()};
        CIRCUIT.traces.push(t);
        if (rnd() < 0.7) { var m = Math.floor(pts.length / 4) * 2; CIRCUIT.hexes.push({x: pts[m] - 30, y: pts[m + 1] + (rnd() - 0.5) * 70, r: 22 + rnd() * 40, weight: rnd(), band: t.band}); }
      }
    }
    for (i = 0; i < 14; i++) CIRCUIT.hexes.push({x: 900 + rnd() * 1000, y: rnd() * H, r: 16 + rnd() * 50, weight: rnd(), band: i % 8});
  }

  /** One thing round the Beyond core: turned about the upright, tipped towards us, with a little perspective. */
  function place(k, x, y, z, size, col, alpha, glow, cx, cy) {
    var x1 = x * orbCos - z * orbSin, z1 = x * orbSin + z * orbCos, y1 = y * TIP_C - z1 * TIP_S, z2 = y * TIP_S + z1 * TIP_C, s = 1400 / (1400 + z2);
    var o = ORBIT[k];
    o.x = cx + x1 * s; o.y = cy + y1 * s; o.z = z2; o.r = size * s; o.c = col; o.a = alpha; o.g = glow;
  }

  /** The Beyond core: a faceted violet ball (an icosahedron) lit from the top right, its glow growing with the lows. */
  function drawCore(x, y, rad, bb) {
    if (!light) { c2.globalAlpha = 0.06 + bb.bass * 0.12; disc(x, y, rad * 1.7, VIOLET); c2.globalAlpha = 0.08 + bb.bass * 0.12; disc(x, y, rad * 1.3, LILAC); }
    c2.globalAlpha = 1;
    var cc = Math.cos(coreSpin * 1.3), ss = Math.sin(coreSpin * 1.3);
    for (var v = 0; v < 12; v++) {
      var q = ICO[v], qx = q[0] * cc - q[2] * ss, qz = q[0] * ss + q[2] * cc, qy = q[1] * TIP_C - qz * TIP_S;
      ICOP[v][0] = x + qx * rad; ICOP[v][1] = y + qy * rad; ICOP[v][2] = q[1] * TIP_S + qz * TIP_C;
    }
    for (var t = 0; t < 20; t++) {
      var fc = FACES[t], A = ICOP[fc[0]], B = ICOP[fc[1]], C = ICOP[fc[2]];
      // Only the faces turned towards us, shaded by how much they face the light.
      if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) >= 0) continue;
      var mx = (A[0] + B[0] + C[0]) / 3 - x, my = (A[1] + B[1] + C[1]) / 3 - y;
      var lit = Math.max(0, Math.min(1, 0.55 + (mx - my) / rad * 0.45 + bb.level * 0.25));
      c2.fillStyle = 'rgb(' + Math.round(60 + lit * 110) + ',' + Math.round(30 + lit * 70) + ',' + Math.round(150 + lit * 105) + ')';
      c2.beginPath(); c2.moveTo(A[0], A[1]); c2.lineTo(B[0], B[1]); c2.lineTo(C[0], C[1]); c2.closePath(); c2.fill();
    }
  }

  /** A pointy-topped hexagon's path. */
  function hexagon(x, y, r) {
    c2.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 3 * i - Math.PI / 2;
      if (i) c2.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); else c2.moveTo(x + r * Math.cos(a), y + r * Math.sin(a));
    }
    c2.closePath();
  }

  /** A flat ring (an ellipse drawn as a line, which every TV's canvas can do). */
  function ring(x, y, rx, ry) {
    c2.beginPath();
    for (var i = 0; i <= 40; i++) {
      var a = i / 40 * Math.PI * 2;
      if (i) c2.lineTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); else c2.moveTo(x + rx, y);
    }
    c2.stroke();
  }

  /** The part of a circuit trace from one distance along it to another, stroked. */
  function along(t, from, to) {
    var p = t.pts, done = 0, started = false;
    from = Math.max(0, from); to = Math.min(t.len, to);
    if (to <= from) return;
    c2.beginPath();
    for (var k = 2; k < p.length; k += 2) {
      var x0 = p[k - 2], y0 = p[k - 1], dx = p[k] - x0, dy = p[k + 1] - y0, seg = Math.sqrt(dx * dx + dy * dy);
      if (!seg) continue;
      var a = Math.max(from, done), b = Math.min(to, done + seg);
      if (b > a) {
        if (!started) { c2.moveTo(x0 + dx * (a - done) / seg, y0 + dy * (a - done) / seg); started = true; }
        c2.lineTo(x0 + dx * (b - done) / seg, y0 + dy * (b - done) / seg);
      }
      done += seg;
      if (done >= to) break;
    }
    c2.stroke();
  }

  // MARK: - The wild looks: shout, roar or sing into them (ADR 0104)

  var CORAL = '#D85A30', FLAME = '#FFD166';
  // Kyle: keep them a colour show. A rainbow from Beyond's own colours and the website's.
  var RAINBOW = ['#FF5D73', '#FFB020', '#FFD166', '#3DDC97', '#4CC9F0', '#A78BFA', '#FF7AD9'];
  // Sparks, fire, lava, dust and bubbles: born only from sound, so a quiet room soon empties.
  var bits = [], bitsOf = '', wildSeed = 5, wild = {};
  function wr() { wildSeed = (wildSeed * 16807) % 2147483647; return wildSeed / 2147483647; }
  function resetWild() {
    bits = []; bitsOf = ''; wildSeed = 5;
    wild = {jaw: 0, shake: 0, kick: 0, step: 0, roar: 0, arcs: [], bolts: [], flash: 0, rain: null, rocketY: H / 2, tilt: 0, scroll: 0,
      bob: 0, gear: 0, sharkX: -400, swim: 0, jelly: null, puffs: 0};
  }

  /** n bits from (x, y), heading ang (radians) give or take spread, at about sp pixels a frame. */
  function burst(owner, n, x, y, ang, spread, sp, cols, r, fade, grav) {
    if (bitsOf !== owner) { bits = []; bitsOf = owner; }
    var most = light ? 260 : 700;
    for (var i = 0; i < n && bits.length < most; i++) {
      var a = ang + (wr() - 0.5) * spread * 2, v = sp * (0.6 + wr() * 0.6);
      bits.push({x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, fade: fade * (0.8 + wr() * 0.4), r: r * (0.6 + wr() * 0.7), c: cols[Math.floor(wr() * cols.length)], g: grav});
    }
  }

  function drawBits(owner, glow) {
    if (bitsOf !== owner) { bits = []; bitsOf = owner; return; }
    for (var i = bits.length - 1; i >= 0; i--) {
      var p = bits[i];
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.985; p.life -= p.fade;
      if (p.life <= 0) { bits.splice(i, 1); continue; }
      var r = p.r * (0.35 + p.life * 0.65);
      if (glow && !light) { c2.globalAlpha = p.life * 0.18; disc(p.x, p.y, r * 2.2, p.c); }
      c2.globalAlpha = Math.min(1, p.life * 1.4);
      disc(p.x, p.y, r, p.c);
    }
    c2.globalAlpha = 1;
  }

  /** A flat list of points (x, y, x, y ...) drawn at (x, y), scaled by s, turned by a about (hx, hy), filled. */
  function shape(pts, x, y, s, fill, a, hx, hy) {
    var cs = Math.cos(a || 0), sn = Math.sin(a || 0);
    hx = hx || 0; hy = hy || 0;
    c2.beginPath();
    for (var i = 0; i < pts.length; i += 2) {
      var px = pts[i] - hx, py = pts[i + 1] - hy, qx = hx + px * cs - py * sn, qy = hy + px * sn + py * cs;
      if (i) c2.lineTo(x + qx * s, y + qy * s); else c2.moveTo(x + qx * s, y + qy * s);
    }
    c2.closePath();
    c2.fillStyle = fill;
    c2.fill();
  }

  /** A shake that only comes from sound: settles to nothing in a few frames of quiet. */
  function shakeX() { return Math.sin(wild.kick * 37) * wild.shake * 22; }
  function shakeY() { return Math.cos(wild.kick * 29) * wild.shake * 14; }
  function settle(f, hard) {
    if (hard) wild.shake = Math.max(wild.shake, hard);
    wild.kick += f.b.level * 0.4 + wild.shake * 0.3;
    wild.shake *= 0.86;
    if (wild.shake < 0.002) wild.shake = 0;
  }

  /** A line along words drawn once, centred near the foot of the screen. */
  function caption(text) {
    c2.globalAlpha = 0.7;
    c2.fillStyle = PAPER;
    c2.textAlign = 'center';
    c2.font = '600 40px Sora, Inter, Arial, sans-serif';
    c2.fillText(text, W / 2, H - 60);
    c2.globalAlpha = 1;
  }

  var DRAGON_HEAD = [-320, 160, -280, -20, -150, -130, 20, -150, 190, -115, 330, -65, 395, -25, 340, 0, 140, 12, -30, 40, -140, 160];
  var DRAGON_JAW = [-30, 22, 130, 24, 320, 14, 365, 32, 300, 70, 120, 92, -60, 84];
  var DRAGON_HORNS = [[-120, -125, -230, -270, -40, -145], [-10, -150, -50, -300, 70, -140]];
  var REX = [-360, -10, -230, -80, -80, -125, 60, -150, 140, -205, 175, -290, 300, -305, 365, -275, 365, -238, 205, -228, 160, -185, 130, -95, 50, -30, -60, -15, -210, -25];
  var REX_JAW = [205, -228, 360, -232, 345, -205, 205, -195];
  var ROBOT_HEAD = [-380, -300, 380, -300, 420, -260, 420, 260, 380, 300, -380, 300, -420, 260, -420, -260];
  var SHARK = [-220, 0, -120, -40, 0, -60, 40, -130, 80, -55, 200, -30, 260, 0, 200, 25, 60, 40, -120, 30];

  /** A koru: a stem that rises and bends, ending in a spiral that winds less the more it has opened. */
  function frond(x, y, tall, open, tilt, col, glow) {
    var turns = 2.6 - open * 1.7, n = 44, top = tall * (0.8 + open * 0.35), px = 0, py = 0, s, t;
    var ex = x + Math.sin(tilt) * top, ey = y - Math.cos(tilt) * top, spiralR = 110 * (0.6 + open * 0.6);
    var kx = x - 70 + Math.sin(tilt) * top * 0.2, ky = y - top * 0.55;
    c2.lineCap = 'round'; c2.lineJoin = 'round'; c2.strokeStyle = col;
    for (var pass = light ? 1 : 0; pass < 2; pass++) {
      c2.globalAlpha = pass ? 0.9 : 0.15 + glow * 0.25;
      c2.lineWidth = pass ? 14 : 38;
      c2.beginPath(); c2.moveTo(x, y);
      // A gently bent stem (a curve worked out by hand, so the stand-in canvas and old TVs draw it the same).
      for (s = 1; s <= 16; s++) {
        t = s / 16;
        c2.lineTo((1 - t) * (1 - t) * x + 2 * (1 - t) * t * kx + t * t * ex, (1 - t) * (1 - t) * y + 2 * (1 - t) * t * ky + t * t * ey);
      }
      for (s = 0; s <= n; s++) {
        t = s / n;
        var ang = Math.PI + t * turns * Math.PI * 2, rad = spiralR * (1 - t * 0.92);
        px = ex + spiralR + Math.cos(ang) * rad; py = ey + Math.sin(ang) * rad;
        c2.lineTo(px, py);
      }
      c2.stroke();
    }
    // Little leaves along the stem, reaching out further the more the frond has opened.
    c2.lineWidth = 6; c2.globalAlpha = 0.55 + glow * 0.4;
    for (s = 3; s < 15; s++) {
      t = s / 16;
      var lx = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * kx + t * t * ex, ly = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * ky + t * t * ey, reach = (20 + open * 50) * (1 - t * 0.6);
      c2.beginPath(); c2.moveTo(lx - reach, ly - reach * 0.45); c2.lineTo(lx, ly); c2.lineTo(lx + reach, ly - reach * 0.45); c2.stroke();
    }
    c2.globalAlpha = 0.9;
    disc(px, py, 10 + glow * 10, col);
    c2.lineCap = 'butt';
  }

  // MARK: - Kyle's own picks: wind, fire, a party, a great white, Christmas and snow (ADR 0105)

  var more = {};
  function resetMore() {
    more = {flow: 0, lick: 0, charge: 0, hue: 0, waves: [], bucket: [[], [], [], [], [], [], []], beams: 0, fish: null, sharkX: 380, sharkY: 600, bite: 0, chomp: 0, sleigh: -300,
      gifts: [], flakes: null, spin: 0, lids: null, pop: 0, hen: null,
      ribs: null, ribY: null, ribT: null, now: null, rot: null, kick: null, acc: 0, phase: 0, cam: 0, gusts: []};
  }
  var FISH = [-46, 0, -10, -26, 30, -16, 46, 0, 30, 16, -10, 26];
  var SHARK_BELLY = [-120, 30, 60, 40, 200, 25, 150, 10, -60, 14];
  var SHARK_JAW = [40, 18, 230, 22, 190, 52, 60, 46];
  var REINDEER = [-60, 0, -40, -30, 20, -34, 40, -60, 60, -62, 66, -40, 50, -30, 50, 0, 40, 30, 30, 0, -30, 0, -40, 30];

  /** A little house: walls, roof, a door and two windows lit as bright as lit (0 to 1). */
  function house(x, y, w, col, lit, roof) {
    c2.fillStyle = col; c2.fillRect(x - w / 2, y - w * 0.7, w, w * 0.7);
    shape([-w * 0.6, 0, 0, -w * 0.5, w * 0.6, 0], x, y - w * 0.7, 1, roof || '#3A2E6E');
    c2.fillStyle = '#1B1340'; c2.fillRect(x - w * 0.1, y - w * 0.32, w * 0.2, w * 0.32);
    c2.globalAlpha = 0.25 + lit * 0.75; c2.fillStyle = FLAME;
    c2.fillRect(x - w * 0.38, y - w * 0.56, w * 0.18, w * 0.16); c2.fillRect(x + w * 0.2, y - w * 0.56, w * 0.18, w * 0.16);
    c2.globalAlpha = 1;
  }

  // MARK: - Wind turbines in 3D, where the wind is the music (ADR 0108)

  // Five ribbons of wind, each one part of the sound: the low notes sweep along near the ground, the high ones up in the
  // sky. Each is [height at the left, height at the right, how near it is (0 far to 1 near), how tall its waves stand,
  // the hill it passes in front of], with the pitches it hears (WIND_HZ, from one to the next).
  var WIND_HZ = [30, 120, 400, 1200, 4000, 10000];
  var WIND_RIB = [[930, 860, 1, 110, 3], [760, 650, 0.78, 90, 2], [600, 500, 0.58, 72, 1], [460, 360, 0.4, 56, 0], [320, 250, 0.26, 42, 0]];
  var WIND_COL = [LILAC, '#4CC9F0', '#3DDC97', '#FFB020', '#FF7AD9'];
  var WIND_N = 72;
  // Four hills, far to near: [ground line, how high they rise, how wide the bumps are, where they start, colour, how far they slide].
  var WIND_HILL = [[690, 120, 0.0041, 0.6, '#4A39A6', 0.12], [790, 110, 0.0033, 2.1, '#35287F', 0.35], [900, 90, 0.0029, 4.0, '#251B5E', 0.6], [1010, 70, 0.0024, 1.2, '#171040', 1]];
  // The turbines: [x, which hill, how tall, how far the rotor is turned to us].
  var WIND_TURB = [[700, 0, 150, 0.55], [1010, 0, 175, 0.45], [1260, 0, 150, 0.6], [1500, 0, 165, 0.5], [560, 1, 270, 0.5], [1150, 1, 250, 0.42],
    [880, 2, 390, 0.48], [330, 3, 570, 0.5]];
  // The sky, top to the hills, in bands (worked out once, so nothing is made while drawing).
  var WIND_SKY = (function () {
    var out = [], a = [16, 11, 44], b = [70, 48, 158];
    for (var i = 0; i < 24; i++) {
      var t = Math.pow(i / 23, 1.6);
      out.push('rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')');
    }
    return out;
  })();
  var WIND_STARS = (function () {
    var out = [], s = 7;
    for (var i = 0; i < 70; i++) { s = (s * 9301 + 49297) % 233280; var x = s / 233280 * W; s = (s * 9301 + 49297) % 233280; out.push(x, s / 233280 * 520, 1 + (i % 3)); }
    return out;
  })();

  /** Where hill r's top is at x, before it slides. */
  function hillY(r, x) {
    var h = WIND_HILL[r];
    return h[0] - h[1] * (0.55 + 0.45 * Math.sin(x * h[2] + h[3])) - h[1] * 0.25 * Math.sin(x * h[2] * 2.7 + h[3] * 1.7);
  }

  /** Hill r, slid sideways by dx, with the moon catching its top edge. */
  function windHill(r, dx) {
    var step = light ? 64 : 32, x;
    c2.beginPath(); c2.moveTo(-80, H);
    for (x = -80; x <= W + 80; x += step) c2.lineTo(x, hillY(r, x - dx));
    c2.lineTo(W + 80, H); c2.closePath();
    c2.fillStyle = WIND_HILL[r][4]; c2.fill();
    c2.strokeStyle = LILAC; c2.lineWidth = 3; c2.globalAlpha = 0.35 - r * 0.06;
    c2.beginPath();
    for (x = -80; x <= W + 80; x += step) { if (x === -80) c2.moveTo(x, hillY(r, x - dx)); else c2.lineTo(x, hillY(r, x - dx)); }
    c2.stroke();
    c2.globalAlpha = 1;
  }

  /**
   * A wind turbine in 3D at (x, gy), tall high: a round tower lit from the moon's side, the nacelle as a box, and three
   * blades turned to a on a rotor turned yaw towards us, each blade lit and shaded as it twists round. speed (0 up)
   * blurs the rotor into a disc of light, glow lights the hub.
   */
  function turbine3d(x, gy, tall, a, yaw, speed, glow, col) {
    var bw = tall * 0.04, tw = tall * 0.018, ty = gy - tall, i;
    // Its shadow on the hill, away from the moon.
    c2.globalAlpha = 0.3; c2.fillStyle = '#0A0720';
    c2.beginPath(); c2.ellipse(x + tall * 0.22, gy + 2, tall * 0.26, tall * 0.025, 0, 0, Math.PI * 2); c2.fill();
    c2.globalAlpha = 1;
    shape([-bw, 0, 0, 0, 0, -tall, -tw, -tall], x, gy, 1, '#E4E6F6');
    shape([0, 0, bw, 0, tw, -tall, 0, -tall], x, gy, 1, '#8A86BE');
    // The nacelle: a box pointing into the wind (to the left), its top lit.
    var nl = tall * 0.15, nh = tall * 0.045, lift = nh * 0.6;
    shape([-nl * 0.45, -nh / 2, nl * 0.55, -nh / 2, nl * 0.55, nh / 2, -nl * 0.45, nh / 2], x, ty, 1, '#B9B6E0');
    shape([-nl * 0.45, -nh / 2, -nl * 0.3, -nh / 2 - lift, nl * 0.7, -nh / 2 - lift, nl * 0.55, -nh / 2], x, ty, 1, '#F2F1FB');
    shape([nl * 0.55, -nh / 2, nl * 0.7, -nh / 2 - lift, nl * 0.7, nh / 2 - lift, nl * 0.55, nh / 2], x, ty, 1, '#6E6AA6');
    var hx = x - nl * 0.5, hy = ty - lift * 0.3, len = tall * 0.6, cy = Math.cos(yaw);
    if (!light && glow > 0.02) { c2.globalAlpha = glow * 0.18; disc(hx, hy, len * 0.4, col); }
    // Spinning fast, the blades blur into a disc of light, seen on the slant like the rotor.
    if (!light && speed > 0.04) {
      c2.globalAlpha = Math.min(0.22, speed * 0.6); c2.fillStyle = col;
      c2.beginPath(); c2.ellipse(hx, hy, len * cy, len, 0, 0, Math.PI * 2); c2.fill();
    }
    c2.globalAlpha = 1;
    for (i = 0; i < 3; i++) {
      var t = a + i * Math.PI * 2 / 3, dx = Math.cos(t) * cy, dy = Math.sin(t), px = -Math.sin(t) * cy, py = Math.cos(t);
      var w0 = len * 0.05, w1 = len * 0.085, w2 = len * 0.022;
      var r0x = hx + dx * len * 0.05, r0y = hy + dy * len * 0.05, r1x = hx + dx * len * 0.24, r1y = hy + dy * len * 0.24, r2x = hx + dx * len, r2y = hy + dy * len;
      // Two halves of the blade: the lit edge and the shaded one, swapping a little as it goes round.
      c2.beginPath(); c2.moveTo(r0x, r0y); c2.lineTo(r0x + px * w0, r0y + py * w0); c2.lineTo(r1x + px * w1, r1y + py * w1); c2.lineTo(r2x + px * w2, r2y + py * w2); c2.lineTo(r2x, r2y); c2.lineTo(r1x, r1y); c2.closePath();
      c2.fillStyle = '#F4F3FC'; c2.fill();
      c2.beginPath(); c2.moveTo(r0x, r0y); c2.lineTo(r0x - px * w0 * 0.7, r0y - py * w0 * 0.7); c2.lineTo(r1x - px * w1 * 0.6, r1y - py * w1 * 0.6); c2.lineTo(r2x - px * w2 * 0.6, r2y - py * w2 * 0.6); c2.lineTo(r2x, r2y); c2.lineTo(r1x, r1y); c2.closePath();
      c2.fillStyle = '#A9A4D6'; c2.fill();
      c2.globalAlpha = 0.18 + 0.3 * (0.5 + 0.5 * dy); c2.fillStyle = '#2C2458'; c2.fill();
      c2.globalAlpha = 1;
      // A coloured tip, like the safety paint on real ones.
      var k = 0.82, tx = hx + dx * len * k, tyy = hy + dy * len * k, wk = w1 + (w2 - w1) * (k - 0.24) / 0.76;
      c2.beginPath(); c2.moveTo(tx + px * wk, tyy + py * wk); c2.lineTo(r2x + px * w2, r2y + py * w2); c2.lineTo(r2x - px * w2 * 0.6, r2y - py * w2 * 0.6); c2.lineTo(tx - px * wk * 0.6, tyy - py * wk * 0.6); c2.closePath();
      c2.fillStyle = col; c2.fill();
    }
    disc(hx, hy, tall * 0.032, '#DCD8F4');
    disc(hx - tall * 0.009, hy - tall * 0.01, tall * 0.014, '#FFFFFF');
  }

  /** A house in 3D: the front, the side going back into the dark, and the roof, its windows lit as bright as lit. */
  function house3d(x, y, w, col, lit) {
    var h = w * 0.7, d = w * 0.35;
    c2.fillStyle = col; c2.fillRect(x - w / 2, y - h, w, h);
    shape([0, 0, d, -d * 0.45, d, -h - d * 0.45, 0, -h], x + w / 2, y, 1, col);
    shape([0, 0, d, -d * 0.45, d, -h - d * 0.45, 0, -h], x + w / 2, y, 1, 'rgba(20,12,60,0.45)');
    shape([-w * 0.6, 0, 0, -w * 0.5, w * 0.6, 0], x, y - h, 1, VIOLET);
    shape([0, -w * 0.5, d, -w * 0.5 - d * 0.45, w * 0.6 + d, -d * 0.45, w * 0.6, 0], x, y - h, 1, '#4B2BA0');
    c2.fillStyle = '#1B1340'; c2.fillRect(x - w * 0.1, y - w * 0.32, w * 0.2, w * 0.32);
    c2.globalAlpha = 0.25 + lit * 0.75; c2.fillStyle = FLAME;
    c2.fillRect(x - w * 0.38, y - w * 0.56, w * 0.18, w * 0.16); c2.fillRect(x + w * 0.2, y - w * 0.56, w * 0.18, w * 0.16);
    c2.globalAlpha = 1;
  }

  /** The wind's state, made once: each ribbon's waves as they travel, its heights this frame, and each turbine's turn. */
  function windState() {
    if (more.ribs) return;
    more.ribs = []; more.ribY = []; more.ribT = [];
    for (var r = 0; r < WIND_RIB.length; r++) { more.ribs.push(new Float32Array(WIND_N + 1)); more.ribY.push(new Float32Array(WIND_N + 1)); more.ribT.push(new Float32Array(WIND_N + 1)); }
    more.now = new Float32Array(WIND_RIB.length);
    more.rot = new Float32Array(WIND_TURB.length); more.kick = new Float32Array(WIND_TURB.length);
    for (var i = 0; i < WIND_TURB.length; i++) more.rot[i] = i * 0.9;
  }

  /** Hears the music as wind: each ribbon takes its part of the sound, and its waves travel across with the music. */
  function windHear(f) {
    var b = f.b, k = f.len / f.nyq, r, i, rib;
    for (r = 0; r < WIND_RIB.length; r++) more.now[r] = Math.min(1, span(f.lv, WIND_HZ[r] * k, Math.min(f.len, WIND_HZ[r + 1] * k)) * 1.7);
    // The waves move along as fast as the music is loud, so a quiet room leaves them where they are.
    more.acc += b.level * 2.2;
    while (more.acc >= 1) {
      more.acc -= 1;
      for (r = 0; r < WIND_RIB.length; r++) { rib = more.ribs[r]; for (i = WIND_N; i > 0; i--) rib[i] = rib[i - 1]; }
    }
    var fade = b.level > 0.02 ? 0.997 : 0.93;
    for (r = 0; r < WIND_RIB.length; r++) {
      rib = more.ribs[r];
      rib[0] = Math.max(rib[0] * 0.6, more.now[r]);
      for (i = 0; i <= WIND_N; i++) { rib[i] *= fade; if (rib[i] < 0.01) rib[i] = 0; }
    }
    more.phase += b.level * 0.22;
    more.cam += b.level * 0.012;
    more.flow += b.level * 0.006;
    // A beat is a gust: a swell of wind that rolls across from the left and gives each turbine a push as it passes.
    if (f.hit && more.gusts.length < 6) more.gusts.push({x: -250, s: 0.6 + b.bass * 0.6});
    for (i = more.gusts.length - 1; i >= 0; i--) {
      var g = more.gusts[i], was = g.x;
      g.x += 30 + b.level * 30;
      for (var t = 0; t < WIND_TURB.length; t++) if (was < WIND_TURB[t][0] && g.x >= WIND_TURB[t][0]) more.kick[t] += 0.12 * g.s;
      if (g.x > W + 300) more.gusts.splice(i, 1);
    }
  }

  /** How much the gusts lift the wind at x. */
  function gustAt(x) {
    var s = 0;
    for (var i = 0; i < more.gusts.length; i++) { var d = (x - more.gusts[i].x) / 170; if (d > -4 && d < 4) s += more.gusts[i].s * Math.exp(-d * d); }
    return s;
  }

  /** Ribbon r of wind, slid sideways by dx: a band of light shaped by its part of the sound and the sound's own wave. */
  function windRibbon(r, f, dx) {
    var R = WIND_RIB[r], rib = more.ribs[r], ys = more.ribY[r], th = more.ribT[r], z = R[2], now = more.now[r], wv = f.wave, wn = wv.length, i;
    var step = light ? 2 : 1, col = WIND_COL[r];
    for (i = 0; i <= WIND_N; i++) {
      var u = i / WIND_N, x = -60 + u * (W + 120) + dx, a = rib[i], g = gustAt(x);
      var s = wn ? (wv[Math.min(wn - 1, Math.floor(u * (wn - 1)))] - 128) / 128 * now : 0;
      ys[i] = R[0] + (R[1] - R[0]) * u + Math.sin(u * 13 - more.phase * (1 + r * 0.35) + r) * (a + g * 0.5) * R[3] + s * R[3] * 0.45 - g * R[3] * 0.35;
      th[i] = (2 + (a + g * 0.6) * 26) * (0.35 + z * 0.65);
    }
    var x0 = -60 + dx, sx = (W + 120) / WIND_N;
    if (!light) {
      c2.globalAlpha = 0.1 + Math.min(0.25, now * 0.3); c2.strokeStyle = col; c2.lineWidth = 10 + now * 60 * z; c2.lineCap = 'round';
      c2.beginPath(); c2.moveTo(x0, ys[0]); for (i = step; i <= WIND_N; i += step) c2.lineTo(x0 + i * sx, ys[i]); c2.stroke();
    }
    c2.globalAlpha = 0.45 + Math.min(0.5, now * 0.8);
    c2.beginPath(); c2.moveTo(x0, ys[0] - th[0] / 2);
    for (i = step; i <= WIND_N; i += step) c2.lineTo(x0 + i * sx, ys[i] - th[i] / 2);
    for (i = WIND_N; i >= 0; i -= step) c2.lineTo(x0 + i * sx, ys[i] + th[i] / 2);
    c2.closePath(); c2.fillStyle = col; c2.fill();
    c2.globalAlpha = 0.5 + Math.min(0.5, now); c2.strokeStyle = PAPER; c2.lineWidth = 1.5 + z * 1.5;
    c2.beginPath(); c2.moveTo(x0, ys[0]); for (i = step; i <= WIND_N; i += step) c2.lineTo(x0 + i * sx, ys[i]); c2.stroke();
    // Bits of air riding the wind, as quick as the music.
    var n = light ? 4 : 9;
    for (i = 0; i < n; i++) {
      var p = (more.flow * (1 + r * 0.4) + i / n + r * 0.13) % 1, j = Math.min(WIND_N, Math.floor(p * WIND_N));
      c2.globalAlpha = 0.25 + Math.min(0.7, now * 1.2);
      disc(x0 + p * (W + 120), ys[j], (3 + now * 6) * (0.5 + z * 0.5), PAPER);
    }
    c2.globalAlpha = 1; c2.lineCap = 'butt';
  }

  /** The whole scene: sky, four hills far to near with the turbines on them, the wind between, the town and its battery. */
  function windScene(f) {
    windState();
    windHear(f);
    var b = f.b, i, r, t, sway = Math.sin(more.cam) * 70;
    // The sky, the stars twinkling with the high notes, and the moon.
    var bandH = 700 / WIND_SKY.length;
    for (i = 0; i < WIND_SKY.length; i++) { c2.fillStyle = WIND_SKY[i]; c2.fillRect(0, i * bandH, W, bandH + 1); }
    c2.fillStyle = WIND_SKY[WIND_SKY.length - 1]; c2.fillRect(0, 700, W, H - 700);
    var ns = light ? WIND_STARS.length / 2 : WIND_STARS.length;
    for (i = 0; i < ns; i += 3) { c2.globalAlpha = 0.3 + Math.min(0.7, more.now[4] * (0.5 + (i % 7) / 7)); disc(WIND_STARS[i] - sway * 0.05, WIND_STARS[i + 1], WIND_STARS[i + 2], PAPER); }
    if (!light) { c2.globalAlpha = 0.08; disc(250 - sway * 0.05, 170, 170, '#E9E4FF'); c2.globalAlpha = 0.14; disc(250 - sway * 0.05, 170, 100, '#E9E4FF'); }
    c2.globalAlpha = 1; disc(250 - sway * 0.05, 170, 58, '#FFFFFF');
    // Far to near: each hill, its turbines and the ribbons of wind in front of it, with mist between, so far things fade.
    for (r = 0; r < WIND_HILL.length; r++) {
      var dx = sway * WIND_HILL[r][5];
      windHill(r, dx);
      for (t = 0; t < WIND_TURB.length; t++) {
        var T = WIND_TURB[t];
        if (T[1] !== r) continue;
        var spin = b.level * 0.15 + more.kick[t];
        more.rot[t] += spin;
        more.kick[t] *= 0.92; if (more.kick[t] < 0.002) more.kick[t] = 0;
        turbine3d(T[0] + dx, hillY(r, T[0]) + 6, T[2], more.rot[t], T[3], spin, b.level, RAINBOW[t % 7]);
      }
      if (r === 3) {
        // The town on the near hill, lit by what the wind has made.
        for (i = 0; i < 4; i++) { var hx = 1250 + i * 112; house3d(hx + dx, hillY(3, hx) + 8, 82, CREW[i], more.charge); }
      }
      for (i = 0; i < WIND_RIB.length; i++) if (WIND_RIB[i][4] === r) windRibbon(i, f, dx * WIND_RIB[i][2]);
      if (r < 3) { c2.globalAlpha = 0.1; c2.fillStyle = '#3F2E94'; c2.fillRect(0, 0, W, H); c2.globalAlpha = 1; }
    }
  }

  /** A six-armed snowflake at (x, y), radius r, turned to a. */
  function flake(x, y, r, a, col, wide) {
    c2.strokeStyle = col; c2.lineWidth = wide; c2.lineCap = 'round';
    for (var i = 0; i < 6; i++) {
      var t = a + i * Math.PI / 3, cs = Math.cos(t), sn = Math.sin(t);
      c2.beginPath(); c2.moveTo(x, y); c2.lineTo(x + cs * r, y + sn * r); c2.stroke();
      for (var k = 1; k <= 2; k++) {
        var bx = x + cs * r * k * 0.33, by = y + sn * r * k * 0.33, bl = r * (0.38 - k * 0.08);
        for (var s = -1; s <= 1; s += 2) {
          var u = t + s * 0.8;
          c2.beginPath(); c2.moveTo(bx, by); c2.lineTo(bx + Math.cos(u) * bl, by + Math.sin(u) * bl); c2.stroke();
        }
      }
    }
    c2.lineCap = 'butt';
  }

  /** A wrapped present: box, ribbon and a bow, the lid lifted by lift pixels. */
  function present(x, y, w, col, rib, lift) {
    c2.fillStyle = col; c2.fillRect(x - w / 2, y - w * 0.8, w, w * 0.8);
    c2.fillStyle = rib; c2.fillRect(x - w * 0.08, y - w * 0.8, w * 0.16, w * 0.8);
    var ly = y - w * 0.8 - lift;
    c2.fillStyle = col; c2.fillRect(x - w * 0.56, ly - w * 0.18, w * 1.12, w * 0.18);
    c2.fillStyle = rib; c2.fillRect(x - w * 0.08, ly - w * 0.18, w * 0.16, w * 0.18);
    shape([0, 0, -w * 0.3, -w * 0.18, -w * 0.3, w * 0.02], x, ly - w * 0.18, 1, rib);
    shape([0, 0, w * 0.3, -w * 0.18, w * 0.3, w * 0.02], x, ly - w * 0.18, 1, rib);
  }

  function clear(alpha) {
    c2.globalCompositeOperation = 'source-over';
    c2.globalAlpha = 1;
    c2.fillStyle = alpha >= 1 ? VOID : 'rgba(13,12,24,' + alpha + ')';
    c2.fillRect(0, 0, W, H);
  }

  function disc(x, y, r, fill) {
    c2.beginPath();
    c2.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
    c2.fillStyle = fill;
    c2.fill();
  }

  /** Beyond's four dots in the middle, each breathing with its own part of the sound; still in silence. */
  function mark(x, y, size, b) {
    var parts = [b.bass, b.mid, b.high, b.level], gap = size * 1.25;
    for (var i = 0; i < 4; i++) {
      var dx = (i % 2 ? 1 : -1) * gap / 2, dy = (i < 2 ? -1 : 1) * gap / 2;
      disc(x + dx, y + dy, size * (0.42 + parts[i] * 0.5), DOTS[i]);
    }
  }

  /** count bars for this frame, followed and with their peaks, in val and peak. */
  function bars(f, count) {
    var key = count + ':' + f.len + ':' + f.nyq;
    if (key !== rangeKey) {
      rangeKey = key;
      ranges = logBands(f.len, f.nyq, count);
      val = new Float32Array(count); peak = new Float32Array(count); target = new Float32Array(count);
    }
    follow(val, peak, barLevels(f.lv, ranges, target));
  }

  // MARK: - Christmas scenes that dance (ADR 0121)

  // Beyond™ Christmas's four scenes (tools/xmas_art.js) as looks: the scene without its moving parts as a still stage,
  // then each part drawn on its own, moved by its own pitch, and the fairy lights lit by pitch from the floor up. The
  // pictures come from GitHub Pages, like the Christmas scenes screen; without them the lights still play on the
  // scene's own sky colour. Shown 1 to 26 December only, unless Christmas touches are off (Festive.on).
  var XART = (typeof window !== 'undefined' && window.XMAS_ART) || 'https://yeahbuddynz.github.io/Beyond.TV/art/christmas/';
  var XSKY = {beach: '#5FB2EA', fireside: '#3A1F2A', snow: '#2C2458', kiwi: '#14343A'};
  var xpics = {}, xglow = {}, xkick = [], xbeats = 0, xflakes = [], xembers = [], xlast = 0;

  function resetXmas() {
    xkick = []; xbeats = 0; xembers = []; xlast = 0;
    xflakes = [];
    var seed = 5;
    for (var i = 0; i < 110; i++) {
      seed = (seed * 16807) % 2147483647; var a = seed / 2147483647;
      seed = (seed * 16807) % 2147483647; var b = seed / 2147483647;
      xflakes.push({x: a * W, y: b * H, r: 1.5 + ((i * 7) % 10) / 3, w: i * 0.7});
    }
  }

  function xmeta(id) {
    var all = (typeof window !== 'undefined' && window.XmasScenes) || [];
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return {lights: [], fx: {}, parts: []};
  }

  function xpic(url) {
    if (typeof Image === 'undefined') return null;
    var im = new Image();
    im.onload = function () { im.ok = true; };
    im.src = url;
    return im;
  }

  /** A scene's pictures, asked for once, and each light's pitch: the lowest lights get the lowest notes. */
  function xscene(id) {
    if (xpics[id]) return xpics[id];
    var m = xmeta(id), p = {stage: xpic(XART + id + '-stage.jpg'), parts: [], lights: m.lights, fx: m.fx || {}, band: []}, i, top = 1e9, low = -1e9;
    for (i = 0; i < (m.parts || []).length; i++) {
      var q = m.parts[i];
      p.parts.push({img: xpic(XART + id + '-' + q[0] + '.png'), x: q[1], y: q[2], w: q[3], h: q[4], px: q[5], py: q[6], m: q[7]});
    }
    for (i = 0; i < m.lights.length; i++) { top = Math.min(top, m.lights[i][1]); low = Math.max(low, m.lights[i][1]); }
    for (i = 0; i < m.lights.length; i++) p.band.push(Math.max(0, Math.min(11, Math.floor((low - m.lights[i][1]) / Math.max(1, low - top) * 11.99))));
    return (xpics[id] = p);
  }

  /** A soft round glow in one colour, made once: far cheaper to draw than a gradient each frame. */
  function glowOf(c) {
    if (xglow[c] !== undefined) return xglow[c];
    if (typeof document === 'undefined' || !document.createElement) return (xglow[c] = null);
    var cv = document.createElement('canvas'), n = 64;
    cv.width = cv.height = n;
    var g = cv.getContext('2d'), grd = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    grd.addColorStop(0, '#FFFFFF');
    grd.addColorStop(0.18, c);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, n, n);
    return (xglow[c] = cv);
  }

  function glowAt(x, y, size, c) {
    var g = glowOf(c);
    if (g) c2.drawImage(g, x - size / 2, y - size / 2, size, size);
    else disc(x, y, size / 5, c);
  }

  /** A part drawn turned by ang about its swing point, stretched by sx and sy from there, and moved by dx, dy. */
  function placed(q, ang, sx, sy, dx, dy) {
    var S = light ? 0.5 : 1, cs = Math.cos(ang), sn = Math.sin(ang);
    var a = cs * sx, b = sn * sx, c = -sn * sy, d = cs * sy;
    var e = q.px + dx - (a * q.px + c * q.py), f = q.py + dy - (b * q.px + d * q.py);
    c2.setTransform(S * a, S * b, S * c, S * d, S * e, S * f);
    c2.drawImage(q.img, q.x, q.y, q.w, q.h);
  }

  function xmasScene(f, id) {
    var p = xscene(id), S = light ? 0.5 : 1, t = f.t, b = f.b, i, v, k, q;
    var dt = xlast ? Math.min(0.1, (t - xlast) / 1000) : 0.033;
    xlast = t;
    bars(f, 12);
    if (f.hit) xbeats++;
    // Each part has its own pitch (spread over the twelve) and its own kick, which on a beat goes up to one and dies
    // away; every other part kicks on every other beat, so they take turns.
    for (i = 0; i < p.parts.length; i++) {
      if (xkick[i] === undefined) xkick[i] = 0;
      if (f.hit && (xbeats + i) % 2 === 0) xkick[i] = 1;
      else xkick[i] *= 0.86;
      if (xkick[i] < 0.01) xkick[i] = 0;
    }
    c2.globalCompositeOperation = 'source-over';
    c2.globalAlpha = 1;
    if (p.stage && p.stage.ok) c2.drawImage(p.stage, 0, 0, W, H);
    else { c2.fillStyle = XSKY[id] || VOID; c2.fillRect(0, 0, W, H); }
    var fx = p.fx;
    if (fx.fire && !light) {
      c2.globalCompositeOperation = 'lighter';
      c2.globalAlpha = 0.2 + b.bass * 0.55;
      glowAt(fx.fire[0], fx.fire[1] - 90, 620 + b.bass * 260, '#FF8A2E');
      c2.globalCompositeOperation = 'source-over';
      c2.globalAlpha = 1;
    }
    for (i = 0; i < p.parts.length; i++) {
      q = p.parts[i];
      if (!q.img || !q.img.ok) continue;
      v = val[(i * 5) % 12]; k = xkick[i];
      var up = k * (1 - k) * 4, side = i % 2 ? 1 : -1;
      if (q.m === 'flame') {
        var lick = Math.sin(t * 0.031 + i * 2.1) * 0.5 + Math.sin(t * 0.013 + i) * 0.5;
        v = Math.max(v, b.bass);
        placed(q, v * lick * 0.09, 0.92 + v * 0.14 + v * lick * 0.05, 0.62 + v * 0.7 + k * 0.25 + v * lick * 0.12, 0, 0);
      } else if (q.m === 'sway') placed(q, Math.sin(t * 0.0026 + i * 1.3) * v * 0.3 + up * 0.14 * side, 1, 1 + v * 0.05, 0, 0);
      else if (q.m === 'hop') placed(q, up * 0.05 * side, 1 + up * 0.03, 1 + v * 0.06 - up * 0.03, 0, -up * 46 - v * 6);
      else if (q.m === 'breathe') placed(q, 0, 1 + v * 0.05 + up * 0.03, 1 + v * 0.1 + up * 0.1, 0, -up * 10);
      else if (q.m === 'flap') placed(q, 0, 1, 1 - v * 0.6 * Math.abs(Math.sin(t * 0.012 + i)), v * 26 * Math.sin(t * 0.002 + i), -v * 30 - up * 24);
      else if (q.m === 'fly') placed(q, v * 0.07 * Math.sin(t * 0.003), 1, 1, v * 90 * Math.sin(t * 0.0013), -v * 46 - up * 34 + v * 12 * Math.sin(t * 0.005));
      else if (q.m === 'wash') placed(q, 0, 1, 1, v * 34 * Math.sin(t * 0.002), -v * 20 - up * 10);
      else if (q.m === 'tap') placed(q, up * 0.3 * side + v * 0.1 * Math.sin(t * 0.006 + i), 1, 1, 0, -up * 8);
      else placed(q, 0, 1, 1, 0, 0);
    }
    c2.setTransform(S, 0, 0, S, 0, 0);
    // The lights, by pitch: the lowest on the tree with the lows, up to the star. Stars and candles glow with the
    // whole sound and flare on the beat, lit windows with the level, glow-worms with the highs.
    c2.globalCompositeOperation = 'lighter';
    var flare = 0;
    for (i = 0; i < xkick.length; i++) if (xkick[i] > flare) flare = xkick[i];
    for (i = 0; i < p.lights.length; i++) {
      var L1 = p.lights[i], kind = L1[3] || 0, size, a;
      if (kind === 1) { a = 0.25 + b.level * 0.6 + flare * 0.3; size = 90 + b.level * 90 + flare * 50; }
      else if (kind === 2) { a = 0.3 + b.level * 0.5; size = 150 + b.level * 60; }
      else if (kind === 3) { a = 0.2 + b.high * (0.5 + 0.5 * Math.sin(i * 2.7)); size = 14 + b.high * 14; }
      else {
        v = val[p.band[i]];
        a = 0.18 + v * 0.8;
        size = 26 + v * 34;
        // On a beat a quarter of the lights, taking turns, flash white.
        if (flare > 0.5 && i % 4 === xbeats % 4) { a = 1; L1 = [L1[0], L1[1], '#FFFFFF']; }
      }
      if (light && kind !== 1) size *= 0.8;
      c2.globalAlpha = Math.min(1, a);
      glowAt(L1[0], L1[1], size, L1[2]);
    }
    if (fx.glitter) {
      for (i = 0; i < 30; i++) {
        var gy = fx.glitter[1] + 8 + ((i * 37) % 150) * ((i * 37) % 150) / 150, gx = fx.glitter[0] + Math.sin(i * 12.9898) * (40 + (gy - fx.glitter[1]) * 2.2);
        c2.globalAlpha = Math.max(0, Math.sin(i * 1.3 + val[11 - (i % 6)] * 4)) * Math.min(1, b.high * 2);
        if (c2.globalAlpha > 0.01) glowAt(gx, gy, 18 + b.high * 20, '#FFF8DC');
      }
    }
    // Embers up the chimney on the beat; they rise and go out, so silence ends with none.
    if (fx.fire) {
      if (f.hit) for (i = 0; i < 6; i++) xembers.push({x: fx.fire[0] + (Math.sin(t + i * 7.1)) * fx.fire[2] * 0.25, y: fx.fire[1] - 120, v: 70 + i * 18, life: 1.2});
      for (i = xembers.length - 1; i >= 0; i--) {
        var em = xembers[i];
        em.life -= dt; em.y -= em.v * dt; em.x += Math.sin(em.y * 0.05 + i) * 0.8;
        if (em.life <= 0) { xembers.splice(i, 1); continue; }
        c2.globalAlpha = Math.min(1, em.life);
        glowAt(em.x, em.y, 12, '#FFB347');
      }
    }
    c2.globalCompositeOperation = 'source-over';
    // Snow falls with the music and blows sideways on the beat; with no sound it hangs in the air.
    if (fx.snow) {
      c2.fillStyle = PAPER;
      var fall = b.level * 170, gust = flare * 60 * (xbeats % 2 ? 1 : -1);
      for (i = 0; i < xflakes.length; i++) {
        var fl = xflakes[i];
        fl.y += (fall * (0.5 + fl.r / 6)) * dt;
        fl.x += (Math.sin(t * 0.0008 + fl.w) * b.mid * 40 + gust) * dt;
        if (fl.y > H + 10) fl.y = -10;
        if (fl.x > W + 10) fl.x = -10; else if (fl.x < -10) fl.x = W + 10;
        c2.globalAlpha = 0.55 + fl.r / 10;
        disc(fl.x, fl.y, fl.r * (1 + flare * 0.4), PAPER);
      }
    }
    c2.globalAlpha = 1;
  }

  /** Is Christmas on: 1 to 26 December, and nobody has turned Christmas touches off. With no festive.js, always. */
  function festive() {
    var F = typeof window !== 'undefined' && window.Festive;
    return !F || !F.on || F.on(new Date());
  }

  var LOOKS = [
    {id: 'bars', icon: '📊', name: function () { return say('Barras', 'Bars', 'Barras'); }, draw: function (f) {
      clear(1);
      var n = light ? 32 : 64, left = 120, slot = (W - left * 2) / n, w = slot * 0.72, mid = H * 0.64, tall = H * 0.52;
      bars(f, n);
      for (var i = 0; i < n; i++) {
        var v = val[i], h = Math.max(4, v * tall), x = left + i * slot + (slot - w) / 2;
        // A soft reflection under the line, then the bar, its top lighter, then the cap.
        c2.globalAlpha = 0.18;
        c2.fillStyle = VIOLET;
        c2.fillRect(x, mid + 6, w, h * 0.4);
        c2.globalAlpha = 0.4 + v * 0.6;
        c2.fillRect(x, mid - h, w, h);
        c2.fillStyle = LILAC;
        c2.fillRect(x, mid - h, w, Math.min(h, 6 + h * 0.18));
        if (peak[i] > 0.02) {
          c2.globalAlpha = 0.9;
          c2.fillStyle = peak[i] > 0.85 ? EMBER : PAPER;
          c2.fillRect(x, mid - peak[i] * tall - 14, w, 6);
        }
      }
      c2.globalAlpha = 1;
    }},
    {id: 'wave', icon: '〰️', name: function () { return say('Onda sonora', 'Sound wave', 'Onda sonora'); }, draw: function (f) {
      clear(light ? 1 : 0.55);
      var wv = f.wave, n = wv.length, span = n >> 1, step = light ? 8 : 4, cy = H / 2, from = 0, i, x, y;
      // Start where the wave rises through the middle, like an oscilloscope, so it holds still instead of jittering.
      for (i = 1; i < n - span; i++) if (wv[i - 1] < 128 && wv[i] >= 128) { from = i; break; }
      // Flat in silence however the microphone hisses; full height once there's music.
      var amp = H * 0.36 * Math.min(1, f.b.level * 5);
      if (f.hit) flash = f.t;
      function path() {
        c2.beginPath();
        for (x = 0; x <= W; x += step) {
          y = cy + Math.max(-1, Math.min(1, (wv[from + Math.floor(x / W * (span - 1))] - 128) / 128)) * amp;
          if (x === 0) c2.moveTo(x, y); else c2.lineTo(x, y);
        }
      }
      c2.lineCap = 'round';
      c2.lineJoin = 'round';
      if (!light) {
        c2.globalAlpha = 0.3;
        c2.strokeStyle = VIOLET;
        c2.lineWidth = 24;
        path();
        c2.stroke();
      }
      c2.globalAlpha = 1;
      c2.strokeStyle = f.t - flash < 140 ? EMBER : LILAC;
      c2.lineWidth = 6;
      path();
      c2.stroke();
    }},
    {id: 'ring', icon: '⭕', name: function () { return say('Anel de luz', 'Ring of light', 'Anillo de luz'); }, draw: function (f) {
      clear(light ? 1 : 0.32);
      var half = light ? 24 : 48, n = half * 2, cx = W / 2, cy = H / 2, r0 = 200 + f.b.bass * 60, step = Math.PI * 2 / n;
      bars(f, half);
      // It turns only as fast as the music is loud: still in silence.
      spin += f.b.level * 0.01;
      c2.lineCap = 'round';
      c2.lineWidth = light ? 14 : 10;
      for (var i = 0; i < n; i++) {
        // The lows at the top, the highs at the bottom, the same down both sides so the ring is even.
        var k = i < half ? i : n - 1 - i, v = val[k], len = 6 + v * 320;
        var a = i * step - Math.PI / 2 + spin, cos = Math.cos(a), sin = Math.sin(a);
        c2.strokeStyle = v > 0.82 ? EMBER : (i % 2 ? LILAC : VIOLET);
        c2.globalAlpha = 0.35 + v * 0.65;
        c2.beginPath();
        c2.moveTo(cx + cos * r0, cy + sin * r0);
        c2.lineTo(cx + cos * (r0 + len), cy + sin * (r0 + len));
        c2.stroke();
      }
      c2.globalAlpha = 1;
      if (f.hit && !light) { c2.strokeStyle = 'rgba(247,246,242,0.5)'; c2.lineWidth = 4; c2.beginPath(); c2.arc(cx, cy, r0 - 20, 0, Math.PI * 2); c2.stroke(); }
      mark(cx, cy, 110, f.b);
    }},
    {id: 'stars', icon: '🌠', name: function () { return say('Estrelas cadentes', 'Shooting stars', 'Estrellas fugaces'); }, draw: function (f) {
      clear(light ? 0.5 : 0.18);
      var b = f.b, max = light ? 90 : 260;
      // Stars only come from the music: a burst on each beat, a few more while it's loud.
      var born = f.hit ? (light ? 14 : 34) : (b.level > 0.35 && Math.random() < b.level ? 1 : 0);
      for (var n = 0; n < born && stars.length < max; n++) {
        var a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 10 + b.bass * 14;
        stars.push({x: W / 2, y: H / 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: DOTS[Math.floor(Math.random() * 4)], r: 3 + Math.random() * 6});
      }
      var lift = 1 + b.high * 0.6;
      for (var i = stars.length - 1; i >= 0; i--) {
        var s = stars[i];
        s.x += s.vx * lift; s.y += s.vy * lift; s.vx *= 1.015; s.vy *= 1.015; s.life -= 0.012;
        if (s.life <= 0 || s.x < -40 || s.x > W + 40 || s.y < -40 || s.y > H + 40) { stars.splice(i, 1); continue; }
        c2.globalAlpha = Math.max(0, s.life);
        disc(s.x, s.y, s.r * (0.6 + s.life), s.c);
      }
      c2.globalAlpha = 1;
      mark(W / 2, H / 2, 70 + b.bass * 40, b);
    }},

    // ADR 0070: six more, each its own idea, all still in silence like the four above.
    {id: 'fireworks', icon: '🎆', name: function () { return say('Fogos de artifício', 'Fireworks', 'Fuegos artificiales'); }, draw: function (f) {
      clear(light ? 0.45 : 0.2);
      var b = f.b, max = light ? 160 : 420, i, p;
      // A rocket goes up on each beat, now and then another while it's loud; none in silence.
      if ((f.hit || (b.level > 0.4 && Math.random() < b.level * 0.04)) && rockets.length < (light ? 3 : 6)) {
        rockets.push({x: 260 + Math.random() * (W - 520), y: H + 10, vy: -(16 + Math.random() * 5 + b.bass * 8),
          top: H * (0.14 + Math.random() * 0.3), c: DOTS[count++ % 4]});
      }
      for (i = rockets.length - 1; i >= 0; i--) {
        p = rockets[i];
        p.y += p.vy;
        if (p.y <= p.top) {
          // The burst: a ring of sparks in the rocket's colour, a few paper ones, wider the louder the music.
          var n = light ? 22 : 44, pow = 3 + b.level * 5;
          for (var s = 0; s < n && stars.length < max; s++) {
            var a = s / n * Math.PI * 2 + Math.random() * 0.2, sp = pow * (0.55 + Math.random() * 0.6);
            stars.push({x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: s % 7 ? p.c : PAPER, r: 2.5 + Math.random() * 2});
          }
          rockets.splice(i, 1);
          continue;
        }
        c2.globalAlpha = 0.5;
        c2.strokeStyle = p.c;
        c2.lineWidth = 4;
        c2.beginPath();
        c2.moveTo(p.x, p.y);
        c2.lineTo(p.x, p.y - p.vy * 3);
        c2.stroke();
        c2.globalAlpha = 1;
        disc(p.x, p.y, 5, PAPER);
      }
      for (i = stars.length - 1; i >= 0; i--) {
        p = stars[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.09; p.vx *= 0.985; p.vy *= 0.985; p.life -= 0.013;
        if (p.life <= 0) { stars.splice(i, 1); continue; }
        if (!light) { c2.globalAlpha = p.life * 0.2; disc(p.x, p.y, p.r * 3, p.c); }
        c2.globalAlpha = p.life;
        disc(p.x, p.y, p.r * (0.5 + p.life), p.c);
      }
      c2.globalAlpha = 1;
    }},
    {id: 'disco', icon: '💃', name: function () { return say('Pista de dança', 'Dance floor', 'Pista de baile'); }, draw: function (f) {
      clear(1);
      // Tiles in columns: the lows in the middle, the highs out to the sides, lit from the floor up. The colours step
      // round on every beat.
      var cols = 14, half = cols / 2, rows = 6, left = 90, top = 130, tw = (W - left * 2) / cols, th = (H - top - 180) / rows;
      bars(f, half);
      if (f.hit) count++;
      for (var c = 0; c < cols; c++) {
        var k = c < half ? half - 1 - c : c - half, v = val[k], lit = v * rows;
        for (var r = 0; r < rows; r++) {
          var up = rows - 1 - r, on = up < lit, x = left + c * tw, y = top + r * th;
          c2.fillStyle = DOTS[(k + up + count) % 4];
          // A lit tile glows brighter and pops out a little.
          var glow = on ? Math.min(1, lit - up) : 0, pad = 10 - glow * 6;
          c2.globalAlpha = on ? 0.45 + 0.55 * glow : 0.07;
          c2.fillRect(x + pad, y + pad, tw - pad * 2, th - pad * 2);
          if (on && !light) {
            c2.globalAlpha = 0.35;
            c2.fillStyle = PAPER;
            c2.fillRect(x + 6, y + 6, tw - 12, 6);
          }
        }
      }
      c2.globalAlpha = 1;
    }},
    {id: 'tunnel', icon: '🌀', name: function () { return say('Túnel', 'Tunnel', 'Túnel'); }, draw: function (f) {
      clear(light ? 1 : 0.35);
      var b = f.b, sp = b.level * 0.03 + (f.hit ? 0.02 : 0), cx = W / 2, cy = H / 2;
      if (!rings.length) for (var z0 = 0.1; z0 < 1.1; z0 += 0.12) rings.push({z: z0, c: DOTS[count++ % 4]});
      // Frames fly out of the middle as fast as the music is loud, turning a little: still in silence.
      gap += sp;
      if (gap > 0.12) { gap -= 0.12; rings.push({z: 0, c: DOTS[count++ % 4]}); }
      twist += b.level * 0.012;
      c2.lineJoin = 'round';
      for (var i = rings.length - 1; i >= 0; i--) {
        var g = rings[i];
        g.z += sp * (0.4 + g.z * 1.6);
        if (g.z > 1.15) { rings.splice(i, 1); continue; }
        var s = g.z * g.z, hw = 30 + s * W * 0.62, hh = hw * 0.5625, a = twist + g.z * 0.7, cs = Math.cos(a), sn = Math.sin(a);
        c2.globalAlpha = Math.min(1, g.z * 3) * (0.55 + b.level * 0.45);
        c2.strokeStyle = g.c;
        c2.lineWidth = 2 + s * (light ? 14 : 22);
        c2.beginPath();
        for (var k = 0; k < 5; k++) {
          var px = (k === 1 || k === 2) ? hw : -hw, py = k >= 2 && k < 4 ? hh : -hh;
          var x = cx + px * cs - py * sn, y = cy + px * sn + py * cs;
          if (k) c2.lineTo(x, y); else c2.moveTo(x, y);
        }
        c2.stroke();
      }
      c2.globalAlpha = 1;
      mark(cx, cy, 34, b);
    }},
    {id: 'kaleido', icon: '🔮', name: function () { return say('Caleidoscópio', 'Kaleidoscope', 'Caleidoscopio'); }, draw: function (f) {
      clear(light ? 1 : 0.25);
      var n = light ? 12 : 24, seg = light ? 6 : 8, cx = W / 2, cy = H / 2, step = Math.PI * 2 / seg;
      bars(f, n);
      twist += f.b.level * 0.008;
      // Each pitch a dot at its own distance, mirrored round the middle so the pattern is always even.
      for (var i = 0; i < n; i++) {
        var v = val[i], rad = 60 + i / n * 460, off = i * 0.35 + twist * (i % 2 ? 1 : -1), size = 4 + v * 36;
        c2.globalAlpha = 0.25 + v * 0.75;
        for (var s = 0; s < seg; s++) {
          var a = s * step + off, a2 = s * step - off;
          disc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, size, DOTS[i % 4]);
          disc(cx + Math.cos(a2) * rad, cy + Math.sin(a2) * rad, size, v > 0.85 ? EMBER : (i % 2 ? LILAC : VIOLET));
        }
      }
      c2.globalAlpha = 1;
      mark(cx, cy, 50, f.b);
    }},
    {id: 'lava', icon: '💧', name: function () { return say('Lâmpada de lava', 'Lava lamp', 'Lámpara de lava'); }, draw: function (f) {
      clear(1);
      var b = f.b, i, k;
      // Big soft blobs that drift up and down as the music plays, and swell on the lows.
      twist += b.level * 0.02 + (f.hit ? 0.01 : 0);
      for (i = 0; i < BLOBS.length; i++) {
        k = BLOBS[i];
        var x = k.x + Math.sin(twist * 0.7 * k.sp + k.ph * 2) * 140, y = H / 2 + Math.sin(twist * k.sp + k.ph) * H * 0.34;
        var r = k.r * (0.8 + b.bass * 0.5 + (i % 2 ? b.mid : b.high) * 0.3);
        if (!light) { c2.globalAlpha = 0.1; disc(x, y, r * 1.9, k.c); c2.globalAlpha = 0.2; disc(x, y, r * 1.35, k.c); }
        c2.globalAlpha = 0.8;
        disc(x, y, r, k.c);
      }
      c2.globalAlpha = 1;
    }},
    {id: 'piano', icon: '🎹', name: function () { return say('Notas de piano', 'Piano notes', 'Notas de piano'); }, draw: function (f) {
      clear(1);
      // The note heard, named big, and lit on a three octave keyboard (C3 to B5; higher and lower notes light the same
      // key an octave in). A new note shows only once it has held for three frames, so a passing overtone doesn't flash.
      var nt = noteOf(pitch(f.lv, f.len, f.nyq, f.wave));
      if (nt && (!keyNow || nt.midi !== keyNow.midi)) {
        if (keyNext && keyNext.midi === nt.midi) keyHeld++; else { keyNext = nt; keyHeld = 1; }
        if (keyHeld >= 3) { keyNow = nt; keyFade = 1; keyTrail.push(nt); if (keyTrail.length > 12) keyTrail.shift(); }
      } else if (nt) keyFade = 1;
      else if (keyFade > 0) keyFade = Math.max(0, keyFade - 0.02);
      if (!keyNames) keyNames = noteNames();
      var left = 150, kw = (W - left * 2) / 21, top = 590, kh = 280, i, x, lit = -1;
      if (keyNow && keyFade > 0) lit = ((keyNow.midi - 48) % 36 + 36) % 36;
      var colour = keyNow ? DOTS[keyNow.step % 4] : LILAC;
      // White keys, then the black ones over them.
      var white = [0, 2, 4, 5, 7, 9, 11], wi = 0;
      for (i = 0; i < 36; i++) {
        if (white.indexOf(i % 12) < 0) continue;
        x = left + wi * kw;
        c2.globalAlpha = 1;
        c2.fillStyle = i === lit ? colour : PAPER;
        if (i === lit) c2.globalAlpha = 0.4 + 0.6 * keyFade;
        c2.fillRect(x + 3, top, kw - 6, kh);
        wi++;
      }
      wi = 0;
      for (i = 0; i < 36; i++) {
        if (white.indexOf(i % 12) >= 0) { wi++; continue; }
        x = left + wi * kw - kw * 0.32;
        c2.globalAlpha = i === lit ? 0.4 + 0.6 * keyFade : 1;
        c2.fillStyle = i === lit ? colour : '#22221F';
        c2.fillRect(x, top, kw * 0.64, kh * 0.62);
      }
      c2.globalAlpha = 1;
      // The last notes, small, along the top: a tune shows as it's played.
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.font = '600 40px Sora, Inter, Arial, sans-serif';
      for (i = 0; i < keyTrail.length; i++) {
        c2.globalAlpha = 0.25 + 0.6 * (i + 1) / keyTrail.length;
        c2.fillStyle = DOTS[keyTrail[i].step % 4];
        c2.fillText(keyNames[keyTrail[i].step], W / 2 + (i - keyTrail.length + 1) * 110 + 550, 150);
      }
      if (keyNow) {
        // A soft glow behind the name that breathes with how loud it is.
        c2.globalAlpha = 0.12 + 0.2 * keyFade;
        disc(W / 2, 360, 140 + f.b.level * 90, colour);
        c2.globalAlpha = 0.25 + 0.75 * keyFade;
        c2.fillStyle = colour;
        c2.font = '800 240px Sora, Inter, Arial, sans-serif';
        c2.fillText(keyNames[keyNow.step], W / 2, 370);
        c2.font = '600 40px Sora, Inter, Arial, sans-serif';
        c2.fillStyle = PAPER;
        c2.fillText(keyNow.midi === 60 ? say('Dó central', 'Middle C', 'Do central') : keyNames[keyNow.step] + keyNow.octave, W / 2, 530);
      } else {
        c2.globalAlpha = 0.35;
        c2.fillStyle = PAPER;
        c2.font = '800 200px Sora, Inter, Arial, sans-serif';
        c2.fillText('♪', W / 2, 370);
      }
      c2.globalAlpha = 1;
    }},
    {id: 'galaxy', icon: '🌌', name: function () { return say('Galáxia', 'Galaxy', 'Galaxia'); }, draw: function (f) {
      clear(light ? 1 : 0.3);
      var b = f.b, cx = W / 2, cy = H / 2, by = light ? 3 : 1;
      bars(f, 16);
      // Four arms in the four dots' colours, the middle turning faster: the lows light the middle, the highs the edge.
      twist += b.level * 0.012 + (f.hit ? 0.01 : 0);
      for (var i = 0; i < GALAXY.length; i += by) {
        var g = GALAXY[i], v = val[Math.min(15, Math.floor(g.t * 16))], rad = 30 + g.t * 500;
        var a = g.arm * Math.PI / 2 + g.t * 4.2 + twist * (1.4 - g.t) + g.ja;
        c2.globalAlpha = 0.3 + v * 0.7;
        disc(cx + Math.cos(a) * (rad + g.jr) * 1.45, cy + Math.sin(a) * (rad + g.jr) * 0.8, 1.5 + v * 7 + (1 - g.t) * 2, DOTS[g.arm]);
      }
      c2.globalAlpha = 0.5;
      disc(cx, cy, 30 + b.bass * 50, PAPER);
      c2.globalAlpha = 1;
    }},
    // ADR 0103: gobeyond.nz's own pictures, moved by the music. The Beyond core from gobeyond.nz/progress, the
    // constellation and grid floor from the website's hero, its circuit board, and four more: Southern lights, Warp
    // speed, Hologram globe and Koru. Like every look, they only move to sound and lie still in silence.
    {id: 'core', icon: '🪐', name: function () { return say('Núcleo Beyond', 'Beyond core', 'Núcleo Beyond'); }, draw: function (f) {
      clear(light ? 1 : 0.4);
      var b = f.b, cx = W / 2, cy = H / 2 + 20, u = 260, i, p;
      bars(f, 12);
      // The whole system turns with the music; the outer ring the other way, slower.
      coreSpin += b.level * 0.03 + (f.hit ? 0.03 : 0);
      ringSpin -= b.level * 0.014;
      orbCos = Math.cos(coreSpin); orbSin = Math.sin(coreSpin);
      // Everything round the core, placed and then drawn back to front.
      var n = 0, by = light ? 3 : 1;
      for (i = 0; i < 12; i++) {
        var a = (i / 12) * Math.PI * 2 + coreSpin * (0.4 - (i % 3) * 0.1), r = (1.15 + (i % 3) * 0.28) * u;
        place(n++, Math.cos(a) * r, Math.sin(i * 1.7) * 0.35 * u, Math.sin(a) * r, (0.1 + (i % 4) * 0.02) * u * 0.55 * (1 + val[i] * 0.9), CREW[i % 6], 0.55 + val[i] * 0.45, val[i], cx, cy);
      }
      for (i = 0; i < 69; i += by) {
        var a2 = (i / 69) * Math.PI * 2 + ringSpin;
        place(n++, Math.cos(a2) * 2.15 * u, Math.sin(i * 2.3) * 0.18 * u, Math.sin(a2) * 2.15 * u, 4 + b.high * 4, ICE, 0.75, 0, cx, cy);
      }
      for (i = 0; i < n; i++) ORDER[i] = ORBIT[i];
      ORDER.length = n;
      ORDER.sort(farFirst);
      var coreDone = false;
      for (i = 0; i <= n; i++) {
        p = ORDER[i];
        if (!coreDone && (!p || p.z < 0)) { coreDone = true; drawCore(cx, cy, 165 * (1 + b.bass * 0.18), b); }
        if (!p) break;
        if (!light && p.g > 0.05) { c2.globalAlpha = p.g * 0.35; disc(p.x, p.y, p.r * 2.4, p.c); }
        c2.globalAlpha = p.a;
        disc(p.x, p.y, p.r, p.c);
      }
      // A ring of ice leaves the core on each beat.
      if (f.hit) blasts.push({r: 170, life: 1});
      c2.lineWidth = 4;
      for (i = blasts.length - 1; i >= 0; i--) {
        var bl = blasts[i];
        bl.r += 14; bl.life -= 0.03;
        if (bl.life <= 0) { blasts.splice(i, 1); continue; }
        c2.globalAlpha = bl.life * 0.6;
        c2.strokeStyle = ICE;
        c2.beginPath(); c2.arc(cx, cy, bl.r, 0, Math.PI * 2); c2.stroke();
      }
      c2.globalAlpha = 1;
    }},
    {id: 'cosmos', icon: '✨', name: function () { return say('Constelações', 'Constellations', 'Constelaciones'); }, draw: function (f) {
      clear(1);
      var b = f.b, i, j, k, by = light ? 2 : 1;
      // Two soft glows, violet up top and ice to the right, that swell with the lows and the highs.
      if (!light) {
        for (k = 8; k >= 1; k--) {
          c2.globalAlpha = 0.025 + b.bass * 0.02; disc(W / 2, -60, 110 * k * (1 + b.bass * 0.12), VIOLET);
          c2.globalAlpha = 0.012 + b.high * 0.02; disc(W - 220, H * 0.45, 65 * k, ICE);
        }
      }
      // The grid floor, running towards us as fast as the music is loud.
      floorZ = (floorZ + b.level * 0.05 + (f.hit ? 0.03 : 0)) % 1;
      var hz = H * 0.6, cx = W / 2;
      c2.strokeStyle = LILAC; c2.lineWidth = 1.5;
      for (i = -12; i <= 12; i++) {
        c2.globalAlpha = 0.22;
        c2.beginPath(); c2.moveTo(cx + i * 40, hz); c2.lineTo(cx + i * 420, H); c2.stroke();
      }
      for (i = 0; i < 9; i++) {
        var d = (i + floorZ) / 9, y = hz + (H - hz) * d * d;
        c2.globalAlpha = 0.08 + d * 0.3 + b.level * 0.2;
        c2.beginPath(); c2.moveTo(0, y); c2.lineTo(W, y); c2.stroke();
      }
      // Points of light that drift with the music and link up when they come close.
      var go = b.level * 3 + (f.hit ? 2 : 0);
      for (i = 0; i < STARFIELD.length; i += by) {
        var s = STARFIELD[i];
        s.x += s.vx * go; s.y += s.vy * go;
        if (s.x < -20) s.x += W + 40; else if (s.x > W + 20) s.x -= W + 40;
        if (s.y < -20) s.y += hz + 40; else if (s.y > hz + 20) s.y -= hz + 40;
      }
      c2.lineWidth = 1.4;
      c2.strokeStyle = LILAC;
      var reach = 190, near = reach * reach;
      for (i = 0; i < STARFIELD.length; i += by) {
        var p = STARFIELD[i];
        for (j = i + by; j < STARFIELD.length; j += by) {
          var q = STARFIELD[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
          if (d2 > near) continue;
          c2.globalAlpha = (0.15 + b.level * 0.5) * (1 - Math.sqrt(d2) / reach);
          c2.beginPath(); c2.moveTo(p.x, p.y); c2.lineTo(q.x, q.y); c2.stroke();
        }
      }
      for (i = 0; i < STARFIELD.length; i += by) {
        var n = STARFIELD[i];
        c2.globalAlpha = 0.65 + b.high * 0.35;
        disc(n.x, n.y, n.r * (1 + b.mid * 1.5), i % 9 ? PAPER : ICE);
      }
      c2.globalAlpha = 1;
    }},
    {id: 'circuit', icon: '🔷', name: function () { return say('Placa de circuito', 'Circuit board', 'Placa de circuito'); }, draw: function (f) {
      clear(1);
      var b = f.b, i, k, t;
      bars(f, 8);
      // Hexagons along the traces, lit by their own pitch.
      for (i = 0; i < CIRCUIT.hexes.length; i++) {
        var h = CIRCUIT.hexes[i], v = val[h.band];
        c2.globalAlpha = 0.06 + h.weight * 0.08 + v * 0.45;
        c2.fillStyle = v > 0.85 ? EMBER : (i % 3 ? VIOLET : LILAC);
        hexagon(h.x, h.y, h.r * (1 + v * 0.25)); c2.fill();
      }
      // The traces, thin and faint, each ending in a dot or a small hexagon.
      c2.lineWidth = 2; c2.lineJoin = 'round'; c2.strokeStyle = LILAC;
      for (i = 0; i < CIRCUIT.traces.length; i++) {
        t = CIRCUIT.traces[i];
        c2.globalAlpha = 0.22 + val[t.band] * 0.3;
        c2.beginPath();
        for (k = 0; k < t.pts.length; k += 2) { if (k) c2.lineTo(t.pts[k], t.pts[k + 1]); else c2.moveTo(t.pts[k], t.pts[k + 1]); }
        c2.stroke();
        var ex = t.pts[t.pts.length - 2], ey = t.pts[t.pts.length - 1];
        c2.fillStyle = LILAC;
        if (t.hexEnd) { hexagon(ex, ey, 8); c2.fill(); } else disc(ex, ey, 4.5, LILAC);
      }
      // A pulse of ice runs down every third trace, as fast as the music is loud: still in silence.
      c2.lineWidth = light ? 4 : 5; c2.lineCap = 'round';
      for (i = 0; i < CIRCUIT.traces.length; i++) {
        t = CIRCUIT.traces[i];
        if (!t.pulse) continue;
        t.at = (t.at + (b.level * 0.012 + (f.hit ? 0.01 : 0)) * t.speed) % 1;
        var from = t.at * (t.len + 160) - 160, to = from + 160;
        if (!light) { c2.globalAlpha = 0.25; c2.strokeStyle = ICE; c2.lineWidth = 14; along(t, from, to); c2.lineWidth = 5; }
        c2.globalAlpha = 0.95; c2.strokeStyle = val[t.band] > 0.8 ? PAPER : ICE;
        along(t, from, to);
      }
      c2.lineCap = 'butt';
      c2.globalAlpha = 1;
      mark(330, H / 2, 40, b);
    }},
    {id: 'aurora', icon: '🌌', name: function () { return say('Aurora austral', 'Southern lights', 'Aurora austral'); }, draw: function (f) {
      clear(1);
      var b = f.b, i, k, step = light ? 24 : 12;
      bars(f, 24);
      // The night sky, still.
      for (i = 0; i < SKY.length; i++) { c2.globalAlpha = SKY[i].a; disc(SKY[i].x, SKY[i].y, SKY[i].r, PAPER); }
      // Three curtains of light that ripple as the music plays: each column as tall and bright as its pitch.
      auroraT += b.level * 0.025 + (f.hit ? 0.02 : 0);
      var cols = ['#3DDC97', ICE, LILAC];
      for (k = 0; k < 3; k++) {
        c2.fillStyle = cols[k];
        for (var x = 0; x < W; x += step) {
          var v = val[Math.min(23, Math.floor(x / W * 24))];
          var base = H * (0.52 + k * 0.06) + Math.sin(x * 0.0035 + auroraT * (1 + k * 0.4) + k * 2) * 90 + Math.sin(x * 0.011 - auroraT * 1.7 + k) * 28;
          var tall = 70 + v * 380 + k * 30, parts = light ? 3 : 6;
          // Brightest at the foot of the curtain, fading out as it rises.
          for (var q = 0; q < parts; q++) {
            c2.globalAlpha = (0.04 + v * 0.2) * (1 - q / parts);
            c2.fillRect(x, base - tall * (q + 1) / parts, step, tall / parts + 1);
          }
          c2.globalAlpha = 0.12 + v * 0.45;
          c2.fillRect(x, base - 6, step, 6);
        }
      }
      // Hills and a lake in front, so it reads as a night out in the country.
      c2.globalAlpha = 1; c2.fillStyle = '#07060E';
      c2.beginPath(); c2.moveTo(0, H);
      for (i = 0; i < HILLS.length; i += 2) c2.lineTo(HILLS[i], HILLS[i + 1]);
      c2.lineTo(W, H); c2.closePath(); c2.fill();
      c2.globalAlpha = 1;
    }},
    {id: 'warp', icon: '🚀', name: function () { return say('Velocidade da luz', 'Warp speed', 'Velocidad luz'); }, draw: function (f) {
      clear(light ? 1 : 0.5);
      var b = f.b, cx = W / 2, cy = H / 2, sp = b.level * 34 + (f.hit ? 26 : 0), by = light ? 2 : 1;
      // Stars fly at us as fast as the music is loud, streaking on the beat. Still points in silence.
      c2.lineCap = 'round';
      for (var i = 0; i < WARP.length; i += by) {
        var s = WARP[i];
        s.z -= sp;
        if (s.z < 20) { s.z += 1600; s.x = (warpRnd() - 0.5) * 2400; s.y = (warpRnd() - 0.5) * 1400; }
        var k = 700 / s.z, x = cx + s.x * k, y = cy + s.y * k, k0 = 700 / (s.z + sp * 3 + 1), x0 = cx + s.x * k0, y0 = cy + s.y * k0;
        var near = 1 - s.z / 1600, col = i % 7 ? PAPER : DOTS[i % 4];
        c2.globalAlpha = 0.25 + near * 0.75;
        if (sp > 0.5) {
          c2.strokeStyle = col; c2.lineWidth = 1 + near * 5;
          c2.beginPath(); c2.moveTo(x0, y0); c2.lineTo(x, y); c2.stroke();
        } else disc(x, y, 1 + near * 2.5, col);
      }
      c2.lineCap = 'butt';
      c2.globalAlpha = 1;
      mark(cx, cy, 30, b);
    }},
    {id: 'globe', icon: '🌐', name: function () { return say('Globo holográfico', 'Hologram globe', 'Globo holográfico'); }, draw: function (f) {
      clear(1);
      var b = f.b, cx = W / 2, cy = H / 2 - 20, R = 330, lats = light ? 12 : 18, lons = light ? 24 : 36, i, j;
      bars(f, lats);
      globeSpin += b.level * 0.02 + (f.hit ? 0.02 : 0);
      scanY = (scanY + b.level * 9) % (R * 2.4);
      // A stand of light under it, and its glow.
      if (!light) { c2.globalAlpha = 0.08 + b.bass * 0.15; disc(cx, cy, R * 1.25, '#0E7490'); }
      c2.strokeStyle = ICE; c2.lineWidth = 3;
      for (i = 0; i < 3; i++) { c2.globalAlpha = 0.5 - i * 0.14; ring(cx, cy + R + 70 + i * 16, R * (0.7 + i * 0.12), 26 + i * 5); }
      // The globe: a sphere of dots, each latitude breathing out with its own pitch, the front brighter than the back.
      var line = cy - R * 1.2 + scanY;
      for (i = 1; i < lats; i++) {
        var la = -Math.PI / 2 + i * Math.PI / lats, v = val[i], rr = R * (1 + v * 0.14), y = Math.sin(la) * rr, cr = Math.cos(la) * rr;
        for (j = 0; j < lons; j++) {
          var lo = j * Math.PI * 2 / lons + globeSpin, z = Math.sin(lo) * cr, x = Math.cos(lo) * cr, front = (z / R + 1) / 2;
          var near = Math.abs(cy + y - line) < 22;
          c2.globalAlpha = 0.12 + front * 0.6 + (near ? 0.3 : 0);
          disc(cx + x, cy + y, 2 + front * 3 + v * 3, near ? PAPER : (v > 0.85 ? EMBER : ICE));
        }
      }
      // A thin scan line that climbs the globe with the music.
      c2.globalAlpha = 0.35; c2.fillStyle = ICE;
      c2.fillRect(cx - R * 1.1, line, R * 2.2, 2);
      c2.globalAlpha = 1;
    }},
    {id: 'koru', icon: '🌿', name: function () { return say('Koru', 'Koru', 'Koru'); }, draw: function (f) {
      clear(1);
      var b = f.b, i;
      bars(f, 4);
      koruSway += b.level * 0.03;
      // Four fern fronds in Beyond's four colours, unfurling as their part of the music swells, curling up in silence.
      for (i = 0; i < 4; i++) {
        var x0 = 360 + i * 400, y0 = H + 20, v = val[i], tilt = Math.sin(koruSway + i * 1.6) * 0.12 + (i - 1.5) * 0.08;
        frond(x0, y0, 330 + i % 2 * 70, 0.35 + v * 0.65, tilt, DOTS[i], v);
      }
      c2.globalAlpha = 1;
    }},
    // ADR 0104: the wild ones, for shouting, roaring and singing into (a microphone, or any music). Like the others they
    // only move to sound and lie still in silence.
    {id: 'dragon', icon: '🐉', name: function () { return say('Bafo de dragão', "Dragon's breath", 'Aliento de dragón'); }, draw: function (f) {
      clear(1);
      var b = f.b, x = 330, y = 600;
      settle(f, b.level > 0.75 ? 0.6 : 0);
      x += shakeX(); y += shakeY();
      // The louder you roar, the wider the jaw opens and the bigger the fire.
      wild.jaw += (b.level - wild.jaw) * 0.35;
      if (wild.jaw < 0.002) wild.jaw = 0;
      var open = wild.jaw * 0.55;
      if (!light) { for (var w0 = 0; w0 < 3; w0++) { c2.globalAlpha = 0.04 + b.level * 0.1; disc(1300 + w0 * 120, 560 - w0 * 80, 300 + b.bass * 220, RAINBOW[(w0 * 2 + Math.floor(wild.kick)) % 7]); } c2.globalAlpha = 1; }
      var n = Math.round(b.level * (light ? 8 : 16) + (f.hit ? 18 : 0));
      if (n) burst('dragon', n, x + 360, y + 22 + open * 120, -0.04 + open * 0.3, 0.12 + b.level * 0.22, 12 + b.level * 22, f.hit || b.level > 0.7 ? RAINBOW : [EMBER, FLAME, CORAL, FLAME, '#FF5D73', '#FF7AD9'], 22 + b.level * 34, 0.022, -0.09);
      drawBits('dragon', true);
      for (var h = 0; h < 2; h++) shape(DRAGON_HORNS[h], x, y, 1, '#4A2A8F');
      shape(DRAGON_JAW, x, y, 1, '#4B2C9E', open, -30, 30);
      shape(DRAGON_HEAD, x, y, 1, VIOLET);
      // Spikes down the neck, a nostril that smokes, and an eye that glows hotter with the noise.
      for (var s = 0; s < 4; s++) shape([-280 + s * 70, -40 - s * 25, -250 + s * 70, -110 - s * 25, -220 + s * 70, -55 - s * 25], x, y, 1, LILAC);
      disc(x + 330, y - 50, 9, '#2A1760');
      c2.globalAlpha = 0.5 + b.level * 0.5;
      disc(x + 100, y - 75, 24 + b.level * 8, EMBER);
      c2.globalAlpha = 1;
      c2.fillStyle = VOID;
      c2.fillRect(x + 96, y - 96, 8, 42);
    }},
    {id: 'volcano', icon: '🌋', name: function () { return say('Vulcão', 'Volcano', 'Volcán'); }, draw: function (f) {
      clear(1);
      var b = f.b, cx = W / 2, top = H * 0.46;
      settle(f, f.hit ? 0.5 : 0);
      var sx = shakeX(), sy = shakeY();
      // The sky glows red over the crater with the lows; a big beat blows the top.
      if (!light) { for (var g0 = 4; g0 >= 1; g0--) { c2.globalAlpha = 0.04 + b.bass * 0.06; disc(cx + sx, top + sy, (130 + b.bass * 90) * g0, RAINBOW[(g0 + Math.floor(wild.kick * 0.3)) % 7]); } }
      c2.globalAlpha = 1;
      var n = Math.round(b.level * (light ? 5 : 10) + (f.hit ? 45 : 0));
      if (n) burst('volcano', n, cx + sx, top + sy, -Math.PI / 2, 0.45, 16 + b.level * 18 + (f.hit ? 8 : 0), f.hit ? RAINBOW : [EMBER, FLAME, CORAL, '#FF7A2E', '#FF5D73'], 14 + b.level * 18, 0.013, 0.38);
      drawBits('volcano', true);
      shape([-640, H - top, -110, 0, 110, 0, 640, H - top], cx + sx, top + sy, 1, '#2A1F3D');
      shape([-640, H - top, -300, (H - top) * 0.5, -110, 0, -20, 0, -200, H - top], cx + sx, top + sy, 1, '#33274A');
      // Lava in the crater and down the sides, as bright as the music is loud.
      c2.globalAlpha = 0.35 + b.bass * 0.65;
      disc(cx + sx, top + sy + 6, 105, EMBER);
      c2.lineWidth = 16; c2.lineCap = 'round'; c2.strokeStyle = CORAL;
      for (var k = -1; k <= 1; k += 2) {
        c2.globalAlpha = b.level * 0.9;
        c2.beginPath(); c2.moveTo(cx + sx + k * 60, top + sy + 10);
        c2.lineTo(cx + sx + k * 150, top + sy + 160); c2.lineTo(cx + sx + k * 120, top + sy + 260); c2.lineTo(cx + sx + k * 260, top + sy + 420);
        c2.stroke();
      }
      c2.lineCap = 'butt';
      c2.globalAlpha = 1;
      c2.fillStyle = '#07060E';
      c2.fillRect(0, H - 70, W, 70);
    }},
    {id: 'trex', icon: '🦖', name: function () { return say('T-rex', 'T-rex stomp', 'T-rex'); }, draw: function (f) {
      clear(1);
      var b = f.b, i;
      // The music walks it; a beat is a stomp that shakes the screen; a loud shout makes it roar back.
      settle(f, f.hit ? 0.7 : 0);
      wild.step += b.level * 0.16;
      var sx = shakeX(), sy = shakeY(), gy = H * 0.84, hx = W * 0.42 + sx, hy = gy - 250 + sy + Math.abs(Math.sin(wild.step)) * -14;
      // A moon, palms and the ground.
      c2.globalAlpha = 0.9; disc(1560, 220, 90, '#F2E8C9'); c2.globalAlpha = 1;
      for (i = 0; i < 4; i++) {
        var px = 160 + i * 520 + sx * 0.5, ph = 300 + (i % 2) * 80, sway = Math.sin(wild.kick + i) * wild.shake * 40;
        c2.strokeStyle = '#1D1A33'; c2.lineWidth = 22;
        c2.beginPath(); c2.moveTo(px, gy); c2.lineTo(px + 30 + sway, gy - ph); c2.stroke();
        for (var l = 0; l < 5; l++) shape([0, 0, 150, -30 + l * 18, 170, 10 + l * 16], px + 30 + sway, gy - ph, 1, '#1D1A33', -1.2 + l * 0.6);
      }
      c2.fillStyle = '#141225'; c2.fillRect(0, gy + sy, W, H - gy);
      for (i = 0; i < 7; i++) { c2.globalAlpha = 0.35 + b.level * 0.5; c2.fillStyle = RAINBOW[(i + Math.floor(wild.step)) % 7]; c2.fillRect(i * W / 7, gy + sy, W / 7, 8); }
      c2.globalAlpha = 1;
      if (f.hit) { wild.arcs.push({x: hx + 40, y: gy + sy, r: 40, life: 1, ground: true}); burst('trex', light ? 10 : 22, hx + 40, gy + sy, -Math.PI / 2, 1.3, 7, ['#6B5E8C', '#8A7FA8', '#4A4066'], 18, 0.03, 0.25); }
      // The legs: the far one darker, each foot stepping in turn.
      for (var leg = 0; leg < 2; leg++) {
        var ph2 = wild.step + leg * Math.PI, fx = hx + Math.sin(ph2) * 70 + 20, fy = gy + sy - Math.max(0, Math.cos(ph2)) * 40;
        c2.strokeStyle = leg ? '#5B34C4' : '#3E2391'; c2.lineWidth = 52; c2.lineCap = 'round';
        c2.beginPath(); c2.moveTo(hx, hy - 20); c2.lineTo((hx + fx) / 2 + 40, (hy + fy) / 2 + 10); c2.lineTo(fx, fy); c2.lineTo(fx + 60, fy); c2.stroke();
      }
      c2.lineCap = 'butt';
      wild.roar += ((b.level > 0.45 ? (b.level - 0.45) * 2.2 : 0) - wild.roar) * 0.3;
      if (wild.roar < 0.002) wild.roar = 0;
      var open = Math.min(1, wild.roar);
      shape(REX_JAW, hx, hy, 1, '#4B2C9E', open * 0.6, 205, -215);
      shape(REX, hx, hy, 1, VIOLET);
      for (i = 0; i < 6; i++) shape([215 + i * 24, -229, 225 + i * 24, -212, 235 + i * 24, -229], hx, hy, 1, PAPER);
      c2.strokeStyle = VIOLET; c2.lineWidth = 16; c2.lineCap = 'round';
      c2.beginPath(); c2.moveTo(hx + 110, hy - 120); c2.lineTo(hx + 150, hy - 85); c2.lineTo(hx + 170, hy - 95); c2.stroke();
      c2.lineCap = 'butt';
      for (i = 0; i < 7; i++) shape([-250 + i * 55, -55 - i * 10, -230 + i * 55, -95 - i * 12 - b.level * 30, -205 + i * 55, -65 - i * 10], hx, hy, 1, RAINBOW[i]);
      disc(hx + 262, hy - 270, 12 + open * 5, open > 0.3 ? EMBER : FLAME);
      // Roars: rings out of the mouth.
      if (open > 0.5) { wild.puffs += open; if (wild.puffs > 3) { wild.puffs = 0; wild.arcs.push({x: hx + 370, y: hy - 225, r: 30, life: 1}); } }
      for (i = wild.arcs.length - 1; i >= 0; i--) {
        var a = wild.arcs[i];
        a.r += a.ground ? 28 : 14; a.life -= 0.04;
        if (a.life <= 0) { wild.arcs.splice(i, 1); continue; }
        c2.globalAlpha = a.life * 0.8; c2.lineWidth = 10; c2.strokeStyle = RAINBOW[i % 7];
        if (a.ground) ring(a.x, a.y, a.r * 1.6, a.r * 0.18);
        else { c2.beginPath(); c2.arc(a.x, a.y, a.r, -0.7, 0.7); c2.stroke(); }
      }
      c2.globalAlpha = 1;
      drawBits('trex', false);
    }},
    {id: 'storm', icon: '⛈️', name: function () { return say('Tempestade', 'Thunderstorm', 'Tormenta'); }, draw: function (f) {
      clear(1);
      var b = f.b, i, k;
      bars(f, 8);
      if (!wild.rain) { wild.rain = []; for (i = 0; i < 260; i++) wild.rain.push({x: wr() * W, y: wr() * H, s: 0.6 + wr() * 0.8}); }
      // Lightning on every beat, a crack of white over the whole sky.
      if (f.hit) {
        var bx = 200 + wr() * (W - 400), pts = [bx, 230], y = 230;
        while (y < H - 120) { y += 50 + wr() * 70; bx += (wr() - 0.5) * 160; pts.push(bx, y); }
        wild.bolts.push({pts: pts, life: 1, c: RAINBOW[Math.floor(wr() * 7)]});
        wild.flash = 1;
      }
      if (wild.flash > 0.01) { c2.globalAlpha = wild.flash * 0.1; c2.fillStyle = wild.bolts.length ? wild.bolts[wild.bolts.length - 1].c : LILAC; c2.fillRect(0, 0, W, H); }
      wild.flash *= 0.8;
      if (wild.flash < 0.01) wild.flash = 0;
      // Rain as heavy as the music is loud.
      c2.strokeStyle = '#8FA7FF'; c2.lineWidth = 2;
      for (i = 0; i < wild.rain.length; i += light ? 2 : 1) {
        var d = wild.rain[i];
        d.y += b.level * 38 * d.s; d.x -= b.level * 8 * d.s;
        if (d.y > H) { d.y -= H; d.x = wr() * W; }
        if (d.x < 0) d.x += W;
        c2.globalAlpha = 0.25 + b.level * 0.4;
        c2.beginPath(); c2.moveTo(d.x, d.y); c2.lineTo(d.x - 6 - b.level * 10, d.y + 18 + b.level * 30); c2.stroke();
      }
      for (i = wild.bolts.length - 1; i >= 0; i--) {
        var bt = wild.bolts[i];
        bt.life -= 0.09;
        if (bt.life <= 0) { wild.bolts.splice(i, 1); continue; }
        for (var pass = light ? 1 : 0; pass < 2; pass++) {
          c2.globalAlpha = bt.life * (pass ? 1 : 0.35); c2.strokeStyle = pass ? PAPER : bt.c; c2.lineWidth = pass ? 6 : 30; c2.lineJoin = 'round';
          c2.beginPath();
          for (k = 0; k < bt.pts.length; k += 2) { if (k) c2.lineTo(bt.pts[k], bt.pts[k + 1]); else c2.moveTo(bt.pts[k], bt.pts[k + 1]); }
          c2.stroke();
        }
      }
      // The clouds, lit from inside by their part of the music.
      for (i = 0; i < 9; i++) {
        var cx = i * 240 + 40, v = val[i % 8];
        for (k = 0; k < 3; k++) { c2.globalAlpha = 1; disc(cx + k * 70, 150 + (k % 2) * 40 + (i % 2) * 30, 110 - k * 10, '#2C2458'); }
        c2.globalAlpha = 0.15 + v * 0.7; disc(cx + 70, 190, 70 + v * 40, RAINBOW[i % 7]);
      }
      // A row of houses with their lights on.
      c2.globalAlpha = 1;
      for (i = 0; i < 12; i++) {
        var hx = i * 165 + 20, hh = 90 + (i * 37) % 60;
        shape([0, 0, 0, -hh, 70, -hh - 60, 140, -hh, 140, 0], hx, H, 1, '#0A0914');
        c2.globalAlpha = 0.85; c2.fillStyle = RAINBOW[i % 7]; c2.fillRect(hx + 50, H - hh + 20, 34, 30); c2.globalAlpha = 1;
      }
    }},
    {id: 'rocket', icon: '🚀', name: function () { return say('Foguete da voz', 'Voice rocket', 'Cohete de voz'); }, draw: function (f) {
      clear(1);
      var b = f.b, i, x = 520;
      // Sing high and it climbs, sing low and it dives; the louder, the faster it flies past the planets.
      var hz = b.level > 0.05 ? pitch(f.lv, f.len, f.nyq, f.wave) : 0;
      if (hz > 0) {
        var up = Math.max(0, Math.min(1, Math.log(hz / 100) / Math.log(10)));
        var goal = H * 0.82 - up * H * 0.64, was = wild.rocketY;
        wild.rocketY += (goal - wild.rocketY) * 0.12;
        wild.tilt += ((wild.rocketY - was) * 0.02 - wild.tilt) * 0.3;
      } else wild.tilt = 0;
      wild.scroll += b.level * 16 + (f.hit ? 10 : 0);
      for (i = 0; i < SKY.length; i++) {
        var s = SKY[i], depth = 0.3 + s.a, sx = ((s.x - wild.scroll * depth) % W + W) % W;
        c2.globalAlpha = s.a; disc(sx, s.y * 1.4, s.r * (1 + depth), PAPER);
      }
      var planets = [[CORAL, 120, 0.25, 300], ['#3DDC97', 70, 0.4, 820], [VIOLET, 180, 0.15, 900], ['#4CC9F0', 50, 0.6, 200]];
      for (i = 0; i < planets.length; i++) {
        var p = planets[i], spanW = W + p[1] * 4, px = ((W + 400 * i - wild.scroll * p[2]) % spanW + spanW) % spanW - p[1] * 2;
        c2.globalAlpha = 0.9; disc(px, p[3], p[1], p[0]);
        if (i === 2) { c2.strokeStyle = LILAC; c2.lineWidth = 8; ring(px, p[3], p[1] * 1.6, p[1] * 0.35); }
      }
      c2.globalAlpha = 1;
      var y = wild.rocketY, a = wild.tilt, n = Math.round(b.level * (light ? 7 : 14) + (f.hit ? 12 : 0));
      if (n) burst('rocket', n, x - 130 * Math.cos(a), y - 130 * Math.sin(a), Math.PI + a, 0.18, 10 + b.level * 16, RAINBOW, 18 + b.level * 18, 0.035, 0);
      drawBits('rocket', true);
      shape([-120, -34, 60, -40, 150, 0, 60, 40, -120, 34], x, y, 1, PAPER, a);
      shape([-120, -34, -170, -90, -60, -36], x, y, 1, CORAL, a);
      shape([-120, 34, -170, 90, -60, 36], x, y, 1, CORAL, a);
      shape([60, -40, 150, 0, 60, 40, 90, 0], x, y, 1, CORAL, a);
      c2.globalAlpha = 1;
      disc(x + 10 * Math.cos(a), y + 10 * Math.sin(a), 20, '#4CC9F0');
      caption(say('Cante agudo para subir, grave para descer', 'Sing high to fly up, low to fly down', 'Canta agudo para subir, grave para bajar'));
    }},
    {id: 'robot', icon: '🤖', name: function () { return say('Robô falante', 'Talking robot', 'Robot parlante'); }, draw: function (f) {
      clear(1);
      var b = f.b, i, n = light ? 10 : 16;
      bars(f, n);
      // Talk to it and it talks back: the mouth is your voice, the eyes grow with the noise, the ears spin.
      wild.bob += b.level * 0.25;
      wild.gear += b.level * 0.25;
      var cx = W / 2, cy = H / 2 + Math.sin(wild.bob) * 14;
      c2.strokeStyle = LILAC; c2.lineWidth = 12;
      c2.beginPath(); c2.moveTo(cx, cy - 300); c2.lineTo(cx, cy - 400); c2.stroke();
      if (!light) { c2.globalAlpha = 0.2 + b.level * 0.5; disc(cx, cy - 420, 50 + b.level * 30, f.hit ? EMBER : CORAL); }
      c2.globalAlpha = 1; disc(cx, cy - 420, 28, f.hit ? FLAME : CORAL);
      for (var e = -1; e <= 1; e += 2) {
        var ex = cx + e * 470, cs = Math.cos(wild.gear * e), sn = Math.sin(wild.gear * e);
        for (i = 0; i < 8; i++) {
          var ta = i * Math.PI / 4;
          shape([-14, -100, 14, -100, 14, 0, -14, 0], ex, cy, 1, '#5B34C4', ta + wild.gear * e);
        }
        disc(ex, cy, 78, '#5B34C4'); disc(ex, cy, 30, LILAC);
        void cs; void sn;
      }
      if (!light) for (i = 6; i >= 0; i--) { c2.globalAlpha = 0.05 + b.level * 0.08; disc(cx, cy, 480 + i * 60 + b.bass * 80, RAINBOW[(i + Math.floor(wild.bob)) % 7]); }
      c2.globalAlpha = 1;
      shape(ROBOT_HEAD, cx, cy, 1, VIOLET);
      shape([-340, -250, 340, -250, 340, 240, -340, 240], cx, cy, 1, '#4B2C9E');
      for (e = -1; e <= 1; e += 2) {
        var r = 62 + b.level * 30;
        disc(cx + e * 170, cy - 80, 100, '#1B1340');
        if (!light) { c2.globalAlpha = 0.25 + b.high * 0.4; disc(cx + e * 170, cy - 80, r * 1.5, ICE); c2.globalAlpha = 1; }
        disc(cx + e * 170, cy - 80, r, f.hit ? FLAME : ICE);
        disc(cx + e * 170 + 18, cy - 98, r * 0.3, PAPER);
        c2.strokeStyle = PAPER; c2.lineWidth = 12;
        c2.beginPath(); c2.moveTo(cx + e * 100, cy - 205 - b.high * 30 * e); c2.lineTo(cx + e * 240, cy - 205 + b.high * 30 * e); c2.stroke();
      }
      c2.globalAlpha = 0.8; disc(cx - 280, cy + 60, 30, CORAL); disc(cx + 280, cy + 60, 30, CORAL); c2.globalAlpha = 1;
      // The mouth: a grille of lights, open as wide as each pitch of your voice.
      disc(cx, cy + 130, 4, '#1B1340');
      c2.fillStyle = '#1B1340'; c2.fillRect(cx - 230, cy + 60, 460, 140);
      var slot = 440 / n;
      for (i = 0; i < n; i++) {
        var hgt = 6 + val[i] * 130;
        c2.fillStyle = RAINBOW[i % 7];
        c2.fillRect(cx - 220 + i * slot + 3, cy + 130 - hgt / 2, slot - 6, hgt);
      }
    }},
    {id: 'sea', icon: '🦈', name: function () { return say('Fundo do mar', 'Deep sea', 'Fondo del mar'); }, draw: function (f) {
      clear(1);
      var b = f.b, i, k;
      bars(f, 6);
      c2.fillStyle = '#071633'; c2.fillRect(0, 0, W, H);
      for (i = 0; i < 5; i++) { c2.globalAlpha = 0.04; shape([0, 0, 140, 0, 420, H, 160, H], 200 + i * 360, 0, 1, ICE); }
      c2.globalAlpha = 1;
      if (!wild.jelly) { wild.jelly = []; for (i = 0; i < 6; i++) wild.jelly.push({x: 220 + i * 300, y: 300 + (i % 3) * 220, ph: i, c: CREW[(i + 1) % 6]}); }
      // Jellyfish pulse with their part of the music and swim up on it; the shark cruises past when it's loud.
      for (i = 0; i < wild.jelly.length; i++) {
        var j = wild.jelly[i], v = val[i % 6], r = 70 * (1 + v * 0.35);
        j.y -= v * 4; j.ph += v * 0.25;
        if (j.y < -150) j.y += H + 300;
        if (!light) { c2.globalAlpha = 0.12 + v * 0.35; disc(j.x, j.y, r * 2, j.c); }
        c2.globalAlpha = 0.85;
        c2.fillStyle = j.c;
        c2.beginPath(); c2.arc(j.x, j.y, r, Math.PI, 0); c2.closePath(); c2.fill();
        c2.strokeStyle = j.c; c2.lineWidth = 6;
        for (k = -2; k <= 2; k++) {
          c2.globalAlpha = 0.6;
          c2.beginPath(); c2.moveTo(j.x + k * r * 0.35, j.y);
          for (var t = 1; t <= 6; t++) c2.lineTo(j.x + k * r * 0.35 + Math.sin(j.ph + t * 0.9 + k) * 14, j.y + t * 28);
          c2.stroke();
        }
      }
      c2.globalAlpha = 1;
      wild.swim += b.level * 0.3;
      wild.sharkX += b.level * 9;
      if (wild.sharkX > W + 400) wild.sharkX = -400;
      var wag = Math.sin(wild.swim) * 0.25;
      shape([-200, 0, -310, -70, -280, 0, -310, 70], wild.sharkX, 760, 1, '#3B4F73', wag, -200, 0);
      shape(SHARK, wild.sharkX, 760, 1, '#4F6690');
      disc(wild.sharkX + 175, 745, 7, VOID);
      var n = Math.round(b.level * (light ? 3 : 6) + (f.hit ? 10 : 0));
      if (n) burst('sea', n, 100 + wr() * (W - 200), H + 10, -Math.PI / 2, 0.15, 4 + b.level * 6, [ICE, PAPER, '#4CC9F0'], 8 + b.level * 10, 0.012, -0.03);
      drawBits('sea', false);
      shape([0, 0, 0, -40, 60, -90, 120, -30, 200, -120, 260, -20, 380, -70, 460, 0], 0, H, 4.2, '#050E22');
    }},
    // ADR 0105: Kyle's picks. Wind turbines turn with the music and fill a town's battery with energy. ADR 0108 made it
    // 3D (hills far to near that slide past each other, turbines lit and shaded) and made the music the wind itself.
    {id: 'turbine', icon: '🌬️', name: function () { return say('Turbinas eólicas', 'Wind turbines', 'Aerogeneradores'); }, draw: function (f) {
      var b = f.b, i;
      windScene(f);
      more.charge = Math.min(1, more.charge + b.level * 0.004);
      // The battery runs the houses, so it slowly empties when the music stops; snapped to empty, then still.
      more.charge *= 0.997;
      if (more.charge < 0.002) more.charge = 0;
      // The battery: fills with the music, rainbow when it is full, drawn as a block with a side going back.
      var bx = 1700, by = 250, bh = 420, fill = more.charge;
      shape([0, 0, 26, -14, 26, bh - 14, 0, bh], bx + 140, by, 1, '#120C30');
      shape([0, 0, 26, -14, 166, -14, 140, 0], bx, by, 1, '#2A2066');
      c2.fillStyle = '#1B1340'; c2.fillRect(bx, by, 140, bh); c2.fillRect(bx + 45, by - 34, 50, 24);
      for (i = 0; i < 10; i++) {
        var on = fill * 10 > i;
        c2.globalAlpha = on ? 1 : 0.15;
        c2.fillStyle = fill > 0.98 ? RAINBOW[i % 7] : i < 3 ? '#FF5D73' : i < 6 ? '#FFB020' : '#3DDC97';
        c2.fillRect(bx + 14, by + bh - 14 - (i + 1) * 40 + 4, 112, 32);
      }
      c2.globalAlpha = 0.9; c2.fillStyle = PAPER; c2.textAlign = 'center'; c2.font = '700 44px Sora, Inter, Arial, sans-serif';
      c2.fillText(Math.round(fill * 100) + '%', bx + 92, by + bh + 70);
      shape([10, -40, -14, 4, 2, 4, -8, 40, 18, -6, 2, -6], bx + 24, by + bh + 54, 1, FLAME);
      c2.globalAlpha = 1;
    }},
    // A wall of fire (Kyle, 14/12/2026: "the whole screen covered in little fire, like a single line, and then you
    // could wave colour through it"): rows of thin flame lines over the whole screen, rippling like a wavy texture,
    // each flame as tall as its pitch so the wall throbs with the song. Colour rolls through it from side to side,
    // a bright wave of colour runs across on every beat, and with a webcam a wave of the hand sends colour out from
    // the hand. In silence every flame lies low and still.
    {id: 'fire', icon: '🔥', name: function () { return say('Muro de fogo', 'Wall of fire', 'Muro de fuego'); }, draw: function (f) {
      clear(1);
      var b = f.b, cols = light ? 40 : 76, rows = light ? 8 : 12, i, j, k, t;
      bars(f, cols);
      // Everything that moves is pushed by the sound: the flicker, the roll of colour and the beat's wave.
      more.lick += b.level * 0.09 + b.bass * 0.05;
      more.hue += b.level * 0.035 + b.high * 0.02;
      if (f.hit) more.waves.push({x: -80, c: Math.floor(more.hue + 3) % 7});
      var gapX = W / cols, gapY = (H + 140) / rows, tall = gapY * 1.7, fl = more.lick, bucket = more.bucket;
      for (k = 0; k < 7; k++) bucket[k].length = 0;
      for (j = 0; j < rows; j++) {
        var y0 = 40 + (j + 1) * gapY, shiftX = (j % 2) * gapX * 0.5;
        for (i = 0; i < cols; i++) {
          var x = i * gapX + gapX * 0.5 + shiftX, v = val[(i + j * 5) % cols];
          // The texture's wave: each row rises and falls along its length, and the whole wall drifts as it plays.
          var y = y0 + Math.sin(x * 0.006 + j * 0.9 + fl * 0.6) * 30 * Math.min(1, b.level * 2.5);
          var h = 12 + v * tall + b.level * 30, ph = fl * 3.1 + i * 1.7 + j * 2.3;
          var sway = Math.sin(fl * 1.3 + x * 0.004 + j) * h * 0.22;
          var c = Math.floor(more.hue + i / cols * 7 + j * 0.35) % 7;
          // The beat's waves of colour, and the hand's ripples, turn the flames they pass.
          for (k = 0; k < more.waves.length; k++) if (Math.abs(more.waves[k].x - x) < 90) { c = more.waves[k].c; h *= 1.25; }
          for (k = 0; k < ripples.length; k++) {
            var dx = ripples[k].x - x, dy = ripples[k].y - y, d = Math.sqrt(dx * dx + dy * dy);
            if (Math.abs(d - ripples[k].r) < 70) { c = (c + 3 + k) % 7; h *= 1.3; }
          }
          bucket[c].push(x, y, sway, h, ph);
        }
      }
      // Each colour is one path, so a whole wall is a handful of strokes even on an old TV. A flame is one soft
      // S-shaped line that leans with the sway and licks side to side towards its tip.
      var segs = light ? 4 : 6;
      c2.lineCap = 'round'; c2.lineJoin = 'round';
      for (var pass = light ? 1 : 0; pass < 3; pass++) {
        // Pass 0 the glow, 1 the flame in its colour, 2 a hot pale core up its lower half.
        if (pass === 2 && light) break;
        var upTo = pass === 2 ? segs / 2 : segs;
        for (k = 0; k < 7; k++) {
          var p = bucket[k];
          if (!p.length) continue;
          c2.beginPath();
          for (i = 0; i < p.length; i += 5) {
            var bx = p[i], by = p[i + 1], s = p[i + 2], fh = p[i + 3], lick = Math.min(14, fh * 0.12);
            c2.moveTo(bx, by);
            for (var q = 1; q <= upTo; q++) {
              t = q / segs;
              c2.lineTo(bx + s * t * t + Math.sin(p[i + 4] + t * 4.2) * lick * t, by - fh * t);
            }
          }
          c2.strokeStyle = pass === 2 ? FLAME : RAINBOW[k];
          c2.globalAlpha = pass === 0 ? 0.14 + b.level * 0.18 : pass === 1 ? 0.95 : 0.35 + b.level * 0.4;
          c2.lineWidth = pass === 0 ? 14 : pass === 1 ? (light ? 4 : 3.5) : 1.5;
          c2.stroke();
        }
      }
      c2.globalAlpha = 1; c2.lineCap = 'butt'; c2.lineJoin = 'miter';
      // The beat's waves roll across faster the louder it is, and go once they are off the screen.
      for (k = more.waves.length - 1; k >= 0; k--) {
        more.waves[k].x += 24 + b.level * 40;
        if (more.waves[k].x > W + 100) more.waves.splice(k, 1);
      }
    }},
    // Party people: a crowd that dances to its own part of the song, arms up on the loud bits, confetti on the beat.
    {id: 'party', icon: '🥳', name: function () { return say('Festa', 'Party people', 'Fiesta'); }, draw: function (f) {
      clear(1);
      var b = f.b, n = light ? 8 : 12, i;
      bars(f, n);
      more.beams += b.level * 0.05;
      // The disco ball and its beams, sweeping only with the music.
      for (i = 0; i < 6; i++) {
        var a = Math.PI / 2 + Math.sin(more.beams + i * 1.1) * 0.9;
        c2.globalAlpha = 0.05 + b.level * 0.18;
        shape([0, 0, Math.cos(a - 0.06) * 1400, Math.sin(a - 0.06) * 1400, Math.cos(a + 0.06) * 1400, Math.sin(a + 0.06) * 1400], W / 2, 120, 1, RAINBOW[i]);
      }
      c2.globalAlpha = 1;
      c2.strokeStyle = '#8A87A8'; c2.lineWidth = 4; c2.beginPath(); c2.moveTo(W / 2, 0); c2.lineTo(W / 2, 60); c2.stroke();
      disc(W / 2, 120, 62, '#B8B6D0');
      for (i = 0; i < 12; i++) { c2.globalAlpha = 0.35 + (Math.sin(more.beams * 3 + i) + 1) * 0.3 * Math.min(1, b.level * 3); disc(W / 2 + Math.cos(i * 0.52) * 36, 120 + Math.sin(i * 0.52) * 36, 9, PAPER); }
      c2.globalAlpha = 1;
      c2.fillStyle = '#1B1340'; c2.fillRect(0, 960, W, 120);
      for (i = 0; i < n; i++) {
        var v = val[i], x = 120 + i * (W - 240) / (n - 1), y = 900 - v * 90, col = RAINBOW[i % 7], up = v > 0.55;
        if (!light && v > 0.1) { c2.globalAlpha = v * 0.25; disc(x, y - 120, 130, col); c2.globalAlpha = 1; }
        c2.strokeStyle = col; c2.lineCap = 'round'; c2.lineWidth = 20;
        // Legs, body, arms: the arms go up as the music gets bigger.
        c2.beginPath(); c2.moveTo(x - 24, y + 60); c2.lineTo(x - 14 - v * 20, y + 60 + 60); c2.stroke();
        c2.beginPath(); c2.moveTo(x + 24, y + 60); c2.lineTo(x + 14 + v * 20, y + 60 + 60); c2.stroke();
        shape([-38, 70, -30, -60, 30, -60, 38, 70], x, y, 1, col);
        var arm = up ? -0.5 - v * 0.4 : 0.9 - v * 1.6;
        c2.beginPath(); c2.moveTo(x - 28, y - 50); c2.lineTo(x - 28 - Math.cos(arm) * 70, y - 50 + Math.sin(arm) * 70); c2.stroke();
        c2.beginPath(); c2.moveTo(x + 28, y - 50); c2.lineTo(x + 28 + Math.cos(arm) * 70, y - 50 + Math.sin(arm) * 70); c2.stroke();
        disc(x, y - 100, 38, col);
        c2.lineCap = 'butt';
      }
      if (f.hit) for (i = 0; i < 4; i++) burst('party', light ? 8 : 18, 200 + wr() * (W - 400), -20, Math.PI / 2, 0.9, 6, RAINBOW, 9, 0.008, 0.12);
      drawBits('party', false);
    }},
    // A great white that hunts a shoal of rainbow fish: it lunges on the loud bits and snaps on the beat.
    {id: 'shark', icon: '🦈', name: function () { return say('Tubarão-branco', 'Great white', 'Tiburón blanco'); }, draw: function (f) {
      clear(1);
      var b = f.b, i, s = 1.5;
      c2.fillStyle = '#0A2A4F'; c2.fillRect(0, 0, W, H);
      for (i = 0; i < 5; i++) { c2.globalAlpha = 0.05; shape([0, 0, 160, 0, 460, H, 180, H], 120 + i * 380, 0, 1, ICE); }
      c2.globalAlpha = 1;
      if (!more.fish) { more.fish = []; for (i = 0; i < 9; i++) more.fish.push({x: 900 + i * 130, y: 260 + (i * 137) % 600, c: RAINBOW[i % 7], wig: i}); }
      // The jaw opens with the music and snaps shut on the beat.
      more.bite += (b.level - more.bite) * 0.3;
      if (more.bite < 0.002) more.bite = 0;
      if (f.hit) more.chomp = 1;
      more.chomp *= 0.8; if (more.chomp < 0.01) more.chomp = 0;
      var open = Math.max(0, more.bite * 0.7 - more.chomp * 0.6);
      var target = more.fish[0];
      for (i = 1; i < more.fish.length; i++) if (more.fish[i].x < target.x) target = more.fish[i];
      more.sharkY += (target.y - 40 - more.sharkY) * b.level * 0.06;
      more.sharkX += b.level * 3 + (f.hit ? 26 : 0) - (more.sharkX - 380) * 0.01 * b.level;
      var sx = more.sharkX, sy = more.sharkY, mouthX = sx + 230 * s, mouthY = sy + 30 * s;
      for (i = 0; i < more.fish.length; i++) {
        var fi = more.fish[i];
        fi.x -= b.level * 7; fi.wig += b.level * 0.6;
        if (fi.x < -100) fi.x += W + 400;
        if (open > 0.15 && Math.abs(fi.x - mouthX) < 90 && Math.abs(fi.y - mouthY) < 110) {
          burst('shark', light ? 8 : 18, fi.x, fi.y, 0, Math.PI, 5, [fi.c, PAPER, ICE], 10, 0.03, -0.05);
          fi.x = W + 200 + wr() * 500; fi.y = 220 + wr() * 640;
        }
        var wag = Math.sin(fi.wig) * 0.3;
        shape([40, 0, 80, -24, 80, 24], fi.x, fi.y, 1, fi.c, wag, 40, 0);
        shape(FISH, fi.x, fi.y, 1, fi.c);
        disc(fi.x - 24, fi.y - 4, 5, VOID);
      }
      // The great white faces right: tail, body, white belly, the jaw with its teeth, and a black eye.
      var swish = Math.sin(wild.kick) * 0.3;
      settle(f, 0);
      shape([-200, 0, -310, -90, -280, 0, -310, 80], sx, sy, s, '#6F849F', swish, -200, 0);
      shape(SHARK_JAW, sx, sy, s, '#E8EDF5', open, 40, 18);
      for (i = 0; i < 5; i++) shape([70 + i * 30, 26, 84 + i * 30, 6, 98 + i * 30, 26], sx, sy, s, PAPER, open, 40, 18);
      shape(SHARK, sx, sy, s, '#7E93B0');
      shape(SHARK_BELLY, sx, sy, s, '#E8EDF5');
      for (i = 0; i < 6; i++) shape([60 + i * 30, 12, 74 + i * 30, 30, 88 + i * 30, 12], sx, sy, s, PAPER);
      disc(sx + 170 * s, sy - 18 * s, 9 * s, VOID);
      drawBits('shark', false);
      shape([0, 0, 0, -40, 60, -90, 120, -30, 200, -120, 260, -20, 380, -70, 460, 0], 0, H, 4.2, '#061A33');
    }},
    // Santa's sleigh flies over a sleeping town with the music, Rudolph's nose on the bass, presents on the beat.
    {id: 'sleigh', icon: '🛷', name: function () { return say('Trenó do Papai Noel', "Santa's sleigh", 'Trineo de Papá Noel'); }, draw: function (f) {
      clear(1);
      var b = f.b, i;
      settle(f, 0);
      c2.fillStyle = '#121032'; c2.fillRect(0, 0, W, H);
      for (i = 0; i < 60; i++) { c2.globalAlpha = 0.3 + ((i * 37) % 10) / 20; disc((i * 331) % W, (i * 173) % 560, 2 + (i % 3), PAPER); }
      c2.globalAlpha = 1;
      disc(1620, 190, 90, '#F3EFD8'); disc(1660, 170, 80, '#121032');
      more.sleigh += b.level * 9 + (f.hit ? 6 : 0);
      if (more.sleigh > W + 900) more.sleigh = -300;
      var x = more.sleigh, y = 360 + Math.sin(wild.kick * 0.5) * 50;
      // A rainbow trail of stardust behind the sleigh.
      var n = Math.round(b.level * (light ? 3 : 8));
      if (n) burst('sleigh', n, x - 120, y + 20, Math.PI, 0.4, 3 + b.level * 4, RAINBOW, 8 + b.level * 8, 0.015, 0.02);
      if (f.hit && x > 0 && x < W) more.gifts.push({x: x, y: y + 40, vy: 0, c: RAINBOW[more.gifts.length % 7]});
      drawBits('sleigh', true);
      // Four reindeer, Rudolph at the front with a nose that glows with the bass.
      c2.strokeStyle = '#C9B48A'; c2.lineWidth = 3;
      c2.beginPath(); c2.moveTo(x + 60, y); c2.lineTo(x + 560, y - 20); c2.stroke();
      for (i = 0; i < 4; i++) {
        var rx = x + 200 + i * 120, ry = y - 20 + Math.sin(wild.kick * 0.9 + i) * 12;
        shape(REINDEER, rx, ry, 1, '#8A5A3B');
        c2.strokeStyle = '#C9A26B'; c2.lineWidth = 5;
        c2.beginPath(); c2.moveTo(rx + 52, ry - 60); c2.lineTo(rx + 40, ry - 92); c2.moveTo(rx + 46, ry - 78); c2.lineTo(rx + 62, ry - 94); c2.stroke();
        if (i === 3) { if (!light) { c2.globalAlpha = 0.25 + b.bass * 0.6; disc(rx + 68, ry - 44, 26 + b.bass * 20, '#FF3B3B'); c2.globalAlpha = 1; } disc(rx + 68, ry - 44, 10, '#FF3B3B'); }
      }
      shape([-120, -10, 60, -10, 90, -50, 110, -50, 80, 40, -100, 40, -140, -30], x, y, 1, '#D8263A');
      c2.fillStyle = FLAME; c2.fillRect(x - 130, y + 40, 220, 8);
      disc(x - 40, y - 40, 34, '#D8263A'); disc(x - 30, y - 60, 22, '#F2C9A0');
      shape([-24, -70, 6, -110, 18, -66], x - 30, y, 1, '#D8263A'); disc(x - 30 + 6, y - 112, 8, PAPER);
      disc(x - 100, y - 34, 38, '#8A5A3B'); disc(x - 100, y - 76, 12, RAINBOW[(Math.floor(more.sleigh / 200) % 7 + 7) % 7]);
      // Presents fall into the town below.
      for (i = more.gifts.length - 1; i >= 0; i--) {
        var g = more.gifts[i];
        g.vy += 0.5; g.y += g.vy;
        if (g.y > 980) { more.gifts.splice(i, 1); continue; }
        present(g.x, g.y, 40, g.c, PAPER, 0);
      }
      shape([0, 0, 0, -90, 420, -150, 900, -100, 1400, -160, 1920, -110, 1920, 0], 0, H, 1, '#E8EEF8');
      for (i = 0; i < 7; i++) house(160 + i * 260, 1000 - (i % 3) * 25, 120, '#2C2458', 0.3 + b.level * 0.7, '#E8EEF8');
    }},
    // Big snowflakes: each one a pitch, growing and turning with its part of the music as they drift down.
    {id: 'snow', icon: '❄️', name: function () { return say('Flocos de neve', 'Snowflakes', 'Copos de nieve'); }, draw: function (f) {
      clear(1);
      var b = f.b, i, n = light ? 10 : 18;
      bars(f, 6);
      c2.fillStyle = '#0F1640'; c2.fillRect(0, 0, W, H);
      if (!more.flakes) {
        more.flakes = [];
        for (i = 0; i < 18; i++) more.flakes.push({x: 80 + ((i * 397) % 1760), y: (i * 233) % H, r: 50 + (i % 4) * 22, a: i, band: i % 6, c: i % 3 ? ICE : RAINBOW[i % 7]});
      }
      for (i = 0; i < n; i++) {
        var fl = more.flakes[i], v = val[fl.band];
        fl.y += b.level * (2 + fl.r / 30) + v * 2;
        fl.x += Math.sin(fl.y / 140 + i) * b.level * 1.5;
        fl.a += v * 0.04;
        if (fl.y > H + 120) fl.y -= H + 240;
        var r = fl.r * (1 + v * 0.6), col = v > 0.5 ? RAINBOW[(i + fl.band) % 7] : fl.c;
        if (!light && v > 0.05) { c2.globalAlpha = v * 0.25; disc(fl.x, fl.y, r * 1.1, col); }
        c2.globalAlpha = 0.5 + v * 0.5;
        flake(fl.x, fl.y, r, fl.a, col, 5 + v * 4);
      }
      c2.globalAlpha = 1;
      if (f.hit) burst('snow', light ? 10 : 24, W / 2 + (wr() - 0.5) * 1200, 300 + wr() * 300, 0, Math.PI, 6, RAINBOW, 7, 0.02, 0.05);
      drawBits('snow', true);
      shape([0, 0, 0, -70, 500, -120, 1000, -80, 1500, -130, 1920, -70, 1920, 0], 0, H, 1, '#EAF0FA');
    }},
    // Christmas presents: each lid jumps with its part of the song, and the beat pops one open in a rainbow.
    {id: 'presents', icon: '🎁', name: function () { return say('Presentes', 'Present pop', 'Regalos'); }, draw: function (f) {
      clear(1);
      var b = f.b, n = 7, i;
      bars(f, n);
      if (!more.lids) { more.lids = []; for (i = 0; i < n; i++) more.lids.push(0); }
      if (f.hit) { more.pop = (more.pop + 3) % n; more.lids[more.pop] = 1; }
      c2.fillStyle = '#1B1340'; c2.fillRect(0, 880, W, 200);
      for (i = 0; i < 40; i++) { c2.globalAlpha = 0.25 + (i % 4) * 0.12; disc((i * 211) % W, 60 + (i * 97) % 560, 3 + (i % 3) * 2, RAINBOW[i % 7]); }
      c2.globalAlpha = 1;
      for (i = 0; i < n; i++) {
        var v = val[i], x = 200 + i * 255, w = 150 + (i % 3) * 30, lift = v * 140 + more.lids[i] * 220;
        if (more.lids[i] > 0.9) burst('presents', light ? 10 : 26, x, 880 - w * 0.8, -Math.PI / 2, 0.8, 12, RAINBOW, 12, 0.014, 0.25);
        more.lids[i] *= 0.9; if (more.lids[i] < 0.01) more.lids[i] = 0;
        if (!light && lift > 20) { c2.globalAlpha = Math.min(0.5, lift / 300); shape([-w * 0.4, 0, w * 0.4, 0, w * 0.9, -lift - 80, -w * 0.9, -lift - 80], x, 880 - w * 0.8, 1, RAINBOW[(i + 3) % 7]); c2.globalAlpha = 1; }
        present(x, 880, w, RAINBOW[i], i % 2 ? PAPER : VIOLET, lift);
      }
      drawBits('presents', true);
    }},
    // ADR 0106: Chicken jump, a game in the Light show. Keep making noise and the chicken runs; shout or clap and it
    // jumps over the hay bales and fences, higher the louder. Eggs up high are worth two. Quiet, and it waits.
    {id: 'chicken', icon: '🐔', name: function () { return say('Pulo da galinha', 'Chicken jump', 'Salto de gallina'); }, draw: function (f) {
      clear(1);
      var b = f.b, g = more.hen, i, GROUND = 800, HX = 430;
      if (!g) g = more.hen = {y: GROUND, vy: 0, dist: 0, lastLv: 0, score: 0, best: 0, bonk: 0, step: 0, flap: 0, obs: [], next: 1400};
      // Noise runs, a sudden loud bit jumps (only from the ground).
      g.dist += b.level * 13;
      g.step += b.level * 0.45;
      var jump = g.y >= GROUND && (f.hit || (b.level - g.lastLv > 0.18 && b.level > 0.45));
      g.lastLv = b.level;
      if (jump) { g.vy = -(21 + b.level * 12); burst('chicken', light ? 6 : 14, HX, GROUND, Math.PI / 2, 1.2, 5, RAINBOW, 8, 0.04, 0.1); }
      if (g.y < GROUND || g.vy < 0) { g.vy += 1.15; g.y += g.vy; g.flap += 0.6; }
      if (g.y >= GROUND) { g.y = GROUND; g.vy = 0; }
      g.bonk *= 0.9; if (g.bonk < 0.01) g.bonk = 0;
      while (g.next < g.dist + W + 400) {
        g.obs.push({x: g.next, fence: wr() < 0.45, egg: wr() < 0.5, done: false, got: false});
        g.next += 700 + wr() * 650;
      }
      // The farm: sky, sun, hills and a barn that move slower than the ground, so it feels far away.
      c2.fillStyle = '#1C1A4A'; c2.fillRect(0, 0, W, H);
      if (!light) for (i = 0; i < 7; i++) { c2.globalAlpha = 0.08; disc(1560, 240, 260 - i * 30, RAINBOW[i]); }
      c2.globalAlpha = 1; disc(1560, 240, 70, FLAME);
      var far = g.dist * 0.15, mid = g.dist * 0.4;
      for (i = 0; i < (light ? 3 : 6); i++) {
        var cx2 = ((i * 420 - far) % (W + 400) + W + 400) % (W + 400) - 200;
        c2.globalAlpha = 0.85; disc(cx2, 150 + (i % 3) * 60, 46, PAPER); disc(cx2 + 50, 140 + (i % 3) * 60, 56, PAPER); disc(cx2 + 105, 155 + (i % 3) * 60, 40, PAPER);
      }
      c2.globalAlpha = 1;
      var hx0 = -((mid % 960) + 960) % 960;
      for (i = 0; i < 4; i++) shape([0, 0, 0, -160, 240, -260, 480, -170, 720, -240, 960, -160, 960, 0], hx0 + i * 960, GROUND, 1, '#2F7D6D');
      var barn = ((1300 - mid * 0.8) % 2600 + 2600) % 2600 - 300;
      c2.fillStyle = '#D8263A'; c2.fillRect(barn, GROUND - 200, 220, 200);
      shape([-130, 0, 0, -110, 130, 0], barn + 110, GROUND - 200, 1, '#A31D2E');
      c2.fillStyle = PAPER; c2.fillRect(barn + 80, GROUND - 100, 60, 100);
      c2.fillStyle = '#5B3A29'; c2.fillRect(0, GROUND, W, H - GROUND);
      c2.fillStyle = '#3DDC97'; c2.fillRect(0, GROUND - 4, W, 26);
      for (i = 0; i < 12; i++) { var tx = ((i * 180 - g.dist) % W + W) % W; c2.fillStyle = '#7C4A2D'; c2.fillRect(tx, GROUND + 60 + (i % 3) * 50, 60, 12); }
      // Hay bales and fences coming at the chicken, eggs floating over some of them.
      for (i = g.obs.length - 1; i >= 0; i--) {
        var o = g.obs[i], ox = o.x - g.dist + HX, oh = o.fence ? 130 : 100, ow = o.fence ? 70 : 120;
        if (ox < -300) { g.obs.splice(i, 1); continue; }
        if (ox > W + 200) continue;
        if (o.fence) {
          c2.fillStyle = PAPER;
          c2.fillRect(ox - 35, GROUND - oh, 16, oh); c2.fillRect(ox + 19, GROUND - oh, 16, oh);
          c2.fillRect(ox - 50, GROUND - oh + 25, 100, 14); c2.fillRect(ox - 50, GROUND - oh + 75, 100, 14);
        } else {
          c2.fillStyle = '#E8B23D'; c2.fillRect(ox - ow / 2, GROUND - oh, ow, oh);
          c2.fillStyle = '#C48F22'; c2.fillRect(ox - ow / 2, GROUND - oh + 30, ow, 8); c2.fillRect(ox - ow / 2, GROUND - oh + 65, ow, 8);
        }
        var ey = GROUND - oh - 200;
        if (o.egg && !o.got) {
          if (!light) { c2.globalAlpha = 0.3; disc(ox, ey, 44, FLAME); c2.globalAlpha = 1; }
          shape([0, -36, 18, -24, 26, 2, 18, 26, 0, 32, -18, 26, -26, 2, -18, -24], ox, ey, 1, PAPER);
          if (Math.abs(ox - HX) < 60 && Math.abs(g.y - 60 - ey) < 80) { o.got = true; g.score += 2; burst('chicken', light ? 8 : 20, ox, ey, 0, Math.PI, 7, RAINBOW, 9, 0.03, 0.05); }
        }
        // Touching it is a bonk: feathers fly and the score starts again. Clearing it is a point.
        if (!o.done && Math.abs(ox - HX) < ow / 2 + 34 && g.y > GROUND - oh + 12) {
          o.done = true; g.bonk = 1; g.score = 0;
          burst('chicken', light ? 10 : 24, HX, g.y - 50, -Math.PI / 2, 1.4, 7, [PAPER, PAPER, '#FFD9A0', '#FF5D73'], 10, 0.02, 0.15);
        } else if (!o.done && ox + ow / 2 < HX - 40) { o.done = true; g.score++; }
        if (g.score > g.best) g.best = g.score;
      }
      drawBits('chicken', false);
      // The chicken: legs running (tucked up in the air), a round white body, a wing that flaps when it flies.
      var y = g.y, run = Math.sin(g.step) * 22, up = y < GROUND;
      c2.strokeStyle = '#FFA21F'; c2.lineWidth = 9; c2.lineCap = 'round';
      c2.beginPath(); c2.moveTo(HX - 12, y - 40); c2.lineTo(HX - 12 + (up ? -18 : run), y - (up ? 18 : 0));
      c2.moveTo(HX + 14, y - 40); c2.lineTo(HX + 14 + (up ? -10 : -run), y - (up ? 14 : 0)); c2.stroke();
      c2.lineCap = 'butt';
      var white = g.bonk > 0 && Math.floor(g.bonk * 10) % 2 ? '#FFD9A0' : PAPER;
      shape([-70, -70, -95, -120, -60, -100, -50, -130, -30, -95], HX, y, 1, '#E8E2D0');
      disc(HX, y - 85, 56, white);
      disc(HX + 44, y - 140, 32, white);
      disc(HX + 34, y - 176, 11, '#FF3B3B'); disc(HX + 48, y - 180, 12, '#FF3B3B'); disc(HX + 62, y - 174, 10, '#FF3B3B');
      shape([0, -10, 30, 0, 0, 10], HX + 72, y - 140, 1, '#FFA21F');
      disc(HX + 70, y - 120, 8, '#FF3B3B');
      disc(HX + 52, y - 148, 6, VOID);
      shape([-40, 0, 20, -10, 30, 15, -20, 30], HX - 10, y - 85, 1, '#E8E2D0', up ? Math.sin(g.flap) * 0.6 - 0.4 : 0, 20, 0);
      if (g.bonk > 0.3) { c2.globalAlpha = g.bonk; c2.fillStyle = FLAME; c2.textAlign = 'center'; c2.font = '800 64px Sora, Inter, Arial, sans-serif'; c2.fillText('Bok!', HX + 60, y - 230); c2.globalAlpha = 1; }
      // The score: an egg and the points, the best this time on the right.
      shape([0, -30, 15, -20, 22, 2, 15, 22, 0, 27, -15, 22, -22, 2, -15, -20], 110, 110, 1, PAPER);
      c2.fillStyle = PAPER; c2.textAlign = 'left'; c2.font = '800 72px Sora, Inter, Arial, sans-serif';
      c2.fillText(String(g.score), 150, 136);
      c2.textAlign = 'right'; c2.font = '700 44px Sora, Inter, Arial, sans-serif';
      c2.fillText(say('Recorde', 'Best', 'Récord') + ' ' + g.best, W - 80, 130);
      caption(say('Grite ou bata palmas para pular. Continue fazendo barulho para correr.', 'Shout or clap to jump. Keep making noise to run.', 'Grita o aplaude para saltar. Sigue haciendo ruido para correr.'));
    }},
    // ADR 0121: Beyond™ Christmas's own scenes, dancing. Only in December (see festive()).
    {id: 'xfireside', icon: '🧦', xmas: true, name: function () { return say('Natal junto à lareira', 'Christmas by the fire', 'Navidad junto a la chimenea'); }, draw: function (f) { xmasScene(f, 'fireside'); }},
    {id: 'xbeach', icon: '🏖️', xmas: true, name: function () { return say('Natal na praia', 'Christmas at the beach', 'Navidad en la playa'); }, draw: function (f) { xmasScene(f, 'beach'); }},
    {id: 'xsnow', icon: '⛄', xmas: true, name: function () { return say('Noite de Natal com neve', 'A snowy Christmas night', 'Noche navideña con nieve'); }, draw: function (f) { xmasScene(f, 'snow'); }},
    {id: 'xkiwi', icon: '🥝', xmas: true, name: function () { return say('Natal do kiwi no mato', 'Kiwi Christmas in the bush', 'Navidad del kiwi en el bosque'); }, draw: function (f) { xmasScene(f, 'kiwi'); }},
    // ADR 0083: a Christmas tree of fairy lights. Each row of bulbs is a pitch (the lows at the bottom), so the tree
    // lights up from its roots to the star; the star glows with the beat. Dim and still in silence, like the others.
    {id: 'tree', icon: '🎄', name: function () { return say('Árvore de Natal', 'Christmas tree', 'Árbol de Navidad'); }, draw: function (f) {
      clear(1);
      var rows = 9, cx = W / 2, top = 230, bottom = 900, b = f.b, r = light ? 11 : 13;
      bars(f, rows);
      // The tree's outline, faint, so it reads as a tree even with the music off.
      c2.globalAlpha = 0.16;
      c2.fillStyle = '#2F7D6D';
      c2.beginPath();
      c2.moveTo(cx, top - 40);
      c2.lineTo(cx + 430, bottom + 20);
      c2.lineTo(cx - 430, bottom + 20);
      c2.closePath();
      c2.fill();
      c2.fillRect(cx - 45, bottom + 20, 90, 80);
      for (var row = 0; row < rows; row++) {
        // Row 0 is the bottom of the tree and the lowest pitch.
        var up = row / (rows - 1), y = bottom - up * (bottom - top), half = 20 + 380 * (1 - up), v = val[row];
        var n = Math.round(half / 55) * 2 + 1;
        for (var i = 0; i < n; i++) {
          var x = n === 1 ? cx : cx - half + i * (half * 2 / (n - 1)), col = DOTS[(i + row) % 4];
          if (!light && v > 0.05) { c2.globalAlpha = v * 0.3; disc(x, y, r * 2, col); }
          c2.globalAlpha = 0.22 + v * 0.78;
          disc(x, y, r, col);
        }
      }
      // The star on top: ember, bigger and brighter with the music, a white flash on the beat.
      if (f.hit) flash = f.t;
      var glow = b.level, sr = 34 + glow * 30, sy = top - 70;
      if (!light && glow > 0.02) { c2.globalAlpha = glow * 0.3; disc(cx, sy, sr * 1.6, EMBER); }
      c2.globalAlpha = 0.45 + glow * 0.55;
      c2.fillStyle = f.t - flash < 120 && flash ? PAPER : EMBER;
      c2.beginPath();
      for (var p = 0; p < 10; p++) {
        var a = -Math.PI / 2 + p * Math.PI / 5, rad = p % 2 ? sr * 0.45 : sr;
        if (p === 0) c2.moveTo(cx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
        else c2.lineTo(cx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
      }
      c2.closePath();
      c2.fill();
      c2.globalAlpha = 1;
    }}
  ];


  /** Calm lights, the one with no sound: the four dots drifting slowly round the middle, about a minute a lap. */
  var CALM = {id: 'calm', name: function () { return say('Luzes calmas', 'Calm lights', 'Luces tranquilas'); }, draw: function (f) {
    clear(1);
    var t = f.t, cx = W / 2, cy = H / 2;
    for (var i = 0; i < 4; i++) {
      var a = t / 9500 + i * Math.PI / 2, wob = Math.sin(t / 7000 + i * 1.3);
      var x = cx + Math.cos(a) * (300 + wob * 60), y = cy + Math.sin(a) * (190 + wob * 40), r = 90 + Math.sin(t / 4200 + i) * 18;
      if (!light) { c2.globalAlpha = 0.14; disc(x, y, r * 2.4, DOTS[i]); }
      c2.globalAlpha = 0.85;
      disc(x, y, r, DOTS[i]);
    }
    c2.globalAlpha = 1;
  }};

  // MARK: - The screen

  var raf = null, show$ = null, look = 0, layer = null, label = null, help = null, hint = null, canvas = null, times = [], prev = 0, hideAt = 0;
  var kind = '', hushed = false, deafSince = 0, toldDeaf = false, note = null, noteAt = 0, runAt = 0;
  var frameData = {lv: null, len: 0, nyq: 22050, wave: null, b: null, t: 0, hit: false, quiet: false};

  /** What would wake the looks, for each sound. */
  function wakeText() {
    if (kind === 'tv') return say('Comece a música num app como o Spotify e depois volte aqui.', 'Start music in an app like Spotify, then come back here.', 'Pon música en una app como Spotify y luego vuelve aquí.');
    if (kind === 'room') return say('Toque uma música na sala e as luzes acompanham.', 'Play some music in the room and the lights will follow.', 'Pon música en la sala y las luces la seguirán.');
    return say('Esperando a música…', 'Waiting for music…', 'Esperando la música…');
  }

  /**
   * Beyond Music playing but nothing to hear: the browser was refused the song's sound (a server without the right
   * header). Said once, and reported, since the show would sit still.
   */
  function checkDeaf(now) {
    if (kind !== 'music' || toldDeaf || !audio) return;
    var playing = !audio.paused && audio.currentTime > 3, silent = true;
    for (var i = 0; i < 32 && silent; i++) if (freq[i]) silent = false;
    if (!(playing && silent)) { deafSince = 0; return; }
    if (!deafSince) { deafSince = now; return; }
    if (now - deafSince < 4000) return;
    toldDeaf = true;
    UI.toast(say('A música está tocando, mas as luzes não conseguem ouvi-la nesta TV.', "Your music is playing, but the lights can't hear it on this TV.", 'Tu música suena, pero las luces no la oyen en esta tele.'));
    if (window.Checkin && Checkin.error) Checkin.error('lights', 'Beyond Music plays but the analyser hears nothing (CORS?)');
  }

  /** A long line in the middle for a while, for what needs saying in more than a toast. */
  function tell(text, ms) {
    note.textContent = text;
    UI.setClass(note, 'shown', true);
    noteAt = Date.now() + (ms || 12000);
  }

  /**
   * Listen to the room heard exact silence for three seconds: the microphone is asleep (on most TVs it's in the remote,
   * which only listens while its button is held). Say so plainly and keep the beat instead, so the show still moves.
   */
  function checkAsleep(now) {
    if (!asleep || kind !== 'room') return;
    if (now - runAt > 4500) { asleep = null; return; }
    if (!asleep(micPeak(), now)) return;
    asleep = null;
    // A USB microphone giving exact silence: some TVs only hand its sound over when it's opened another way, so try
    // the next way (RoomSound.next) for a second and a half each before giving up on it.
    var b = window.BeyondTable;
    if (roomNative && usbMic && b && b.roomNext) {
      var got = '';
      try { got = b.roomNext() || ''; } catch (e) { got = ''; }
      if (got) {
        micKind = got;
        try { nyq = b.roomNyquist() || nyq; } catch (e) {}
        asleep = sleepy(1500);
        runAt = now;
        return;
      }
      roomNative = false;
    }
    var usb = usbMic || micKind === 'usb';
    keepBeat();
    kind = 'beat';
    help.textContent = helpText();
    UI.setClass(hint, 'shown', false);
    hushed = false;
    tell(usb
      ? say('O microfone não está ouvindo nada. Ele está bem conectado? Por enquanto, aperte OK no ritmo da música.',
        "The microphone isn't hearing anything. Is it plugged in properly? For now, tap OK in time with the music.",
        'El micrófono no oye nada. ¿Está bien conectado? Por ahora, pulsa OK al ritmo de la música.')
      : say('O microfone desta TV fica no controle e só ouve enquanto você segura o botão, então não ouve a sala. Uma webcam ou microfone USB ligado na TV ouve. Por enquanto, aperte OK no ritmo da música.',
        "This TV's microphone is in the remote, and it only listens while you hold its button, so it can't hear the room. A USB webcam or microphone plugged into the TV can. For now, tap OK in time with the music.",
        'El micrófono de esta tele está en el mando y solo escucha mientras mantienes pulsado su botón, así que no oye la sala. Una webcam o un micrófono USB conectado a la tele sí. Por ahora, pulsa OK al ritmo de la música.'), 16000);
  }

  function helpText() {
    if (source === 'carols') return say('OK próxima canção de Natal  ·  ◀ ▶ outro visual  ·  ▲ ♥ favorito  ·  ▼ todos  ·  Voltar para sair', 'OK next carol  ·  ◀ ▶ another look  ·  ▲ ♥ favourite  ·  ▼ all the looks  ·  Back to leave', 'OK siguiente villancico  ·  ◀ ▶ otro efecto  ·  ▲ ♥ favorito  ·  ▼ todos  ·  Atrás para salir');
    if (kind === 'music' || kind === 'carols') return say('◀ ▶ outro visual  ·  ▲ ♥ favorito  ·  ▼ todos  ·  OK próxima música  ·  Voltar para sair', '◀ ▶ another look  ·  ▲ ♥ favourite  ·  ▼ all the looks  ·  OK next song  ·  Back to leave', '◀ ▶ otro efecto  ·  ▲ ♥ favorito  ·  ▼ todos  ·  OK siguiente canción  ·  Atrás para salir');
    if (kind === 'lights') return say('Voltar para sair', 'Back to leave', 'Atrás para salir');
    if (kind === 'beat') return say('◀ ▶ outro visual  ·  ▲ ♥ favorito  ·  ▼ todos  ·  OK no ritmo  ·  Voltar para sair', '◀ ▶ another look  ·  ▲ ♥ favourite  ·  ▼ all the looks  ·  OK in time with the music  ·  Back to leave', '◀ ▶ otro efecto  ·  ▲ ♥ favorito  ·  ▼ todos  ·  OK al ritmo  ·  Atrás para salir');
    return say('◀ ▶ outro visual  ·  ▲ ♥ favorito  ·  ▼ todos  ·  Voltar para sair', '◀ ▶ another look  ·  ▲ ♥ favourite  ·  ▼ all the looks  ·  Back to leave', '◀ ▶ otro efecto  ·  ▲ ♥ favorito  ·  ▼ todos  ·  Atrás para salir');
  }

  function bpmText() { return bpm + ' ' + say('batidas por minuto', 'beats a minute', 'golpes por minuto'); }

  function frame() {
    raf = null;
    if (!c2) return;
    // The wall clock, not requestAnimationFrame's own: the label and help fade by it too.
    var now = Date.now();
    if (prev) { times.push(now - prev); if (times.length > 90) times.shift(); }
    prev = now;
    if (!light && tooSlow(times)) setLight(true);
    var f = frameData;
    hear(now);
    f.lv = clean(freq, bins); f.len = bins; f.nyq = nyq; f.wave = wave; f.t = now;
    f.b = bands(f.lv, bins, nyq);
    f.hit = beat(f.b.bass, now);
    f.quiet = hush(f.b.level, now);
    if (kind === 'lights') CALM.draw(f); else LOOKS[look].draw(f);
    if (cam) { watch(now); drawRipples(f); }
    if (kind !== 'lights' && kind !== 'beat' && f.quiet !== hushed) { hushed = f.quiet; UI.setClass(hint, 'shown', hushed); }
    checkDeaf(now);
    checkAsleep(now);
    if (noteAt && now > noteAt) { noteAt = 0; UI.setClass(note, 'shown', false); }
    if (hideAt && now > hideAt) { hideAt = 0; UI.setClass(help, 'shown', false); UI.setClass(label, 'shown', false); }
    raf = (window.requestAnimationFrame || window.webkitRequestAnimationFrame || function (fn) { return setTimeout(fn, 33); })(frame);
  }

  function setLight(on) {
    light = on;
    var s = on ? 0.5 : 1;
    canvas.width = W * s; canvas.height = H * s;
    c2.setTransform(s, 0, 0, s, 0, 0);
    resetLooks();
    times = [];
  }

  /** The song or the look's name, for a few seconds. */
  function show(text) {
    label.textContent = text;
    UI.setClass(label, 'shown', true);
    hideAt = Date.now() + 5000;
  }

  // MARK: - Favourites and the row of looks (ADR 0070)

  var FAVE_KEY = 'bt-lights-faves', faves = [], shelf = null;

  /** Who's watching, for their own favourites; the whole family when nobody is picked. */
  function whoId() {
    try { var p = window.Profiles && Profiles.current && Profiles.current(); return p && p.id ? String(p.id) : 'together'; } catch (e) { return 'together'; }
  }

  /** The looks in the order ◀ ▶ and the row go through: favourites first, each group in the usual order. */
  function order(favs) {
    var first = [], rest = [];
    var xmas = festive();
    for (var i = 0; i < LOOKS.length; i++) if (xmas || !LOOKS[i].xmas) (favs.indexOf(LOOKS[i].id) >= 0 ? first : rest).push(i);
    return first.concat(rest);
  }

  /** A favourite on or off: a new list, never more than the looks there are, and only real looks. */
  function toggled(favs, id) {
    var out = [];
    for (var i = 0; i < favs.length; i++) if (favs[i] !== id && known(favs[i])) out.push(favs[i]);
    if (favs.indexOf(id) < 0 && known(id)) out.push(id);
    return out;
  }

  function known(id) { for (var i = 0; i < LOOKS.length; i++) if (LOOKS[i].id === id) return true; return false; }

  /** Everybody's favourites, kept on this TV: {person: [look ids]}. */
  function allFaves() {
    try { var v = JSON.parse(window.localStorage.getItem(FAVE_KEY)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; }
  }

  function loadFaves(who) {
    var list = allFaves()[who], out = [];
    if (list && list.length) for (var i = 0; i < list.length; i++) if (known(list[i]) && out.indexOf(list[i]) < 0) out.push(list[i]);
    return out;
  }

  function saveFaves(who, list) {
    var all = allFaves();
    all[who] = list;
    try { window.localStorage.setItem(FAVE_KEY, JSON.stringify(all)); } catch (e) {}
  }

  function isFave(i) { return faves.indexOf(LOOKS[i].id) >= 0; }
  function lookName(i) { return (isFave(i) ? '♥  ' : '') + LOOKS[i].name(); }

  /** ◀ ▶: the next look in the favourites-first order. */
  function turn(dir) {
    var ord = order(faves), at2 = ord.indexOf(look), n = ord.length;
    look = ord[((at2 < 0 ? 0 : at2) + dir + n) % n];
    resetLooks();
    clear(1);
    show(lookName(look));
    if (shelf) drawShelf();
  }

  /** ▲: this look in or out of the favourites of whoever is watching. */
  function favourite() {
    var id = LOOKS[look].id;
    faves = toggled(faves, id);
    saveFaves(whoId(), faves);
    show(isFave(look)
      ? '♥  ' + LOOKS[look].name() + '  ·  ' + say('nos seus favoritos', 'in your favourites', 'en tus favoritos')
      : LOOKS[look].name() + '  ·  ' + say('fora dos favoritos', 'out of your favourites', 'fuera de tus favoritos'));
    if (shelf) drawShelf();
  }

  /** ▼: every look in a row along the bottom, favourites first; ◀ ▶ try them, ▲ hearts one, OK or ▼ closes it. */
  function openShelf() {
    shelf = UI.el('div', 'li-shelf', layer);
    drawShelf();
    UI.setClass(help, 'shown', false);
    UI.setClass(label, 'shown', false);
    hideAt = 0;
  }

  function drawShelf() {
    while (shelf.firstChild) shelf.removeChild(shelf.firstChild);
    UI.el('div', 'li-shelf-title', shelf, say('Todos os visuais  ·  ▲ ♥ favorito  ·  OK pronto',
      'All the looks  ·  ▲ ♥ favourite  ·  OK done', 'Todos los efectos  ·  ▲ ♥ favorito  ·  OK listo'));
    var row = UI.el('div', 'li-shelf-row', shelf), ord = order(faves);
    for (var i = 0; i < ord.length; i++) {
      var j = ord[i], tile = UI.el('div', 'li-tile' + (j === look ? ' focus' : '') + (isFave(j) ? ' fave' : ''), row);
      UI.el('div', 'li-tile-icon', tile, LOOKS[j].icon || '✨');
      UI.el('div', 'li-tile-name', tile, LOOKS[j].name());
      if (isFave(j)) UI.el('div', 'li-tile-heart', tile, '♥');
    }
  }

  function closeShelf() {
    if (shelf && shelf.parentNode) shelf.parentNode.removeChild(shelf);
    shelf = null;
    show(lookName(look));
  }

  function shelfKey(k) {
    if (k === TV.keys.left || k === TV.keys.right) { turn(k === TV.keys.right ? 1 : -1); return true; }
    if (k === TV.keys.up) { favourite(); return true; }
    if (k === TV.keys.ok || k === TV.keys.down) { closeShelf(); return true; }
    return false;
  }

  function run(which) {
    kind = which;
    show$ = UI.open({
      cls: 'bt-lights',
      build: function (l) {
        layer = l;
        canvas = document.createElement('canvas');
        canvas.className = 'li-canvas';
        l.appendChild(canvas);
        c2 = canvas.getContext('2d');
        label = UI.el('div', 'li-label', l, '');
        hint = UI.el('div', 'li-hint', l, wakeText());
        note = UI.el('div', 'li-note', l, '');
        help = UI.el('div', 'li-help shown', l, helpText());
      },
      key: function (k) {
        if (shelf) return shelfKey(k);
        if (kind !== 'lights' && k === TV.keys.up) { favourite(); return true; }
        if (kind !== 'lights' && k === TV.keys.down) { openShelf(); return true; }
        if (kind === 'beat' && k === TV.keys.ok) {
          var now = Date.now(), t = tap(now);
          // The beat lands on each tap, so it locks to the music after one press; the speed from the second.
          beatStart = now;
          if (t) bpm = t;
          show(bpmText());
          return true;
        }
        if ((k === TV.keys.left || k === TV.keys.right) && kind !== 'lights') {
          turn(k === TV.keys.right ? 1 : -1);
          return true;
        }
        if (k === TV.keys.ok) {
          if (source === 'music') next();
          else if (source === 'carols') Carols.next();
          else show(kind === 'lights' ? CALM.name() : lookName(look));
          UI.setClass(help, 'shown', true);
          hideAt = Date.now() + 5000;
          return true;
        }
        return k === TV.keys.up || k === TV.keys.down || k === TV.keys.left || k === TV.keys.right;
      },
      back: function () {
        if (!shelf) return false;
        closeShelf();
        return true;
      },
      closed: stop
    });
    faves = loadFaves(whoId());
    if (faves.length) look = order(faves)[0];
    // Opened from a Christmas scene: start on that scene, wherever it is in the favourites.
    for (var w = 0; startLook && w < LOOKS.length; w++) if (LOOKS[w].id === startLook) look = w;
    startLook = '';
    var b = window.BeyondTable;
    setLight(!!(b && b.lowPower && b.lowPower()));
    beat = beats();
    hush = quiet();
    clean = gate(bins);
    hushed = false; deafSince = 0; toldDeaf = false; spin = 0; rangeKey = ''; noteAt = 0;
    asleep = which === 'room' ? sleepy() : null;
    runAt = Date.now();
    prev = 0;
    hideAt = Date.now() + 6000;
    clear(1);
    if (which === 'music' || which === 'carols') {
      onSong = function (s) { show((s.title || '') + (s.artist ? '  ·  ' + s.artist : '')); };
      if (songs.length) onSong(songs[at % songs.length]);
    } else if (which === 'beat') {
      tell(say('Aperte OK no ritmo da música e as luzes acompanham.',
        'Tap OK in time with the music and the lights will keep the beat.',
        'Pulsa OK al ritmo de la música y las luces lo seguirán.'), 8000);
      show(bpmText());
    } else show(which === 'lights' ? CALM.name() : lookName(look));
    if (waveOn) {
      startCamera(function (ok) {
        if (!layer) return;
        if (ok) show(say('Acene para a câmera 👋', 'Wave at the camera 👋', 'Saluda a la cámara 👋'));
        else UI.toast(say('A câmera não ligou. Uma webcam USB ligada na TV funciona na maioria das TVs Google.',
          "The camera didn't start. A USB webcam plugged into the TV works on most Google TVs.",
          'La cámara no se encendió. Una webcam USB conectada a la tele funciona en la mayoría de las Google TV.'));
      });
    }
    frame();
  }

  function stop() {
    if (raf) { (window.cancelAnimationFrame || window.webkitCancelAnimationFrame || clearTimeout)(raf); raf = null; }
    silence();
    stopCamera();
    asleep = null; noteAt = 0;
    c2 = null; canvas = null; layer = null; shelf = null; show$ = null; resetLooks(); kind = '';
    bins = FFT / 2; freq = new Uint8Array(bins); wave = new Uint8Array(FFT); nyq = 22050;
  }

  /**
   * The TV went somewhere else (Home, another app, the screen went off): the show ends, so nothing listens, watches
   * or draws behind it. Google TV calls this from TableActivity.onPause; LG and Samsung when the page is hidden.
   * Coming back finds the light show's own buttons, one OK from starting again.
   */
  function away() { if (show$) show$.close(); }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', function () { if (document.hidden) away(); });

  function start(which, pick) {
    if (which === 'lights') { pick.close(); run('lights'); return; }
    if (which === 'beat') { pick.close(); keepBeat(); run('beat'); return; }
    UI.toast(say('Um momento…', 'Just a moment…', 'Un momento…'));
    (which === 'music' ? playMusic : which === 'carols' ? playCarols : which === 'tv' ? hearTv : listen)(function (ok) {
      if (ok) { pick.close(); run(which); return; }
      silence();
      UI.toast(which === 'music'
        ? say('A sua música não está respondendo agora. O computador onde ela fica está ligado?', "Your music isn't answering right now. Is the computer it's on switched on?", 'Tu música no responde ahora. ¿Está encendido el ordenador donde está?')
        : which === 'tv'
          ? say('Esta TV não compartilha o som com apps. Experimente Ouvir a sala.', "This TV doesn't share its sound with apps. Try Listen to the room instead.", 'Esta tele no comparte su sonido con las apps. Prueba Escuchar la sala.')
          : say('Esta TV não deixou ouvir a sala. Um microfone USB ou uma webcam funcionam na maioria das TVs.', "This TV didn't let us listen to the room. A USB microphone or webcam works on most TVs.", 'Esta tele no nos dejó escuchar la sala. Un micrófono USB o una webcam funcionan en la mayoría.'));
    });
  }

  function waveLabel() {
    return '👋  ' + (waveOn ? say('Acenar faz ondas: ligado', 'Wave to make ripples: on', 'Saludar hace ondas: sí') : say('Acenar faz ondas: desligado', 'Wave to make ripples: off', 'Saludar hace ondas: no'));
  }

  /**
   * Which microphone the room would be heard through: "usb" for one plugged in, "tv" for one built in (on Google TV
   * usually the remote's), "" for none. LG and Samsung can't say before asking, so "usb" when the browser can listen.
   */
  function micHere() {
    var b = window.BeyondTable;
    if (b && b.micKind) { try { return b.micKind() || (canListen() ? 'tv' : ''); } catch (e) { return ''; } }
    return canListen() ? 'usb' : '';
  }

  var startLook = '';

  /**
   * The Light show button in Games: where the sound comes from. opts.look starts on that look (the Christmas scenes
   * screen passes its scene, ADR 0121), and in December Christmas carols on the piano come first.
   */
  function open(opts) {
    startLook = opts && opts.look || '';
    var carols = hasCarols() && (festive() || !!startLook);
    UI.open({
      cls: 'bt-outside bt-party-pick bt-games bt-lights-pick',
      build: function (l, a) {
        var box = UI.el('div', 'bt-box', l);
        UI.el('div', 'sun', box, '✨');
        UI.heading(box, say('Show de luzes', 'Light show', 'Show de luces'), say('A música da casa, desenhada em luz.', "The room's music, drawn in light.", 'La música de casa, dibujada con luz.'));
        var row = UI.el('div', 'bt-buttons cakes', box), first = true;
        function add(icon, text, which) {
          a.add(UI.button(row, icon + '  ' + text, null, first ? 'primary' : ''), function () { start(which, a); }, {first: first});
          first = false;
        }
        if (carols) add('🎹', say('Canções de Natal', 'Piano carols', 'Villancicos'), 'carols');
        if (hasMusic()) add('🎵', say('A nossa música', 'Our music', 'Nuestra música'), 'music');
        if (canHearTv()) add('📺', say('O som da TV', "The TV's sound", 'El sonido de la tele'), 'tv');
        if (canListen()) add('🎙', say('Ouvir a sala', 'Listen to the room', 'Escuchar la sala'), 'room');
        add('🥁', say('Manter o ritmo', 'Keep the beat', 'Llevar el ritmo'), 'beat');
        add('🌙', say('Luzes calmas', 'Calm lights', 'Luces tranquilas'), 'lights');
        // Shape of light (lightshape.js, ADR 0082): for a projector, trace the couch and light up just that.
        if (window.LightShape) a.add(UI.button(row, '🛋  ' + say('Forma de luz', 'Shape of light', 'Forma de luz')), function () { LightShape.open(); });
        if (canWatch()) {
          var waveBtn = UI.button(row, waveLabel());
          a.add(waveBtn, function () { waveOn = !waveOn; waveBtn.lastChild.textContent = waveLabel(); });
        }
        if (window.Guides) a.add(UI.button(row, '📖  ' + say('Como jogar', 'How to play', 'Cómo jugar')), function () { Guides.show('lights'); });
        var mk = micHere();
        if (mk !== 'usb') UI.el('div', 'bt-sub', box, mk === ''
          ? say('Esta TV não tem microfone para ouvir a sala. Ligue uma webcam ou microfone USB na TV, ou escolha Manter o ritmo.',
            "This TV has no microphone to hear the room. Plug a USB webcam or microphone into the TV, or pick Keep the beat.",
            'Esta tele no tiene micrófono para oír la sala. Conecta una webcam o un micrófono USB a la tele, o elige Llevar el ritmo.')
          : say('O microfone do controle não ouve a sala. Uma webcam ou microfone USB ligado na TV ouve.',
            "A remote's microphone can't hear the room. A USB webcam or microphone plugged into the TV can.",
            'El micrófono del mando no oye la sala. Una webcam o un micrófono USB conectado a la tele sí.'));
        UI.el('div', 'bt-sub', box, say(
          'O microfone, o som da TV e a câmera só são medidos, aqui na TV. Nada é gravado, mostrado nem enviado.',
          "The microphone, the TV's sound and the camera are only measured, here on the TV. Nothing is recorded, shown or sent.",
          'El micrófono, el sonido de la tele y la cámara solo se miden, aquí en la tele. Nada se graba, se muestra ni se envía.'));
      }
    });
  }

  return {open: open, away: away, festive: festive, running: function () { return !!show$; }, answer: answer, cameraAnswer: cameraAnswer, core: {gate: gate, bands: bands, logBands: logBands, barLevels: barLevels, follow: follow,
    beats: beats, quiet: quiet, shuffle: shuffle, tooSlow: tooSlow, unpack: unpack, LOOKS: LOOKS, CALM: CALM,
    sleepy: sleepy, tapper: tapper, order: order, toggled: toggled, pitch: pitch, noteOf: noteOf, loadFaves: loadFaves, saveFaves: saveFaves, beatFrame: beatFrame, motion: motion, drawRipples: function (f, list) { ripples = list; drawRipples(f); return ripples; },
    // For the tests: a stand-in canvas to draw on, and light mode without one.
    useContext: function (c, lightMode) { c2 = c; light = !!lightMode; resetLooks(); rangeKey = ''; spin = 0; },
    spin: function () { return spin; }}};
})();
