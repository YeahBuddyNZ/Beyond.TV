/*
 * The kids' worlds (ADR 0111): what Leo's Brick World (bricks.js), Talia's Music World (tunes.js) and Milo's Dino and
 * Spider World (dinos.js) share, and how they join up with London's Candy Land (candy.js, ADRs 0053 and 0110).
 *  - A world is a map of places walked with the arrows, like Candy Land: OK goes in, Back goes up one level.
 *  - Every world has the same three extra places: Visit (pop into someone else's world and leave a kind note and a
 *    sticker, picked from a list, never typed), the mailbox (notes left for you, read out loud), and the Rainbow
 *    Gate, which walks you into any of the other worlds, as the same player, with a little sign on a world where a
 *    note is waiting for you.
 *  - One save per person per world, kept on this TV: btv.<world>.<person id>, the same shape for notes as Candy
 *    Land ({from, note, sticker, at, seen, ref}, twelve kept). On a TV linked to Beyond Family, notes and a copy of
 *    each save (for visits) also go to the house's other TVs through link.js (ADR 0118); nothing else is sent.
 *  - Everything is kind: no losing, no game over. Coins (studs, sparkles, gems) only go up, and each full jar brings a
 *    new friend.
 * A world file describes itself (its places, words, friends and drawing) and WorldKit.make runs it. Plain ES5: one
 * canvas, plain shapes, nothing to download. Words in all five languages, like guides.js.
 */
