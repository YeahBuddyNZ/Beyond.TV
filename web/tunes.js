/*
 * Talia's Music World (ADR 0113): a world of music, walked with the remote like Candy Land, and joined to the other
 * kids' worlds by the Rainbow Gate (worldkit.js, ADR 0111). Four places of its own:
 *  - Piano Pond: eight lily pads are the keys. Free play, or follow a glowing pad through an old favourite (Twinkle
 *    Twinkle, Mary Had a Little Lamb, Hot Cross Buns, Ode to Joy, Row Row Row Your Boat, all long out of copyright);
 *  - the Drum Hut: beats come down three lanes, ◀ boom, OK clap, ▶ tss. A beat missed just goes by;
 *  - the Song Maker: eight steps and five notes that always sound nice together, looping; your song is kept;
 *  - the Star Stage: you sing your song to a crowd of your friends, with lights and a pose on OK.
 * Plus Visit (someone's stage and song, and a kind note), the mailbox and the Rainbow Gate. No losing, no game over:
 * gold notes only go up and bring new friends. Saved on this TV only (btv.tunes.<id>). Public copy calls it Music World.
 */
var Tunes = (function () {
  'use strict';

  var INK = '#2A2440', WHITE = '#FFFFFF', GOLD = '#FFC93C', PINK = '#FF6FB5', LILAC = '#9E7BFF', SKIN = '#F2C7A5';
  var RAINBOW = ['#FF5A5A', '#FF9F43', '#FFD84A', '#4CD97B', '#4CA8FF', '#9E7BFF', '#FF6FB5', '#FFFFFF'];
  // C major, middle C up to the next C, for the pond; the pentatonic five for the Song Maker (never a sour note).
  var PITCH = [262, 294, 330, 349, 392, 440, 494, 523];
  var NOTE_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'];
  var PENTA = [523, 440, 392, 330, 294];
  var SOUNDS = ['triangle', 'sine', 'square'];

  // MARK: - Words

  var TITLE = ['O Mundo da Música da Talia', 'Talia\'s Music World', 'El Mundo de la Música de Talia', 'Talias Musikwelt', 'Музыкальный мир Талии'];
  var COIN = ['Notas de ouro', 'Gold notes', 'Notas de oro', 'Goldnoten', 'Золотые ноты'];
  var HELLO = [
    ['Kia ora, {n}! Vamos fazer música?', 'Kia ora, {n}! Shall we make some music?', '¡Kia ora, {n}! ¿Hacemos música?', 'Kia ora, {n}! Machen wir Musik?', 'Киа ора, {n}! Займёмся музыкой?'],
    ['Oi, {n}! O palco está pronto para você!', 'Hi {n}! The stage is ready for you!', '¡Hola, {n}! ¡El escenario te espera!', 'Hallo {n}! Die Bühne ist bereit für dich!', 'Привет, {n}! Сцена ждёт тебя!'],
    ['Bem-vinda de volta, estrela {n}!', 'Welcome back, superstar {n}!', '¡Bienvenida otra vez, estrella {n}!', 'Willkommen zurück, Superstar {n}!', 'С возвращением, звезда {n}!']];
  var CHEERS = [
    ['Que música linda!', 'What beautiful music!', '¡Qué música tan bonita!', 'Was für schöne Musik!', 'Какая красивая музыка!'],
    ['Você tem ritmo!', 'You\'ve got rhythm!', '¡Tienes ritmo!', 'Du hast Rhythmus!', 'У тебя есть ритм!'],
    ['Uma verdadeira estrela!', 'A real superstar!', '¡Una verdadera estrella!', 'Ein echter Superstar!', 'Настоящая звезда!']];

  var POND_PICK = ['Escolha uma música', 'Pick a song', 'Elige una canción', 'Wähl ein Lied', 'Выберите песню'];
  var POND_PICK_HELP = ['◀ ▶ escolher  ·  OK começar  ·  Voltar mapa', '◀ ▶ pick  ·  OK to start  ·  Back to the map', '◀ ▶ elegir  ·  OK empezar  ·  Atrás mapa', '◀ ▶ wählen  ·  OK los  ·  Zurück zur Karte', '◀ ▶ выбрать  ·  OK начать  ·  «Назад» на карту'];
  var POND_HELP = ['◀ ▶ pular  ·  OK tocar  ·  ▲ ▼ som  ·  Voltar', '◀ ▶ hop  ·  OK to play  ·  ▲ ▼ change sound  ·  Back', '◀ ▶ saltar  ·  OK tocar  ·  ▲ ▼ sonido  ·  Atrás', '◀ ▶ hüpfen  ·  OK spielen  ·  ▲ ▼ Klang  ·  Zurück', '◀ ▶ прыгать  ·  OK играть  ·  ▲ ▼ звук  ·  «Назад»'];
  var POND_SONG_HELP = ['Pule até o nenúfar que brilha e aperte OK  ·  Voltar', 'Hop to the glowing lily pad and press OK  ·  Back', 'Salta al nenúfar que brilla y pulsa OK  ·  Atrás', 'Hüpf zum leuchtenden Seerosenblatt und drück OK  ·  Zurück', 'Прыгайте на светящийся лист и жмите OK  ·  «Назад»'];
  var FREE = ['Tocar livre', 'Free play', 'Tocar libre', 'Frei spielen', 'Свободная игра'];
  var SOUND_NAMES = [['Sinos', 'Bells', 'Campanas', 'Glocken', 'Колокольчики'], ['Flauta', 'Flute', 'Flauta', 'Flöte', 'Флейта'], ['Robô', 'Robot', 'Robot', 'Roboter', 'Робот']];
  var SONG_DONE = ['Você tocou {n}!', 'You played {n}!', '¡Tocaste {n}!', 'Du hast {n} gespielt!', 'Вы сыграли: {n}!'];
  var POND_AGAIN = ['OK escolher outra  ·  Voltar mapa', 'OK to pick another  ·  Back to the map', 'OK elegir otra  ·  Atrás mapa', 'OK noch eins  ·  Zurück zur Karte', 'OK выбрать другую  ·  «Назад» на карту'];
  var PLAYED_N = ['Tocada {n}x', 'Played {n}x', 'Tocada {n}x', '{n}x gespielt', 'Сыграно: {n}'];
  var DRUM_HELP = ['◀ bum  ·  OK palma  ·  ▶ tss  ·  Voltar mapa', '◀ boom  ·  OK clap  ·  ▶ tss  ·  Back to the map', '◀ bum  ·  OK palmada  ·  ▶ chss  ·  Atrás mapa', '◀ Bumm  ·  OK Klatsch  ·  ▶ Tss  ·  Zurück zur Karte', '◀ бум  ·  OK хлоп  ·  ▶ тсс  ·  «Назад» на карту'];
  var LANES = [['Bum', 'Boom', 'Bum', 'Bumm', 'Бум'], ['Palma', 'Clap', 'Palmada', 'Klatsch', 'Хлоп'], ['Tss', 'Tss', 'Chss', 'Tss', 'Тсс']];
  var ON_BEAT = ['Na batida!', 'On the beat!', '¡Al ritmo!', 'Im Takt!', 'В такт!'];
  var DRUM_DONE = ['Você acertou {n} batidas!', 'You hit {n} beats!', '¡Acertaste {n} golpes!', 'Du hast {n} Schläge getroffen!', 'Попаданий в такт: {n}!'];
  var DRUM_AGAIN = ['OK tocar de novo  ·  Voltar mapa', 'OK to drum again  ·  Back to the map', 'OK tocar otra vez  ·  Atrás mapa', 'OK nochmal trommeln  ·  Zurück zur Karte', 'OK ещё раз  ·  «Назад» на карту'];
  var MAKER_HELP = ['Setas mover  ·  OK pôr ou tirar uma nota  ·  Voltar mapa (fica guardada)', 'Arrows to move  ·  OK to add or take off a note  ·  Back to the map (it\'s kept)', 'Flechas mover  ·  OK poner o quitar una nota  ·  Atrás mapa (se guarda)', 'Pfeile bewegen  ·  OK Note setzen oder weg  ·  Zurück zur Karte (bleibt gespeichert)', 'Стрелки двигать  ·  OK поставить или убрать ноту  ·  «Назад» на карту (сохраняется)'];
  var MAKER_KEPT = ['Sua música está guardada. Cante no Palco das Estrelas!', 'Your song is kept. Sing it on the Star Stage!', 'Tu canción está guardada. ¡Cántala en el Escenario!', 'Dein Lied ist gespeichert. Sing es auf der Sternenbühne!', 'Песня сохранена. Спойте её на Звёздной сцене!'];
  var STAGE_HELP = ['OK pose  ·  ◀ ▶ roupa  ·  ▲ ▼ luzes  ·  Voltar mapa', 'OK to pose  ·  ◀ ▶ outfit  ·  ▲ ▼ lights  ·  Back to the map', 'OK pose  ·  ◀ ▶ ropa  ·  ▲ ▼ luces  ·  Atrás mapa', 'OK Pose  ·  ◀ ▶ Outfit  ·  ▲ ▼ Licht  ·  Zurück zur Karte', 'OK поза  ·  ◀ ▶ наряд  ·  ▲ ▼ свет  ·  «Назад» на карту'];
  var STAGE_HI = ['A plateia ama você!', 'The crowd loves you!', '¡El público te adora!', 'Das Publikum liebt dich!', 'Зал вас обожает!'];

  // What to do in each place, said out loud as you go in (ADR 0115).
  var POND_TALK = ['Escolha uma música com as setas e aperte OK. Depois pule até o nenúfar que brilha e aperte OK para tocar a nota.', 'Pick a song with the arrows and press OK. Then hop to the glowing lily pad and press OK to play the note.', 'Elige una canción con las flechas y pulsa OK. Luego salta al nenúfar que brilla y pulsa OK para tocar la nota.', 'Wähl mit den Pfeilen ein Lied und drück OK. Dann hüpf zum leuchtenden Seerosenblatt und drück OK, um den Ton zu spielen.', 'Выбери песню стрелками и нажми OK. Потом прыгай на светящийся лист и нажимай OK, чтобы сыграть ноту.'];
  var DRUM_TALK = ['Toque quando a batida chegar na linha: seta esquerda para bum, OK para palma, seta direita para tss!', 'Play each beat as it reaches the line: left arrow for boom, OK for clap, right arrow for tss!', 'Toca cada golpe cuando llegue a la línea: flecha izquierda para bum, OK para palmada, ¡flecha derecha para chss!', 'Spiel jeden Schlag, wenn er die Linie erreicht: Pfeil links für Bumm, OK für Klatsch, Pfeil rechts für Tss!', 'Играй, когда удар доходит до линии: стрелка влево бум, OK хлопок, стрелка вправо тсс!'];
  var MAKER_TALK = ['Faça a sua música! Use as setas para mover e o OK para pôr ou tirar uma nota. Ela fica guardada para a próxima vez.', 'Make your own song! Use the arrows to move and OK to add or take off a note. It\'s kept for next time.', '¡Haz tu propia canción! Usa las flechas para moverte y OK para poner o quitar una nota. Se guarda para la próxima vez.', 'Mach dein eigenes Lied! Mit den Pfeilen bewegen, mit OK einen Ton setzen oder wegnehmen. Es bleibt fürs nächste Mal gespeichert.', 'Сочини свою песню! Стрелки двигают, OK ставит или убирает ноту. Она сохранится на следующий раз.'];
  var STAGE_TALK = ['Aperte OK para fazer uma pose. As setas para os lados trocam a roupa, e para cima e para baixo trocam as luzes.', 'Press OK to strike a pose. Left and right change your outfit, up and down change the lights.', 'Pulsa OK para posar. Izquierda y derecha cambian la ropa, arriba y abajo cambian las luces.', 'Drück OK für eine Pose. Links und rechts wechseln das Outfit, hoch und runter die Lichter.', 'Нажми OK, чтобы встать в позу. Влево и вправо меняют наряд, вверх и вниз меняют свет.'];
  var STAGE_EMPTY = ['Faça uma música no Criador de Músicas e ela toca aqui.', 'Make a song in the Song Maker and it plays here.', 'Haz una canción en el Creador de Canciones y sonará aquí.', 'Mach ein Lied im Liedermacher, dann spielt es hier.', 'Сочините песню в «Песенной мастерской», и она зазвучит здесь.'];
  var STAGE_OF = ['Palco de {n}', '{n}\'s Star Stage', 'Escenario de {n}', '{n}s Sternenbühne', 'Звёздная сцена: {n}'];

  var PLACES = [
    {id: 'pond', x: 200, y: 560, name: ['Lago do Piano', 'Piano Pond', 'Estanque del Piano', 'Klavierteich', 'Пианино-пруд'],
      about: ['Os nenúfares tocam notas: toque músicas antigas', 'Lily pads that play notes: play the old favourites', 'Nenúfares que suenan: toca canciones de siempre', 'Seerosen, die Töne spielen: spiel alte Lieblingslieder', 'Листья кувшинок звучат: играйте любимые песенки']},
    {id: 'drums', x: 470, y: 610, name: ['Cabana dos Tambores', 'Drum Hut', 'Cabaña de Tambores', 'Trommelhütte', 'Барабанная хижина'],
      about: ['Toque junto com as batidas', 'Drum along with the beats', 'Toca al ritmo', 'Trommel im Takt mit', 'Играйте в такт']},
    {id: 'maker', x: 790, y: 620, name: ['Criador de Músicas', 'Song Maker', 'Creador de Canciones', 'Liedermacher', 'Песенная мастерская'],
      about: ['Faça a sua própria música', 'Make up a song of your own', 'Inventa tu propia canción', 'Erfinde dein eigenes Lied', 'Сочините свою песню']},
    {id: 'stage', x: 1060, y: 520, name: ['Palco das Estrelas', 'Star Stage', 'Escenario de Estrellas', 'Sternenbühne', 'Звёздная сцена'],
      about: ['Cante a sua música para os seus amigos', 'Sing your song to all your friends', 'Canta tu canción a tus amigos', 'Sing dein Lied für deine Freunde', 'Спойте свою песню друзьям']}
  ];

  // Old favourites, every one long out of copyright: pad numbers 0 to 7 (C D E F G A B C).
  var SONGS = [
    {id: 'twinkle', name: ['Brilha, Brilha, Estrelinha', 'Twinkle Twinkle Little Star', 'Estrellita, ¿dónde estás?', 'Funkel, funkel, kleiner Stern', 'Ты свети, звезда'],
      notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0]},
    {id: 'lamb', name: ['Mary Tinha um Carneirinho', 'Mary Had a Little Lamb', 'María tenía un corderito', 'Mary hatte ein kleines Lamm', 'У Мэри был барашек'],
      notes: [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4, 2, 1, 0, 1, 2, 2, 2, 2, 1, 1, 2, 1, 0]},
    {id: 'buns', name: ['Pãezinhos Quentes', 'Hot Cross Buns', 'Bollitos calientes', 'Heiße Brötchen', 'Горячие булочки'],
      notes: [2, 1, 0, 2, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 1, 0]},
    {id: 'joy', name: ['Hino à Alegria', 'Ode to Joy', 'Himno de la Alegría', 'Ode an die Freude', 'Ода к радости'],
      notes: [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1]},
    {id: 'boat', name: ['Rema, Rema, o Teu Barquinho', 'Row, Row, Row Your Boat', 'Rema, rema tu barquito', 'Ruder, ruder, dein Boot', 'Плыви, плыви, лодочка'],
      notes: [0, 0, 0, 1, 2, 2, 1, 2, 3, 4, 7, 7, 7, 4, 4, 4, 2, 2, 2, 0, 0, 0, 4, 3, 2, 1, 0]}
  ];

  var FRIENDS = [
    {id: 'bird', name: 'Trill', at: 0, kind: ['passarinho cantor', 'songbird', 'pájaro cantor', 'Singvogel', 'певчая птичка'], col: '#FFD84A'},
    {id: 'monkey', name: 'Bongo', at: 25, kind: ['macaco baterista', 'drumming monkey', 'mono batería', 'Trommelaffe', 'обезьянка-барабанщик'], col: '#B07A4F'},
    {id: 'cat', name: 'Keys', at: 60, kind: ['gatinho pianista', 'piano kitten', 'gatito pianista', 'Klavierkätzchen', 'котёнок-пианист'], col: '#FF9F43'},
    {id: 'unicorn', name: 'Harmony', at: 110, kind: ['unicórnio cantor', 'singing unicorn', 'unicornio cantante', 'Sing-Einhorn', 'поющий единорог'], col: '#FFFFFF'},
    {id: 'elephant', name: 'Tuba', at: 170, kind: ['elefante trompetista', 'trumpeting elephant', 'elefante trompetista', 'Trompetenelefant', 'слон-трубач'], col: '#AFC0D8'},
    {id: 'owl', name: 'Disco', at: 240, kind: ['coruja DJ', 'DJ owl', 'búho DJ', 'DJ-Eule', 'сова-диджей'], col: '#9E7BFF'},
    {id: 'llama', name: 'Rocky', at: 320, kind: ['lhama roqueira', 'rock star llama', 'llama rockera', 'Rockstar-Lama', 'лама-рокер'], col: '#F4E3C8'},
    {id: 'fairy', name: 'Aria', at: 410, kind: ['fada da música', 'music fairy', 'hada de la música', 'Musikfee', 'музыкальная фея'], col: '#FF6FB5'}
  ];

  var NOTES = [
    ['Suas músicas são lindas!', 'Your songs are beautiful!', '¡Tus canciones son preciosas!', 'Deine Lieder sind wunderschön!', 'Твои песни прекрасны!'],
    ['Você canta como uma estrela!', 'You sing like a star!', '¡Cantas como una estrella!', 'Du singst wie ein Star!', 'Ты поёшь как звезда!'],
    ['Adorei o seu palco!', 'I love your stage!', '¡Me encanta tu escenario!', 'Ich liebe deine Bühne!', 'Обожаю твою сцену!'],
    ['Vamos fazer música juntos?', 'Shall we make music together?', '¿Hacemos música juntos?', 'Machen wir zusammen Musik?', 'Сыграем вместе?'],
    ['Seu mundo é muito legal!', 'Your world is so cool!', '¡Tu mundo es genial!', 'Deine Welt ist so cool!', 'Твой мир такой классный!'],
    ['Você é demais!', 'You\'re the best!', '¡Eres lo más!', 'Du bist super!', 'Ты лучше всех!'],
    ['Eu te amo!', 'I love you!', '¡Te quiero!', 'Ich hab dich lieb!', 'Я тебя люблю!'],
    ['Estou muito orgulhoso de você!', 'I\'m so proud of you!', '¡Estoy muy orgulloso de ti!', 'Ich bin so stolz auf dich!', 'Я так тобой горжусь!'],
    ['Sua música não sai da minha cabeça!', 'Your song is stuck in my head!', '¡Tu canción no me sale de la cabeza!', 'Dein Lied geht mir nicht aus dem Kopf!', 'Твоя песня не выходит из головы!'],
    ['Toca uma música para mim?', 'Will you play me a song?', '¿Me tocas una canción?', 'Spielst du mir ein Lied?', 'Сыграешь мне песню?']];
  var STICKERS = ['note', 'star', 'heart', 'mic', 'guitar', 'rainbow'];

  // MARK: - Shapes

  var w0 = null;
  function D() { return w0.D; }
  /** A round music friend: body, ears or beak by kind, and a little bounce in time. */
  function critter(f, x, y, s, t) {
    var d = D(), c = d.ctx(), bob = Math.abs(Math.sin(t * 4)) * 8;
    c.save(); c.translate(x, y - bob); c.scale(s, s);
    var col = f.col;
    d.oval(0, 6 + bob / s, 46, 10, 'rgba(0,0,0,0.15)');
    if (f.id === 'llama') { d.box(-14, -130, 28, 90, 14, col); d.oval(0, -30, 46, 36, col); d.oval(0, -134, 26, 22, col); d.poly([-14, -150, -8, -176, -2, -150], col); d.poly([14, -150, 8, -176, 2, -150], col); d.face(0, -134, 0.8); d.box(-30, -40, 60, 14, 6, PINK); }
    else if (f.id === 'fairy') { d.oval(-34, -70, 26, 40, 'rgba(255,255,255,0.7)'); d.oval(34, -70, 26, 40, 'rgba(255,255,255,0.7)'); d.poly([-24, 0, 24, 0, 0, -70], col); d.disc(0, -84, 24, SKIN); d.face(0, -84, 0.8); d.oval(0, -102, 26, 12, '#8A4FD0'); d.star(0, -118, 8, GOLD); }
    else {
      d.disc(0, -44, 44, col);
      if (f.id === 'bird') { d.poly([36, -50, 62, -42, 36, -34], '#FF9F43'); d.oval(-30, -40, 20, 12, '#FFB84A'); }
      else if (f.id === 'monkey') { d.disc(-42, -56, 14, col); d.disc(42, -56, 14, col); d.oval(0, -36, 28, 22, '#F2D3B0'); }
      else if (f.id === 'cat') { d.poly([-38, -70, -26, -102, -10, -80], col); d.poly([38, -70, 26, -102, 10, -80], col); }
      else if (f.id === 'unicorn') { d.poly([-8, -84, 0, -126, 8, -84], GOLD); d.oval(-30, -84, 10, 16, PINK); d.ring(0, -44, 44, '#F0D9FF', 3); }
      else if (f.id === 'elephant') { d.oval(-44, -50, 22, 30, '#C9D6E8'); d.oval(44, -50, 22, 30, '#C9D6E8'); d.line(0, -30, 16, -2 - Math.sin(t * 5) * 8, 14, col); }
      else if (f.id === 'owl') { d.poly([-34, -76, -24, -100, -12, -82], col); d.poly([34, -76, 24, -100, 12, -82], col); d.disc(-15, -54, 14, WHITE); d.disc(15, -54, 14, WHITE); d.box(-30, -100, 60, 10, 5, INK); }
      d.face(0, -48, 0.9);
    }
    c.restore();
    // A note floats up from each friend.
    var ph = (t * 0.6 + f.at * 0.01) % 1;
    c.save(); c.globalAlpha = 1 - ph; musicNote(x + 30 * s, y - 120 * s - ph * 60 * s, 14 * s, LILAC); c.restore();
  }
  function musicNote(x, y, r, col) {
    var d = D();
    d.oval(x, y, r, r * 0.75, col);
    d.line(x + r * 0.9, y, x + r * 0.9, y - r * 3, Math.max(2, r * 0.3), col);
    d.line(x + r * 0.9, y - r * 3, x + r * 2, y - r * 2.2, Math.max(2, r * 0.3), col);
  }
  function friend(w, i, x, y, s, t) { w0 = w; critter(FRIENDS[i], x, y, s, t + i); }
  var OUTFITS = ['#FF6FB5', '#9E7BFF', '#4CA8FF', '#4CD97B', '#FFD84A', '#FF5A5A', '#FFFFFF', '#2A2440'];
  /** The player: a singer in a twirly dress, with a microphone. */
  function singer(x, y, s, t, dir, outfit, pose) {
    var d = D(), c = d.ctx(), sway = Math.sin(t * 4) * 0.06;
    c.save(); c.translate(x, y); c.scale(s * (dir || 1), s); c.rotate(sway);
    d.box(-18, -40, 12, 40, 6, SKIN); d.box(6, -40, 12, 40, 6, SKIN);
    d.poly([-50, -36, 50, -36, 22, -130, -22, -130], outfit);
    for (var i = 0; i < 5; i++) d.sparkle(-34 + i * 17, -50 - (i % 2) * 20, 4, 'rgba(255,255,255,0.8)');
    var up = pose ? -40 : 0;
    d.line(-22, -124, -48, -84 + up * 1.2, 11, SKIN); d.line(22, -124, 46, -100 + up, 11, SKIN);
    d.box(40, -122 + up, 10, 26, 4, '#3A3550'); d.disc(45, -128 + up, 10, '#7C8597');
    d.disc(0, -160, 44, '#5A3A2A');
    d.disc(0, -158, 34, SKIN);
    d.face(0, -156, 1.1);
    d.oval(0, -188, 40, 14, '#5A3A2A'); d.disc(-38, -150, 14, '#5A3A2A'); d.disc(38, -150, 14, '#5A3A2A');
    d.star(-24, -192, 9, GOLD);
    c.restore();
  }
  function player(w, x, y, s, t, dir, moving, look) {
    w0 = w;
    singer(x, y, s * 0.8, moving ? t * 1.5 : t, dir, OUTFITS[(look || w.save).outfit || 0], false);
  }
  function sticker(w, id, x, y, r) {
    w0 = w;
    var d = D(), c = d.ctx();
    d.disc(x, y, r, '#F4ECFF'); d.ring(x, y, r, LILAC, 5);
    c.save(); c.translate(x, y); c.scale(r / 70, r / 70);
    if (id === 'note') musicNote(-14, 20, 18, LILAC);
    else if (id === 'star') d.star(0, 0, 44, GOLD);
    else if (id === 'heart') d.heart(0, 4, 40, PINK);
    else if (id === 'mic') { d.box(-8, -4, 16, 50, 6, '#3A3550'); d.disc(0, -20, 24, '#9AA3B5'); }
    else if (id === 'guitar') { d.disc(-6, 16, 24, '#FF9F43'); d.disc(6, -6, 18, '#FF9F43'); d.line(10, -10, 36, -46, 8, '#8A5A3C'); d.disc(-6, 16, 7, INK); }
    else for (var i = 0; i < 5; i++) { c.strokeStyle = RAINBOW[i]; c.lineWidth = 9; c.beginPath(); c.arc(0, 26, 50 - i * 9, Math.PI, 0); c.stroke(); }
    c.restore();
  }

  // MARK: - The map

  var PATH = [[200, 560], [330, 610], [470, 610], [620, 560], [790, 620], [930, 590], [1060, 520], [1000, 420], [900, 350]];
  function drawMap(w) {
    w0 = w;
    var d = D(), c = d.ctx(), t = w.clock, i;
    d.sky('#3B1E86', '#C79BFF');
    for (i = 0; i < 40; i++) d.sparkle((i * 197) % 1280, (i * 71) % 300, 2 + (i % 3) * 1.5, 'rgba(255,255,255,' + (0.4 + 0.4 * Math.sin(t * 2 + i)) + ')');
    // Rolling hills.
    d.oval(200, 360, 360, 90, '#8E5BE8'); d.oval(760, 350, 420, 100, '#7A4FD0'); d.oval(1200, 360, 300, 90, '#8E5BE8');
    d.box(0, 340, w.W, w.H - 340, 0, '#B48CFF');
    // Piano-key stripes along the bottom of the hills.
    for (i = 0; i < 32; i++) d.box(i * 40, 340, 38, 22, 0, i % 7 === 2 || i % 7 === 6 ? INK : 'rgba(255,255,255,0.85)');
    // The path, a stave with notes dancing on it.
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#F4ECFF'; c.lineWidth = 54; c.beginPath(); c.moveTo(PATH[0][0], PATH[0][1]); for (i = 1; i < PATH.length; i++) c.lineTo(PATH[i][0], PATH[i][1]); c.stroke();
    if (c.setLineDash) { c.strokeStyle = LILAC; c.lineWidth = 4; c.setLineDash([2, 26]); c.lineDashOffset = -t * 30; c.stroke(); c.setLineDash([]); }
    for (i = 0; i < 6; i++) { var px = PATH[i + 1][0], py = PATH[i + 1][1] - 40 - Math.abs(Math.sin(t * 3 + i)) * 16; musicNote(px - 40, py, 9, RAINBOW[i]); }
    // Flower speakers and music-note trees.
    var trees = [[90, 450], [330, 470], [580, 700], [1230, 640], [700, 430], [1200, 420]];
    for (i = 0; i < trees.length; i++) { var tx = trees[i][0], ty = trees[i][1], pulse = 1 + Math.sin(t * 4 + i) * 0.08; d.line(tx, ty, tx, ty - 50, 8, '#4FAE5A'); d.disc(tx, ty - 60, 26 * pulse, RAINBOW[i % 7]); d.disc(tx, ty - 60, 11 * pulse, WHITE); }
  }
  function drawPlace(w, id, t) {
    w0 = w;
    var d = D(), i;
    if (id === 'pond') {
      d.oval(0, -30, 80, 30, '#4CA8FF');
      for (i = 0; i < 4; i++) d.oval(-48 + i * 32, -30, 14, 8, '#4FAE5A');
      musicNote(20, -76 - Math.abs(Math.sin(t * 3)) * 8, 10, WHITE);
    } else if (id === 'drums') {
      d.poly([-70, -70, 70, -70, 0, -130], '#FF9F43'); d.box(-60, -70, 120, 70, 8, '#C98D5E');
      d.oval(0, -20, 34, 12, WHITE); d.box(-34, -20, 68, 26, 4, '#FF5A5A');
    } else if (id === 'maker') {
      d.box(-70, -110, 140, 100, 14, INK);
      for (var r = 0; r < 3; r++) for (var k = 0; k < 5; k++) d.box(-60 + k * 25, -100 + r * 30, 20, 22, 5, (r * 5 + k + Math.floor(t * 4)) % 4 === 0 ? RAINBOW[k] : 'rgba(255,255,255,0.2)');
    } else if (id === 'stage') {
      d.box(-80, -30, 160, 30, 6, '#7A4FD0');
      d.poly([-80, -30, -70, -140, -54, -30], '#FF5A5A'); d.poly([80, -30, 70, -140, 54, -30], '#FF5A5A');
      d.star(0, -110, 26 + Math.sin(t * 4) * 4, GOLD);
    }
  }

  // MARK: - Piano Pond

  var PAD_X = 120, PAD_GAP = 148, PAD_Y = 470;
  var POND = {
    open: function (w) { w.s = {step: 'pick', at: 0, t: 0}; w.say(w.L(POND_PICK)); },
    key: function (w, k) {
      var p = w.s, n = SONGS.length + 1;
      if (p.step === 'pick') {
        if (k === w.LEFT) { p.at = (p.at + n - 1) % n; w.sound('pick'); w.say(w.L(p.at ? SONGS[p.at - 1].name : FREE), false); }
        else if (k === w.RIGHT) { p.at = (p.at + 1) % n; w.sound('pick'); w.say(w.L(p.at ? SONGS[p.at - 1].name : FREE), false); }
        else if (k === w.OK) startPond(w, p.at);
        return;
      }
      if (p.step === 'done') { if (k === w.OK) { w.s = {step: 'pick', at: p.song + 1, t: 0}; w.sound('pop'); } return; }
      if (k === w.LEFT) { p.pad = Math.max(0, p.pad - 1); p.hop = 1; w.sound('step'); }
      else if (k === w.RIGHT) { p.pad = Math.min(7, p.pad + 1); p.hop = 1; w.sound('step'); }
      else if (k === w.UP || k === w.DOWN) { w.save.sound = (w.save.sound + (k === w.UP ? 1 : SOUNDS.length - 1)) % SOUNDS.length; w.say(w.L(SOUND_NAMES[w.save.sound]), false); w.store(); play(w, p.pad); }
      else if (k === w.OK) {
        play(w, p.pad);
        p.ring.push({pad: p.pad, t: 0});
        if (p.song < 0) { p.played++; if (p.played % 4 === 0 && p.earned < 20) { p.earned++; w.give(1, PAD_X + p.pad * PAD_GAP, PAD_Y - 80); } if (p.played % 24 === 0) w.cheer(); return; }
        var want = SONGS[p.song].notes[p.n];
        if (p.pad === want) {
          p.n++; w.give(1, PAD_X + p.pad * PAD_GAP, PAD_Y - 80);
          w.burst(PAD_X + p.pad * PAD_GAP, PAD_Y - 20, 10, 160, 1);
          if (p.n >= SONGS[p.song].notes.length) finishSong(w);
        }
      }
    },
    step: function (w, dt) {
      var p = w.s;
      p.t += dt;
      if (p.hop) p.hop = Math.max(0, p.hop - dt * 5);
      if (p.ring) for (var i = p.ring.length - 1; i >= 0; i--) { p.ring[i].t += dt; if (p.ring[i].t > 0.8) p.ring.splice(i, 1); }
    },
    draw: function (w) { drawPond(w); }
  };
  function play(w, pad) { w.note(PITCH[pad], 0.5, SOUNDS[w.save.sound], 0.14); }
  function startPond(w, at) {
    w.s = {step: 'play', song: at - 1, n: 0, pad: 0, hop: 0, ring: [], played: 0, earned: 0, t: 0};
    w.sound('chime');
    w.say(w.L(at ? SONGS[at - 1].name : FREE) + '!');
  }
  function finishSong(w) {
    var p = w.s, s = SONGS[p.song];
    p.step = 'done';
    w.save.songs[s.id] = (w.save.songs[s.id] || 0) + 1;
    w.give(8, 640, 300); w.point(); w.sound('yay'); w.confetti();
    w.say(w.fill(SONG_DONE, w.L(s.name)));
  }
  function drawPond(w) {
    w0 = w;
    var d = D(), p = w.s, t = w.clock, i, c = d.ctx();
    d.sky('#6EC6FF', '#BDE6FF');
    d.box(0, 330, w.W, w.H - 330, 0, '#3E8FE0');
    for (i = 0; i < 10; i++) d.oval((i * 173 + t * 20) % 1400 - 60, 360 + (i * 37) % 330, 60, 6, 'rgba(255,255,255,0.18)');
    if (p.step === 'pick') {
      w.title(w.L(PLACES[0].name));
      d.text(w.L(POND_PICK), 640, 150, 34, WHITE, 'center', '800', INK);
      var n = SONGS.length + 1;
      for (i = -2; i <= 2; i++) {
        var at = (p.at + i + n * 2) % n, x = 640 + i * 250, s = i ? 0.72 : 1, nm = w.L(at ? SONGS[at - 1].name : FREE);
        c.save(); c.globalAlpha = i ? 0.6 : 1;
        d.box(x - 115 * s, 230, 230 * s, 260 * s, 24, i ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.96)');
        d.oval(x, 230 + 110 * s, 70 * s, 34 * s, '#4FAE5A'); musicNote(x - 8 * s, 230 + 100 * s, 18 * s, at ? RAINBOW[at - 1] : LILAC);
        var ls = d.wrap(nm, 22 * s, 210 * s);
        for (var j = 0; j < ls.length; j++) d.text(ls[j], x, 230 + 190 * s + j * 26 * s, 22 * s, INK, 'center', '800');
        if (at && w.save.songs[SONGS[at - 1].id]) d.text(w.fill(PLAYED_N, w.save.songs[SONGS[at - 1].id]), x, 230 + 245 * s, 16 * s, '#3FA34D', 'center', '700');
        c.restore();
      }
      w.jar(1220, 78); w.particles(); w.banner(); w.help(w.L(POND_PICK_HELP));
      return;
    }
    var want = p.song >= 0 && p.step === 'play' ? SONGS[p.song].notes[p.n] : -1;
    for (i = 0; i < 8; i++) {
      var px = PAD_X + i * PAD_GAP, glow = i === want, bob = Math.sin(t * 2 + i) * 4;
      if (glow) d.oval(px, PAD_Y + bob, 74 + Math.sin(t * 8) * 6, 34, 'rgba(255,240,140,0.7)');
      d.oval(px, PAD_Y + bob, 62, 28, RAINBOW[i % 7] === WHITE ? '#4FAE5A' : '#4FAE5A');
      d.poly([px, PAD_Y + bob, px + 50, PAD_Y + bob - 14, px + 50, PAD_Y + bob + 8], '#3E8FE0');
      d.disc(px - 24, PAD_Y + bob - 6, 10, RAINBOW[i]);
      d.text(NOTE_NAMES[i], px - 4, PAD_Y + bob + 2, 22, WHITE, 'center', '800', INK);
    }
    for (i = 0; i < p.ring.length; i++) { var r = p.ring[i]; c.save(); c.globalAlpha = 1 - r.t / 0.8; d.ring(PAD_X + r.pad * PAD_GAP, PAD_Y, 40 + r.t * 120, WHITE, 4); musicNote(PAD_X + r.pad * PAD_GAP + 20, PAD_Y - 80 - r.t * 140, 14, RAINBOW[r.pad]); c.restore(); }
    // The frog sitting on its pad.
    var fx = PAD_X + p.pad * PAD_GAP, fy = PAD_Y - 46 - Math.sin(p.hop * Math.PI) * 60;
    d.oval(fx, fy, 34, 26, '#6CC36F'); d.disc(fx - 16, fy - 24, 12, '#6CC36F'); d.disc(fx + 16, fy - 24, 12, '#6CC36F');
    d.disc(fx - 16, fy - 26, 6, WHITE); d.disc(fx + 16, fy - 26, 6, WHITE); d.disc(fx - 16, fy - 26, 3, INK); d.disc(fx + 16, fy - 26, 3, INK);
    d.line(fx - 12, fy, fx + 12, fy, 3, INK);
    if (p.song >= 0) {
      var sg = SONGS[p.song];
      d.box(40, 140, 1200, 120, 24, 'rgba(255,255,255,0.92)');
      d.text(w.L(sg.name), 640, 168, 26, INK, 'center', '800');
      var gap = Math.min(42, 1120 / sg.notes.length);
      for (i = 0; i < sg.notes.length; i++) { var nx = 640 + (i - (sg.notes.length - 1) / 2) * gap; musicNote(nx - 6, 240 - sg.notes[i] * 6, 9, i < p.n ? RAINBOW[sg.notes[i]] : i === p.n ? (Math.sin(t * 8) > 0 ? GOLD : INK) : '#C9C3D8'); }
    } else d.text(w.L(SOUND_NAMES[w.save.sound]), 640, 170, 26, WHITE, 'center', '800', INK);
    w.title(w.L(PLACES[0].name));
    w.jar(1220, 78);
    w.particles();
    if (p.step === 'done') w.card(w.fill(SONG_DONE, w.L(SONGS[p.song].name)), w.L(CHEERS[(w.save.songs[SONGS[p.song].id] || 0) % CHEERS.length]), w.L(POND_AGAIN));
    else { w.banner(); w.help(w.L(p.song >= 0 ? POND_SONG_HELP : POND_HELP)); }
  }

  // MARK: - The Drum Hut

  var DRUM_TIME = 40, BEAT = 0.6, HIT_Y = 530, LANE_X = [420, 640, 860], FALL = 1.8;
  var LANE_SOUND = ['kick', 'clap', 'hat'], LANE_COL = ['#FF5A5A', '#FFD84A', '#4CA8FF'];
  // A friendly groove: which lane each beat lands in, looped. -1 is a rest.
  var GROOVE = [0, 2, 1, 2, 0, 0, 1, 2, 0, 2, 1, -1, 0, 2, 1, 1];
  function laneOf(k, OKk, L1, R1) { return k === L1 ? 0 : k === OKk ? 1 : k === R1 ? 2 : -1; }
  var DRUMS = {
    open: function (w) { w.s = newDrums(); w.sound('chime'); },
    key: function (w, k) {
      var s = w.s;
      if (s.done) { if (k === w.OK) { w.s = newDrums(); w.sound('pop'); } return; }
      var lane = laneOf(k, w.OK, w.LEFT, w.RIGHT);
      if (lane < 0) return;
      w.sound(LANE_SOUND[lane]);
      s.flash[lane] = 1;
      // The nearest beat in this lane close to the line.
      var best = -1, near = 0.22;
      for (var i = 0; i < s.beats.length; i++) {
        var b = s.beats[i];
        if (b.hit || b.lane !== lane) continue;
        var off = Math.abs(s.t - b.at);
        if (off < near) { near = off; best = i; }
      }
      if (best >= 0) {
        s.beats[best].hit = true; s.hits++; s.streak++;
        w.burst(LANE_X[lane], HIT_Y, 10, 180, 1);
        if (s.hits <= 40) w.give(1, LANE_X[lane], HIT_Y - 60);
        if (s.streak % 8 === 0) w.say(w.L(ON_BEAT), false);
      }
    },
    step: function (w, dt) {
      var s = w.s;
      for (var f = 0; f < 3; f++) s.flash[f] = Math.max(0, s.flash[f] - dt * 4);
      if (s.done) return;
      s.t += dt;
      // Lay down beats ahead of time so they can fall.
      while (s.next < s.t + FALL && s.next < DRUM_TIME) {
        var g = GROOVE[s.gi % GROOVE.length];
        if (g >= 0) s.beats.push({at: s.next, lane: g, hit: false});
        s.gi++; s.next += BEAT;
      }
      for (var i = s.beats.length - 1; i >= 0; i--) if (s.beats[i].at < s.t - 0.5) { if (!s.beats[i].hit) s.streak = 0; s.beats.splice(i, 1); }
      if (s.t >= DRUM_TIME + 0.6) {
        s.done = true; w.save.drums++;
        w.give(5, 640, 300); w.point(); w.sound('yay'); w.confetti();
        w.say(w.fill(DRUM_DONE, s.hits));
      }
    },
    draw: function (w) { drawDrums(w); }
  };
  function newDrums() { return {t: -1.5, next: 0, gi: 0, beats: [], hits: 0, streak: 0, flash: [0, 0, 0], done: false}; }
  function drawDrums(w) {
    w0 = w;
    var d = D(), s = w.s, t = w.clock, i;
    d.sky('#4A2A1A', '#C98D5E');
    for (i = 0; i < 8; i++) d.box(i * 170 - 20, 0, 12, w.H, 0, 'rgba(0,0,0,0.12)');
    for (i = 0; i < 3; i++) {
      var x = LANE_X[i];
      d.box(x - 70, 120, 140, HIT_Y - 80, 30, 'rgba(255,255,255,0.12)');
      d.ring(x, HIT_Y, 56, LANE_COL[i], 6 + s.flash[i] * 6);
      d.disc(x, HIT_Y, 48 + s.flash[i] * 10, 'rgba(255,255,255,' + (0.15 + s.flash[i] * 0.5) + ')');
      d.text(['◀ ', 'OK ', '▶ '][i] + w.L(LANES[i]), x, HIT_Y + 86, 24, WHITE, 'center', '800', INK);
    }
    for (i = 0; i < s.beats.length; i++) {
      var b = s.beats[i], y = HIT_Y - (b.at - s.t) / FALL * (HIT_Y - 120);
      if (y < 110 || b.hit) continue;
      d.disc(LANE_X[b.lane], y, 34, LANE_COL[b.lane]); d.ring(LANE_X[b.lane], y, 34, WHITE, 4);
      d.star(LANE_X[b.lane], y, 14, WHITE);
    }
    // Bongo keeps time at the side.
    critter(FRIENDS[1], 1120, 600, 1, t * (s.done ? 1 : 1.7));
    d.text(String(Math.max(0, Math.ceil(DRUM_TIME - Math.max(0, s.t)))), 160, 150, 48, WHITE, 'center', '800', INK);
    w.title(w.L(PLACES[1].name));
    w.jar(1220, 78);
    w.particles();
    if (s.done) w.card(w.fill(DRUM_DONE, s.hits), w.L(CHEERS[1]), w.L(DRUM_AGAIN));
    else { w.banner(); w.help(w.L(DRUM_HELP)); }
  }

  // MARK: - The Song Maker

  var STEPS = 8, ROWS = 5, SM_X = 300, SM_Y = 170, SM_W = 86, SM_H = 74, SM_BEAT = 0.3;
  function emptySong() { var g = []; for (var i = 0; i < STEPS * ROWS; i++) g.push(0); return g; }
  function notesIn(g) { var n = 0; for (var i = 0; i < g.length; i++) if (g[i]) n++; return n; }
  /** Plays one step of a song: every note on in that column. */
  function playStep(w, song, st) { for (var r = 0; r < ROWS; r++) if (song[r * STEPS + st]) w.note(PENTA[r], 0.35, 'triangle', 0.08); }
  var MAKER = {
    open: function (w) { w.s = {cx: 0, cy: 2, t: 0, head: 0, beat: 0, earned: 0}; if (!notesIn(w.save.song)) w.save.song = starterSong(); },
    key: function (w, k) {
      var s = w.s;
      if (k === w.LEFT) s.cx = Math.max(0, s.cx - 1);
      else if (k === w.RIGHT) s.cx = Math.min(STEPS - 1, s.cx + 1);
      else if (k === w.UP) s.cy = Math.max(0, s.cy - 1);
      else if (k === w.DOWN) s.cy = Math.min(ROWS - 1, s.cy + 1);
      else if (k === w.OK) {
        var i = s.cy * STEPS + s.cx;
        w.save.song[i] = w.save.song[i] ? 0 : 1;
        if (w.save.song[i]) { w.note(PENTA[s.cy], 0.35, 'triangle', 0.12); w.burst(SM_X + s.cx * SM_W + SM_W / 2, SM_Y + s.cy * SM_H + SM_H / 2, 8, 140, 1); if (s.earned < 16) { s.earned++; w.give(1, SM_X + s.cx * SM_W + SM_W / 2, SM_Y + s.cy * SM_H); } }
        else w.sound('plop');
        w.store();
        return;
      }
      w.sound('step');
    },
    step: function (w, dt) {
      var s = w.s;
      s.t += dt; s.beat += dt;
      if (s.beat >= SM_BEAT) { s.beat -= SM_BEAT; s.head = (s.head + 1) % STEPS; playStep(w, w.save.song, s.head); }
    },
    back: function (w) { w.save.made++; w.store(); w.say(w.L(MAKER_KEPT)); },
    draw: function (w) { drawMaker(w); }
  };
  function starterSong() { var g = emptySong(); g[4 * STEPS] = 1; g[2 * STEPS + 2] = 1; g[1 * STEPS + 4] = 1; g[0 * STEPS + 6] = 1; return g; }
  function drawSong(song, x, y, cw, ch, head, cursor, t) {
    var d = D();
    for (var r = 0; r < ROWS; r++) for (var st = 0; st < STEPS; st++) {
      var on = song[r * STEPS + st], cx = x + st * cw, cy = y + r * ch, lit = st === head;
      d.box(cx + 4, cy + 4, cw - 8, ch - 8, Math.min(cw, ch) * 0.22, on ? RAINBOW[r] : lit ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)');
      if (on && lit) d.ring(cx + cw / 2, cy + ch / 2, Math.min(cw, ch) * 0.42, WHITE, 4);
    }
    if (cursor) d.frame(x + cursor[0] * cw, y + cursor[1] * ch, cw, ch, Math.min(cw, ch) * 0.25, WHITE, 5);
  }
  function drawMaker(w) {
    w0 = w;
    var d = D(), s = w.s, t = w.clock;
    d.sky('#14112A', '#3B1E86');
    d.box(SM_X - 30, SM_Y - 30, STEPS * SM_W + 60, ROWS * SM_H + 60, 26, 'rgba(0,0,0,0.35)');
    drawSong(w.save.song, SM_X, SM_Y, SM_W, SM_H, s.head, [s.cx, s.cy], t);
    critter(FRIENDS[2], 150, 600, 0.9, t);
    w.title(w.L(PLACES[2].name));
    w.jar(1220, 78);
    w.particles();
    w.banner(); w.help(w.L(MAKER_HELP));
  }

  // MARK: - The Star Stage

  var STAGE = {
    open: function (w) { w.s = {t: 0, head: 0, beat: 0, pose: 0, earned: 0, lastGive: -9, lights: w.save.lights}; w.save.shows++; w.store(); w.sound('chime'); w.say(w.L(STAGE_HI)); },
    key: function (w, k) {
      var s = w.s;
      if (k === w.OK) {
        s.pose = 1; w.sound('pop'); w.burst(640, 360, 30, 300); w.cheer();
        if (s.t - s.lastGive > 2.5 && s.earned < 12) { s.lastGive = s.t; s.earned += 2; w.give(2, 640, 300); if (s.earned === 2) w.point(); }
      } else if (k === w.LEFT || k === w.RIGHT) { w.save.outfit = (w.save.outfit + (k === w.RIGHT ? 1 : OUTFITS.length - 1)) % OUTFITS.length; w.sound('pick'); w.store(); }
      else if (k === w.UP || k === w.DOWN) { w.save.lights = (w.save.lights + (k === w.UP ? 1 : RAINBOW.length - 1)) % RAINBOW.length; w.sound('pick'); w.store(); }
    },
    step: function (w, dt) {
      var s = w.s;
      s.t += dt; s.beat += dt;
      if (s.pose) s.pose = Math.max(0, s.pose - dt * 1.5);
      if (s.beat >= SM_BEAT) { s.beat -= SM_BEAT; s.head = (s.head + 1) % STEPS; playStep(w, w.save.song, s.head); if (s.head === 0 && notesIn(w.save.song)) w.sound('kick'); }
    },
    draw: function (w) { drawStage(w, w.save, w.s, ''); }
  };
  function drawStage(w, sv, s, owner) {
    w0 = w;
    var d = D(), t = w.clock, i, c = d.ctx(), light = RAINBOW[sv.lights || 0], head = s ? s.head : Math.floor(t / SM_BEAT) % STEPS;
    d.sky('#0D0C18', '#2C2458');
    // Spotlights sweeping.
    for (i = 0; i < 3; i++) {
      var a = Math.sin(t * 0.8 + i * 2) * 0.4;
      c.save(); c.globalAlpha = 0.22; c.translate(320 + i * 320, 0); c.rotate(a);
      d.poly([-20, 0, 20, 0, 160, 620, -160, 620], i === 1 ? light : RAINBOW[(sv.lights + i * 2) % RAINBOW.length]); c.restore();
    }
    // Curtains and the stage.
    d.poly([0, 0, 170, 0, 110, 720, 0, 720], '#B0243A'); d.poly([1280, 0, 1110, 0, 1170, 720, 1280, 720], '#B0243A');
    d.box(150, 470, 980, 70, 16, '#7A4FD0'); d.box(150, 520, 980, 30, 8, '#5A35A8');
    for (i = 0; i < 12; i++) d.disc(190 + i * 82, 476, 8, i % 2 === (Math.floor(t * 3) % 2) ? GOLD : '#FFF3C4');
    // The song, as a light board behind.
    drawSong(sv.song, 420, 150, 55, 42, head, null, t);
    // The singer.
    singer(640, 480, 1.05, t, 1, OUTFITS[sv.outfit || 0], s && s.pose > 0.3);
    if (s && s.pose > 0) { c.save(); c.globalAlpha = s.pose * 0.6; d.box(0, 0, w.W, w.H, 0, WHITE); c.restore(); }
    // The crowd: their friends, bouncing in time.
    for (i = 0; i < Math.min(sv.friends, FRIENDS.length); i++) critter(FRIENDS[i], 220 + i * 120, 690, 0.7, t * 1.4 + i);
    if (!notesIn(sv.song)) { var ls = d.wrap(w.L(STAGE_EMPTY), 24, 700); for (i = 0; i < ls.length; i++) d.text(ls[i], 640, 250 + i * 32, 24, WHITE, 'center', '800', INK); }
    w.jar(1220, 78);
    w.particles();
    if (owner) { var nm = w.fill(STAGE_OF, owner); d.box(40, 96, d.width(nm, 28, '800') + 60, 54, 27, WHITE); d.text(nm, 70, 123, 28, '#7A4FD0', 'left', '800'); }
    else { w.title(w.L(PLACES[3].name)); w.banner(); w.help(w.L(STAGE_HELP)); }
  }

  // MARK: - The world itself

  PLACES[0].talk = POND_TALK; PLACES[1].talk = DRUM_TALK; PLACES[2].talk = MAKER_TALK;
  PLACES[3].talk = function (w) { return w.L(STAGE_HI) + ' ' + w.L(STAGE_TALK); };
  PLACES[0].open = POND.open; PLACES[0].key = POND.key; PLACES[0].step = POND.step; PLACES[0].draw = POND.draw;
  PLACES[1].open = DRUMS.open; PLACES[1].key = DRUMS.key; PLACES[1].step = DRUMS.step; PLACES[1].draw = DRUMS.draw;
  PLACES[2].open = MAKER.open; PLACES[2].key = MAKER.key; PLACES[2].step = MAKER.step; PLACES[2].draw = MAKER.draw; PLACES[2].back = MAKER.back;
  PLACES[3].open = STAGE.open; PLACES[3].key = STAGE.key; PLACES[3].step = STAGE.step; PLACES[3].draw = STAGE.draw;

  var world = WorldKit.make({
    id: 'tunes', cls: 'bt-tunes', title: TITLE, coin: COIN, pitch: 1.2,
    colours: {ink: INK, accent: '#7A4FD0', soft: PINK},
    burst: RAINBOW.concat([GOLD]),
    places: PLACES, visitAt: [620, 470], gateAt: [900, 360],
    friends: FRIENDS, friendSpots: [[1180, 600], [100, 650], [340, 520], [560, 690], [900, 690], [1230, 470], [740, 500], [60, 520]],
    drawFriend: friend, drawMap: drawMap, drawPlace: drawPlace, drawPlayer: player,
    drawVisit: function (w, sv, name) { drawStage(w, sv, null, name); },
    notes: NOTES, stickers: STICKERS, drawSticker: sticker, hello: HELLO, cheers: CHEERS,
    fresh: function () { return {song: emptySong(), songs: {}, made: 0, drums: 0, shows: 0, outfit: 0, lights: 0, sound: 0}; },
    tidy: function (out, s) {
      var i;
      if (Array.isArray(s.song) && s.song.length === STEPS * ROWS) for (i = 0; i < s.song.length; i++) out.song[i] = s.song[i] ? 1 : 0;
      if (s.songs && typeof s.songs === 'object') for (i = 0; i < SONGS.length; i++) { var n = s.songs[SONGS[i].id]; if (typeof n === 'number' && n > 0) out.songs[SONGS[i].id] = Math.floor(n); }
      if (out.outfit < 0 || out.outfit >= OUTFITS.length) out.outfit = 0;
      if (out.lights < 0 || out.lights >= RAINBOW.length) out.lights = 0;
      if (out.sound < 0 || out.sound >= SOUNDS.length) out.sound = 0;
      out.outfit = Math.floor(out.outfit); out.lights = Math.floor(out.lights); out.sound = Math.floor(out.sound);
    }
  });

  var rules = world.rules;
  rules.SONGS = SONGS; rules.FRIENDS = FRIENDS; rules.NOTES = NOTES; rules.PITCH = PITCH; rules.PENTA = PENTA; rules.GROOVE = GROOVE;
  rules.words = function () {
    var out = [POND_TALK, DRUM_TALK, MAKER_TALK, STAGE_TALK, TITLE, COIN, POND_PICK, POND_PICK_HELP, POND_HELP, POND_SONG_HELP, FREE, SONG_DONE, POND_AGAIN, PLAYED_N, DRUM_HELP, ON_BEAT,
      DRUM_DONE, DRUM_AGAIN, MAKER_HELP, MAKER_KEPT, STAGE_HELP, STAGE_HI, STAGE_EMPTY, STAGE_OF].concat(HELLO, CHEERS, NOTES, SOUND_NAMES, LANES);
    for (var i = 0; i < SONGS.length; i++) out.push(SONGS[i].name);
    for (i = 0; i < FRIENDS.length; i++) out.push(FRIENDS[i].kind);
    return out;
  };
  return {open: world.open, rules: rules};
})();
