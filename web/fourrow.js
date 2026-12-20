/*
 * Four in a row (ADR 0117): drop your discs in turn and get four in a line, across, up or slanting. Three ways to play,
 * each one big picture to pick: against Kea the robot, two of you here passing the remote, or against another TV in
 * the house (the kids in different rooms), through Beyond Family (link.js). Made for children who can't read yet:
 * everything is said out loud, the players are colours, and the only buttons are the arrows and OK.
 *
 * Another TV: press the TV picture on both TVs. The first one waits, the second joins it, whoever pressed first. Both
 * TVs check every move by the same rules, so neither can cheat the other. Leaving on either TV ends it for both.
 * Nothing is kept but a win on the family scoreboard. Google TV runs this same file in TableActivity's WebView (start
 * "fourrow"). Plain ES5: one canvas, plain shapes, no emoji font needed.
 */
var FourRow = (function () {
  'use strict';

  var W = 1280, H = 720, COLS = 7, ROWS = 6;
  var INK = '#0D0C18', PAPER = '#F7F6F2', MOSS = '#2F7D6D', BLUE = '#378ADD', LILAC = '#9E7BFF';
  var DISCS = ['#E2483D', '#F5C842'], DISC_DARK = ['#A82E25', '#C99A1C'];
  var LEFT = 37, UP = 38, RIGHT = 39, DOWN = 40, OK = 13;
  var LANG = {pt: 0, en: 1, es: 2, de: 3, ru: 4};
  function L(t) { return t[LANG[window.I18N ? I18N.lang : 'en']] || t[1]; }
  function fill(t, a) { return L(t).replace('{n}', a); }

  // MARK: - Words, in all five languages

  var WORDS = {
    name: ['Quatro em linha', 'Four in a row', 'Cuatro en raya', 'Vier gewinnt', 'Четыре в ряд'],
    robot: ['Jogar com o Kea', 'Play Kea the robot', 'Jugar con Kea', 'Gegen Kea spielen', 'Играть с Кеа'],
    here: ['Nós dois aqui', 'Two of us here', 'Los dos aquí', 'Wir zwei hier', 'Вдвоём здесь'],
    tv: ['Jogar com outra TV', 'Play another TV', 'Jugar con otra tele', 'Gegen einen anderen Fernseher', 'Играть с другим телевизором'],
    pick: ['Como vamos jogar? Setas para escolher, OK para começar.', 'How shall we play? Arrows to pick, OK to start.', '¿Cómo jugamos? Flechas para elegir, OK para empezar.', 'Wie spielen wir? Pfeile zum Wählen, OK zum Starten.', 'Как играем? Стрелки выбирают, OK начинает.'],
    notLinked: ['Para jogar com outra TV, um adulto liga esta TV ao Beyond Family nas Configurações.', 'To play another TV, a grown-up links this TV to Beyond Family in Settings.', 'Para jugar con otra tele, un adulto conecta esta tele a Beyond Family en Ajustes.', 'Für ein Spiel gegen einen anderen Fernseher verbindet ein Erwachsener diesen Fernseher in den Einstellungen mit Beyond Family.', 'Чтобы играть с другим телевизором, взрослый подключает этот телевизор к Beyond Family в настройках.'],
    waiting: ['Esperando a outra TV. Lá, escolha Quatro em linha e a figura da TV.', 'Waiting for the other TV. Over there, pick Four in a row and the TV picture.', 'Esperando a la otra tele. Allí, elige Cuatro en raya y el dibujo de la tele.', 'Warte auf den anderen Fernseher. Dort Vier gewinnt und das Fernseher-Bild wählen.', 'Ждём другой телевизор. Там выберите «Четыре в ряд» и картинку с телевизором.'],
    joining: ['Entrando no jogo de {n}!', 'Joining {n}\'s game!', '¡Entrando en el juego de {n}!', 'Wir spielen mit {n}!', 'Присоединяемся к игре: {n}!'],
    against: ['Você contra {n}!', 'You\'re playing {n}!', '¡Juegas contra {n}!', 'Du spielst gegen {n}!', 'Вы играете с: {n}!'],
    yourTurn: ['Sua vez, {n}! Setas para mover, OK para soltar.', 'Your turn, {n}! Arrows to move, OK to drop.', '¡Te toca, {n}! Flechas para mover, OK para soltar.', 'Du bist dran, {n}! Pfeile bewegen, OK lässt fallen.', 'Твой ход, {n}! Стрелки двигают, OK бросает.'],
    theirTurn: ['Vez de {n}.', '{n}\'s turn.', 'Le toca a {n}.', '{n} ist dran.', 'Ходит: {n}.'],
    thinking: ['O Kea está pensando...', 'Kea is thinking...', 'Kea está pensando...', 'Kea denkt nach...', 'Кеа думает...'],
    wins: ['{n} ganhou! Quatro em linha!', '{n} wins! Four in a row!', '¡{n} gana! ¡Cuatro en raya!', '{n} gewinnt! Vier in einer Reihe!', '{n} победил! Четыре в ряд!'],
    draw: ['Empate! O tabuleiro encheu. Bem jogado, vocês dois!', 'A draw! The board is full. Well played, both of you!', '¡Empate! El tablero está lleno. ¡Bien jugado los dos!', 'Unentschieden! Das Brett ist voll. Gut gespielt, ihr beide!', 'Ничья! Поле заполнено. Отлично сыграли оба!'],
    again: ['OK para jogar de novo. Voltar para sair.', 'OK to play again. Back to leave.', 'OK para jugar otra vez. Atrás para salir.', 'OK für noch eine Runde. Zurück zum Verlassen.', 'OK, чтобы сыграть ещё. «Назад», чтобы выйти.'],
    full: ['Essa coluna está cheia. Tente outra!', 'That one is full. Try another!', 'Esa está llena. ¡Prueba otra!', 'Die ist voll. Probier eine andere!', 'Этот столбик полон. Попробуй другой!'],
    left: ['A outra TV saiu do jogo.', 'The other TV left the game.', 'La otra tele salió del juego.', 'Der andere Fernseher hat das Spiel verlassen.', 'Другой телевизор вышел из игры.'],
    noReach: ['Não deu para falar com a outra TV. Tente de novo daqui a pouco.', 'Couldn\'t reach the other TV. Try again in a little while.', 'No se pudo conectar con la otra tele. Inténtalo en un ratito.', 'Der andere Fernseher war nicht erreichbar. Versuch es gleich nochmal.', 'Не удалось связаться с другим телевизором. Попробуйте чуть позже.'],
    okBack: ['OK para voltar.', 'OK to go back.', 'OK para volver.', 'OK zum Zurückgehen.', 'OK, чтобы вернуться.'],
    you: ['Você', 'You', 'Tú', 'Du', 'Ты'],
    player2: ['Jogador 2', 'Player 2', 'Jugador 2', 'Spieler 2', 'Игрок 2'],
    otherTv: ['Outra TV', 'The other TV', 'La otra tele', 'Der andere Fernseher', 'Другой телевизор'],
    kea: ['Kea', 'Kea', 'Kea', 'Kea', 'Кеа'],
    cheer: ['Que jogada!', 'What a move!', '¡Qué jugada!', 'Was für ein Zug!', 'Какой ход!']
  };

  // MARK: - The rules, without a screen (tests/fourrow.test.js)

  /** An empty board: board[col][row], row 0 at the bottom, -1 empty or the side (0 or 1). */
  function empty() { var b = []; for (var c = 0; c < COLS; c++) { b.push([]); for (var r = 0; r < ROWS; r++) b[c].push(-1); } return b; }
  /** The row a disc lands in, or -1 when the column is full (or isn't one). */
  function landing(b, col) { if (col < 0 || col >= COLS || col !== Math.floor(col)) return -1; for (var r = 0; r < ROWS; r++) if (b[col][r] < 0) return r; return -1; }
  function drop(b, col, side) { var r = landing(b, col); if (r >= 0) b[col][r] = side; return r; }
  function full(b) { for (var c = 0; c < COLS; c++) if (landing(b, c) >= 0) return false; return true; }
  /** The four in a line, as [[col, row] x4], or null. */
  function line(b) {
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (var c = 0; c < COLS; c++) for (var r = 0; r < ROWS; r++) {
      var s = b[c][r];
      if (s < 0) continue;
      for (var d = 0; d < dirs.length; d++) {
        var cells = [[c, r]], ok = true;
        for (var k = 1; k < 4 && ok; k++) {
          var cc = c + dirs[d][0] * k, rr = r + dirs[d][1] * k;
          if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS || b[cc][rr] !== s) ok = false; else cells.push([cc, rr]);
        }
        if (ok) return cells;
      }
    }
    return null;
  }
  function copy(b) { var o = []; for (var c = 0; c < COLS; c++) o.push(b[c].slice()); return o; }
  function winsWith(b, col, side) { var t = copy(b); return drop(t, col, side) >= 0 && !!line(t); }
  /**
   * Kea's move: win if it can, stop yours if it must, never hand you a win on top, else near the middle. A friendly
   * robot: now and then (gentle, 0 to 1) it just picks somewhere, so a young player can beat it.
   */
  function robot(b, me, rnd, gentle) {
    var you = 1 - me, c, open = [];
    for (c = 0; c < COLS; c++) if (landing(b, c) >= 0) open.push(c);
    if (!open.length) return -1;
    for (c = 0; c < open.length; c++) if (winsWith(b, open[c], me)) return open[c];
    if (rnd() < (gentle || 0)) return open[Math.floor(rnd() * open.length)];
    for (c = 0; c < open.length; c++) if (winsWith(b, open[c], you)) return open[c];
    var safe = [];
    for (c = 0; c < open.length; c++) {
      var t = copy(b); drop(t, open[c], me);
      if (!(landing(t, open[c]) >= 0 && winsWith(t, open[c], you))) safe.push(open[c]);
    }
    var pool = safe.length ? safe : open, best = pool[0], bestScore = -99;
    for (c = 0; c < pool.length; c++) {
      var score = 3 - Math.abs(pool[c] - 3) + rnd() * 1.5;
      if (score > bestScore) { bestScore = score; best = pool[c]; }
    }
    return best;
  }
  /** Whose turn it is: the starter, then each in turn. */
  function turnOf(b, starter) { var n = 0; for (var c = 0; c < COLS; c++) for (var r = 0; r < ROWS; r++) if (b[c][r] >= 0) n++; return (starter + n) % 2; }

  // MARK: - Saying it out loud

  function speak(text) {
    try {
      var sp = window.speechSynthesis, U = window.SpeechSynthesisUtterance;
      if (!sp || !U) return;
      sp.cancel();
      var u = new U(text), lang = window.I18N ? I18N.lang : 'en';
      u.lang = {pt: 'pt-BR', en: 'en-NZ', es: 'es-ES', de: 'de-DE', ru: 'ru-RU'}[lang] || 'en-NZ';
      u.pitch = 1.15; u.rate = 0.95; u.volume = 0.9;
      sp.speak(u);
    } catch (e) {}
  }
  function hush() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} }
  function sfx(kind) { try { if (window.Sfx) Sfx.play(kind); } catch (e) {} }

  // MARK: - The game

  var g = null, msg = '', seed = 11, stopWatch = null, lookTimer = null;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function say(t) { msg = t; speak(t); }
  function who() { try { return (window.Scores && Scores.who()) || (window.Profiles && Profiles.current()) || null; } catch (e) { return null; } }
  function myName() { var p = who(); return p && p.name && !p.together ? p.name : L(WORDS.you); }

  var MODES = ['robot', 'here', 'tv'];
  function fresh() { return {scene: 'pick', pick: 0, mode: '', board: empty(), cursor: 3, starter: 0, round: 0, names: ['', ''], me: 0, win: null, falling: null, t: 0, match: null, role: '', confetti: []}; }

  function pickKey(k) {
    if (k === LEFT || k === UP) { g.pick = (g.pick + 2) % 3; sfx('move'); say(L(WORDS[MODES[g.pick]])); }
    else if (k === RIGHT || k === DOWN) { g.pick = (g.pick + 1) % 3; sfx('move'); say(L(WORDS[MODES[g.pick]])); }
    else if (k === OK) start(MODES[g.pick]);
  }

  function start(mode) {
    g.mode = mode;
    if (mode === 'robot') { g.names = [myName(), L(WORDS.kea)]; g.me = 0; newRound(0); return; }
    if (mode === 'here') { var n = myName(); g.names = [n === L(WORDS.you) ? L(WORDS.you) : n, L(WORDS.player2)]; newRound(0); return; }
    // Another TV.
    if (!window.Link || !Link.ready()) { g.scene = 'note'; say(L(WORDS.notLinked)); return; }
    g.scene = 'wait'; g.t = 0;
    say(L(WORDS.waiting));
    Link.play.list('fourrow', function (err, res) {
      if (!g || g.scene !== 'wait') return;
      if (err) { trouble(); return; }
      var open = res && res.games || [];
      if (open.length) join(open[0]); else host();
    });
  }
  function trouble() { if (!g) return; endWatch(); g.scene = 'note'; say(L(WORDS.noReach)); }
  /** Opens a game here and waits. If another TV opened one at the same moment, the one with the bigger id joins the other. */
  function host() {
    Link.play.host('fourrow', who(), function (err, m) {
      if (!g || g.scene !== 'wait') { if (!err && m) Link.play.end(m.id); return; }
      if (err || !m) { trouble(); return; }
      g.match = m.id; g.role = 'host'; g.me = 0;
      watch();
      (function look() {
        lookTimer = setTimeout(function () {
          if (!g || g.scene !== 'wait' || g.role !== 'host') return;
          Link.play.list('fourrow', function (e, res) {
            if (!g || g.scene !== 'wait' || g.role !== 'host') return;
            var other = !e && res && res.games && res.games[0];
            if (other && other.id < g.match) { var mine = g.match; endWatch(); Link.play.end(mine); g.match = null; join(other); return; }
            look();
          });
        }, 3000);
      })();
    });
  }
  function join(game) {
    say(fill(WORDS.joining, game.host || L(WORDS.otherTv)));
    Link.play.join(game.id, who(), function (err, m) {
      if (!g || g.scene !== 'wait') return;
      if (err || !m) { host(); return; }
      g.match = m.id; g.role = 'guest'; g.me = 1;
      g.names = [m.host || L(WORDS.otherTv), m.guest || myName()];
      watch();
      newRound(0);
    });
  }
  function endWatch() { if (stopWatch) stopWatch(); stopWatch = null; clearTimeout(lookTimer); }
  function watch() {
    endWatch();
    var id = g.match;
    stopWatch = Link.play.watch(id, function (m) {
      if (!g || g.match !== id) return;
      if (m.state === 'on' && g.scene === 'wait' && g.role === 'host') {
        clearTimeout(lookTimer);
        g.names = [m.host || myName(), m.guest || L(WORDS.otherTv)];
        newRound(0);
        say(fill(WORDS.against, g.names[1]) + ' ' + turnWords());
      }
      for (var i = 0; i < (m.moves || []).length; i++) heard(m.moves[i]);
      if (m.state === 'over' && g.scene !== 'pick') { endWatch(); g.match = null; g.scene = 'note'; say(L(WORDS.left)); }
    });
  }
  /** A move from the other TV, checked by the same rules: the right round, their turn, a column with room. */
  function heard(mv) {
    if (!mv || mv.by === g.role || !mv.move) return;
    var m = mv.move, side = g.role === 'host' ? 1 : 0;
    if (typeof m.again === 'number') { if (m.again === g.round + 1 && g.scene === 'over') newRound(m.again); return; }
    if (m.round !== g.round || g.scene !== 'play' || g.falling || turnOf(g.board, g.starter) !== side) return;
    place(m.col, side);
  }

  function newRound(round) {
    g.board = empty(); g.round = round; g.starter = round % 2; g.win = null; g.falling = null; g.cursor = 3; g.confetti = [];
    g.scene = 'play';
    say(turnWords());
    if (g.mode === 'robot' && turnOf(g.board, g.starter) === 1) robotSoon();
  }
  function mine(side) { return g.mode === 'here' || side === g.me; }
  function turnWords() {
    var side = turnOf(g.board, g.starter);
    if (g.mode === 'robot' && side === 1) return L(WORDS.thinking);
    return mine(side) ? fill(WORDS.yourTurn, g.names[side]) : fill(WORDS.theirTurn, g.names[side]);
  }
  var robotTimer = null;
  function robotSoon() {
    clearTimeout(robotTimer);
    robotTimer = setTimeout(function () {
      if (!g || g.scene !== 'play' || g.mode !== 'robot' || g.falling) return;
      place(robot(g.board, 1, rnd, 0.3), 1);
    }, 900);
  }

  function playKey(k) {
    var side = turnOf(g.board, g.starter);
    if (!mine(side) || g.falling) return;
    if (k === LEFT) { g.cursor = (g.cursor + COLS - 1) % COLS; sfx('move'); }
    else if (k === RIGHT) { g.cursor = (g.cursor + 1) % COLS; sfx('move'); }
    else if (k === OK || k === DOWN) {
      if (landing(g.board, g.cursor) < 0) { say(L(WORDS.full)); return; }
      var col = g.cursor;
      if (g.mode === 'tv') send({col: col, round: g.round});
      place(col, side);
    }
  }
  /** Sends a move to the other TV, once more if two crossed. */
  function send(move, again) {
    var id = g.match;
    Link.play.move(id, move, function (err) {
      if (err && err.status === 409 && !again && g && g.match === id) setTimeout(function () { send(move, true); }, 300);
    });
  }
  /** A disc falls into col for side, then the rules look at the board. */
  function place(col, side) {
    var row = landing(g.board, col);
    if (row < 0) return;
    g.falling = {col: col, row: row, side: side, y: -1, v: 0};
    sfx('pop');
  }
  function landed() {
    var f = g.falling;
    g.falling = null;
    g.board[f.col][f.row] = f.side;
    var four = line(g.board);
    if (four) {
      g.win = four; g.scene = 'over';
      sfx('win');
      for (var i = 0; i < 80; i++) g.confetti.push({x: 640 + (rnd() - 0.5) * 300, y: 300, vx: (rnd() - 0.5) * 600, vy: -200 - rnd() * 400, c: [DISCS[0], DISCS[1], MOSS, BLUE, LILAC][i % 5]});
      say(fill(WORDS.wins, g.names[f.side]) + ' ' + L(WORDS.again));
      // A win against the robot or another TV goes on the family scoreboard (3 points, like any game won).
      if (g.mode !== 'here' && f.side === g.me && window.Scores && Scores.solo) Scores.solo('fourrow', 3);
      return;
    }
    if (full(g.board)) { g.scene = 'over'; say(L(WORDS.draw) + ' ' + L(WORDS.again)); return; }
    say(turnWords());
    if (g.mode === 'robot' && turnOf(g.board, g.starter) === 1) robotSoon();
  }

  function overKey(k) {
    if (k !== OK) return;
    var next = g.round + 1;
    if (g.mode === 'tv') send({again: next});
    newRound(next);
  }

  function press(k) {
    if (!g) return;
    if (g.scene === 'pick') pickKey(k);
    else if (g.scene === 'play') playKey(k);
    else if (g.scene === 'over') overKey(k);
    else if (g.scene === 'note' && k === OK) toPick();
  }
  function toPick() {
    if (g.match) Link.play.end(g.match);
    endWatch(); clearTimeout(robotTimer);
    var keep = g.pick;
    g = fresh(); g.pick = keep;
    say(L(WORDS.pick));
  }
  /** Back: from a game to the three pictures (ending a two-TV game for both), from there out of the game. */
  function back() {
    if (!g) return false;
    if (g.scene === 'pick') return false;
    toPick();
    return true;
  }

  function step(dt) {
    if (!g) return;
    g.t += dt;
    var f = g.falling;
    if (f) {
      f.v += 40 * dt; f.y += f.v * dt;
      if (f.y >= ROWS - 1 - f.row) landed();
    }
    for (var i = g.confetti.length - 1; i >= 0; i--) {
      var p = g.confetti[i];
      p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > H + 40) g.confetti.splice(i, 1);
    }
  }

  // MARK: - Drawing

  var c = null;
  function circle(x, y, r, fillC) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fillC; c.fill(); }
  function rr(x, y, w, h, r, fillC) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y); c.closePath(); c.fillStyle = fillC; c.fill();
  }
  function text(t, x, y, size, colour, align, weight) {
    c.font = (weight || '700') + ' ' + size + 'px Sora, Inter, Arial, sans-serif';
    c.fillStyle = colour; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.fillText(t, x, y);
  }
  function disc(x, y, r, side) { circle(x, y + 3, r, DISC_DARK[side]); circle(x, y, r, DISCS[side]); circle(x - r * 0.3, y - r * 0.3, r * 0.25, 'rgba(255,255,255,0.35)'); }
  /** The three ways to play, as pictures: a robot, two discs side by side, two TVs. */
  function picture(i, x, y, s) {
    if (i === 0) {
      rr(x - 50 * s, y - 46 * s, 100 * s, 86 * s, 18 * s, '#B9C2CF');
      circle(x - 22 * s, y - 8 * s, 12 * s, INK); circle(x + 22 * s, y - 8 * s, 12 * s, INK);
      circle(x - 22 * s, y - 8 * s, 5 * s, '#7FD8BE'); circle(x + 22 * s, y - 8 * s, 5 * s, '#7FD8BE');
      rr(x - 24 * s, y + 18 * s, 48 * s, 8 * s, 4 * s, INK);
      c.fillStyle = '#B9C2CF'; c.fillRect(x - 3 * s, y - 66 * s, 6 * s, 20 * s); circle(x, y - 70 * s, 9 * s, DISCS[0]);
    } else if (i === 1) {
      disc(x - 34 * s, y, 34 * s, 0); disc(x + 34 * s, y, 34 * s, 1);
    } else {
      for (var t = 0; t < 2; t++) {
        var tx = x + (t ? 40 : -40) * s;
        rr(tx - 34 * s, y - 34 * s, 68 * s, 48 * s, 8 * s, INK);
        rr(tx - 28 * s, y - 28 * s, 56 * s, 36 * s, 5 * s, t ? DISCS[1] : DISCS[0]);
        c.fillStyle = INK; c.fillRect(tx - 4 * s, y + 14 * s, 8 * s, 12 * s); c.fillRect(tx - 16 * s, y + 24 * s, 32 * s, 5 * s);
      }
      // The two talk to each other: three dots between them.
      for (var d = 0; d < 3; d++) circle(x - 14 * s + d * 14 * s, y - 52 * s, 4 * s, PAPER);
    }
  }
  function drawPick() {
    text(L(WORDS.name), W / 2, 90, 56, PAPER, 'center', '800');
    for (var i = 0; i < 3; i++) {
      var x = 240 + i * 400, y = 370, on = g.pick === i, s = on ? 1.15 : 1;
      rr(x - 165 * s, y - 150 * s, 330 * s, 300 * s, 34 * s, on ? MOSS : '#24213D');
      if (on) { c.strokeStyle = PAPER; c.lineWidth = 6; c.stroke(); }
      picture(i, x, y - 30 * s, 1.3 * s);
      text(L(WORDS[MODES[i]]), x, y + 100 * s, 28, PAPER, 'center', '700');
    }
    text(L(WORDS.pick), W / 2, 640, 26, 'rgba(247,246,242,0.7)', 'center', '600');
  }
  var CELL = 84, BX = (W - COLS * CELL) / 2, BY = 128;
  function cellX(col) { return BX + col * CELL + CELL / 2; }
  function cellY(row) { return BY + (ROWS - 1 - row) * CELL + CELL / 2; }
  function drawBoard() {
    var side = turnOf(g.board, g.starter);
    // The players: a big disc in their colour with their name, the one whose turn it is lit up.
    for (var p = 0; p < 2; p++) {
      var px = p ? W - 140 : 140, lit = g.scene === 'play' && side === p;
      rr(px - 110, 230, 220, 220, 30, lit ? 'rgba(247,246,242,0.14)' : 'rgba(247,246,242,0.04)');
      disc(px, 310, lit ? 52 + Math.sin(g.t * 5) * 4 : 46, p);
      text(g.names[p] || '', px, 400, 26, PAPER, 'center', '700');
    }
    rr(BX - 18, BY - 18, COLS * CELL + 36, ROWS * CELL + 36, 28, BLUE);
    for (var col = 0; col < COLS; col++) for (var row = 0; row < ROWS; row++) {
      var s0 = g.board[col][row];
      if (s0 >= 0) disc(cellX(col), cellY(row), 34, s0); else circle(cellX(col), cellY(row), 34, '#14122A');
    }
    var f = g.falling;
    if (f) disc(cellX(f.col), BY - CELL / 2 + (f.y + 1) * CELL, 34, f.side);
    if (g.scene === 'play' && !f && mine(side)) {
      var bob = Math.sin(g.t * 6) * 5;
      disc(cellX(g.cursor), BY - 58 + bob, 34, side);
      c.fillStyle = PAPER; c.beginPath(); c.moveTo(cellX(g.cursor) - 12, BY - 16); c.lineTo(cellX(g.cursor) + 12, BY - 16); c.lineTo(cellX(g.cursor), BY - 4); c.fill();
    }
    if (g.win) for (var w = 0; w < g.win.length; w++) {
      c.strokeStyle = PAPER; c.lineWidth = 7; c.beginPath(); c.arc(cellX(g.win[w][0]), cellY(g.win[w][1]), 38 + Math.sin(g.t * 8) * 3, 0, Math.PI * 2); c.stroke();
    }
    for (var i = 0; i < g.confetti.length; i++) { var q = g.confetti[i]; c.fillStyle = q.c; c.fillRect(q.x, q.y, 12, 8); }
  }
  function drawNote() {
    picture(2, W / 2, 260, 1.6);
    wrap(msg, W / 2, 430, 34, 980);
    text(L(WORDS.okBack), W / 2, 600, 26, 'rgba(247,246,242,0.7)', 'center', '600');
  }
  function drawWait() {
    picture(2, W / 2, 250, 1.6 + Math.sin(g.t * 3) * 0.05);
    for (var d = 0; d < 3; d++) circle(W / 2 - 30 + d * 30, 360, 9, Math.floor(g.t * 3) % 3 === d ? PAPER : 'rgba(247,246,242,0.3)');
    wrap(L(WORDS.waiting), W / 2, 450, 32, 980);
  }
  function wrap(t, x, y, size, width) {
    c.font = '700 ' + size + 'px Sora, Inter, Arial, sans-serif';
    var words = String(t).split(' '), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var tryLine = cur ? cur + ' ' + words[i] : words[i];
      if (c.measureText(tryLine).width > width && cur) { lines.push(cur); cur = words[i]; } else cur = tryLine;
    }
    if (cur) lines.push(cur);
    for (var j = 0; j < lines.length; j++) text(lines[j], x, y + j * size * 1.3, size, PAPER, 'center', '700');
  }
  function render() {
    if (!c || !g) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = INK; c.fillRect(0, 0, W, H);
    if (g.scene === 'pick') drawPick();
    else if (g.scene === 'wait') drawWait();
    else if (g.scene === 'note') drawNote();
    else {
      drawBoard();
      text(msg, W / 2, 692, 26, 'rgba(247,246,242,0.85)', 'center', '600');
    }
  }

  // MARK: - On the TV

  var live = false, last = 0, ctxOwn = null;
  var raf = window.requestAnimationFrame || window.webkitRequestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  function isBack(k) { return k === 27 || k === 8 || k === 4 || k === 461 || k === 10009 || (window.TV && TV.keys && k === TV.keys.back); }
  function loop(t) {
    if (!live) return;
    t = t || Date.now();
    var dt = last ? Math.min(0.05, Math.max(0, (t - last) / 1000)) : 0.016;
    last = t;
    step(dt);
    if (ctxOwn) { c = ctxOwn; render(); }
    raf(loop);
  }
  function begin() { g = fresh(); seed = (Date.now() % 100000) + 11; say(L(WORDS.pick)); }
  function open(after) {
    begin();
    last = 0;
    UI.open({
      cls: 'bt-world bt-fourrow',
      build: function (layer) {
        var canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H; canvas.className = 'wk-canvas';
        layer.appendChild(canvas);
        ctxOwn = canvas.getContext('2d');
      },
      key: function (k) { if (isBack(k)) return false; press(k); return true; },
      back: back,
      closed: function () {
        if (g && g.match && window.Link) Link.play.end(g.match);
        endWatch(); clearTimeout(robotTimer);
        live = false; ctxOwn = null; g = null; hush();
        if (typeof after === 'function') after();
      }
    });
    live = true;
    raf(loop);
  }

  return {open: open, rules: {empty: empty, landing: landing, drop: drop, full: full, line: line, robot: robot, turnOf: turnOf, WORDS: WORDS, COLS: COLS, ROWS: ROWS,
    begin: begin, press: press, back: back, step: step, render: render, useContext: function (ctx) { c = ctx; ctxOwn = null; },
    state: function () { return g; }, said: function () { return msg; }}};
})();
if (typeof module !== 'undefined') module.exports = FourRow;