var WorldKit = (function () {
  'use strict';

  var W = 1280, H = 720, TAU = Math.PI * 2;
  var LEFT = 37, UP = 38, RIGHT = 39, DOWN = 40, OK = 13;
  var WHITE = '#FFFFFF', GOLD = '#FFC93C', INK = '#2A2440';

  var LANG = {pt: 0, en: 1, es: 2, de: 3, ru: 4};
  function L(t) { return t ? (t[LANG[window.I18N ? I18N.lang : 'en']] || t[1]) : ''; }
  function fill(t, n) { return L(t).replace('{n}', n); }

  // MARK: - The four worlds that join up

  var WORLDS = [
    {id: 'candy', key: 'btv.candy', colour: '#FF8FC8', glow: '#FFD6EC', game: function () { return window.Candy; },
      name: ['A Terra dos Doces da London', 'London\'s Candy Land', 'La Tierra de los Dulces de London', 'Londons Zuckerland', 'Сладкая страна Лондон']},
    {id: 'bricks', key: 'btv.bricks', colour: '#E3342F', glow: '#FFD84A', game: function () { return window.Bricks; },
      name: ['O Mundo dos Blocos do Leo', 'Leo\'s Brick World', 'El Mundo de Bloques de Leo', 'Leos Steinewelt', 'Мир кубиков Лео']},
    {id: 'tunes', key: 'btv.tunes', colour: '#9E7BFF', glow: '#FFB3F0', game: function () { return window.Tunes; },
      name: ['O Mundo da Música da Talia', 'Talia\'s Music World', 'El Mundo de la Música de Talia', 'Talias Musikwelt', 'Музыкальный мир Талии']},
    {id: 'dinos', key: 'btv.dinos', colour: '#3FA34D', glow: '#C8F07A', game: function () { return window.Dinos; },
      name: ['O Mundo dos Dinossauros e Aranhas do Milo', 'Milo\'s Dino and Spider World', 'El Mundo de Dinos y Arañas de Milo', 'Milos Dino- und Spinnenwelt', 'Мир динозавров и пауков Майло']}
  ];
  function worldOf(id) { for (var i = 0; i < WORLDS.length; i++) if (WORLDS[i].id === id) return WORLDS[i]; return null; }

  function read(k) { try { return JSON.parse(window.localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /** A person's save in a world: btv.<world>.<id>, the same as Candy Land's keyOf. Nobody picked: the TV's own. */
  function keyFor(id, p) {
    var w = worldOf(id), base = w ? w.key : 'btv.' + id;
    var pid = p && p.id !== undefined && p.id !== null ? String(p.id).replace(/[^A-Za-z0-9_-]/g, '') : '';
    return pid ? base + '.' + pid : base;
  }
  function whoPlays() { try { return (window.Scores && Scores.who()) || (window.Profiles && Profiles.current()) || null; } catch (e) { return null; } }
  /** How many notes are waiting for this person in that world. */
  function unseen(id, p) {
    var s = read(keyFor(id, p)), n = 0;
    if (s && Array.isArray(s.notes)) for (var i = 0; i < s.notes.length; i++) if (s.notes[i] && !s.notes[i].seen) n++;
    return n;
  }

  // MARK: - Words every world shares

  var WORDS = {
    superstar: ['superestrela', 'superstar', 'superestrella', 'Superstar', 'звёздочка'],
    mapHelp: ['Setas andar  ·  OK entrar  ·  Voltar sair', 'Arrows to walk  ·  OK to go in  ·  Back to leave', 'Flechas caminar  ·  OK entrar  ·  Atrás salir', 'Pfeile laufen  ·  OK hinein  ·  Zurück verlassen', 'Стрелки идти  ·  OK войти  ·  «Назад» выйти'],
    again: ['OK de novo  ·  Voltar mapa', 'OK to play again  ·  Back to the map', 'OK otra vez  ·  Atrás mapa', 'OK nochmal  ·  Zurück zur Karte', 'OK ещё раз  ·  «Назад» на карту'],
    backMap: ['Voltar mapa', 'Back to the map', 'Atrás mapa', 'Zurück zur Karte', '«Назад» на карту'],
    jar: ['Mais {n} para um novo amigo', '{n} more for a new friend', '{n} más para un nuevo amigo', 'Noch {n} bis zum neuen Freund', 'Ещё {n} до нового друга'],
    jarFull: ['Todos os amigos estão aqui!', 'All your friends are here!', '¡Todos tus amigos están aquí!', 'Alle Freunde sind da!', 'Все друзья в сборе!'],
    newFriend: ['Um novo amigo veio brincar!', 'A new friend came to play!', '¡Un nuevo amigo vino a jugar!', 'Ein neuer Freund ist zum Spielen gekommen!', 'Новый друг пришёл поиграть!'],
    carryOn: ['OK continuar', 'OK to carry on', 'OK continuar', 'OK weiter', 'OK дальше'],
    visit: ['Visitar', 'Visit', 'Visitar', 'Besuchen', 'В гости'],
    visitAbout: ['Visite o mundo de alguém e deixe um bilhete', 'Visit someone\'s world and leave a kind note', 'Visita el mundo de alguien y deja una nota', 'Besuch die Welt von jemandem und hinterlass einen Gruß', 'Загляните в чужой мир и оставьте записку'],
    visitHelp: ['◀ ▶ escolher  ·  OK entrar  ·  Voltar mapa', '◀ ▶ pick  ·  OK to go in  ·  Back to the map', '◀ ▶ elegir  ·  OK entrar  ·  Atrás mapa', '◀ ▶ wählen  ·  OK hinein  ·  Zurück zur Karte', '◀ ▶ выбрать  ·  OK войти  ·  «Назад» на карту'],
    whoseWorld: ['De quem é o mundo que você vai visitar?', 'Whose world shall we visit?', '¿Qué mundo visitamos?', 'Wessen Welt besuchen wir?', 'К кому пойдём в гости?'],
    nobodyYet: ['Quando os outros brincarem aqui, você pode visitar o mundo deles.', 'When the others play here too, you can visit their worlds.', 'Cuando los demás jueguen aquí, podrás visitar sus mundos.', 'Wenn die anderen auch hier spielen, kannst du ihre Welten besuchen.', 'Когда другие тоже здесь поиграют, к ним можно будет заглянуть.'],
    myMail: ['Minha caixa de correio', 'My mailbox', 'Mi buzón', 'Mein Briefkasten', 'Мой почтовый ящик'],
    notesN: ['{n} bilhetes', '{n} notes', '{n} notas', '{n} Grüße', 'Записок: {n}'],
    noNotes: ['Ainda não tem bilhetes. Eles chegam quando alguém visita!', 'No notes yet. They come when somebody visits!', 'Aún no hay notas. ¡Llegan cuando alguien te visita!', 'Noch keine Grüße. Sie kommen, wenn dich jemand besucht!', 'Записок пока нет. Они появятся, когда кто-то зайдёт в гости!'],
    worldOf: ['O mundo de {n}', '{n}\'s world', 'El mundo de {n}', '{n}s Welt', 'Мир: {n}'],
    pickNote: ['Escolha um bilhete para deixar', 'Pick a kind note to leave', 'Elige una nota bonita', 'Wähl einen lieben Gruß', 'Выберите добрую записку'],
    pickSticker: ['Agora um adesivo', 'Now a sticker', 'Ahora una pegatina', 'Jetzt ein Sticker', 'Теперь наклейку'],
    noteHelp: ['◀ ▶ escolher  ·  OK próximo  ·  Voltar mapa', '◀ ▶ choose  ·  OK next  ·  Back to the map', '◀ ▶ elegir  ·  OK siguiente  ·  Atrás mapa', '◀ ▶ wählen  ·  OK weiter  ·  Zurück zur Karte', '◀ ▶ выбрать  ·  OK дальше  ·  «Назад» на карту'],
    noteLeft: ['Bilhete deixado para {n}! Que gentileza!', 'Note left for {n}! That was so kind!', '¡Nota dejada para {n}! ¡Qué amable!', 'Gruß für {n} hinterlassen! Wie lieb!', 'Записка для {n} оставлена! Как мило!'],
    noteFrom: ['Você recebeu um bilhete de {n}!', 'You got a note from {n}!', '¡Tienes una nota de {n}!', 'Du hast einen Gruß von {n}!', 'Тебе записка от {n}!'],
    fromFamily: ['a família', 'the family', 'la familia', 'der Familie', 'семьи'],
    mailHelp: ['OK próximo  ·  Voltar mapa', 'OK for the next one  ·  Back to the map', 'OK siguiente  ·  Atrás mapa', 'OK nächster  ·  Zurück zur Karte', 'OK следующая  ·  «Назад» на карту'],
    visitDone: ['OK voltar para o seu mundo', 'OK to go back to your world', 'OK volver a tu mundo', 'OK zurück in deine Welt', 'OK вернуться в свой мир'],
    gate: ['Portal do Arco-íris', 'Rainbow Gate', 'Portal del Arcoíris', 'Regenbogentor', 'Радужные ворота'],
    gateAbout: ['Caminhe até os outros mundos', 'Walk into the other worlds', 'Camina a los otros mundos', 'Geh in die anderen Welten', 'Пройти в другие миры'],
    gatePick: ['Para qual mundo vamos?', 'Which world shall we go to?', '¿A qué mundo vamos?', 'In welche Welt gehen wir?', 'В какой мир пойдём?'],
    gateHelp: ['◀ ▶ escolher  ·  OK ir  ·  Voltar mapa', '◀ ▶ pick  ·  OK to go  ·  Back to the map', '◀ ▶ elegir  ·  OK ir  ·  Atrás mapa', '◀ ▶ wählen  ·  OK los  ·  Zurück zur Karte', '◀ ▶ выбрать  ·  OK идём  ·  «Назад» на карту'],
    offTo: ['Vamos para {n}!', 'Off to {n}!', '¡Vamos a {n}!', 'Auf in {n}!', 'Идём: {n}!'],
    waiting: ['{n} bilhetes esperando', '{n} notes waiting', '{n} notas esperando', '{n} Grüße warten', 'Ждут записки: {n}'],
    oneWaiting: ['Um bilhete esperando', 'A note is waiting', 'Una nota esperando', 'Ein Gruß wartet', 'Ждёт записка'],
    newHere: ['Novo! Venha brincar', 'New! Come and play', '¡Nuevo! Ven a jugar', 'Neu! Komm spielen', 'Новое! Заходи поиграть'],
    // Said out loud, for children who can't read yet (ADR 0115).
    pressGo: ['Aperte o botão do meio para entrar.', 'Press the middle button to go in.', 'Pulsa el botón del medio para entrar.', 'Drück die mittlere Taste, um reinzugehen.', 'Нажми среднюю кнопку, чтобы войти.'],
    pressGoWorld: ['Aperte o botão do meio para ir.', 'Press the middle button to go there.', 'Pulsa el botón del medio para ir.', 'Drück die mittlere Taste, um hinzugehen.', 'Нажми среднюю кнопку, чтобы пойти туда.'],
    pressNext: ['Aperte o botão do meio.', 'Press the middle button.', 'Pulsa el botón del medio.', 'Drück die mittlere Taste.', 'Нажми среднюю кнопку.'],
    againTalk: ['Aperte o botão do meio para jogar de novo!', 'Press the middle button to play again!', '¡Pulsa el botón del medio para jugar otra vez!', 'Drück die mittlere Taste, um nochmal zu spielen!', 'Нажми среднюю кнопку, чтобы сыграть ещё!']
  };

  /** Warm words for doing anything at all, in every world (a world adds its own). */
  var CHEERS = [
    ['Você é incrível!', 'You\'re amazing!', '¡Eres increíble!', 'Du bist toll!', 'Ты просто чудо!'],
    ['Ka pai! Que maravilha!', 'Ka pai! That\'s wonderful!', '¡Ka pai! ¡Qué maravilla!', 'Ka pai! Wunderbar!', 'Ка пай! Чудесно!'],
    ['Que superestrela!', 'What a superstar!', '¡Qué superestrella!', 'Was für ein Superstar!', 'Вот это суперзвезда!'],
    ['Que ideia ótima!', 'What a great idea!', '¡Qué buena idea!', 'Was für eine tolle Idee!', 'Какая отличная идея!'],
    ['Uau, olha só!', 'Wow, look at you go!', '¡Guau, mírate!', 'Wow, schau dich an!', 'Ух ты, как здорово!'],
    ['Conseguiu! Viva!', 'You did it! Hooray!', '¡Lo lograste! ¡Hurra!', 'Geschafft! Hurra!', 'Получилось! Ура!'],
    ['Mandou muito bem!', 'Sweet as, well done!', '¡Muy bien hecho!', 'Super gemacht!', 'Отлично получилось!'],
    ['Melhor dia de todos!', 'Best day ever!', '¡El mejor día!', 'Der schönste Tag!', 'Лучший день!']];
  /** For a miss: never a mistake, always something nice. */
  var KIND = [
    ['Boa tentativa! Vamos de novo!', 'Great try! Let\'s go again!', '¡Buen intento! ¡Otra vez!', 'Toller Versuch! Nochmal!', 'Отличная попытка! Ещё раз!'],
    ['Quase! Você está indo muito bem.', 'So close! You\'re doing really well.', '¡Casi! Lo estás haciendo muy bien.', 'Fast! Du machst das richtig gut.', 'Почти! У тебя отлично выходит.'],
    ['Tudo bem, isso também é divertido!', 'That\'s okay, that\'s fun too!', '¡No pasa nada, eso también es divertido!', 'Macht nichts, das ist auch lustig!', 'Ничего страшного, так тоже весело!']];

  // MARK: - Drawing helpers, on whichever world is on the screen

  var c = null;
  function rr(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
    c.lineTo(x + w, y + h - r); c.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    c.lineTo(x + r, y + h); c.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    c.lineTo(x, y + r); c.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5); c.closePath();
  }
  function box(x, y, w, h, r, f) { c.fillStyle = f; rr(x, y, w, h, r); c.fill(); }
  function frame(x, y, w, h, r, col, lw) { c.strokeStyle = col; c.lineWidth = lw || 4; rr(x, y, w, h, r); c.stroke(); }
  function disc(x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); c.fill(); }
  function ring(x, y, r, col, lw) { c.strokeStyle = col; c.lineWidth = lw || 3; c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); c.stroke(); }
  function oval(x, y, rx, ry, f) { c.fillStyle = f; c.beginPath(); c.save(); c.translate(x, y); c.scale(Math.max(0.1, rx), Math.max(0.1, ry)); c.arc(0, 0, 1, 0, TAU); c.restore(); c.fill(); }
  function poly(pts, f) { c.fillStyle = f; c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
  function line(x1, y1, x2, y2, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function font(size, weight) { c.font = (weight || '700') + ' ' + size + 'px Sora, Inter, Arial, sans-serif'; }
  function text(s, x, y, size, f, align, weight, outline) {
    font(size, weight);
    c.textAlign = align || 'center'; c.textBaseline = 'middle';
    if (outline) { c.strokeStyle = outline; c.lineWidth = Math.max(3, size / 6); c.lineJoin = 'round'; c.strokeText(s, x, y); }
    c.fillStyle = f; c.fillText(s, x, y);
  }
  function width(s, size, weight) { font(size, weight); return c.measureText(s).width; }
  function wrap(s, size, max) {
    var words = String(s).split(' '), out = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var tryLine = cur ? cur + ' ' + words[i] : words[i];
      if (cur && width(tryLine, size, '800') > max) { out.push(cur); cur = words[i]; } else cur = tryLine;
    }
    if (cur) out.push(cur);
    return out;
  }
  function starPath(x, y, r, inner) {
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * (inner || 0.45) : r;
      if (i) c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); else c.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    c.closePath();
  }
  function star(x, y, r, f) { c.fillStyle = f; starPath(x, y, r); c.fill(); }
  function heart(x, y, r, f) {
    c.fillStyle = f; c.beginPath();
    c.moveTo(x, y + r * 0.9);
    c.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.6, y - r * 1.1, x, y - r * 0.35);
    c.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
    c.fill();
  }
  function sparkle(x, y, r, f) {
    c.fillStyle = f; c.beginPath();
    c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
  }
  function sky(top, bottom) {
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function face(x, y, s, col) {
    disc(x - 9 * s, y, 3.4 * s, col || INK); disc(x + 9 * s, y, 3.4 * s, col || INK);
    disc(x - 8 * s, y - 1.2 * s, 1.1 * s, WHITE); disc(x + 10 * s, y - 1.2 * s, 1.1 * s, WHITE);
    c.strokeStyle = col || INK; c.lineWidth = 2.4 * s; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y + 5 * s, 6 * s, 0.2, Math.PI - 0.2); c.stroke();
  }
  /** The rainbow arch the Rainbow Gate is made of. */
  function arch(x, y, r, wid, alpha) {
    var cols = ['#FF5A5A', '#FF9F43', '#FFD84A', '#4CD97B', '#4CA8FF', '#9E7BFF'];
    c.save(); c.globalAlpha = alpha === undefined ? 1 : alpha; c.lineCap = 'butt';
    for (var i = 0; i < cols.length; i++) { c.strokeStyle = cols[i]; c.lineWidth = wid; c.beginPath(); c.arc(x, y, r - i * wid, Math.PI, 0); c.stroke(); }
    c.restore();
  }
  /** A little mailbox, with its flag up when a note is waiting. */
  function mailbox(x, y, s, t, waiting, col) {
    c.save(); c.translate(x, y); c.scale(s, s);
    box(-6, -40, 12, 50, 4, '#8A6A4C');
    box(-34, -84, 68, 48, 22, col || '#4CA8FF');
    box(-26, -72, 52, 8, 4, 'rgba(255,255,255,0.6)');
    if (waiting) { box(30, -110 + Math.sin(t * 5) * 2, 6, 36, 3, '#FF5A5A'); box(30, -110 + Math.sin(t * 5) * 2, 22, 14, 3, '#FF5A5A'); heart(0, -102 - Math.abs(Math.sin(t * 3)) * 10, 9, '#FF5A8C'); }
    else box(30, -62, 6, 26, 3, '#C9C2D9');
    c.restore();
  }
  /**
   * The mailbox on a map, made to be seen (ADR 0117): bigger, on a glowing spot, and when notes are waiting a bouncing
   * envelope with how many, and a red flag up.
   */
  function bigMailbox(x, y, t, n, col) {
    var pulse = (Math.sin(t * 3) + 1) / 2;
    oval(x, y + 12, 70 + pulse * 6, 20 + pulse * 2, n ? 'rgba(255,90,140,0.35)' : 'rgba(255,255,255,0.45)');
    mailbox(x, y + 10, 1.1, t, n > 0, col);
    if (!n) return;
    var ey = y - 150 - Math.abs(Math.sin(t * 3)) * 16;
    c.save(); c.translate(x, ey); c.rotate(Math.sin(t * 2) * 0.12);
    box(-34, -22, 68, 44, 8, WHITE); frame(-34, -22, 68, 44, 8, '#FF5A8C', 4);
    line(-30, -18, 0, 4, 4, '#FF5A8C'); line(30, -18, 0, 4, 4, '#FF5A8C');
    heart(0, 8, 8, '#FF5A8C');
    c.restore();
    disc(x + 36, ey - 24, 17, '#FF3B5C'); ring(x + 36, ey - 24, 17, WHITE, 3);
    text(String(Math.min(9, n)), x + 36, ey - 23, 20, WHITE, 'center', '800');
    for (var i = 0; i < 3; i++) { var a = t * 2 + i * TAU / 3; sparkle(x + Math.cos(a) * 60, ey + Math.sin(a) * 30, 7, GOLD); }
  }
  /** The Rainbow Gate on a world's map. */
  function gateArt(x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    arch(0, 0, 70, 9, 1);
    for (var i = 0; i < 5; i++) { var a = t * 1.4 + i * TAU / 5; sparkle(Math.cos(a) * 36, -26 + Math.sin(a) * 16, 6, i % 2 ? WHITE : GOLD); }
    c.restore();
  }

  var D = {rr: rr, box: box, frame: frame, disc: disc, ring: ring, oval: oval, poly: poly, line: line, text: text, width: width, wrap: wrap,
    star: star, heart: heart, sparkle: sparkle, sky: sky, face: face, arch: arch, mailbox: mailbox, bigMailbox: bigMailbox, gateArt: gateArt,
    ctx: function () { return c; }};

  // MARK: - Sounds, made on the TV

  var actx = null;
  function audio() {
    if (window.Prefs && Prefs.sounds && !Prefs.sounds()) return null;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try { actx = actx || new Ctx(); if (actx.resume) actx.resume(); } catch (e) { return null; }
    return actx;
  }
  function tone(a, f, at, len, type, peak, slide) {
    var o = a.createOscillator(), v = a.createGain(), t = a.currentTime + 0.02 + at;
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(peak || 0.1, t + 0.015);
    v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(v); v.connect(a.destination);
    o.start(t); o.stop(t + len + 0.05);
  }
  /** A quick burst of noise: drums, claps, digging. */
  function noise(a, at, len, peak, hp) {
    var n = Math.floor(a.sampleRate * len), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = a.createBufferSource(), v = a.createGain(), t = a.currentTime + 0.02 + at;
    src.buffer = buf; v.gain.setValueAtTime(peak || 0.2, t);
    if (hp && a.createBiquadFilter) { var f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; src.connect(f); f.connect(v); }
    else src.connect(v);
    v.connect(a.destination); src.start(t);
  }
  function sound(kind) {
    var a = audio();
    if (!a) return;
    try {
      var i, n;
      if (kind === 'step') tone(a, 660, 0, 0.08, 'sine', 0.06, 880);
      else if (kind === 'pick') tone(a, 1175, 0, 0.07, 'triangle', 0.06);
      else if (kind === 'pop') { tone(a, 600, 0, 0.09, 'sine', 0.12, 1300); tone(a, 1568, 0.05, 0.12, 'sine', 0.05); }
      else if (kind === 'click') { tone(a, 1800, 0, 0.03, 'square', 0.05); tone(a, 900, 0.03, 0.05, 'triangle', 0.07); }
      else if (kind === 'chime') { n = [784, 988, 1175, 1568]; for (i = 0; i < n.length; i++) tone(a, n[i], i * 0.07, 0.4, 'triangle', 0.07); }
      else if (kind === 'yay') { n = [523, 659, 784, 1047, 784, 1047, 1319]; for (i = 0; i < n.length; i++) tone(a, n[i], i * 0.11, 0.35, 'triangle', 0.09); }
      else if (kind === 'whoosh') tone(a, 300, 0, 0.45, 'sine', 0.07, 1400);
      else if (kind === 'plop') tone(a, 420, 0, 0.14, 'sine', 0.1, 180);
      else if (kind === 'coin') { tone(a, 1319, 0, 0.06, 'square', 0.04); tone(a, 1760, 0.06, 0.18, 'square', 0.04); }
      else if (kind === 'friend') { n = [659, 784, 988, 1319, 1568, 1976]; for (i = 0; i < n.length; i++) tone(a, n[i], i * 0.09, 0.5, 'sine', 0.08); }
      else if (kind === 'kick') tone(a, 150, 0, 0.25, 'sine', 0.35, 45);
      else if (kind === 'snare') { noise(a, 0, 0.16, 0.25, 1200); tone(a, 220, 0, 0.08, 'triangle', 0.08); }
      else if (kind === 'hat') noise(a, 0, 0.05, 0.12, 6000);
      else if (kind === 'clap') { noise(a, 0, 0.04, 0.2, 1500); noise(a, 0.03, 0.08, 0.18, 1500); }
      else if (kind === 'dig') noise(a, 0, 0.12, 0.12, 400);
      else if (kind === 'stomp') { tone(a, 90, 0, 0.3, 'sine', 0.3, 40); noise(a, 0, 0.1, 0.08, 200); }
      else if (kind === 'roar') { tone(a, 180, 0, 0.6, 'sawtooth', 0.06, 90); noise(a, 0, 0.5, 0.05, 300); }
    } catch (e) {}
  }
  /** One musical note: f in hertz, len in seconds. */
  function note(f, len, type, peak, at) { var a = audio(); if (a) try { tone(a, f, at || 0, len || 0.4, type || 'triangle', peak || 0.12); } catch (e) {} }
  /** Says it out loud where the TV can. always: even with game sounds off (a world for children who can't read, ADR 0115). */
  function speak(text, pitch, always) {
    try {
      if (!always && window.Prefs && Prefs.sounds && !Prefs.sounds()) return;
      var sp = window.speechSynthesis, U = window.SpeechSynthesisUtterance;
      if (!sp || !U) return;
      sp.cancel();
      var u = new U(text), lang = window.I18N ? I18N.lang : 'en';
      u.lang = {pt: 'pt-BR', en: 'en-NZ', es: 'es-ES', de: 'de-DE', ru: 'ru-RU'}[lang] || 'en-NZ';
      u.pitch = pitch || 1.25; u.rate = 0.95; u.volume = 0.9;
      sp.speak(u);
    } catch (e) {}
  }
  function hush() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} }

  // MARK: - The Rainbow Gate: walk into another world (also used by Candy Land)

  /** The other worlds, with how many notes wait for this person in each, and whether they have played it yet. */
  function gateList(fromId) {
    var me = whoPlays(), out = [];
    for (var i = 0; i < WORLDS.length; i++) {
      var w = WORLDS[i];
      if (w.id === fromId || !w.game()) continue;
      out.push({world: w, waiting: unseen(w.id, me), fresh: !read(keyFor(w.id, me))});
    }
    return out;
  }
  function openGate(fromId) { return {list: gateList(fromId), at: 0, t: 0, from: fromId}; }
  /** ◀ ▶ pick, OK says which world to go to (its id); anything else null. */
  function gateKey(g, k) {
    var n = g.list.length;
    if (!n) return null;
    if (k === LEFT || k === UP) { g.at = (g.at + n - 1) % n; sound('pick'); return null; }
    if (k === RIGHT || k === DOWN) { g.at = (g.at + 1) % n; sound('pick'); return null; }
    if (k === OK) return g.list[g.at].world.id;
    return null;
  }
  /** The gate's screen, drawn on ctx: a rainbow door for each world. */
  function drawGate(ctx, g, t, young) {
    var keep = c; c = ctx;
    c.fillStyle = 'rgba(30,20,60,0.55)'; c.fillRect(0, 0, W, H);
    box(W / 2 - 520, 100, 1040, 520, 50, 'rgba(255,255,255,0.97)');
    frame(W / 2 - 520, 100, 1040, 520, 50, '#9E7BFF', 8);
    text(L(WORDS.gatePick), W / 2, 160, 34, INK, 'center', '800');
    var n = g.list.length, gap = Math.min(330, 960 / Math.max(1, n)), x0 = W / 2 - (n - 1) * gap / 2;
    for (var i = 0; i < n; i++) {
      var e = g.list[i], x = x0 + i * gap, on = i === g.at, w = e.world, lift = on ? Math.sin(t * 4) * 6 : 0;
      if (on) { box(x - 150, 200, 300, 380, 34, w.glow); frame(x - 150, 200, 300, 380, 34, w.colour, 5); }
      // The doorway: the world's colour inside a rainbow.
      c.save(); c.beginPath(); c.arc(x, 420 + lift, 96, Math.PI, 0); c.lineTo(x + 96, 470 + lift); c.lineTo(x - 96, 470 + lift); c.closePath();
      c.fillStyle = w.colour; c.fill(); c.restore();
      arch(x, 420 + lift, 128, 6, 1);
      icon(w.id, x, 420 + lift, t);
      var nm = wrap(L(w.name), 21, 270);
      for (var j = 0; j < nm.length; j++) text(nm[j], x, 500 + j * 28, 21, INK, 'center', '800');
      var tag = e.waiting ? (e.waiting === 1 ? L(WORDS.oneWaiting) : fill(WORDS.waiting, e.waiting)) : e.fresh ? L(WORDS.newHere) : '';
      if (tag) { var tw = width(tag, 16, '800') + 30; box(x - tw / 2, 236, tw, 30, 15, e.waiting ? '#FF5A8C' : '#4CD97B'); text(tag, x, 251, 16, WHITE, 'center', '800'); }
    }
    if (young) keys([{k: 'lr'}, {k: 'ok'}, {k: 'back'}]); else help(L(WORDS.gateHelp));
    c = keep;
  }
  /** A world's little picture in its doorway. */
  function icon(id, x, y, t) {
    if (id === 'candy') { disc(x, y - 10, 30, '#FF5FA2'); for (var i = 0; i < 4; i++) { c.strokeStyle = WHITE; c.lineWidth = 5; c.beginPath(); c.arc(x, y - 10, 8 + i * 6, i, i + 2); c.stroke(); } box(x - 4, y + 18, 8, 40, 4, WHITE); }
    else if (id === 'bricks') { brick(x - 30, y + 10, 60, 30, '#FFD84A'); brick(x - 46, y + 40, 44, 30, '#4CA8FF'); brick(x + 2, y + 40, 44, 30, '#4CD97B'); brick(x - 20, y - 20, 40, 30, WHITE); }
    else if (id === 'tunes') { disc(x - 18, y + 30, 14, WHITE); disc(x + 22, y + 22, 14, WHITE); box(x - 8, y - 30, 6, 60, 3, WHITE); box(x + 32, y - 38, 6, 60, 3, WHITE); poly([x - 8, y - 30, x + 38, y - 38, x + 38, y - 24, x - 8, y - 16], WHITE); }
    else if (id === 'dinos') { oval(x, y + 20, 40, 26, '#C8F07A'); disc(x + 40, y - 10, 18, '#C8F07A'); box(x + 30, y - 4, 16, 30, 6, '#C8F07A'); for (i = 0; i < 4; i++) poly([x - 30 + i * 16, y - 4, x - 22 + i * 16, y - 20, x - 14 + i * 16, y - 4], '#FFB03A'); disc(x + 46, y - 14, 3, INK); }
  }
  /** A toy building brick: a block with studs on top. */
  function brick(x, y, w, h, col, studs) {
    box(x, y, w, h, 4, col);
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x, y + h - 6, w, 6);
    var n = studs || Math.max(1, Math.round(w / 22)), sw = w / n;
    for (var i = 0; i < n; i++) { box(x + i * sw + sw * 0.2, y - h * 0.18, sw * 0.6, h * 0.22, 3, col); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x + i * sw + sw * 0.25, y - h * 0.16, sw * 0.18, h * 0.14); }
  }
  D.brick = brick;
  function help(s) {
    var w = width(s, 20, '600') + 48;
    box(W / 2 - w / 2, H - 46, w, 36, 18, 'rgba(30,20,60,0.6)');
    text(s, W / 2, H - 28, 20, WHITE, 'center', '600');
  }
  D.help = help;
  /** One of the remote's buttons, drawn: ok, pad (all four arrows), lr, up or back. */
  function keyPic(k, x, y) {
    var g = '#55534B';
    if (k === 'ok') { disc(x, y, 25, '#3FA34D'); ring(x, y, 25, WHITE, 3); text('OK', x, y + 1, 15, WHITE, 'center', '800'); return; }
    disc(x, y, 26, g); ring(x, y, 26, WHITE, 3);
    if (k === 'back') { c.strokeStyle = WHITE; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(x + 2, y + 2, 11, -Math.PI * 0.9, Math.PI * 0.5); c.stroke(); poly([x - 16, y - 4, x - 4, y - 12, x - 4, y + 2], WHITE); return; }
    if (k === 'pad' || k === 'up') poly([x, y - 20, x - 7, y - 11, x + 7, y - 11], WHITE);
    if (k === 'pad') poly([x, y + 20, x - 7, y + 11, x + 7, y + 11], WHITE);
    if (k === 'pad' || k === 'lr') { poly([x - 20, y, x - 11, y - 7, x - 11, y + 7], WHITE); poly([x + 20, y, x + 11, y - 7, x + 11, y + 7], WHITE); }
    disc(x, y, 6, 'rgba(255,255,255,0.5)');
  }
  /** A little map, for Back to the map. */
  function mapPic(x, y) {
    box(x - 24, y - 20, 48, 40, 10, '#7CC96A'); frame(x - 24, y - 20, 48, 40, 10, WHITE, 3);
    for (var i = 0; i < 4; i++) disc(x - 14 + i * 9, y + 8 - i * 6, 3, WHITE);
    star(x + 13, y - 9, 7, GOLD);
  }
  /**
   * Help without words: the remote's buttons, each with a picture of what it does. items [{k, pic(x, y)}]; a Back
   * button with no picture gets the little map.
   */
  function keys(items, y) {
    y = y || H - 44;
    var i, wd = 0, gap = 34, sizes = [];
    for (i = 0; i < items.length; i++) { var it = items[i], one = 56 + (it.pic || it.k === 'back' ? 66 : 0); sizes.push(one); wd += one; }
    wd += gap * (items.length - 1) + 40;
    box(W / 2 - wd / 2, y - 36, wd, 72, 36, 'rgba(255,255,255,0.92)');
    var x = W / 2 - wd / 2 + 20;
    for (i = 0; i < items.length; i++) {
      keyPic(items[i].k, x + 28, y);
      if (items[i].pic) items[i].pic(x + 56 + 36, y);
      else if (items[i].k === 'back') mapPic(x + 56 + 36, y);
      x += sizes[i] + gap;
    }
  }
  D.keys = keys; D.keyPic = keyPic;

  /**
   * Travel from one world to another: the new one opens on top as the same player, then the old one closes without
   * running its after(), which passes to the new one, so Back from there still lands where the first was opened from.
   */
  function travel(toId, after, as) {
    var w = worldOf(toId), G = w && w.game();
    if (!G || !G.open) return false;
    G.open(null, after, as);
    return true;
  }
  /**
   * Draws the player as they look in world id (their own world, when they came through the Rainbow Gate, ADR 0117),
   * feet at (x, y). False if that world can't draw them.
   */
  function character(id, x, y, s, t, dir, moving) {
    var wd = worldOf(id), G = wd && wd.game(), R = G && G.rules;
    if (!R) return false;
    try {
      var sv = read(keyFor(id, whoPlays()));
      if (R.drawLook) { R.drawLook(c, x, y, s, t, dir, moving, sv); return true; }
      if (!R.def || !R.def.drawPlayer) return false;
      var look = R.tidy ? R.tidy(sv) : sv || {};
      R.def.drawPlayer({D: D, clock: t, save: look, L: L, W: W, H: H, TAU: TAU}, x, y, s, t, dir, moving, look);
      return true;
    } catch (e) { return false; }
  }
  function characterOn(ctx, id, x, y, s, t, dir, moving) { var keep = c; c = ctx; var ok = character(id, x, y, s, t, dir, moving); c = keep; return ok; }

  // MARK: - Making a world

  /**
   * def: {id, cls, title [5], coin [5] (what the jar fills with), colours {ink, accent, soft, panel}, places [{id, x, y,
   * name, about, open(w), key(w, k), step(w, dt), draw(w)}], visitAt [x, y], gateAt [x, y], friends [{id, name, kind,
   * at}], drawFriend(w, i, x, y, s, t), drawMap(w), drawPlayer(w, x, y, s, t, dir, look), drawVisit(w, hostSave, x, y,
   * t), notes [[5]...], stickers [ids], drawSticker(w, id, x, y, r), hello [[5]...], cheers [[5]...], fresh(), tidy(out, s)}.
   */
  function make(def) {
    var KEY = worldOf(def.id).key;
    var PLACES = def.places.concat([
      {id: 'visit', x: def.visitAt[0], y: def.visitAt[1], name: WORDS.visit, about: WORDS.visitAbout, kit: true},
      {id: 'gate', x: def.gateAt[0], y: def.gateAt[1], name: WORDS.gate, about: WORDS.gateAbout, kit: true}]);
    var col = def.colours, ACCENT = col.accent, SOFT = col.soft, TEXT = col.ink || INK;
    // young: for children who can't read yet. Pictures of the buttons, help said again when they go quiet, and the
    // voice always on (ADR 0115). Every world says each place and what to do there out loud.
    var YOUNG = !!def.young, idle = 0, nudges = 0;
    var CHEER = CHEERS.concat(def.cheers || []);

    function fresh() {
      var out = {coins: 0, friends: 1, notes: []}, more = def.fresh ? def.fresh() : {};
      for (var k in more) if (more.hasOwnProperty(k)) out[k] = more[k];
      return out;
    }
    function whole(v, n) { return typeof v === 'number' && v >= 0 && v < n ? Math.floor(v) : 0; }
    /** A save as read, checked: anything unknown or the wrong shape goes back to how a new one starts. */
    function tidy(s) {
      var out = fresh();
      if (!s || typeof s !== 'object') return out;
      for (var k in out) if (out.hasOwnProperty(k) && k !== 'notes' && !Array.isArray(out[k]) && typeof out[k] !== 'object' && typeof s[k] === typeof out[k]) out[k] = s[k];
      if (typeof out.coins !== 'number' || !isFinite(out.coins) || out.coins < 0) out.coins = 0;
      if (Array.isArray(s.notes)) for (var i = 0; i < s.notes.length && out.notes.length < 12; i++) {
        var n = s.notes[i];
        if (n && typeof n === 'object') out.notes.push({from: typeof n.from === 'string' ? n.from.slice(0, 40) : '', note: whole(n.note, def.notes.length),
          sticker: whole(n.sticker, def.stickers.length), at: typeof n.at === 'number' ? n.at : 0, seen: !!n.seen, ref: typeof n.ref === 'string' ? n.ref.slice(0, 32) : undefined});
      }
      if (def.tidy) def.tidy(out, s);
      return out;
    }

    var save = fresh(), saveKey = KEY, api = null, travelling = null, afterFn = null, guest = null;
    function keyOf(p) { return keyFor(def.id, p); }
    function load() { saveKey = keyOf(whoPlays()); return tidy(read(saveKey)); }
    // The house's other TVs (link.js, ADR 0118): their notes for everybody here, and their saves for visits.
    var house = null;
    function store() { write(saveKey, save); if (window.Link) Link.saveUp(def.id, whoPlays(), save); }
    /** Brings the notes left on the other TVs into everybody's saves here, and pops up any new ones for the player. */
    function hearHouse(h) {
      house = h;
      var me = whoPlays(), all = window.Scores && Scores.people ? Scores.people() : [], fresh = 0;
      for (var i = 0; i < all.length; i++) {
        var id = Link.member(all[i]);
        if (!id) continue;
        var k = keyOf(all[i]), mine = k === saveKey, sv = mine ? save : read(k);
        var got = Link.mergeNotes(sv && sv.notes, h.notes, id, 12);
        if (!got.changed) continue;
        if (mine) { save.notes = got.notes; write(saveKey, save); fresh = got.fresh; }
        else { if (!sv || typeof sv !== 'object') continue; sv.notes = got.notes; write(k, sv); }
      }
      if (fresh && live && scene === 'map' && !walk && me) openMail(true);
    }

    function friendsFor(n) { var f = 0; for (var i = 0; i < def.friends.length; i++) if (n >= def.friends[i].at) f = i + 1; return f; }
    function nextFriendAt() { return save.friends < def.friends.length ? def.friends[save.friends].at : 0; }

    var scene = 'map', clock = 0, here = 0, walk = null, msg = null, parts = [], floats = [], pending = 0, newFriend = -1;
    var visit = null, mail = null, gate = null, seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

    function playerName() {
      var p = whoPlays();
      return p && p.name && !p.together ? p.name : L(WORDS.superstar);
    }
    function say(t, loud) { msg = {text: t, t: 0}; if (loud !== false || YOUNG) speak(t, def.pitch, YOUNG); }
    /** What to do in a place, as spoken: its talk (words, or a function of w giving words), else nothing. */
    function talkOf(p) {
      if (!p || !p.talk) return '';
      var t = typeof p.talk === 'function' ? p.talk(w) : p.talk;
      return t ? (typeof t === 'string' ? t : L(t)) : '';
    }
    /** Said when a young player has pressed nothing for a while: what to do next. */
    function nudge() {
      if (scene === 'map' && !walk) { var p = PLACES[here]; say(L(p.name) + '! ' + (p.locked && p.locked(w) ? talkOf({talk: p.lockedTalk}) : L(p.about) + '. ' + L(WORDS.pressGo))); }
      else if (scene === 'gate' && gate.list.length) say(L(gate.list[gate.at].world.name) + '. ' + L(WORDS.pressGoWorld));
      else if (scene === 'friend' || scene === 'mail') say(L(WORDS.pressNext));
      else { var pl = placeOf(scene); if (pl && w.s) { var t = talkOf(pl); if (t) say(t); } }
    }
    var lastCheer = -1;
    function cheer() {
      var i = Math.floor(rnd() * CHEER.length);
      if (i === lastCheer) i = (i + 1) % CHEER.length;
      lastCheer = i;
      say(L(CHEER[i]));
    }
    function kind() { say(L(KIND[Math.floor(rnd() * KIND.length)])); }
    function give(n, x, y) {
      if (!(n > 0)) return;
      save.coins += n;
      floats.push({x: x || W / 2, y: y || H / 2, n: n, t: 0});
      var f = friendsFor(save.coins);
      if (f > save.friends) { pending = f; save.friends = f; }
      store();
    }
    function point() { if (window.Scores) Scores.solo(def.id, 1); }
    function part(x, y, vx, vy, life, colr, size, k, grav) {
      if (parts.length > 260) parts.shift();
      parts.push({x: x, y: y, vx: vx, vy: vy, life: life, max: life, col: colr, s: size, k: k || 0, rot: rnd() * TAU, vr: (rnd() - 0.5) * 8, g: grav || 0});
    }
    var BURST = def.burst || ['#FF5A5A', '#FF9F43', '#FFD84A', '#4CD97B', '#4CA8FF', '#9E7BFF', WHITE, GOLD];
    function burst(x, y, n, speed, k) {
      for (var i = 0; i < n; i++) {
        var a = rnd() * TAU, v = speed * (0.3 + rnd() * 0.7);
        part(x, y, Math.cos(a) * v, Math.sin(a) * v - speed * 0.3, 0.6 + rnd() * 0.7, BURST[i % BURST.length], 5 + rnd() * 7, k === undefined ? (i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 0) : k, 200);
      }
    }
    function confetti() {
      for (var i = 0; i < 90; i++) part(rnd() * W, -20 - rnd() * 200, (rnd() - 0.5) * 120, 80 + rnd() * 160, 3 + rnd() * 1.5, BURST[i % BURST.length], 7 + rnd() * 6, 3, 60);
    }

    /** What a place's own code works with. */
    var w = {
      W: W, H: H, TAU: TAU, LEFT: LEFT, UP: UP, RIGHT: RIGHT, DOWN: DOWN, OK: OK, D: D, L: L, fill: fill,
      get save() { return save; }, get clock() { return clock; },
      s: null, rnd: rnd, pick: function (list) { return list[Math.floor(rnd() * list.length)]; },
      say: say, cheer: cheer, kind: kind, give: give, point: point, store: store, sound: sound, note: note,
      part: part, burst: burst, confetti: confetti, name: playerName, toMap: function () { toMap(); },
      words: WORDS, card: function (title, line2, helpText) { card(title, line2, helpText); },
      banner: function () { banner(); }, particles: function () { particles(); }, jar: function (x, y) { jar(x, y); },
      young: YOUNG, keys: function (items, y) { keys(items, y); },
      again: function (line) { say((line ? line + ' ' : '') + L(WORDS.againTalk)); },
      help: help, title: function (s) { text(s, 40, 64, 30, WHITE, 'left', '800', ACCENT); }
    };

    // MARK: - The map

    function toMap() {
      scene = 'map'; w.s = null;
      if (pending) { newFriend = pending - 1; pending = 0; scene = 'friend'; sound('friend'); confetti(); say(L(WORDS.newFriend) + ' ' + def.friends[newFriend].name + '!'); }
    }
    function mapKey(k) {
      if (walk) return;
      if (k === OK) { enter(PLACES[here]); return; }
      var dx = k === LEFT ? -1 : k === RIGHT ? 1 : 0, dy = k === UP ? -1 : k === DOWN ? 1 : 0;
      if (!dx && !dy) return;
      // The nearest place that way; the next one round when nothing is that way.
      var from = PLACES[here], best = -1, score = 1e9;
      for (var i = 0; i < PLACES.length; i++) {
        if (i === here) continue;
        var ax = PLACES[i].x - from.x, ay = PLACES[i].y - from.y, along = dx ? ax * dx : ay * dy, side = dx ? Math.abs(ay) : Math.abs(ax);
        if (along <= 20) continue;
        var sc = along + side * 1.5;
        if (sc < score) { score = sc; best = i; }
      }
      if (best < 0) best = (here + (dx || dy) + PLACES.length) % PLACES.length;
      walk = {from: here, to: best, t: 0};
      sound('step');
    }
    function enter(p) {
      if (p.locked && p.locked(w)) { sound('plop'); say(talkOf({talk: p.lockedTalk})); return; }
      sound('chime');
      burst(p.x, p.y - 40, 24, 260);
      if (p.id === 'visit') openVisit();
      else if (p.id === 'gate') { gate = openGate(def.id); scene = 'gate'; say(L(WORDS.gatePick)); }
      else { w.s = {}; scene = p.id; if (p.open) p.open(w); var t = talkOf(p); if (t) say(t); }
    }
    function placeOf(id) { for (var i = 0; i < PLACES.length; i++) if (PLACES[i].id === id) return PLACES[i]; return null; }

    // MARK: - Visit and the mailbox

    function others() {
      var out = [], all = window.Scores && Scores.people ? Scores.people() : [], me = whoPlays();
      for (var i = 0; i < all.length; i++) {
        var p = all[i];
        if (me && p.id === me.id) continue;
        // Their world as the house last saw it (they may play on another TV), else as it is on this one.
        var k = keyOf(p), sv = read(k), there = window.Link ? Link.saveOf(house, p) : null;
        if (there && typeof there === 'object') out.push({person: p, key: k, save: tidy(there)});
        else if (sv && typeof sv === 'object') out.push({person: p, key: k, save: tidy(sv)});
      }
      return out;
    }
    function openVisit() {
      visit = {step: 'pick', list: others(), at: 0, note: 0, sticker: 0, t: 0};
      scene = 'visit';
      say(visit.list.length ? L(WORDS.whoseWorld) : L(WORDS.nobodyYet));
    }
    function visitKey(k) {
      var v = visit, dir = k === LEFT ? -1 : k === RIGHT ? 1 : 0;
      if (v.step === 'pick') {
        var n = v.list.length + 1;
        if (dir) { v.at = (v.at + dir + n) % n; sound('pick'); say(v.at ? fill(WORDS.worldOf, v.list[v.at - 1].person.name) : L(WORDS.myMail), false); }
        else if (k === OK) {
          if (!v.at) { openMail(false); return; }
          v.host = v.list[v.at - 1]; v.step = 'note'; v.t = 0;
          sound('chime'); say(fill(WORDS.worldOf, v.host.person.name) + '! ' + L(WORDS.pickNote));
        }
      } else if (v.step === 'note') {
        if (dir) { v.note = (v.note + dir + def.notes.length) % def.notes.length; sound('pick'); say(L(def.notes[v.note]), false); }
        else if (k === OK) { v.step = 'sticker'; sound('pop'); say(L(WORDS.pickSticker)); }
      } else if (v.step === 'sticker') {
        if (dir) { v.sticker = (v.sticker + dir + def.stickers.length) % def.stickers.length; sound('pick'); }
        else if (k === OK) leaveNote();
      } else if (k === OK) { visit = null; toMap(); }
    }
    /** The note goes into their save in this world, for when they next come here. */
    function leaveNote() {
      var v = visit, me = whoPlays(), sv = read(v.host.key);
      if (!sv || typeof sv !== 'object') sv = {};
      var notes = Array.isArray(sv.notes) ? sv.notes : [];
      var ref = window.Link ? Link.ref() : undefined;
      notes.unshift({from: me && !me.together ? me.name : '', note: v.note, sticker: v.sticker, at: Date.now(), seen: false, ref: ref});
      sv.notes = notes.slice(0, 12);
      write(v.host.key, sv);
      // And to the house's other TVs, so it's there whichever TV they play on next.
      if (window.Link) Link.sendNote(def.id, v.host.person, me, v.note, v.sticker, ref);
      v.step = 'sent'; v.t = 0;
      give(3, 640, 300); point();
      sound('yay'); confetti();
      say(fill(WORDS.noteLeft, v.host.person.name));
    }
    function openMail(fresh) {
      var list = [];
      for (var i = 0; i < save.notes.length; i++) if (!fresh || !save.notes[i].seen) list.push(save.notes[i]);
      if (!list.length) { if (!fresh) say(L(WORDS.noNotes)); return false; }
      mail = {list: list, at: 0, t: 0};
      scene = 'mail';
      readNote();
      return true;
    }
    function readNote() {
      var n = mail.list[mail.at];
      n.seen = true; store();
      if (n.ref && window.Link) Link.seen(n.ref);
      sound('friend'); burst(640, 300, 30, 280, 2);
      say(fill(WORDS.noteFrom, n.from || L(WORDS.fromFamily)) + ' ' + L(def.notes[n.note] || def.notes[0]));
    }
    function mailKey(k) {
      if (k !== OK) return;
      if (mail.at < mail.list.length - 1) { mail.at++; mail.t = 0; readNote(); }
      else { mail = null; toMap(); }
    }

    // MARK: - Every frame

    function step(dt) {
      clock += dt;
      if (msg) { msg.t += dt; if (msg.t > 3.6) msg = null; }
      idle += dt;
      if (YOUNG && nudges < 3 && idle > (nudges ? 14 : 9) && scene !== 'visit') { nudges++; idle = 0; nudge(); }
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.life -= dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.k === 3) p.vx += Math.sin(clock * 3 + i) * 30 * dt;
      }
      for (i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 1.2) floats.splice(i, 1); }
      if (walk) {
        walk.t += dt / 0.55;
        if (walk.t >= 1) {
          here = walk.to; walk = null;
          var at = PLACES[here];
          if (at.locked && at.locked(w)) say(L(at.name) + '! ' + talkOf({talk: at.lockedTalk}));
          else say(L(at.name) + '! ' + L(at.about) + '.' + (YOUNG ? ' ' + L(WORDS.pressGo) : ''));
        }
      }
      if (scene === 'visit') visit.t += dt;
      else if (scene === 'mail') mail.t += dt;
      else if (scene === 'gate') gate.t += dt;
      else { var pl = placeOf(scene); if (pl && pl.step && w.s) pl.step(w, dt); }
    }
    function press(k) {
      idle = 0; nudges = 0;
      if (scene === 'map') mapKey(k);
      else if (scene === 'friend') { if (k === OK) { scene = 'map'; sound('pop'); } }
      else if (scene === 'visit') visitKey(k);
      else if (scene === 'mail') mailKey(k);
      else if (scene === 'gate') {
        var to = gateKey(gate, k);
        if (!to && YOUNG && k !== OK && gate.list.length) say(L(gate.list[gate.at].world.name) + '!');
        if (to) {
          store(); sound('whoosh'); say(fill(WORDS.offTo, L(worldOf(to).name)));
          travelling = to;
          if (api && api.close) api.close(); else { var go = travelling; travelling = null; self.travel(go, afterFn, guest || def.id); }
        }
      } else { var pl = placeOf(scene); if (pl && pl.key && w.s) pl.key(w, k); }
      return true;
    }
    /** Back: up one level. A place goes to the map; the map says false, so the screen closes. */
    function back() {
      if (scene === 'map') { store(); return false; }
      sound('step');
      var pl = placeOf(scene);
      if (pl && pl.back && w.s && pl.back(w)) return true;
      if (scene === 'mail') { for (var mi = 0; mi < mail.list.length; mi++) mail.list[mi].seen = true; mail = null; }
      visit = null; gate = null;
      store();
      toMap();
      return true;
    }

    // MARK: - Drawing the shared parts

    function particles() {
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        c.globalAlpha = Math.min(1, p.life / p.max * 1.6);
        if (p.k === 1) sparkle(p.x, p.y, p.s * 1.3, p.col);
        else if (p.k === 2) heart(p.x, p.y, p.s, p.col);
        else if (p.k === 3) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); }
        else disc(p.x, p.y, p.s / 2, p.col);
      }
      c.globalAlpha = 1;
      for (i = 0; i < floats.length; i++) {
        var f = floats[i], k = f.t / 1.2;
        c.globalAlpha = 1 - k * k;
        sparkle(f.x - 22, f.y - k * 70, 12, GOLD);
        text('+' + f.n, f.x - 4, f.y - k * 70, 26, ACCENT, 'left', '800', WHITE);
      }
      c.globalAlpha = 1;
    }
    function banner(cx, max) {
      if (!msg) return;
      cx = cx || W / 2; max = max || 1100;
      var a = Math.min(1, msg.t * 5, (3.6 - msg.t) * 2), size = 28, lines = wrap(msg.text, size, max - 90), i, bw = 0;
      for (i = 0; i < lines.length; i++) bw = Math.max(bw, width(lines[i], size, '800') + 90);
      var h = 22 + lines.length * 38, pop = 1 + Math.max(0, 0.15 - msg.t) * 2;
      c.save(); c.globalAlpha = Math.max(0, a); c.translate(cx, 16 + h / 2); c.scale(pop, pop);
      box(-bw / 2, -h / 2, bw, h, 30, 'rgba(255,255,255,0.95)');
      frame(-bw / 2, -h / 2, bw, h, 30, ACCENT, 4);
      sparkle(-bw / 2 + 30, 0, 12, ACCENT); sparkle(bw / 2 - 30, 0, 12, ACCENT);
      for (i = 0; i < lines.length; i++) text(lines[i], 0, (i - (lines.length - 1) / 2) * 38 + 1, size, TEXT, 'center', '800');
      c.restore();
    }
    function jar(x, y) {
      var nf = nextFriendAt(), prev = save.friends > 0 ? def.friends[save.friends - 1].at : 0, k = nf ? (save.coins - prev) / Math.max(1, nf - prev) : 1;
      box(x - 30, y - 50, 60, 76, 18, 'rgba(255,255,255,0.55)');
      c.save(); rr(x - 26, y - 44, 52, 66, 15); c.clip();
      var fy = y + 22 - 66 * Math.max(0, Math.min(1, k));
      c.fillStyle = SOFT; c.fillRect(x - 26, fy, 52, y + 22 - fy);
      for (var i = 0; i < 6; i++) sparkle(x - 16 + (i * 13) % 32, y + 14 - ((i * 17 + clock * 20) % 60), 4, WHITE);
      c.restore();
      box(x - 34, y - 58, 68, 14, 7, ACCENT);
      frame(x - 30, y - 50, 60, 76, 18, 'rgba(255,255,255,0.9)', 3);
      text(String(save.coins), x - 48, y - 18, 34, WHITE, 'right', '800', ACCENT);
      text(L(def.coin), x - 48, y + 14, 18, WHITE, 'right', '700', ACCENT);
    }
    function card(title, line2, helpText) {
      var tw = width(title, 32, '800'), cw = Math.min(1200, Math.max(620, tw + 200)), bounce = Math.sin(clock * 4) * 4;
      box(W / 2 - cw / 2, 18, cw, 176, 40, 'rgba(255,255,255,0.96)');
      frame(W / 2 - cw / 2, 18, cw, 176, 40, ACCENT, 6);
      star(W / 2 - Math.min(tw, cw - 160) / 2 - 50, 66 + bounce, 26, GOLD); star(W / 2 + Math.min(tw, cw - 160) / 2 + 50, 66 - bounce, 26, GOLD);
      text(title, W / 2, 68, 32, TEXT, 'center', '800');
      if (line2) text(line2, W / 2, 118, 26, ACCENT, 'center', '700');
      text(helpText, W / 2, 160, 20, '#6A6380', 'center', '600');
      msg = null;
    }
    function playerAt() {
      if (walk) {
        var a = PLACES[walk.from], b = PLACES[walk.to], k = walk.t;
        return {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k + 46 - Math.sin(k * Math.PI * 3) * 14 * (1 - k * 0.3), dir: b.x < a.x ? -1 : 1, moving: true};
      }
      return {x: PLACES[here].x, y: PLACES[here].y + 46, dir: 1, moving: false};
    }
    function drawMap(quiet) {
      var t = clock, i;
      def.drawMap(w);
      for (i = 1; i < save.friends && i < def.friends.length; i++) {
        var spot = def.friendSpots[i % def.friendSpots.length];
        def.drawFriend(w, i, spot[0], spot[1], 0.55, t + i);
      }
      if (def.friendSpots[0]) def.drawFriend(w, 0, def.friendSpots[0][0], def.friendSpots[0][1], 0.55, t);
      for (i = 0; i < PLACES.length; i++) {
        var p = PLACES[i], on = i === (walk ? walk.to : here), s = on ? 1.12 + Math.sin(t * 4) * 0.03 : 1;
        if (on) {
          oval(p.x, p.y + 30, 90, 26, 'rgba(255,255,255,0.6)');
          for (var k = 0; k < 6; k++) { var a = t * 1.6 + k * TAU / 6; sparkle(p.x + Math.cos(a) * 92, p.y - 30 + Math.sin(a) * 40, 9, k % 2 ? ACCENT : GOLD); }
        }
        c.save(); c.translate(p.x, p.y); c.scale(s, s);
        if (p.id === 'visit') { var waiting = 0; for (var nn = 0; nn < save.notes.length; nn++) if (!save.notes[nn].seen) waiting++; c.restore(); bigMailbox(p.x, p.y, t, waiting, ACCENT); continue; }
        else if (p.id === 'gate') gateArt(0, 4, 0.8, t);
        else def.drawPlace(w, p.id, t);
        c.restore();
      }
      var at = playerAt();
      if (!guest || !character(guest, at.x, at.y, 0.42, t, at.dir, at.moving)) def.drawPlayer(w, at.x, at.y, 0.42, t, at.dir, at.moving);
      var pl = PLACES[walk ? walk.to : here];
      box(20, 18, 420, 112, 26, 'rgba(255,255,255,0.9)');
      var dc = ['#3FA796', '#E8A33D', '#D85A30', '#378ADD'];
      for (i = 0; i < 4; i++) disc(46 + i * 18, 42, 6, dc[i]);
      text(L(def.title), 124, 42, 19, ACCENT, 'left', '800');
      text(L(pl.name), 40, 80, 30, TEXT, 'left', '800');
      text(L(pl.about), 40, 112, 18, '#6A6380', 'left', '600');
      jar(1220, 78);
      var nf = nextFriendAt();
      text(nf ? fill(WORDS.jar, nf - save.coins) : L(WORDS.jarFull), 1250, 136, 16, TEXT, 'right', '700', 'rgba(255,255,255,0.85)');
      particles();
      if (!quiet) { banner(760, 640); if (YOUNG) keys([{k: 'pad', pic: walkPic}, {k: 'ok', pic: goPic}]); else help(L(WORDS.mapHelp)); }
    }
    function walkPic(x, y) { oval(x - 9, y + 6, 9, 13, TEXT); oval(x + 9, y - 6, 9, 13, TEXT); }
    function goPic(x, y) { box(x - 18, y - 22, 36, 44, 16, ACCENT); disc(x + 8, y + 2, 3, WHITE); sparkle(x + 22, y - 18, 8, GOLD); }
    function dim() { c.fillStyle = 'rgba(30,20,60,0.45)'; c.fillRect(0, 0, W, H); }
    function noteCard(n, x, y, t) {
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.5) * 0.02);
      box(-300, -150, 600, 300, 34, '#FFFDF6');
      frame(-300, -150, 600, 300, 34, ACCENT, 6);
      var ls = wrap(L(def.notes[n.note] || def.notes[0]), 34, 380);
      for (var i = 0; i < ls.length; i++) text(ls[i], -70, (i - (ls.length - 1) / 2) * 44, 34, TEXT, 'center', '800');
      def.drawSticker(w, def.stickers[n.sticker] || def.stickers[0], 200, 0, 70);
      c.restore();
    }
    function drawVisit() {
      var v = visit, t = clock, i;
      if (v.step === 'pick') {
        drawMap(true); dim();
        box(W / 2 - 440, 130, 880, 440, 50, 'rgba(255,255,255,0.97)');
        frame(W / 2 - 440, 130, 880, 440, 50, ACCENT, 8);
        text(L(WORDS.whoseWorld), W / 2, 190, 32, TEXT, 'center', '800');
        var n = v.list.length + 1, gap = Math.min(190, 760 / n), x0 = W / 2 - (n - 1) * gap / 2;
        for (i = 0; i < n; i++) {
          var x = x0 + i * gap, on = i === v.at;
          if (on) { box(x - 84, 236, 168, 270, 30, SOFT); frame(x - 84, 236, 168, 270, 30, ACCENT, 4); }
          if (!i) {
            var un = 0; for (var u = 0; u < save.notes.length; u++) if (!save.notes[u].seen) un++;
            mailbox(x, 440, 1, t, un > 0, ACCENT);
            text(L(WORDS.myMail), x, 470, 16, TEXT, 'center', '800');
            text(fill(WORDS.notesN, save.notes.length), x, 494, 15, '#6A6380', 'center', '700');
          } else {
            var h = v.list[i - 1];
            def.drawPlayer(w, x, 440, 0.7, t + i, 1, false, h.save);
            text(h.person.name, x, 470, 20, TEXT, 'center', '800');
          }
        }
        if (!v.list.length) { var ls = wrap(L(WORDS.nobodyYet), 20, 360); for (i = 0; i < ls.length; i++) text(ls[i], W / 2 + 170, 330 + i * 30, 20, '#6A6380', 'center', '700'); }
        banner(); if (YOUNG) keys([{k: 'lr'}, {k: 'ok', pic: goPic}, {k: 'back'}]); else help(L(WORDS.visitHelp));
        return;
      }
      // In their world: what they have made, and the note being written.
      def.drawVisit(w, v.host.save, v.host.person.name, t);
      if (v.step === 'note' || v.step === 'sticker') {
        c.save(); c.translate(400, 400); c.scale(0.8, 0.8); noteCard({note: v.note, sticker: v.sticker}, 0, 0, t); c.restore();
        var what = v.step === 'note' ? L(WORDS.pickNote) : L(WORDS.pickSticker), ww = width(what, 24, '800') + 120;
        box(400 - ww / 2, 244, ww, 44, 22, WHITE);
        text('◀  ' + what + '  ▶', 400, 266, 24, ACCENT, 'center', '800');
        if (YOUNG) keys([{k: 'lr'}, {k: 'ok'}, {k: 'back'}]); else help(L(WORDS.noteHelp));
      } else {
        particles();
        card(fill(WORDS.noteLeft, v.host.person.name), L(CHEER[save.coins % CHEER.length]), L(WORDS.visitDone));
      }
      banner();
    }
    function drawMail() {
      var m = mail, t = clock;
      drawMap(true); dim();
      var n = m.list[m.at];
      text(fill(WORDS.noteFrom, n.from || L(WORDS.fromFamily)), W / 2, 130, 34, WHITE, 'center', '800', ACCENT);
      noteCard(n, W / 2, 370, t);
      text((m.at + 1) + ' / ' + m.list.length, W / 2, 560, 22, WHITE, 'center', '800');
      particles();
      if (YOUNG) keys([{k: 'ok'}, {k: 'back'}]); else help(L(WORDS.mailHelp));
    }
    function drawFriendScene() {
      drawMap(true); dim();
      var f = def.friends[newFriend];
      box(W / 2 - 340, 110, 680, 500, 50, 'rgba(255,255,255,0.97)');
      frame(W / 2 - 340, 110, 680, 500, 50, ACCENT, 8);
      text(L(WORDS.newFriend), W / 2, 170, 32, TEXT, 'center', '800');
      def.drawFriend(w, newFriend, W / 2, 440, 1.8, clock);
      text(f.name, W / 2, 516, 44, ACCENT, 'center', '800');
      text(L(f.kind), W / 2, 560, 24, '#6A6380', 'center', '700');
      particles();
      if (YOUNG) keys([{k: 'ok'}]); else help(L(WORDS.carryOn));
    }
    function render() {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      if (scene === 'map') drawMap();
      else if (scene === 'friend') drawFriendScene();
      else if (scene === 'visit') drawVisit();
      else if (scene === 'mail') drawMail();
      else if (scene === 'gate') { drawMap(true); drawGate(c, gate, clock, YOUNG); banner(); }
      else { var pl = placeOf(scene); if (pl && pl.draw && w.s) pl.draw(w); }
    }

    // MARK: - The screen

    var live = false, last = 0, canvas = null, ctxOwn = null;
    var raf = window.requestAnimationFrame || window.webkitRequestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
    function isBack(k) { return k === 27 || k === 8 || k === 4 || k === 461 || k === 10009 || (window.TV && TV.keys && k === TV.keys.back); }
    function loop(nowT) {
      if (!live) return;
      nowT = nowT || Date.now();
      var dt = last ? Math.min(0.05, Math.max(0, (nowT - last) / 1000)) : 0.016;
      last = nowT;
      step(dt);
      if (ctxOwn) { c = ctxOwn; render(); }
      raf(loop);
    }
    function begin(start, as) {
      guest = as && as !== def.id && worldOf(as) ? as : null;
      save = load();
      house = null;
      if (window.Link) Link.world(def.id, hearHouse);
      seed = (Date.now() % 100000) + 7;
      scene = 'map'; here = 0; walk = null; visit = null; mail = null; gate = null; parts = []; floats = []; pending = 0; newFriend = -1; clock = 0; w.s = null;
      save.friends = Math.max(save.friends, friendsFor(save.coins));
      var hello = def.hello[Math.floor(rnd() * def.hello.length)];
      say(fill(hello, playerName()));
      if (start && placeOf(start)) { for (var i = 0; i < PLACES.length; i++) if (PLACES[i].id === start) here = i; enter(PLACES[here]); }
      else if (openMail(true)) here = PLACES.length - 2;
    }
    function open(start, after, as) {
      begin(start, as);
      last = 0; travelling = null; afterFn = after;
      api = UI.open({
        cls: 'bt-world ' + (def.cls || ''),
        build: function (layer) {
          canvas = document.createElement('canvas');
          canvas.width = W; canvas.height = H; canvas.className = 'wk-canvas';
          layer.appendChild(canvas);
          ctxOwn = canvas.getContext('2d');
        },
        key: function (k) { if (isBack(k)) return false; return press(k); },
        back: back,
        closed: function () {
          store(); live = false; ctxOwn = null; canvas = null; api = null;
          var go = travelling; travelling = null;
          if (go && self.travel(go, after, guest || def.id)) return;
          hush();
          if (typeof after === 'function') after();
        }
      });
      live = true;
      sound('chime');
      raf(loop);
    }

    return {open: open, rules: {def: def, PLACES: PLACES, WORDS: WORDS, CHEERS: CHEER, KIND: KIND, keyOf: keyOf, tidy: tidy, friendsFor: friendsFor,
      begin: begin, press: press, back: back, step: step, render: function () { render(); },
      useContext: function (ctx) { c = ctx; ctxOwn = null; },
      state: function () { return {scene: scene, here: here, save: save, key: saveKey, walking: !!walk, place: w.s, visit: visit, mail: mail, gate: gate, travelling: travelling, said: msg ? msg.text : '', guest: guest}; }}};
  }

  /** The Rainbow Gate's picture on another world's map (Candy Land), drawn on ctx. */
  function gateOn(ctx, x, y, s, t) { var keep = c; c = ctx; gateArt(x, y, s, t); c = keep; }

  var self = {make: make, gateOn: gateOn, worlds: WORLDS, worldOf: worldOf, keyFor: keyFor, unseen: unseen, words: WORDS, cheers: CHEERS, kind: KIND,
    openGate: openGate, gateKey: gateKey, drawGate: drawGate, travel: travel, draw: D, sound: sound, note: note,
    character: characterOn};
  return self;
})();
