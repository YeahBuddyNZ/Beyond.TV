/*
 * Christmas carols on the piano (ADR 0121): old carols, long out of copyright, played by the TV itself on a made-up
 * piano (Web Audio: a few sine and triangle tones that strike and fade, the way a piano note does), melody in the right
 * hand and an oom-pah-pah in the left. The Light show plays them through its own analyser, so the Christmas scenes and
 * every other look dance to them with no microphone at all. Nothing is downloaded: the tunes are the notes below.
 * Plain ES5.
 */
var Carols = (function () {
  'use strict';

  // Each tune: its name in five languages (pt, en, es, de, ru), beats a minute, beats a bar, the melody as
  // "note:beats" (a rest is "r"), and one chord a bar for the left hand. Every one of them is from 1857 or earlier.
  var SONGS = [
    {id: 'jingle', name: ['Jingle Bells', 'Jingle Bells', 'Cascabel', 'Jingle Bells', 'Бубенцы'], bpm: 132, bar: 4,
      notes: 'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4 F4:1 F4:1 F4:1.5 F4:0.5 F4:1 E4:1 E4:1 E4:0.5 E4:0.5 ' +
        'E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4 F4:1 F4:1 F4:1.5 F4:0.5 ' +
        'F4:1 E4:1 E4:1 E4:0.5 E4:0.5 G4:1 G4:1 F4:1 D4:1 C4:4',
      chords: 'C C C C F C D G C C C C F C G C'},
    {id: 'silent', name: ['Noite feliz', 'Silent Night', 'Noche de paz', 'Stille Nacht', 'Тихая ночь'], bpm: 84, bar: 3,
      notes: 'G4:1.5 A4:0.5 G4:1 E4:3 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:0.5 A4:1 ' +
        'G4:1.5 A4:0.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:0.5 B4:1 C5:3 E5:3 ' +
        'C5:1 G4:1 E4:1 G4:1.5 F4:0.5 D4:1 C4:6',
      chords: 'C C C C G G C C F F C C F F C C G G C C C G C C'},
    {id: 'wish', name: ['Desejamos um feliz Natal', 'We Wish You a Merry Christmas', 'Te deseamos feliz Navidad', 'We Wish You a Merry Christmas', 'Мы желаем счастливого Рождества'], bpm: 150, bar: 3,
      lead: 1,
      notes: 'D4:1 G4:1 G4:0.5 A4:0.5 G4:0.5 F#4:0.5 E4:1 E4:1 E4:1 A4:1 A4:0.5 B4:0.5 A4:0.5 G4:0.5 F#4:1 D4:1 D4:1 ' +
        'B4:1 B4:0.5 C5:0.5 B4:0.5 A4:0.5 G4:1 E4:1 D4:0.5 D4:0.5 E4:1 A4:1 F#4:1 G4:2 r:1',
      chords: 'G C A D E C D G'},
    {id: 'deck', name: ['Enfeitai os salões', 'Deck the Halls', 'Adornad los salones', 'Deck the Halls', 'Украсим залы'], bpm: 132, bar: 4,
      notes: 'C5:1.5 A#4:0.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:0.5 A4:0.5 A#4:0.5 G4:0.5 A4:1.5 G4:0.5 F4:1 E4:1 F4:2 ' +
        'C5:1.5 A#4:0.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:0.5 A4:0.5 A#4:0.5 G4:0.5 A4:1.5 G4:0.5 F4:1 E4:1 F4:2 ' +
        'G4:1.5 A4:0.5 A#4:1 G4:1 A4:1.5 A#4:0.5 C5:1 G4:1 A4:0.5 B4:0.5 C5:1 D5:0.5 E5:0.5 F5:1 E5:1 D5:1 C5:2 ' +
        'C5:1.5 A#4:0.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 D5:0.5 D5:0.5 D5:0.5 D5:0.5 C5:1.5 A#4:0.5 A4:1 G4:1 F4:2',
      chords: 'F F C F F F C F C F F C F F A# F'},
    {id: 'joy', name: ['Alegria para o mundo', 'Joy to the World', 'Al mundo paz', 'Freue dich, Welt', 'Радуйся, мир'], bpm: 116, bar: 4,
      notes: 'D5:2 C#5:1.5 B4:0.5 A4:3 G4:1 F#4:2 E4:2 D4:3 A4:1 B4:3 B4:1 C#5:3 C#5:1 D5:3 D5:1 D5:1 C#5:1 B4:1 A4:1 ' +
        'A4:1.5 G4:0.5 F#4:1 D5:1 D5:1 C#5:1 B4:1 A4:1 A4:1.5 G4:0.5 F#4:1 F#4:1 F#4:1 F#4:1 F#4:1 F#4:0.5 G4:0.5 ' +
        'A4:3 G4:0.5 F#4:0.5 E4:1 E4:1 E4:1 E4:0.5 F#4:0.5 G4:3 F#4:0.5 E4:0.5 D4:1 D5:2 B4:1 A4:1.5 G4:0.5 F#4:1 G4:1 ' +
        'F#4:2 E4:2 D4:4',
      chords: 'D D A D G A D D D D D D A A A G D A D'}
  ];

  var NAMES = {C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11};
  // A chord's three notes, from its root: major only, which is all these carols need in the left hand.
  var MAJOR = [0, 4, 7];

  /** A note's name ("F#4") as a MIDI number (66); -1 for a rest. */
  function midi(n) {
    if (n === 'r') return -1;
    var m = /^([A-G]#?)(\d)$/.exec(n);
    return m ? 12 * (+m[2] + 1) + NAMES[m[1]] : -1;
  }

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /** A tune as [{m, at, len}] in beats, and how long it is in beats. */
  function parse(song) {
    var out = [], at = 0, parts = song.notes.split(' ');
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].split(':'), len = +p[1];
      out.push({m: midi(p[0]), at: at, len: len});
      at += len;
    }
    return {notes: out, beats: at};
  }

  /** The left hand: a low root on each bar's first beat and the chord on the others, starting after any pick-up. */
  function left(song) {
    var out = [], chords = song.chords.split(' '), start = song.lead || 0;
    for (var b = 0; b < chords.length; b++) {
      var root = NAMES[chords[b]], at = start + b * song.bar;
      out.push({m: 36 + root + (root > 7 ? -12 : 0), at: at, len: 1, soft: 0.5});
      for (var k = 1; k < song.bar; k++) {
        for (var j = 0; j < 3; j++) out.push({m: 48 + root + MAJOR[j] + (root > 7 ? -12 : 0), at: at + k, len: 0.8, soft: 0.22});
      }
    }
    return out;
  }

  /** The name in this TV's language. */
  function nameOf(song, lang) {
    var i = {pt: 0, en: 1, es: 2, de: 3, ru: 4}[lang];
    return song.name[i === undefined ? 1 : i];
  }

  // MARK: - The piano

  var ctx = null, out = null, dest = null, timer = null, at = 0, startAt = 0, queue = [], qi = 0, endAt = 0, onSong = null, order = [], playing = false;

  /**
   * One piano note: a sine on the note, a quieter one an octave up and a soft triangle for the hammer, all struck at
   * once and fading away (low notes ring longer), let go at the note's end.
   */
  function strike(m, when, secs, vol) {
    var f = hz(m), ring = 1.6 * Math.pow(261.6 / f, 0.45), g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.006);
    g.gain.setTargetAtTime(vol * 0.35, when + 0.006, 0.12);
    g.gain.setTargetAtTime(0.0001, when + 0.15, ring);
    g.gain.setTargetAtTime(0.0001, when + secs, 0.09);
    g.connect(out);
    var parts = [[1, 'sine', 1], [2, 'sine', 0.32], [3, 'sine', 0.1], [1, 'triangle', 0.22]], end = when + secs + 0.6;
    for (var i = 0; i < parts.length; i++) {
      var o = ctx.createOscillator(), og = ctx.createGain();
      o.type = parts[i][1];
      o.frequency.value = f * parts[i][0] * (i === 3 ? 1.002 : 1);
      og.gain.value = parts[i][2];
      o.connect(og);
      og.connect(g);
      o.start(when);
      o.stop(end);
    }
  }

  function begin(song) {
    var spb = 60 / song.bpm, p = parse(song), all = p.notes.slice(), lh = left(song), i;
    for (i = 0; i < all.length; i++) all[i].soft = 0.55;
    all = all.concat(lh);
    all.sort(function (a, b) { return a.at - b.at; });
    queue = [];
    for (i = 0; i < all.length; i++) if (all[i].m >= 0) queue.push({m: all[i].m, at: all[i].at * spb, len: Math.max(0.15, all[i].len * spb * 0.95), v: all[i].soft});
    qi = 0;
    startAt = ctx.currentTime + 0.25;
    endAt = startAt + p.beats * spb + 1.2;
    if (onSong) onSong(song);
  }

  function tick() {
    if (!playing) return;
    var now = ctx.currentTime;
    while (qi < queue.length && startAt + queue[qi].at < now + 0.35) {
      var n = queue[qi++];
      strike(n.m, Math.max(now, startAt + n.at), n.len, n.v);
    }
    if (qi >= queue.length && now > endAt) next();
    timer = setTimeout(tick, 60);
  }

  /** Starts the carols on a shuffled list, into dest (an AudioNode the caller sends on to the speakers). */
  function start(audioCtx, into, songChanged) {
    stop();
    ctx = audioCtx;
    dest = into;
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(dest);
    onSong = songChanged || null;
    order = [];
    for (var i = 0; i < SONGS.length; i++) order.push(i);
    for (i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    at = 0;
    playing = true;
    begin(SONGS[order[0]]);
    tick();
  }

  /** The next carol, straight away (OK in the Light show). */
  function next() {
    if (!playing) return;
    at = (at + 1) % order.length;
    // Let what is ringing fade rather than cut it off: the old notes go on their own way out, new ones a new one.
    fade(out);
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(dest);
    begin(SONGS[order[at]]);
  }

  function fade(o) {
    if (!o) return;
    try { o.gain.setTargetAtTime(0, ctx.currentTime, 0.05); } catch (e) {}
    setTimeout(function () { try { o.disconnect(); } catch (e) {} }, 400);
  }

  function stop() {
    playing = false;
    if (timer) { clearTimeout(timer); timer = null; }
    fade(out);
    out = null; queue = []; qi = 0; onSong = null;
  }

  return {start: start, next: next, stop: stop, playing: function () { return playing; },
    name: nameOf, songs: SONGS, parse: parse, left: left, midi: midi};
})();
