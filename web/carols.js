/*
 * Christmas carols on the piano (ADR 0121): old carols, long out of copyright, played by the TV itself on a made-up
 * piano (each note worked out on the TV from its strings, overtones and hammer, then played through Web Audio), melody in the right
 * hand and an oom-pah-pah in the left. The Light show plays them through its own analyser, so the Christmas scenes and
 * every other look dance to them with no microphone at all. Nothing is downloaded: the tunes are the notes below.
 * Plain ES5.
 */
var Carols = (function () {
  'use strict';

  // Each tune: its name in five languages (pt, en, es, de, ru), beats a minute, beats a bar, the melody as
  // "note:beats" (a rest is "r"), and one chord a bar for the left hand ("m" for a minor one). Every tune is long out of copyright: the newest, Carol of
  // the Bells, is Leontovych's Shchedryk of 1916 (he died in 1921). Jingle Bell Rock (1957) is not, so it isn't here.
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
      chords: 'D D A D G A D D D D D D A A A G D A D'},
    {id: 'bells', name: ['Canção dos sinos', 'Carol of the Bells', 'Villancico de las campanas', 'Glockenlied', 'Щедрик'], bpm: 160, bar: 3,
      notes: 'A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 D5:1 C5:0.5 D5:0.5 A#4:1 D5:1 C5:0.5 D5:0.5 A#4:1 D5:1 C5:0.5 D5:0.5 A#4:1 D5:1 C5:0.5 D5:0.5 A#4:1 G5:0.5 G5:0.5 G5:0.5 F5:0.5 D#5:0.5 D5:0.5 C5:0.5 C5:0.5 C5:0.5 A#4:0.5 A4:0.5 G4:0.5 A4:1 A#4:0.5 C5:0.5 A4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 G5:0.5 G5:0.5 G5:0.5 F5:0.5 D#5:0.5 D5:0.5 C5:0.5 C5:0.5 C5:0.5 A#4:0.5 A4:0.5 G4:0.5 A4:1 A#4:0.5 C5:0.5 A4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1 A#4:1 A4:0.5 A#4:0.5 G4:1',
      chords: 'Gm Gm Gm Gm Gm Gm Gm Gm Gm Gm Gm Gm Gm Cm D Gm Gm Cm D Gm Gm Gm Gm Gm'},
    {id: 'wenceslas', name: ['Bom rei Venceslau', 'Good King Wenceslas', 'El buen rey Wenceslao', 'Guter König Wenzel', 'Добрый король Вацлав'], bpm: 112, bar: 4,
      notes: 'G4:1 G4:1 G4:1 A4:1 G4:1 G4:1 D4:2 E4:1 D4:1 E4:1 F#4:1 G4:2 G4:2 G4:1 G4:1 G4:1 A4:1 G4:1 G4:1 D4:2 E4:1 D4:1 E4:1 F#4:1 G4:2 G4:2 D5:1 C5:1 B4:1 A4:1 B4:1 A4:1 G4:2 E4:1 D4:1 E4:1 F#4:1 G4:2 G4:2 D4:1 D4:1 E4:1 F#4:1 G4:1 G4:1 A4:2 D5:1 C5:1 B4:1 A4:1 G4:2 C5:2 G4:4',
      chords: 'G G D G G G D G G G D G D G G C G'},
    {id: 'manger', name: ['Lá na manjedoura', 'Away in a Manger', 'Allá en el pesebre', 'Ein Kind in der Krippe', 'В яслях'], bpm: 96, bar: 3,
      lead: 1,
      notes: 'C4:1 F4:1 F4:1 G4:0.5 A4:0.5 F4:1 F4:1 A4:0.5 A#4:0.5 C5:1 C5:1 D5:1 A#4:2 G4:0.5 A4:0.5 A#4:1 A#4:1 C5:1 A4:1 A4:1 F4:0.5 A4:0.5 G4:1 D4:1 F4:1 E4:2 C4:1 F4:1 F4:1 G4:0.5 A4:0.5 F4:1 F4:1 A4:0.5 A#4:0.5 C5:1 C5:1 D5:1 A#4:2 G4:0.5 A4:0.5 A#4:1 A#4:1 C5:1 A4:1 A4:1 F4:0.5 A4:0.5 G4:1 D4:1 E4:1 F4:3',
      chords: 'F F A# A# C F C C F F A# A# C F C F'},
    {id: 'hark', name: ['Ouvi os anjos a cantar', 'Hark! The Herald Angels Sing', 'Oíd un son en alta esfera', 'Hört, die Engelchöre singen', 'Слышишь, ангелы поют'], bpm: 112, bar: 4,
      notes: 'C4:1 F4:1 F4:1.5 E4:0.5 F4:1 A4:1 A4:1 G4:1 C5:1 C5:1 C5:1.5 A#4:0.5 A4:1 G4:1 A4:2 C4:1 F4:1 F4:1.5 E4:0.5 F4:1 A4:1 A4:1 G4:1 C5:1 G4:1 G4:1.5 E4:0.5 E4:1 D4:1 C4:2 C5:1 C5:1 C5:1 F4:1 A#4:1 A4:1 A4:1 G4:1 C5:1 C5:1 C5:1 F4:1 A#4:1 A4:1 A4:1 G4:1 D5:1.5 D5:0.5 D5:1 C5:1 A#4:1 A4:1 A#4:2 G4:1 A4:0.5 A#4:0.5 C5:1.5 F4:0.5 F4:1 G4:1 A4:2 D5:1.5 D5:0.5 D5:1 C5:1 A#4:1 A4:1 A#4:2 G4:1 A4:0.5 A#4:0.5 C5:1.5 F4:0.5 F4:1 G4:1 F4:2',
      chords: 'F F F C F F C C F C F C A# A# C F A# A# C F'},
    {id: 'noel', name: ['O primeiro Natal', 'The First Noel', 'La primera Navidad', 'Das erste Noel', 'Первое Рождество'], bpm: 108, bar: 3,
      lead: 1,
      notes: 'E4:0.5 D4:0.5 C4:1.5 D4:0.5 E4:0.5 F4:0.5 G4:2 A4:0.5 B4:0.5 C5:1 B4:1 A4:1 G4:2 A4:0.5 B4:0.5 C5:1 B4:1 A4:1 G4:1 A4:1 B4:1 C5:1 G4:1 F4:1 E4:2 E4:0.5 D4:0.5 C4:1.5 D4:0.5 E4:0.5 F4:0.5 G4:2 A4:0.5 B4:0.5 C5:1 B4:1 A4:1 G4:2 A4:0.5 B4:0.5 C5:1 B4:1 A4:1 G4:1 A4:1 B4:1 C5:1 G4:1 F4:1 E4:2 E4:0.5 D4:0.5 C4:1.5 D4:0.5 E4:0.5 F4:0.5 G4:2 C5:0.5 B4:0.5 A4:2 A4:1 G4:2 C5:1 B4:1 A4:1 G4:1 A4:1 B4:1 C5:1 G4:1 F4:2 E4:3',
      chords: 'C C F C F G G C C C F C F G G C C C F C G F G C'},
    {id: 'rest', name: ['Deus vos dê paz, senhores', 'God Rest Ye Merry, Gentlemen', 'Dios os guarde, caballeros', 'Gott schenk euch Ruh, ihr Herren', 'Бог вам в помощь, господа'], bpm: 120, bar: 4,
      lead: 1,
      notes: 'E4:1 E4:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:3 E4:1 E4:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:3 B4:1 C5:1 A4:1 B4:1 C5:1 D5:1 E5:1 B4:1 A4:1 G4:1 E4:1 F#4:1 G4:1 A4:2 G4:1 A4:1 B4:2 C5:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:2 G4:0.5 F#4:0.5 E4:1 A4:2 G4:1 A4:1 B4:1 C5:1 D5:1 E5:1 B4:1 A4:1 G4:1 F#4:1 E4:3 r:1',
      chords: 'Em Em Em B Em Em Em B Am G Em D G B Em D G B Em'},
    {id: 'angels', name: ['Anjos lá do céu', 'Angels We Have Heard on High', 'Ángeles cantando están', 'Engel haben Himmelslieder', 'Ангелы в вышине'], bpm: 112, bar: 4,
      notes: 'A4:1 A4:1 A4:1 C5:1 C5:1.5 A#4:0.5 A4:2 A4:1 G4:1 A4:1 C5:1 A4:1.5 G4:0.5 F4:2 A4:1 A4:1 A4:1 C5:1 C5:1.5 A#4:0.5 A4:2 A4:1 G4:1 A4:1 C5:1 A4:1.5 G4:0.5 F4:2 C5:2 D5:0.5 C5:0.5 A#4:0.5 A4:0.5 A#4:2 C5:0.5 A#4:0.5 A4:0.5 G4:0.5 A4:2 A#4:0.5 A4:0.5 G4:0.5 F4:0.5 G4:3 C4:1 F4:1 G4:1 A4:1 A#4:1 A4:2 G4:2 F4:4 C5:2 D5:0.5 C5:0.5 A#4:0.5 A4:0.5 A#4:2 C5:0.5 A#4:0.5 A4:0.5 G4:0.5 A4:2 A#4:0.5 A4:0.5 G4:0.5 F4:0.5 G4:3 C4:1 F4:1 G4:1 A4:1 A#4:1 A4:2 G4:2 F4:4',
      chords: 'F C F F F C F F F A# F C F C F F A# F C F C F'}
  ];

  var NAMES = {C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11};
  // A chord's three notes, from its root.
  var MAJOR = [0, 4, 7], MINOR = [0, 3, 7];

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
      var minor = /m$/.test(chords[b]), root = NAMES[chords[b].replace(/m$/, '')], at = start + b * song.bar, shape = minor ? MINOR : MAJOR;
      out.push({m: 36 + root + (root > 7 ? -12 : 0), at: at, len: 1, soft: 0.5});
      for (var k = 1; k < song.bar; k++) {
        for (var j = 0; j < 3; j++) out.push({m: 48 + root + shape[j] + (root > 7 ? -12 : 0), at: at + k, len: 0.8, soft: 0.22});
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
   * The piano (Kyle, 24/12/2026: "more like piano and not like a 16 bit processor"). Each note is worked out once, on
   * the TV, the way a real one sounds: two or three strings a hair apart in tune (the slow beating that makes a piano
   * shimmer), overtones a little sharp of whole numbers as stiff steel strings give, the bright ones dying first, a
   * quick first fade then a long ring, and the thump of the felt hammer. Notes are kept every three semitones and
   * the rest played a little faster or slower, as sampled pianos do; a small room of echo goes round them all.
   */
  var RATE = 22050, STEP = 3, LOW = 30, tones = {}, todo = [], verb = null;

  /** One string's note as samples: f in Hz, at rate, for secs. Pure, so a test can listen in numbers. */
  function tone(f, rate, secs) {
    var n = Math.floor(rate * secs), out = new Float32Array(n), m = 69 + 12 * Math.log(f / 440) / Math.LN2;
    var strings = m < 40 ? 2 : 3, B = 0.00009 * Math.pow(2, (m - 33) / 15), ring = 2.6 * Math.pow(261.6 / f, 0.5);
    var top = Math.min(rate * 0.42, 9000), seed = 12345 + Math.round(f * 100);
    for (var k = 1; k <= 28; k++) {
      var fk = f * k * Math.sqrt(1 + B * k * k);
      if (fk > top) break;
      // Struck an eighth of the way along: that overtone goes quiet, and the high ones fall off as felt softens them.
      var amp = Math.abs(Math.sin(Math.PI * k / 8)) / Math.pow(k, 1.1) * Math.exp(-fk / 5200);
      var slow = ring / (1 + 0.35 * (k - 1)), fast = Math.min(0.35, slow * 0.18);
      for (var st = 0; st < strings; st++) {
        var cents = strings === 3 ? (st - 1) * 0.9 : (st - 0.5) * 1.1, fs = fk * Math.pow(2, cents / 1200);
        var w = 2 * Math.PI * fs / rate, c = Math.cos(w), sn = Math.sin(w), x = 0, y = 1 / strings;
        var d1 = Math.exp(-1 / (rate * fast)), d2 = Math.exp(-1 / (rate * slow)), e1 = 0.65 * amp, e2 = 0.35 * amp;
        // A turning point for each overtone: two multiplies a sample instead of a sine.
        var ph = (seed = (seed * 16807) % 2147483647) / 2147483647 * 6.283;
        x = Math.sin(ph) / strings; y = Math.cos(ph) / strings;
        for (var i = 0; i < n; i++) {
          out[i] += x * (e1 + e2);
          var nx = x * c + y * sn; y = y * c - x * sn; x = nx;
          e1 *= d1; e2 *= d2;
          if (e1 + e2 < 0.00002) break;
        }
      }
    }
    // The hammer: a short, soft knock of noise, darker for low notes.
    var lp = 0, cut = Math.min(0.5, f / 1400), knock = Math.min(n, Math.floor(rate * 0.03));
    for (i = 0; i < knock; i++) {
      seed = (seed * 16807) % 2147483647;
      lp += cut * ((seed / 2147483647) * 2 - 1 - lp);
      out[i] += lp * 0.18 * Math.exp(-i / (rate * 0.006));
    }
    // A felt-soft start, not a click, and the last third eased away so the end of the kept note is never heard.
    var soft = Math.floor(rate * 0.003), tail = Math.floor(n * 0.33);
    for (i = 0; i < Math.min(n, soft); i++) out[i] *= i / soft;
    for (i = 0; i < tail; i++) out[n - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / tail);
    var peak = 0;
    for (i = 0; i < n; i++) if (Math.abs(out[i]) > peak) peak = Math.abs(out[i]);
    if (peak > 0) for (i = 0; i < n; i++) out[i] /= peak;
    return out;
  }

  /** Which kept note plays m, and how much faster. */
  function near(m) {
    var base = LOW + STEP * Math.round((m - LOW) / STEP);
    return {base: base, rate: Math.pow(2, (m - base) / 12)};
  }

  function buffer(base) {
    if (tones[base]) return tones[base];
    var f = hz(base), secs = Math.min(7, Math.max(2, 6 * Math.pow(261.6 / f, 0.5))), data = tone(f, RATE, secs), b;
    try { b = ctx.createBuffer(1, data.length, RATE); } catch (e) { return null; }
    if (b.copyToChannel) b.copyToChannel(data, 0); else b.getChannelData(0).set(data);
    tones[base] = b;
    return b;
  }

  /** The room: a second and a half of soft, dark echo. */
  function room() {
    if (verb || !ctx.createConvolver) return verb;
    try {
      var len = Math.floor(RATE * 1.6), ir = ctx.createBuffer(2, len, RATE), s = 777;
      for (var ch = 0; ch < 2; ch++) {
        var d = ir.getChannelData(ch), lp = 0;
        for (var i = 0; i < len; i++) {
          s = (s * 16807) % 2147483647;
          lp += 0.25 * ((s / 2147483647) * 2 - 1 - lp);
          d[i] = lp * Math.exp(-i / (RATE * 0.38)) * (i < RATE * 0.012 ? 0 : 1);
        }
      }
      verb = ctx.createConvolver();
      verb.buffer = ir;
      var wet = ctx.createGain();
      wet.gain.value = 0.55;
      verb.connect(wet);
      wet.connect(dest);
    } catch (e) { verb = null; }
    return verb;
  }

  function strike(m, when, secs, vol) {
    var n = near(m), b = buffer(n.base);
    if (!b) return;
    var src = ctx.createBufferSource(), g = ctx.createGain(), tone2 = ctx.createBiquadFilter();
    src.buffer = b;
    src.playbackRate.value = n.rate;
    // Played softly a piano is darker as well as quieter.
    tone2.type = 'lowpass';
    tone2.frequency.value = 900 + 9000 * Math.min(1, vol * 1.6);
    tone2.Q.value = 0.5;
    g.gain.setValueAtTime(vol, when);
    // Let go: the damper comes down (slower on the low strings, which take longer to stop).
    g.gain.setTargetAtTime(0, when + secs, m < 48 ? 0.16 : 0.08);
    src.connect(tone2);
    tone2.connect(g);
    g.connect(out);
    src.start(when);
    src.stop(when + secs + 1.2);
  }

  /** Works out the notes a song needs before it starts; the first few at once, the rest a few at a time. */
  function prepare(list) {
    todo = [];
    for (var i = 0; i < list.length; i++) {
      var base = near(list[i].m).base;
      if (!tones[base] && todo.indexOf(base) < 0) todo.push(base);
    }
  }

  function work(count) {
    while (count-- > 0 && todo.length) buffer(todo.shift());
  }

  function begin(song) {
    var spb = 60 / song.bpm, p = parse(song), all = p.notes.slice(), lh = left(song), i;
    for (i = 0; i < all.length; i++) all[i].soft = 0.55;
    all = all.concat(lh);
    all.sort(function (a, b) { return a.at - b.at; });
    queue = [];
    for (i = 0; i < all.length; i++) if (all[i].m >= 0) queue.push({m: all[i].m, at: all[i].at * spb, len: Math.max(0.15, all[i].len * spb * 0.95), v: all[i].soft});
    qi = 0;
    prepare(queue);
    work(4);
    startAt = ctx.currentTime + 0.35;
    endAt = startAt + p.beats * spb + 1.2;
    if (onSong) onSong(song, at + 1, order.length);
  }

  function tick() {
    if (!playing) return;
    work(2);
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
    if (ctx !== audioCtx) { tones = {}; verb = null; }
    ctx = audioCtx;
    dest = into;
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(dest);
    if (room()) out.connect(verb);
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
    if (verb) out.connect(verb);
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
    name: nameOf, songs: SONGS, parse: parse, left: left, midi: midi, tone: tone, near: near};
})();
