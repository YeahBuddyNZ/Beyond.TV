/*
 * Milo's Dino and Spider World (ADR 0114): a jungle of friendly dinosaurs and spiders, walked with the remote like
 * Candy Land, and joined to the other kids' worlds by the Rainbow Gate (worldkit.js, ADR 0111). Four places of its own:
 *  - the Fossil Dig: dig the ground square by square, find every bone, and the dinosaur wakes up and roars;
 *  - Dino Dash: ride a dino through the jungle, OK to jump the logs, grab the gems. A bump is just a stumble;
 *  - the Web Weaver: a spider spins a web dot to dot, following the glowing dot;
 *  - the Dino Nest: warm the eggs until they hatch. They keep warming while you're away. Your dinos live here.
 * Plus Visit (someone's nest, and a kind note), the mailbox and the Rainbow Gate. No losing, no game over: gems only
 * go up and bring new friends. Saved on this TV only (btv.dinos.<id>). Public copy calls it Dino and Spider World.
 */
var Dinos = (function () {
  'use strict';

  var INK = '#2A2440', WHITE = '#FFFFFF', GOLD = '#FFC93C', BONE = '#F4EAD2', AMBER = '#FF9F1C';
  var GEMS = ['#FF5A5A', '#4CA8FF', '#4CD97B', '#FFD84A', '#9E7BFF', '#FF6FB5'];

  // MARK: - Words

  var TITLE = ['O Mundo dos Dinossauros e Aranhas do Milo', 'Milo\'s Dino and Spider World', 'El Mundo de Dinos y Arañas de Milo', 'Milos Dino- und Spinnenwelt', 'Мир динозавров и пауков Майло'];
  var COIN = ['Gemas', 'Gems', 'Gemas', 'Edelsteine', 'Самоцветы'];
  var HELLO = [
    ['Kia ora, {n}! Os dinossauros sentiram sua falta!', 'Kia ora, {n}! The dinos missed you!', '¡Kia ora, {n}! ¡Los dinos te echaron de menos!', 'Kia ora, {n}! Die Dinos haben dich vermisst!', 'Киа ора, {n}! Динозавры скучали!'],
    ['Rooar! Oi, {n}! Pronto para uma aventura?', 'Rooar! Hi {n}! Ready for an adventure?', '¡Rooar! ¡Hola, {n}! ¿Listo para una aventura?', 'Rooar! Hallo {n}! Bereit für ein Abenteuer?', 'Р-р-р! Привет, {n}! Готов к приключениям?'],
    ['Bem-vindo de volta, explorador {n}!', 'Welcome back, explorer {n}!', '¡Bienvenido otra vez, explorador {n}!', 'Willkommen zurück, Entdecker {n}!', 'С возвращением, исследователь {n}!']];
  var CHEERS = [
    ['Que rugido!', 'What a roar!', '¡Qué rugido!', 'Was für ein Brüllen!', 'Вот это рык!'],
    ['Explorador incrível!', 'Amazing explorer!', '¡Explorador increíble!', 'Toller Entdecker!', 'Потрясающий исследователь!'],
    ['Dino-mite!', 'Dino-mite!', '¡Dino-mita!', 'Dino-mastisch!', 'Дино-класс!']];

  var DINO_NAMES = {
    rex: ['Tiranossauro', 'T-rex', 'Tiranosaurio', 'T-Rex', 'Тираннозавр'],
    trike: ['Tricerátops', 'Triceratops', 'Triceratops', 'Triceratops', 'Трицератопс'],
    stego: ['Estegossauro', 'Stegosaurus', 'Estegosaurio', 'Stegosaurus', 'Стегозавр'],
    longneck: ['Braquiossauro', 'Brachiosaurus', 'Braquiosaurio', 'Brachiosaurus', 'Брахиозавр'],
    ptero: ['Pterodáctilo', 'Pterodactyl', 'Pterodáctilo', 'Flugsaurier', 'Птеродактиль']};
  var FOUND_BONE = ['Um osso!', 'A bone!', '¡Un hueso!', 'Ein Knochen!', 'Косточка!'];
  var FOUND_GEM = ['Uma gema brilhante!', 'A shiny gem!', '¡Una gema brillante!', 'Ein glänzender Edelstein!', 'Блестящий самоцвет!'];
  var BONES_LEFT = ['Ossos para achar: {n}', 'Bones to find: {n}', 'Huesos por encontrar: {n}', 'Noch {n} Knochen', 'Осталось косточек: {n}'];
  var WOKE = ['Você achou um {n}! Ele acordou!', 'You found a {n}! It\'s woken up!', '¡Encontraste un {n}! ¡Se ha despertado!', 'Du hast einen {n} gefunden! Er ist aufgewacht!', 'Вы нашли: {n}! Он проснулся!'];
  var TO_NEST = ['Ele foi morar no Ninho dos Dinos.', 'It\'s gone to live at the Dino Nest.', 'Se ha ido a vivir al Nido de Dinos.', 'Er wohnt jetzt im Dino-Nest.', 'Теперь он живёт в Гнезде динозавров.'];
  var OOPS = ['Opa! Levanta e vai!', 'Oops! Up you get!', '¡Uy! ¡Arriba!', 'Hoppla! Weiter geht\'s!', 'Ой! Встаём и дальше!'];
  var DASH_DONE = ['Você pegou {n} gemas!', 'You grabbed {n} gems!', '¡Cogiste {n} gemas!', 'Du hast {n} Edelsteine geschnappt!', 'Собрано самоцветов: {n}!'];
  var WEB_DONE = ['Que teia linda!', 'What a beautiful web!', '¡Qué telaraña tan bonita!', 'Was für ein schönes Netz!', 'Какая красивая паутинка!'];
  var WIGGLE = ['Ele está se mexendo!', 'It\'s wiggling!', '¡Se está moviendo!', 'Es wackelt!', 'Оно шевелится!'];
  var HATCHED = ['Nasceu um bebê {n}!', 'A baby {n} has hatched!', '¡Ha nacido un bebé {n}!', 'Ein Baby-{n} ist geschlüpft!', 'Вылупился малыш: {n}!'];
  var NEST_OF = ['Ninho dos Dinos de {n}', '{n}\'s Dino Nest', 'Nido de Dinos de {n}', '{n}s Dino-Nest', 'Гнездо динозавров: {n}'];
  // What to do, said out loud, for a child who can't read yet (ADR 0115).
  var DIG_TALK = ['Use as setas para mover a caixa branca. Aperte o botão do meio para cavar e achar os ossos!', 'Use the arrows to move the white box. Press the middle button to dig for bones!', 'Usa las flechas para mover el cuadro blanco. ¡Pulsa el botón del medio para cavar y buscar huesos!', 'Beweg das weiße Kästchen mit den Pfeilen. Drück die mittlere Taste, um nach Knochen zu graben!', 'Двигай белую рамку стрелками. Нажми среднюю кнопку, чтобы копать и искать косточки!'];
  var DASH_TALK = ['Aperte o botão do meio para pular os troncos e pegar as gemas!', 'Press the middle button to jump over the logs and grab the gems!', '¡Pulsa el botón del medio para saltar los troncos y coger las gemas!', 'Drück die mittlere Taste, um über die Stämme zu springen und die Edelsteine zu schnappen!', 'Нажимай среднюю кнопку, чтобы прыгать через брёвна и собирать самоцветы!'];
  var WEB_TALK = ['Use as setas para levar a aranha até o ponto que brilha!', 'Use the arrows to take the spider to the glowing dot!', '¡Usa las flechas para llevar la araña al punto que brilla!', 'Bring die Spinne mit den Pfeilen zum leuchtenden Punkt!', 'Веди паучка стрелками к светящейся точке!'];
  var NEST_TALK = ['Escolha um ovo com as setas. Aperte o botão do meio para aquecer!', 'Pick an egg with the arrows. Press the middle button to keep it warm!', 'Elige un huevo con las flechas. ¡Pulsa el botón del medio para calentarlo!', 'Wähl ein Ei mit den Pfeilen. Drück die mittlere Taste, um es zu wärmen!', 'Выбери яйцо стрелками. Нажми среднюю кнопку, чтобы согреть его!'];
  var LOOK_HERE = ['Olha! Tem um osso brilhando. Cave ali!', 'Look! A bone is sparkling. Dig there!', '¡Mira! Hay un hueso brillando. ¡Cava ahí!', 'Schau! Da glitzert ein Knochen. Grab dort!', 'Смотри! Там блестит косточка. Копай там!'];
  var AGAIN = ['Aperte o botão do meio para jogar de novo!', 'Press the middle button to play again!', '¡Pulsa el botón del medio para jugar otra vez!', 'Drück die mittlere Taste, um nochmal zu spielen!', 'Нажми среднюю кнопку, чтобы сыграть ещё!'];
  var VOLCANO_NAME = ['Vulcão', 'Volcano', 'Volcán', 'Vulkan', 'Вулкан'];
  var VOLCANO_ABOUT = ['Pegue as gemas que o vulcão joga', 'Catch the gems the volcano throws', 'Atrapa las gemas que lanza el volcán', 'Fang die Edelsteine, die der Vulkan wirft', 'Лови самоцветы, которые бросает вулкан'];
  var VOLCANO_LOCKED = ['O vulcão está dormindo. Jogue os outros quatro jogos para acordá-lo!', 'The volcano is asleep. Play the other four games to wake it up!', 'El volcán está dormido. ¡Juega a los otros cuatro juegos para despertarlo!', 'Der Vulkan schläft. Spiel die anderen vier Spiele, um ihn zu wecken!', 'Вулкан спит. Сыграй в другие четыре игры, чтобы его разбудить!'];
  var VOLCANO_OPEN = ['O vulcão acordou! Vá até ele!', 'The volcano has woken up! Go and see!', '¡El volcán se ha despertado! ¡Ve a verlo!', 'Der Vulkan ist aufgewacht! Geh hin!', 'Вулкан проснулся! Иди посмотри!'];
  var VOLCANO_TALK = ['Use as setas para os lados para mover a cesta. Pegue as gemas e os ovos que o vulcão joga!', 'Use left and right to move your basket. Catch the gems and eggs the volcano throws!', 'Usa izquierda y derecha para mover la cesta. ¡Atrapa las gemas y los huevos que lanza el volcán!', 'Mit links und rechts bewegst du den Korb. Fang die Edelsteine und Eier, die der Vulkan wirft!', 'Влево и вправо двигают корзинку. Лови самоцветы и яйца, которые бросает вулкан!'];
  var VOLCANO_DONE = ['Você pegou {n} gemas!', 'You caught {n} gems!', '¡Atrapaste {n} gemas!', 'Du hast {n} Edelsteine gefangen!', 'Поймано самоцветов: {n}!'];
  var GOLD_EGG = ['Um ovo dourado! Nasceu um bebê dino!', 'A golden egg! A baby dino has hatched!', '¡Un huevo dorado! ¡Ha nacido un dino bebé!', 'Ein goldenes Ei! Ein Dino-Baby ist geschlüpft!', 'Золотое яйцо! Вылупился динозаврик!'];
  var LEVEL_UP = ['Subiu de nível! Nível {n}!', 'Level up! Level {n}!', '¡Subes de nivel! ¡Nivel {n}!', 'Nächstes Level! Level {n}!', 'Новый уровень! Уровень {n}!'];

  // MARK: - Levels, and the volcano that wakes once the other four games are played (ADR 0116)

  /** A game's level from how many times it has been finished: 1 to 5, up one every two goes. */
  function level(n) { return Math.min(5, 1 + Math.floor((n || 0) / 2)); }
  function volcanoAwake(sv) { return sv.digs > 0 && sv.dashes > 0 && sv.webs > 0 && sv.hatched > 0; }
  /**
   * Called when a game is finished, with how many times it had been finished before: the words to add for a new
   * level, and for the volcano waking up the first time it can.
   */
  function after(w, before) {
    var out = '';
    if (level(before + 1) > level(before)) { out += ' ' + w.fill(LEVEL_UP, level(before + 1)); w.sound('friend'); }
    if (!w.save.volcanoSeen && volcanoAwake(w.save)) { w.save.volcanoSeen = true; w.store(); out += ' ' + w.L(VOLCANO_OPEN); w.sound('roar'); }
    return out;
  }
  /** A game's level as stars, at (x, y). */
  function stars(n, x, y, r) { for (var i = 0; i < 5; i++) D().star(x + i * r * 2.3, y, r, i < n ? GOLD : 'rgba(255,255,255,0.35)'); }

  /** A place's spoken help: what to do, or how to go again once it's done. */
  function talk(line) { return function (w) { return w.s && w.s.done ? AGAIN : line; }; }

  var PLACES = [
    {id: 'dig', x: 200, y: 560, name: ['Escavação de Fósseis', 'Fossil Dig', 'Excavación de Fósiles', 'Fossiliengrabung', 'Раскопки'],
      about: ['Ache todos os ossos e acorde um dinossauro', 'Find every bone and wake up a dinosaur', 'Encuentra todos los huesos y despierta un dinosaurio', 'Finde alle Knochen und weck einen Dino', 'Найдите все кости и разбудите динозавра']},
    {id: 'dash', x: 470, y: 610, name: ['Corrida dos Dinos', 'Dino Dash', 'Carrera de Dinos', 'Dino-Sprint', 'Дино-забег'],
      about: ['Corra pela selva e pule os troncos', 'Run through the jungle and jump the logs', 'Corre por la selva y salta los troncos', 'Renn durch den Dschungel und spring über Stämme', 'Бегите по джунглям и прыгайте через брёвна']},
    {id: 'web', x: 790, y: 620, name: ['Tecelã de Teias', 'Web Weaver', 'Tejedora de Telarañas', 'Netzweber', 'Плетёт паутинку'],
      about: ['Ajude a aranha a tecer uma teia', 'Help the spider spin a web', 'Ayuda a la araña a tejer su tela', 'Hilf der Spinne, ein Netz zu spinnen', 'Помогите паучку сплести паутинку']},
    {id: 'nest', x: 1060, y: 520, name: ['Ninho dos Dinos', 'Dino Nest', 'Nido de Dinos', 'Dino-Nest', 'Гнездо динозавров'],
      about: ['Aqueça os ovos até nascerem', 'Keep the eggs warm until they hatch', 'Calienta los huevos hasta que nazcan', 'Wärm die Eier, bis sie schlüpfen', 'Согревайте яйца, пока не вылупятся']},
    {id: 'volcano', x: 700, y: 285, name: VOLCANO_NAME, about: VOLCANO_ABOUT, lockedTalk: VOLCANO_LOCKED,
      locked: function (w) { return !volcanoAwake(w.save); }}
  ];

  var KINDS = ['rex', 'trike', 'stego', 'longneck', 'ptero'];
  var COLOURS = {rex: '#3FA34D', trike: '#4CA8FF', stego: '#FF9F43', longneck: '#9E7BFF', ptero: '#FF6FB5'};
  // Where each skeleton lies in the dig: [column, row] on a 10 by 6 grid.
  var BONES = {
    rex: [[7, 0], [8, 0], [7, 1], [6, 2], [5, 2], [4, 2], [3, 2], [2, 3], [1, 3], [4, 3], [5, 3], [4, 4], [5, 4], [4, 5], [6, 5], [6, 3]],
    trike: [[8, 1], [8, 2], [7, 2], [6, 2], [5, 2], [4, 2], [3, 2], [2, 2], [1, 3], [3, 3], [6, 3], [3, 4], [6, 4], [3, 5], [6, 5]],
    stego: [[2, 1], [4, 1], [6, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 3], [0, 3], [3, 3], [6, 3], [3, 4], [6, 4]],
    longneck: [[8, 0], [7, 0], [7, 1], [6, 2], [5, 3], [4, 3], [3, 3], [2, 3], [1, 4], [0, 4], [3, 4], [5, 4], [3, 5], [5, 5]],
    ptero: [[0, 1], [1, 1], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 1], [9, 1], [4, 1], [5, 1], [4, 3], [5, 3], [5, 0]]};

  var FRIENDS = [
    {id: 'rex', name: 'Rexy', at: 0, kind: ['tiranossauro bebê', 'baby T-rex', 'tiranosaurio bebé', 'Baby-T-Rex', 'малыш-тираннозавр']},
    {id: 'spider', name: 'Webby', at: 25, kind: ['aranha amiga', 'friendly spider', 'araña amiga', 'freundliche Spinne', 'дружелюбный паучок'], col: '#9E7BFF'},
    {id: 'trike', name: 'Trixie', at: 60, kind: ['tricerátops', 'triceratops', 'triceratops', 'Triceratops', 'трицератопс']},
    {id: 'ptero', name: 'Pip', at: 110, kind: ['pterodáctilo', 'pterodactyl', 'pterodáctilo', 'Flugsaurier', 'птеродактиль']},
    {id: 'stego', name: 'Stomp', at: 170, kind: ['estegossauro', 'stegosaurus', 'estegosaurio', 'Stegosaurus', 'стегозавр']},
    {id: 'spider', name: 'Jumpy', at: 240, kind: ['aranha saltadora', 'jumping spider', 'araña saltarina', 'Springspinne', 'паук-скакун'], col: '#FF5A5A'},
    {id: 'longneck', name: 'Longo', at: 320, kind: ['braquiossauro', 'brachiosaurus', 'braquiosaurio', 'Brachiosaurus', 'брахиозавр']},
    {id: 'spider', name: 'Glimmer', at: 410, kind: ['aranha arco-íris', 'rainbow spider', 'araña arcoíris', 'Regenbogenspinne', 'радужный паучок'], col: '#4CD97B'}
  ];

  var NOTES = [
    ['Seus dinossauros são incríveis!', 'Your dinos are awesome!', '¡Tus dinos son geniales!', 'Deine Dinos sind toll!', 'Твои динозавры классные!'],
    ['Que rugido poderoso!', 'What a mighty roar!', '¡Qué rugido tan fuerte!', 'Was für ein mächtiges Brüllen!', 'Какой могучий рык!'],
    ['Adorei as suas teias!', 'I love your spider webs!', '¡Me encantan tus telarañas!', 'Ich liebe deine Spinnennetze!', 'Обожаю твои паутинки!'],
    ['Vamos explorar juntos?', 'Shall we go exploring together?', '¿Exploramos juntos?', 'Gehen wir zusammen auf Entdeckung?', 'Пойдём вместе исследовать?'],
    ['Seu mundo é muito legal!', 'Your world is so cool!', '¡Tu mundo es genial!', 'Deine Welt ist so cool!', 'Твой мир такой классный!'],
    ['Você é demais!', 'You\'re the best!', '¡Eres lo más!', 'Du bist super!', 'Ты лучше всех!'],
    ['Eu te amo!', 'I love you!', '¡Te quiero!', 'Ich hab dich lieb!', 'Я тебя люблю!'],
    ['Estou muito orgulhoso de você!', 'I\'m so proud of you!', '¡Estoy muy orgulloso de ti!', 'Ich bin so stolz auf dich!', 'Я так тобой горжусь!'],
    ['Você é um explorador corajoso!', 'You\'re a brave explorer!', '¡Eres un explorador valiente!', 'Du bist ein mutiger Entdecker!', 'Ты смелый исследователь!'],
    ['Me mostra os seus bebês dinossauros?', 'Will you show me your baby dinos?', '¿Me enseñas tus dinos bebé?', 'Zeigst du mir deine Dino-Babys?', 'Покажешь своих динозавриков?']];
  var STICKERS = ['bone', 'star', 'heart', 'footprint', 'spider', 'egg'];

  // MARK: - Shapes

  var w0 = null;
  function D() { return w0.D; }
  /** A friendly dinosaur standing on (x, y), facing right. */
  function dino(kind, x, y, s, col, t, dir) {
    var d = D(), c = d.ctx(), step = Math.sin(t * 6) * 6, dark = 'rgba(0,0,0,0.18)';
    c.save(); c.translate(x, y); c.scale(s * (dir || 1), s);
    d.oval(0, 2, 70, 10, 'rgba(0,0,0,0.15)');
    if (kind === 'ptero') {
      var flap = Math.sin(t * 7) * 30;
      d.poly([0, -90, -100, -120 - flap, -60, -80], col); d.poly([0, -90, 100, -120 - flap, 60, -80], col);
      d.oval(0, -86, 24, 16, col); d.disc(26, -100, 16, col); d.poly([38, -104, 74, -98, 38, -92], AMBER); d.poly([14, -112, -10, -132, 20, -114], col);
      d.disc(30, -104, 4, INK);
    } else if (kind === 'longneck') {
      d.box(-40, -50, 18, 50 + step * 0.3, 8, col); d.box(20, -50, 18, 50 - step * 0.3, 8, col);
      d.poly([-50, -70, -130, -40, -50, -40], col);
      d.oval(0, -66, 64, 36, col);
      d.line(40, -80, 80, -180, 26, col); d.oval(92, -186, 26, 16, col); d.disc(98, -192, 4, INK);
      d.oval(0, -60, 40, 18, dark);
    } else {
      d.box(-30, -40, 22, 40 + step * 0.3, 8, col); d.box(14, -40, 22, 40 - step * 0.3, 8, col);
      if (kind === 'trike' || kind === 'stego') { d.box(-50, -40, 18, 40 - step * 0.3, 8, col); d.box(34, -40, 18, 40 + step * 0.3, 8, col); }
      d.poly([-50, -64, -120, -30 + Math.sin(t * 3) * 6, -50, -36], col);
      if (kind === 'stego') for (var i = 0; i < 5; i++) d.poly([-50 + i * 24, -82, -38 + i * 24, -118 + (i % 2) * 10, -26 + i * 24, -82], AMBER);
      if (kind === 'stego') for (i = 0; i < 2; i++) d.poly([-104 + i * 16, -40, -110 + i * 16, -62, -96 + i * 16, -42], BONE);
      d.oval(0, -62, 62, 34, col);
      d.oval(0, -54, 44, 16, dark);
      if (kind === 'rex') {
        d.disc(56, -104, 30, col); d.box(56, -100, 36, 26, 10, col); d.line(40, -70, 58, -60, 6, col);
        d.disc(62, -112, 5, INK); d.line(66, -84, 88, -84, 3, INK);
      } else if (kind === 'trike') {
        d.disc(66, -60, 36, '#7FC2FF'); d.disc(72, -56, 24, col);
        d.poly([70, -76, 110, -96, 82, -66], BONE); d.poly([84, -62, 112, -60, 88, -52], BONE);
        d.disc(80, -62, 4, INK);
      } else { d.disc(66, -50, 18, col); d.disc(72, -54, 4, INK); }
    }
    c.restore();
  }
  /** A friendly spider with big eyes. */
  function spider(x, y, s, col, t) {
    var d = D(), c = d.ctx();
    c.save(); c.translate(x, y); c.scale(s, s);
    for (var i = 0; i < 4; i++) for (var side = -1; side <= 1; side += 2) {
      var a = (i - 1.5) * 0.45, wig = Math.sin(t * 8 + i + side) * 6;
      var kx = side * (40 + i * 4), ky = -40 + (i - 1.5) * 16 + wig;
      d.line(0, -30, kx, ky - 20, 7, INK); d.line(kx, ky - 20, side * (56 + i * 6), ky + 20 + a * 10, 7, INK);
    }
    d.disc(0, -26, 30, col); d.disc(0, -60, 22, col);
    d.disc(-9, -64, 9, WHITE); d.disc(9, -64, 9, WHITE); d.disc(-8, -63, 4, INK); d.disc(10, -63, 4, INK);
    d.disc(0, -26, 12, 'rgba(255,255,255,0.25)');
    c.restore();
  }
  function friend(w, i, x, y, s, t) {
    w0 = w;
    var f = FRIENDS[i];
    if (f.id === 'spider') spider(x, y, s * 0.8, f.col, t + i);
    else dino(f.id, x, y, s * 0.7, COLOURS[f.id], t + i, 1);
  }
  function explorer(x, y, s, t, dir) {
    var d = D(), c = d.ctx();
    c.save(); c.translate(x, y); c.scale(s * (dir || 1), s);
    d.box(-16, -44, 12, 44, 5, '#5B6B3A'); d.box(4, -44, 12, 44, 5, '#5B6B3A');
    d.box(-24, -110, 48, 70, 14, '#C9A66B');
    d.line(-22, -104, -36, -66, 10, '#F2C7A5'); d.line(22, -104, 36, -66, 10, '#F2C7A5');
    d.disc(0, -136, 28, '#F2C7A5'); d.face(0, -134, 1);
    d.oval(0, -158, 44, 10, '#D8B26E'); d.box(-24, -176, 48, 20, 10, '#D8B26E');
    c.restore();
  }
  function player(w, x, y, s, t, dir, moving) { w0 = w; explorer(x, y, s * 0.9, moving ? t * 1.5 : t, dir); }
  function bone(x, y, r, a) {
    var d = D(), c = d.ctx();
    c.save(); c.translate(x, y); c.rotate(a || 0);
    d.box(-r, -r * 0.22, r * 2, r * 0.44, r * 0.2, BONE);
    d.disc(-r, -r * 0.3, r * 0.3, BONE); d.disc(-r, r * 0.3, r * 0.3, BONE); d.disc(r, -r * 0.3, r * 0.3, BONE); d.disc(r, r * 0.3, r * 0.3, BONE);
    c.restore();
  }
  function gem(x, y, r, col) { D().poly([x, y - r, x + r * 0.8, y - r * 0.2, x, y + r, x - r * 0.8, y - r * 0.2], col); D().poly([x, y - r, x + r * 0.4, y - r * 0.2, x, y + r * 0.3, x - r * 0.4, y - r * 0.2], 'rgba(255,255,255,0.45)'); }
  function egg(x, y, r, col, wob) {
    var d = D(), c = d.ctx();
    c.save(); c.translate(x, y); c.rotate(wob || 0);
    d.oval(0, -r * 1.2, r, r * 1.3, '#FFF6E0');
    for (var i = 0; i < 4; i++) d.disc(-r * 0.5 + (i % 2) * r, -r * (0.6 + i * 0.4), r * 0.18, col);
    c.restore();
  }
  function sticker(w, id, x, y, r) {
    w0 = w;
    var d = D(), c = d.ctx();
    d.disc(x, y, r, '#E8F7D8'); d.ring(x, y, r, '#3FA34D', 5);
    c.save(); c.translate(x, y); c.scale(r / 70, r / 70);
    if (id === 'bone') bone(0, 0, 34, -0.4);
    else if (id === 'star') d.star(0, 0, 44, GOLD);
    else if (id === 'heart') d.heart(0, 4, 40, '#FF5A8C');
    else if (id === 'footprint') { d.oval(0, 14, 22, 26, '#5B6B3A'); d.oval(-22, -22, 9, 14, '#5B6B3A'); d.oval(0, -30, 9, 14, '#5B6B3A'); d.oval(22, -22, 9, 14, '#5B6B3A'); }
    else if (id === 'spider') spider(0, 40, 0.7, '#9E7BFF', 0);
    else egg(0, 40, 30, '#4CD97B', 0);
    c.restore();
  }

  // MARK: - The map

  var PATH = [[200, 560], [330, 610], [470, 610], [620, 560], [790, 620], [930, 590], [1060, 520], [1000, 420], [900, 350]];
  function drawMap(w) {
    w0 = w;
    var d = D(), c = d.ctx(), t = w.clock, i;
    d.sky('#8FD3FF', '#E8F7D8');
    // A friendly volcano puffing little clouds.
    d.poly([440, 340, 600, 150, 680, 150, 840, 340], '#8A6A52'); d.poly([600, 150, 680, 150, 660, 180, 620, 180], '#FF7A3C');
    for (i = 0; i < 4; i++) { var ph = (t * 0.25 + i * 0.25) % 1; c.save(); c.globalAlpha = 1 - ph; d.disc(640 + Math.sin(i) * 20, 140 - ph * 120, 20 + ph * 30, WHITE); c.restore(); }
    // Once it's awake, lava runs down the sides and gems pop out of the top.
    if (volcanoAwake(w.save)) {
      for (i = 0; i < 3; i++) d.line(615 + i * 25, 175, 560 + i * 60 + Math.sin(t + i) * 6, 300 + i * 10, 10, 'rgba(255,122,60,0.85)');
      for (i = 0; i < 3; i++) { var gp = (t * 0.6 + i / 3) % 1; gem(640 + (i - 1) * 80 * gp, 150 - Math.sin(gp * Math.PI) * 90, 10, GEMS[i]); }
    }
    d.oval(160, 350, 300, 80, '#5FB35A'); d.oval(1120, 350, 340, 90, '#5FB35A');
    d.box(0, 330, w.W, w.H - 330, 0, '#7CC96A');
    // A dirt trail with footprints.
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#C9A66B'; c.lineWidth = 56; c.beginPath(); c.moveTo(PATH[0][0], PATH[0][1]); for (i = 1; i < PATH.length; i++) c.lineTo(PATH[i][0], PATH[i][1]); c.stroke();
    for (i = 0; i < PATH.length - 1; i++) { var mx = (PATH[i][0] + PATH[i + 1][0]) / 2, my = (PATH[i][1] + PATH[i + 1][1]) / 2; d.oval(mx - 10, my, 8, 10, '#A8875A'); d.oval(mx + 12, my - 6, 8, 10, '#A8875A'); }
    // Ferns and palm trees.
    var trees = [[90, 450], [240, 440], [580, 700], [1230, 640], [640, 470], [1200, 420]];
    for (i = 0; i < trees.length; i++) {
      var tx = trees[i][0], ty = trees[i][1], sway = Math.sin(t + i) * 4;
      d.line(tx, ty, tx + sway, ty - 80, 10, '#8A6A52');
      for (var k = 0; k < 5; k++) { var a = -Math.PI / 2 + (k - 2) * 0.6; d.line(tx + sway, ty - 80, tx + sway + Math.cos(a) * 50, ty - 80 + Math.sin(a) * 30 + 20, 12, '#3FA34D'); }
    }
  }
  function drawPlace(w, id, t) {
    w0 = w;
    var d = D();
    if (id === 'dig') { d.oval(0, -14, 70, 22, '#8A6A52'); bone(-14, -24, 22, 0.3); d.line(40, -10, 66, -80, 6, '#8A6A52'); d.poly([56, -80, 76, -80, 74, -100, 58, -100], '#9AA3B5'); }
    else if (id === 'dash') { d.box(-70, -26, 140, 26, 12, '#8A6A52'); d.disc(-70, -13, 13, '#C9A66B'); dino('rex', 10, -26, 0.4, COLOURS.rex, t * 1.5, 1); }
    else if (id === 'web') {
      for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2; d.line(0, -70, Math.cos(a) * 60, -70 + Math.sin(a) * 60, 2, WHITE); }
      for (var r = 20; r <= 60; r += 20) D().ring(0, -70, r, WHITE, 2);
      spider(0, -50 + Math.sin(t * 2) * 6, 0.4, '#9E7BFF', t);
    } else if (id === 'nest') { d.oval(0, -14, 70, 24, '#A8875A'); egg(-22, -18, 18, '#4CA8FF', Math.sin(t * 5) * 0.1); egg(20, -18, 18, '#FF6FB5', -Math.sin(t * 5) * 0.1); }
    else if (id === 'volcano') {
      var sv = w.save, c = d.ctx();
      if (volcanoAwake(sv)) {
        d.oval(0, -20, 80, 30, 'rgba(255,122,60,0.5)');
        for (var g = 0; g < 4; g++) { var ga = t * 2 + g * 1.57; gem(Math.cos(ga) * 50, -40 + Math.sin(ga) * 18, 14, GEMS[g]); }
        d.sparkle(0, -70, 12 + Math.sin(t * 6) * 4, GOLD);
      } else {
        // Asleep: a padlock, and the four games as pictures, bright once each is played.
        d.box(-26, -52, 52, 40, 10, GOLD); d.ring(0, -52, 16, GOLD, 7); d.disc(0, -34, 6, INK);
        var done = [sv.digs > 0, sv.dashes > 0, sv.webs > 0, sv.hatched > 0];
        d.box(-96, -4, 192, 44, 22, 'rgba(255,255,255,0.85)');
        for (var n = 0; n < 4; n++) {
          var px = -66 + n * 44; c.save(); c.globalAlpha = done[n] ? 1 : 0.3;
          if (n === 0) bone(px, 18, 14, 0); else if (n === 1) dino('rex', px, 34, 0.2, COLOURS.rex, 0, 1);
          else if (n === 2) webPic(px, 18, 1); else egg(px, 18, 13, '#FF6FB5', 0);
          c.restore();
        }
      }
    }
  }

  // MARK: - Little pictures for the button help (pictures, not words)

  function boxPic(x, y) { var d = D(); d.box(x - 20, y - 20, 40, 40, 8, '#94735A'); d.frame(x - 22, y - 22, 44, 44, 9, WHITE, 4); }
  function shovel(x, y) { var d = D(); d.line(x + 14, y - 22, x - 2, y + 4, 6, '#8A6A52'); d.poly([x - 14, y - 2, x + 4, y + 8, x - 6, y + 24, x - 22, y + 12], '#B8C4CC'); bone(x + 12, y + 16, 8, 0); }
  function jumpPic(x, y) { var d = D(); d.box(x - 24, y + 8, 48, 16, 7, '#8A6A52'); d.line(x - 22, y + 2, x, y - 20, 4, INK); d.line(x, y - 20, x + 22, y + 2, 4, INK); d.poly([x + 22, y + 6, x + 12, y - 2, x + 24, y - 6], INK); }
  function runPic(x, y) { dino('rex', x, y + 18, 0.28, COLOURS.rex, w0.clock * 2, 1); }
  function warmPic(x, y) { var d = D(); egg(x, y + 2, 18, '#FF6FB5', 0); d.heart(x + 18, y - 16, 9, '#FF5A5A'); }
  function webPic(x, y, s) { var d = D(); for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; d.line(x, y, x + Math.cos(a) * 16 * s, y + Math.sin(a) * 16 * s, 1.5, WHITE); } d.ring(x, y, 8 * s, WHITE, 1.5); d.ring(x, y, 14 * s, WHITE, 1.5); }

  // MARK: - The Fossil Dig

  var DC = 10, DR = 6, CELL = 76, DX = 640 - DC * CELL / 2, DY = 150;
  function newDig(w) {
    var kind = KINDS[w.save.digs % KINDS.length], cells = [], i, bones = BONES[kind];
    for (i = 0; i < DC * DR; i++) cells.push({dug: false, bone: false, gem: false});
    for (i = 0; i < bones.length; i++) cells[bones[i][1] * DC + bones[i][0]].bone = true;
    for (var g = 0; g < 2 + level(w.save.digs); g++) { var at = Math.floor(w.rnd() * cells.length); if (!cells[at].bone) cells[at].gem = true; }
    return {kind: kind, cells: cells, cx: 5, cy: 3, left: bones.length, done: false, t: 0, woke: 0, miss: 0, hint: -1};
  }
  /** After a few empty digs, one bone still in the ground sparkles: never stuck digging nothing. */
  function hiddenBone(s) {
    var best = -1, far = 1e9;
    for (var i = 0; i < s.cells.length; i++) {
      if (!s.cells[i].bone || s.cells[i].dug) continue;
      var d = Math.abs(i % DC - s.cx) + Math.abs(Math.floor(i / DC) - s.cy);
      if (d < far) { far = d; best = i; }
    }
    return best;
  }
  var DIG = {
    open: function (w) { w.s = newDig(w); },
    key: function (w, k) {
      var s = w.s;
      if (s.done) { if (k === w.OK && s.woke > 1.2) { w.s = newDig(w); w.sound('pop'); w.say(w.L(DIG_TALK)); } return; }
      if (k === w.LEFT) s.cx = Math.max(0, s.cx - 1);
      else if (k === w.RIGHT) s.cx = Math.min(DC - 1, s.cx + 1);
      else if (k === w.UP) s.cy = Math.max(0, s.cy - 1);
      else if (k === w.DOWN) s.cy = Math.min(DR - 1, s.cy + 1);
      else if (k === w.OK) {
        var cell = s.cells[s.cy * DC + s.cx], x = DX + s.cx * CELL + CELL / 2, y = DY + s.cy * CELL + CELL / 2;
        if (cell.dug) { w.sound('plop'); return; }
        cell.dug = true; w.sound('dig');
        if (cell.bone) { s.miss = 0; s.hint = -1; }
        else if (++s.miss >= 5 && s.hint < 0) { s.hint = hiddenBone(s); if (s.hint >= 0) w.say(w.L(LOOK_HERE)); }
        for (var i = 0; i < 6; i++) w.part(x, y, (w.rnd() - 0.5) * 300, -100 - w.rnd() * 200, 0.6, '#8A6A52', 6, 0, 600);
        if (cell.bone) {
          s.left--; w.give(1, x, y - 30); w.sound('pick');
          if (s.left > 0 && s.left % 4 === 0) w.say(w.fill(BONES_LEFT, s.left), false);
          else if (s.left > 0) w.say(w.L(FOUND_BONE), false);
          if (!s.left) wake(w);
        } else if (cell.gem) { w.give(3, x, y - 30); w.sound('coin'); w.burst(x, y, 12, 200, 1); w.say(w.L(FOUND_GEM), false); }
        return;
      }
      w.sound('step');
    },
    step: function (w, dt) { w.s.t += dt; if (w.s.done) w.s.woke += dt; },
    draw: function (w) { drawDig(w); }
  };
  function wake(w) {
    var s = w.s;
    s.done = true;
    w.save.dinos[s.kind] = (w.save.dinos[s.kind] || 0) + 1;
    var more = after(w, w.save.digs++);
    w.give(10, 640, 300); w.point(); w.sound('roar'); w.confetti();
    w.say(w.fill(WOKE, w.L(DINO_NAMES[s.kind])) + ' ' + w.L(TO_NEST) + more + ' ' + w.L(AGAIN));
  }
  function drawDig(w) {
    w0 = w;
    var d = D(), s = w.s, t = w.clock, i;
    d.sky('#FFE0A8', '#E8C38A');
    d.box(DX - 20, DY - 20, DC * CELL + 40, DR * CELL + 40, 20, '#6E5038');
    for (var r = 0; r < DR; r++) for (var cI = 0; cI < DC; cI++) {
      var cell = s.cells[r * DC + cI], x = DX + cI * CELL, y = DY + r * CELL;
      if (!cell.dug) { d.box(x + 2, y + 2, CELL - 4, CELL - 4, 10, (r + cI) % 2 ? '#8A6A52' : '#94735A'); d.disc(x + 20, y + 22, 4, 'rgba(0,0,0,0.15)'); d.disc(x + 50, y + 50, 5, 'rgba(0,0,0,0.12)'); }
      else {
        d.box(x + 2, y + 2, CELL - 4, CELL - 4, 10, '#E8C38A');
        if (cell.bone && !s.done) bone(x + CELL / 2, y + CELL / 2, 22, (r + cI) % 3 - 1);
        if (cell.gem) gem(x + CELL / 2, y + CELL / 2, 16, GEMS[(r + cI) % GEMS.length]);
      }
    }
    if (s.done) {
      var rise = Math.min(1, s.woke * 1.5);
      d.box(DX - 20, DY - 20, DC * CELL + 40, DR * CELL + 40, 20, 'rgba(255,240,210,0.55)');
      dino(s.kind, 640, DY + DR * CELL - 20, 1.5 + rise * 0.3, COLOURS[s.kind], t, 1);
    } else d.frame(DX + s.cx * CELL - 2, DY + s.cy * CELL - 2, CELL + 4, CELL + 4, 12, WHITE, 5);
    if (!s.done && s.hint >= 0 && !s.cells[s.hint].dug) {
      var hx = DX + (s.hint % DC) * CELL + CELL / 2, hy = DY + Math.floor(s.hint / DC) * CELL + CELL / 2;
      for (i = 0; i < 4; i++) d.sparkle(hx + Math.cos(t * 3 + i * 1.6) * 26, hy + Math.sin(t * 3 + i * 1.6) * 26, 9 + Math.sin(t * 8 + i) * 3, GOLD);
    }
    // The bones as pictures: found ones bright, the ones still to find pale.
    if (!s.done) { var all = BONES[s.kind].length, got = all - s.left, bw = 50, bx = 640 - (all - 1) * bw / 2; d.box(bx - 40, 88, (all - 1) * bw + 80, 48, 24, '#6E5038'); for (i = 0; i < all; i++) { var cc = d.ctx(); cc.save(); cc.globalAlpha = i < got ? 1 : 0.35; bone(bx + i * bw, 112, 17, 0); cc.restore(); } }
    w.title(w.L(PLACES[0].name)); stars(level(w.save.digs), 1050, 40, 11);
    w.jar(1220, 78);
    w.particles();
    if (s.done && s.woke > 1.2) w.card(w.fill(WOKE, w.L(DINO_NAMES[s.kind])), w.L(TO_NEST), '');
    else if (!s.done) { w.banner(); w.keys([{k: 'pad', pic: boxPic}, {k: 'ok', pic: shovel}, {k: 'back'}]); }
    if (s.done && s.woke > 1.2) w.keys([{k: 'ok', pic: shovel}, {k: 'back'}]);
  }

  // MARK: - Dino Dash

  var DASH_TIME = 40, GROUND = 580, RUN_X = 260, SPEED = 380;
  var DASH = {
    open: function (w) { w.s = newDash(w); w.sound('chime'); },
    key: function (w, k) {
      var s = w.s;
      if (s.done) { if (k === w.OK) { w.s = newDash(w); w.sound('pop'); w.say(w.L(DASH_TALK)); } return; }
      if ((k === w.OK || k === w.UP) && s.y >= 0) { s.vy = -980; s.y = -1; w.sound('whoosh'); }
    },
    step: function (w, dt) {
      var s = w.s, i;
      s.t += dt;
      if (s.done) return;
      if (s.y < 0) { s.vy += 2600 * dt; s.y += s.vy * dt; if (s.y >= 0) { s.y = 0; s.vy = 0; w.sound('stomp'); } }
      s.slow = Math.max(0, s.slow - dt);
      var sp = SPEED * (1 + 0.1 * (s.lvl - 1)) * (s.slow ? 0.5 : 1);
      s.scroll += sp * dt;
      s.spawn -= dt;
      if (s.spawn <= 0 && s.t < DASH_TIME - 2) {
        var kind = w.rnd() < 0.55 ? 'log' : 'gem';
        s.things.push({x: 1340, kind: kind, y: kind === 'gem' ? -(90 + w.rnd() * 140) : 0, col: GEMS[Math.floor(w.rnd() * GEMS.length)], hit: false});
        s.spawn = (0.9 + w.rnd() * 0.8) * (1 - 0.06 * (s.lvl - 1));
      }
      for (i = s.things.length - 1; i >= 0; i--) {
        var th = s.things[i];
        th.x -= sp * dt;
        if (th.x < -80) { s.things.splice(i, 1); continue; }
        if (th.hit || Math.abs(th.x - RUN_X) > 50) continue;
        if (th.kind === 'gem' && Math.abs(th.y - (s.y - 60)) < 80) { th.hit = true; s.got++; w.give(1, th.x, GROUND + th.y); w.sound('coin'); w.burst(th.x, GROUND + th.y, 8, 150, 1); }
        else if (th.kind === 'log' && s.y > -50) { th.hit = true; s.slow = 0.8; s.bumps++; w.sound('plop'); if (s.bumps % 3 === 1) w.say(w.L(OOPS), false); }
        else if (th.kind === 'log' && !th.over) { th.over = true; s.jumps++; }
      }
      if (s.t >= DASH_TIME) {
        s.done = true;
        var more = after(w, w.save.dashes++);
        w.give(5, 640, 300); w.point(); w.sound('yay'); w.confetti();
        w.say(w.fill(DASH_DONE, s.got) + more + ' ' + w.L(AGAIN));
      }
    },
    draw: function (w) { drawDash(w); }
  };
  function newDash(w) { return {lvl: level(w.save.dashes), t: 0, y: 0, vy: 0, scroll: 0, spawn: 1, things: [], got: 0, bumps: 0, jumps: 0, slow: 0, done: false}; }
  function drawDash(w) {
    w0 = w;
    var d = D(), s = w.s, t = w.clock, i;
    d.sky('#8FD3FF', '#E8F7D8');
    d.poly([300 - (s.scroll * 0.1) % 1400, 400, 500 - (s.scroll * 0.1) % 1400, 230, 700 - (s.scroll * 0.1) % 1400, 400], '#A08A70');
    for (i = 0; i < 8; i++) { var hx = ((i * 260 - s.scroll * 0.4) % 2080 + 2080) % 2080 - 200; d.oval(hx, 470, 160, 70, '#5FB35A'); }
    d.box(0, GROUND, w.W, w.H - GROUND, 0, '#7CC96A');
    for (i = 0; i < 14; i++) { var fx = ((i * 120 - s.scroll) % 1680 + 1680) % 1680 - 100; d.line(fx, GROUND + 30, fx + 10, GROUND + 10, 6, '#3FA34D'); }
    for (i = 0; i < s.things.length; i++) {
      var th = s.things[i];
      if (th.kind === 'log') { d.box(th.x - 46, GROUND - 40, 92, 40, 16, th.hit ? '#B08A6A' : '#8A6A52'); d.disc(th.x - 46, GROUND - 20, 20, '#C9A66B'); d.ring(th.x - 46, GROUND - 20, 10, '#8A6A52', 3); }
      else if (!th.hit) gem(th.x, GROUND + th.y, 22, th.col);
    }
    var bounce = s.slow ? Math.sin(t * 30) * 4 : 0;
    dino('rex', RUN_X, GROUND + s.y, 0.9, COLOURS.rex, t * 2, 1);
    explorer(RUN_X - 4, GROUND + s.y - 76 + bounce, 0.45, t, 1);
    // How far to go, as a picture: the dino runs along the track to the flag.
    var k = Math.min(1, s.t / DASH_TIME), tx = 340, tw = 600;
    d.box(tx, 118, tw, 16, 8, 'rgba(255,255,255,0.7)'); d.box(tx, 118, tw * k, 16, 8, '#3FA34D');
    d.line(tx + tw + 14, 92, tx + tw + 14, 136, 4, INK); d.poly([tx + tw + 16, 92, tx + tw + 50, 102, tx + tw + 16, 112], '#FF5A5A');
    dino('rex', tx + tw * k, 130, 0.3, COLOURS.rex, t * 2, 1);
    w.title(w.L(PLACES[1].name)); stars(s.lvl, 1050, 40, 11);
    w.jar(1220, 78);
    w.particles();
    if (s.done) { w.card(w.fill(DASH_DONE, s.got), w.L(CHEERS[2]), ''); w.keys([{k: 'ok', pic: runPic}, {k: 'back'}]); }
    else { w.banner(); w.keys([{k: 'ok', pic: jumpPic}, {k: 'back'}]); }
  }

  // MARK: - The Web Weaver

  var WCX = 640, WCY = 400;
  var DOTS = (function () {
    var out = [[WCX, WCY]];
    for (var ring = 0; ring < 2; ring++) for (var i = 0; i < 8; i++) { var a = -Math.PI / 2 + i / 8 * Math.PI * 2, r = ring ? 230 : 120; out.push([WCX + Math.cos(a) * r * 1.3, WCY + Math.sin(a) * r]); }
    return out;
  })();
  // Each web: the dots to visit in order (0 the middle, 1 to 8 the inner ring, 9 to 16 the outer ring).
  var WEBS = [
    [9, 10, 11, 12, 13, 14, 15, 16, 9],
    [0, 9, 0, 11, 0, 13, 0, 15, 0],
    [1, 2, 3, 4, 5, 6, 7, 8, 1],
    [9, 12, 15, 10, 13, 16, 11, 14, 9],
    [0, 1, 9, 10, 2, 0, 5, 13, 14, 6, 0],
    // Bigger webs for the higher levels.
    [9, 1, 2, 10, 11, 3, 4, 12, 13, 5, 6, 14, 9],
    [0, 1, 9, 16, 8, 0, 4, 12, 13, 5, 0, 7, 15, 0],
    [9, 10, 11, 12, 13, 14, 15, 16, 9, 1, 3, 5, 7, 1]];
  function nearestDot(from, k, LEFT, UP, RIGHT, DOWN) {
    var dx = k === LEFT ? -1 : k === RIGHT ? 1 : 0, dy = k === UP ? -1 : k === DOWN ? 1 : 0, best = -1, score = 1e9;
    for (var i = 0; i < DOTS.length; i++) {
      if (i === from) continue;
      var ax = DOTS[i][0] - DOTS[from][0], ay = DOTS[i][1] - DOTS[from][1], along = dx ? ax * dx : ay * dy, side = dx ? Math.abs(ay) : Math.abs(ax);
      if (along <= 10) continue;
      var sc = along + side * 1.2;
      if (sc < score) { score = sc; best = i; }
    }
    return best;
  }
  var WEB = {
    open: function (w) { w.s = newWeb(w.save.webs); },
    key: function (w, k) {
      var s = w.s;
      if (s.done) { if (k === w.OK) { w.s = newWeb(w.save.webs); w.sound('pop'); w.say(w.L(WEB_TALK)); } return; }
      if (k === w.OK) { w.sound('pick'); return; }
      var to = nearestDot(s.at, k, w.LEFT, w.UP, w.RIGHT, w.DOWN);
      if (to < 0) return;
      s.threads.push([s.at, to]); s.at = to; s.move = 1;
      w.sound('step');
      if (to === WEBS[s.web][s.n]) {
        s.n++; w.note(392 + s.n * 40, 0.25, 'sine', 0.1);
        if (s.n <= 12) w.give(1, DOTS[to][0], DOTS[to][1] - 40);
        if (s.n >= WEBS[s.web].length) {
          s.done = true;
          var more = after(w, w.save.webs++);
          w.give(8, WCX, WCY); w.point(); w.sound('yay'); w.confetti(); w.say(w.L(WEB_DONE) + more + ' ' + w.L(AGAIN));
        }
      }
    },
    step: function (w, dt) { var s = w.s; s.t += dt; if (s.move) s.move = Math.max(0, s.move - dt * 5); },
    draw: function (w) { drawWeb(w); }
  };
  function newWeb(n) { var web = n % WEBS.length; return {web: web, n: 0, at: WEBS[web][0] === 0 ? 16 : 0, threads: [], move: 0, done: false, t: 0}; }
  function drawWeb(w) {
    w0 = w;
    var d = D(), s = w.s, t = w.clock, i, c = d.ctx();
    d.sky('#1B2A4A', '#3B5B7A');
    d.disc(1080, 160, 60, '#FFF3C4');
    d.line(WCX, 0, WCX, WCY - 240, 3, 'rgba(255,255,255,0.6)');
    var plan = WEBS[s.web];
    for (i = 0; i < plan.length - 1; i++) { var a = DOTS[plan[i]], b = DOTS[plan[i + 1]]; c.save(); c.globalAlpha = 0.18; d.line(a[0], a[1], b[0], b[1], 6, WHITE); c.restore(); }
    for (i = 0; i < s.threads.length; i++) { var p = DOTS[s.threads[i][0]], q = DOTS[s.threads[i][1]]; d.line(p[0], p[1], q[0], q[1], 3, s.done ? GOLD : WHITE); }
    var want = s.done ? -1 : plan[s.n];
    for (i = 0; i < DOTS.length; i++) {
      var glow = i === want;
      if (glow) d.disc(DOTS[i][0], DOTS[i][1], 22 + Math.sin(t * 8) * 5, 'rgba(255,240,140,0.6)');
      d.disc(DOTS[i][0], DOTS[i][1], 10, glow ? GOLD : 'rgba(255,255,255,0.7)');
    }
    if (s.done) for (i = 0; i < 20; i++) d.sparkle(DOTS[i % DOTS.length][0] + Math.sin(i) * 20, DOTS[i % DOTS.length][1] + Math.cos(i) * 20, 4 + Math.sin(t * 4 + i) * 2, '#BDE6FF');
    // A dotted line from the spider to where it goes next, so the way is plain to see.
    if (want >= 0) {
      var ax = DOTS[s.at][0], ay = DOTS[s.at][1], bx2 = DOTS[want][0], by = DOTS[want][1], steps = 8;
      for (i = 1; i < steps; i++) { var f = i / steps, pulse = (Math.sin(t * 6 - i) + 1) / 2; d.disc(ax + (bx2 - ax) * f, ay + (by - ay) * f, 3 + pulse * 3, 'rgba(255,240,140,' + (0.4 + pulse * 0.5) + ')'); }
    }
    spider(DOTS[s.at][0], DOTS[s.at][1] + 40, 0.6, '#9E7BFF', t);
    // Webs spun, as little webs.
    for (i = 0; i < Math.min(10, w.save.webs); i++) webPic(640 - (Math.min(10, w.save.webs) - 1) * 22 + i * 44, 620, 0.7);
    w.title(w.L(PLACES[2].name)); stars(level(s.done ? w.save.webs - 1 : w.save.webs), 1050, 40, 11);
    w.jar(1220, 78);
    w.particles();
    if (s.done) { w.card(w.L(WEB_DONE), w.L(CHEERS[1]), ''); w.keys([{k: 'ok', pic: function (x, y) { webPic(x, y, 1.2); }}, {k: 'back'}]); }
    else { w.banner(); w.keys([{k: 'pad', pic: function (x, y) { spider(x, y + 8, 0.28, '#9E7BFF', t); }}, {k: 'back'}]); }
  }

  // MARK: - The Dino Nest

  var EGGS = 4, HATCH_MS = 4 * 60 * 1000;
  function now() { return Date.now(); }
  function freshEgg(i, at) { return {kind: KINDS[(i * 3 + at) % KINDS.length], warm: 0, at: now()}; }
  /** Eggs keep warming while you're away: all the way in four minutes. */
  function warmUp(sv) {
    while (sv.eggs.length < EGGS) sv.eggs.push(freshEgg(sv.eggs.length, sv.hatched));
    var t = now();
    for (var i = 0; i < sv.eggs.length; i++) {
      var e = sv.eggs[i], gone = Math.max(0, Math.min(HATCH_MS, t - e.at));
      e.warm = Math.min(99, e.warm + gone / HATCH_MS * 100); e.at = t;
    }
  }
  var NEST = {
    open: function (w) { warmUp(w.save); w.store(); w.s = {at: 0, t: 0, wob: 0, earned: 0, baby: null}; },
    key: function (w, k) {
      var s = w.s, sv = w.save;
      if (k === w.LEFT) { s.at = (s.at + EGGS - 1) % EGGS; w.sound('pick'); }
      else if (k === w.RIGHT) { s.at = (s.at + 1) % EGGS; w.sound('pick'); }
      else if (k === w.OK) {
        var e = sv.eggs[s.at];
        e.warm += 12; s.wob = 1; w.sound('pop');
        if (s.earned < 10) { s.earned++; w.give(1, eggX(s.at), 470); }
        if (e.warm >= 100) {
          var more = after(w, sv.hatched++); sv.babies[e.kind] = (sv.babies[e.kind] || 0) + 1;
          s.baby = {kind: e.kind, t: 0, at: s.at};
          sv.eggs[s.at] = freshEgg(s.at, sv.hatched);
          w.give(6, eggX(s.at), 420); w.point(); w.sound('roar'); w.confetti();
          w.say(w.fill(HATCHED, w.L(DINO_NAMES[e.kind])) + more);
        } else if (e.warm > 70) w.say(w.L(WIGGLE), false);
        w.store();
      }
    },
    step: function (w, dt) { var s = w.s; s.t += dt; if (s.wob) s.wob = Math.max(0, s.wob - dt * 2); if (s.baby) { s.baby.t += dt; if (s.baby.t > 3) s.baby = null; } },
    draw: function (w) { drawNest(w, w.save, w.s, ''); }
  };
  function eggX(i) { return 640 + (i - (EGGS - 1) / 2) * 150; }
  function drawNest(w, sv, s, owner) {
    w0 = w;
    var d = D(), t = w.clock, i, kinds = [];
    d.sky('#FFD9A8', '#BDE6FF');
    d.poly([900, 330, 1040, 170, 1100, 170, 1240, 330], '#A08A70');
    d.box(0, 330, w.W, w.H - 330, 0, '#7CC96A');
    // Their dinos from the dig, and the babies, wandering about.
    for (i = 0; i < KINDS.length; i++) if (sv.dinos[KINDS[i]]) kinds.push(KINDS[i]);
    for (i = 0; i < kinds.length; i++) { var wx = 160 + ((i * 230 + t * 30) % 1000), dir = Math.sin(t * 0.3 + i) > 0 ? 1 : -1; dino(kinds[i], wx, 400 + (i % 2) * 30, 0.6, COLOURS[kinds[i]], t + i, dir); }
    var b = 0;
    for (i = 0; i < KINDS.length; i++) for (var n = 0; n < Math.min(3, sv.babies[KINDS[i]] || 0); n++, b++) dino(KINDS[i], 100 + b * 80, 690, 0.3, COLOURS[KINDS[i]], t * 1.5 + b, 1);
    // The nest and its eggs.
    d.oval(640, 560, 340, 70, '#A8875A'); d.oval(640, 540, 300, 40, '#8A6A52');
    for (i = 0; i < EGGS && i < sv.eggs.length; i++) {
      var e = sv.eggs[i], on = s && i === s.at, wob = (on && s.wob ? Math.sin(s.wob * 20) * 0.2 : 0) + (e.warm > 70 ? Math.sin(t * 10 + i) * 0.06 : 0);
      if (on) d.oval(eggX(i), 548, 70, 16, 'rgba(255,240,140,0.7)');
      egg(eggX(i), 545, 42, COLOURS[e.kind], wob);
      d.box(eggX(i) - 40, 580, 80, 10, 5, 'rgba(0,0,0,0.2)'); d.box(eggX(i) - 40, 580, 80 * Math.min(1, e.warm / 100), 10, 5, AMBER);
    }
    if (s && s.baby) { var bx = eggX(s.baby.at), up = Math.min(1, s.baby.t * 2); dino(s.baby.kind, bx, 500 - up * 40, 0.5, COLOURS[s.baby.kind], t * 2, 1); }
    for (i = 0; i < Math.min(sv.friends, FRIENDS.length); i++) if (FRIENDS[i].id === 'spider') spider(60 + i * 40, 250 + Math.sin(t + i) * 20, 0.35, FRIENDS[i].col, t);
    var total = 0; for (i = 0; i < KINDS.length; i++) total += (sv.dinos[KINDS[i]] || 0) + (sv.babies[KINDS[i]] || 0);
    for (i = 0; i < Math.min(12, total); i++) { var hx2 = 640 - (Math.min(12, total) - 1) * 18 + i * 36; d.disc(hx2, 636, 13, COLOURS[KINDS[i % KINDS.length]]); d.disc(hx2 + 5, 632, 3, INK); }
    w.jar(1220, 78);
    w.particles();
    if (owner) { var nm = w.fill(NEST_OF, owner); d.box(40, 96, d.width(nm, 28, '800') + 60, 54, 27, WHITE); d.text(nm, 70, 123, 28, '#3FA34D', 'left', '800'); }
    else { w.title(w.L(PLACES[3].name)); stars(level(sv.hatched), 1050, 40, 11); w.banner(); w.keys([{k: 'lr', pic: function (x, y) { egg(x, y + 4, 18, '#4CA8FF', 0); }}, {k: 'ok', pic: warmPic}, {k: 'back'}]); }
  }

  // MARK: - Volcano Catch (wakes once the other four games are played, ADR 0116)

  // Five lanes: left and right move the basket one lane, and the volcano throws each gem into a lane.
  var VTIME = 40, LANES = 5, CATCH_Y = 600, CRATER = [640, 190];
  function laneX(i) { return 640 + (i - (LANES - 1) / 2) * 200; }
  function newVolcano(w) { return {lvl: level(w.save.volcanos), t: 0, lane: 2, bx: laneX(2), spawn: 1.2, things: [], got: 0, eggs: 0, done: false, puff: 0}; }
  var VOLCANO = {
    open: function (w) { w.s = newVolcano(w); w.sound('roar'); },
    key: function (w, k) {
      var s = w.s;
      if (s.done) { if (k === w.OK) { w.s = newVolcano(w); w.sound('pop'); w.say(w.L(VOLCANO_TALK)); } return; }
      if (k === w.LEFT && s.lane > 0) { s.lane--; w.sound('step'); }
      else if (k === w.RIGHT && s.lane < LANES - 1) { s.lane++; w.sound('step'); }
      else if (k === w.OK) w.sound('pick');
    },
    step: function (w, dt) {
      var s = w.s, i;
      s.t += dt; s.puff = Math.max(0, s.puff - dt * 2);
      s.bx += (laneX(s.lane) - s.bx) * Math.min(1, dt * 14);
      if (s.done) return;
      s.spawn -= dt;
      if (s.spawn <= 0 && s.t < VTIME - 2) {
        var lane = Math.floor(w.rnd() * LANES), gold = w.rnd() < 0.08;
        s.things.push({lane: lane, k: 0, dur: 1.9 - 0.15 * (s.lvl - 1), gold: gold, col: GEMS[Math.floor(w.rnd() * GEMS.length)], kind: KINDS[Math.floor(w.rnd() * KINDS.length)]});
        s.spawn = (1.5 - 0.15 * (s.lvl - 1)) * (0.8 + w.rnd() * 0.4);
        s.puff = 1; w.sound('whoosh');
      }
      for (i = s.things.length - 1; i >= 0; i--) {
        var th = s.things[i];
        th.k += dt / th.dur;
        if (th.k < 1) continue;
        s.things.splice(i, 1);
        var x = laneX(th.lane);
        if (th.lane !== s.lane) { for (var p = 0; p < 5; p++) w.part(x, CATCH_Y + 40, (w.rnd() - 0.5) * 200, -80 - w.rnd() * 120, 0.5, th.gold ? GOLD : th.col, 5, 0, 500); w.sound('plop'); continue; }
        if (th.gold) {
          s.eggs++; w.save.babies[th.kind] = (w.save.babies[th.kind] || 0) + 1;
          w.give(5, x, CATCH_Y - 60); w.sound('friend'); w.confetti(); w.say(w.L(GOLD_EGG), false);
        } else { s.got++; w.give(1, x, CATCH_Y - 60); w.sound('coin'); w.burst(x, CATCH_Y - 20, 8, 150, 1); }
      }
      if (s.t >= VTIME && !s.things.length) {
        s.done = true;
        var more = after(w, w.save.volcanos++);
        w.give(6, 640, 300); w.point(); w.sound('yay'); w.confetti();
        w.say(w.fill(VOLCANO_DONE, s.got) + more + ' ' + w.L(AGAIN));
      }
    },
    draw: function (w) { drawVolcano(w); }
  };
  /** Where a thrown gem is, k from 0 (in the crater) to 1 (at the basket): a hop up, then down into its lane. */
  function thrown(th) { var k = th.k; return [CRATER[0] + (laneX(th.lane) - CRATER[0]) * k, CRATER[1] - 300 * k + (CATCH_Y - CRATER[1] + 300) * k * k]; }
  function basket(x, y) { var d = D(); d.poly([x - 60, y - 20, x + 60, y - 20, x + 44, y + 30, x - 44, y + 30], '#C98B4A'); d.line(x - 56, y - 6, x + 56, y - 6, 4, '#A06A34'); d.line(x - 50, y + 10, x + 50, y + 10, 4, '#A06A34'); d.box(x - 66, y - 28, 132, 12, 6, '#A06A34'); }
  function drawVolcano(w) {
    w0 = w;
    var d = D(), s = w.s, t = w.clock, i, c = d.ctx();
    d.sky('#FFB86B', '#FFE3B3');
    d.poly([300, 680, 560, CRATER[1], 720, CRATER[1], 980, 680], '#8A6A52');
    d.poly([560, CRATER[1], 720, CRATER[1], 690, CRATER[1] + 40, 590, CRATER[1] + 40], '#FF7A3C');
    for (i = 0; i < 3; i++) d.line(600 + i * 40, CRATER[1] + 30, 560 + i * 60 + Math.sin(t + i) * 10, CRATER[1] + 160 + i * 30, 12, 'rgba(255,122,60,0.8)');
    for (i = 0; i < 5; i++) { var ph = (t * 0.4 + i * 0.2) % 1; c.save(); c.globalAlpha = (1 - ph) * (0.6 + s.puff * 0.4); d.disc(CRATER[0] + Math.sin(i * 2) * 30, CRATER[1] - 20 - ph * 140, 24 + ph * 36, WHITE); c.restore(); }
    d.box(0, 650, w.W, w.H - 650, 0, '#7CC96A');
    // The five lanes, as soft rings on the ground: the bright one is where the basket is.
    for (i = 0; i < LANES; i++) d.oval(laneX(i), CATCH_Y + 50, 70, 14, i === s.lane ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.4)');
    for (i = 0; i < s.things.length; i++) {
      var th = s.things[i], at = thrown(th);
      if (th.gold) { d.disc(at[0], at[1], 34, 'rgba(255,220,90,0.5)'); egg(at[0], at[1], 24, GOLD, Math.sin(t * 8) * 0.1); }
      else gem(at[0], at[1], 22, th.col);
      // Where it will land, glowing, so it's easy to get under it.
      if (th.k > 0.4) d.oval(laneX(th.lane), CATCH_Y + 50, 50 * th.k, 10 * th.k, th.gold ? 'rgba(255,201,60,0.95)' : 'rgba(255,240,90,0.9)');
    }
    dino('rex', s.bx, CATCH_Y + 50, 0.7, COLOURS.rex, t * 2, 1);
    basket(s.bx, CATCH_Y - 40);
    // How long is left, as a picture: the dino walks along the track to the flag.
    var k = Math.min(1, s.t / VTIME), tx = 340, tw = 600;
    d.box(tx, 118, tw, 16, 8, 'rgba(255,255,255,0.7)'); d.box(tx, 118, tw * k, 16, 8, '#FF7A3C');
    d.line(tx + tw + 14, 92, tx + tw + 14, 136, 4, INK); d.poly([tx + tw + 16, 92, tx + tw + 50, 102, tx + tw + 16, 112], '#FF5A5A');
    dino('rex', tx + tw * k, 130, 0.3, COLOURS.rex, t * 2, 1);
    w.title(w.L(VOLCANO_NAME)); stars(s.lvl, 1050, 40, 11);
    w.jar(1220, 78);
    w.particles();
    if (s.done) { w.card(w.fill(VOLCANO_DONE, s.got), w.L(CHEERS[0]), ''); w.keys([{k: 'ok', pic: function (x, y) { gem(x, y, 18, GEMS[0]); }}, {k: 'back'}]); }
    else { w.banner(); w.keys([{k: 'lr', pic: function (x, y) { c.save(); c.translate(x, y + 6); c.scale(0.4, 0.4); basket(0, 0); c.restore(); }}, {k: 'back'}]); }
  }

  // MARK: - The world itself

  PLACES[0].talk = talk(DIG_TALK); PLACES[1].talk = talk(DASH_TALK); PLACES[2].talk = talk(WEB_TALK); PLACES[3].talk = NEST_TALK;
  PLACES[0].open = DIG.open; PLACES[0].key = DIG.key; PLACES[0].step = DIG.step; PLACES[0].draw = DIG.draw;
  PLACES[1].open = DASH.open; PLACES[1].key = DASH.key; PLACES[1].step = DASH.step; PLACES[1].draw = DASH.draw;
  PLACES[2].open = WEB.open; PLACES[2].key = WEB.key; PLACES[2].step = WEB.step; PLACES[2].draw = WEB.draw;
  PLACES[3].open = NEST.open; PLACES[3].key = NEST.key; PLACES[3].step = NEST.step; PLACES[3].draw = NEST.draw;
  PLACES[4].talk = talk(VOLCANO_TALK); PLACES[4].open = VOLCANO.open; PLACES[4].key = VOLCANO.key; PLACES[4].step = VOLCANO.step; PLACES[4].draw = VOLCANO.draw;

  var world = WorldKit.make({
    id: 'dinos', cls: 'bt-dinos', title: TITLE, coin: COIN, pitch: 0.95, young: true,
    colours: {ink: INK, accent: '#3FA34D', soft: AMBER},
    burst: GEMS.concat([GOLD, BONE]),
    places: PLACES, visitAt: [380, 450], gateAt: [900, 360],
    friends: FRIENDS, friendSpots: [[1180, 600], [100, 650], [340, 520], [560, 690], [900, 690], [1230, 470], [740, 500], [60, 520]],
    drawFriend: friend, drawMap: drawMap, drawPlace: drawPlace, drawPlayer: player,
    drawVisit: function (w, sv, name) { drawNest(w, sv, null, name); },
    notes: NOTES, stickers: STICKERS, drawSticker: sticker, hello: HELLO, cheers: CHEERS,
    fresh: function () { return {dinos: {}, babies: {}, eggs: [], digs: 0, dashes: 0, webs: 0, hatched: 0, volcanos: 0, volcanoSeen: false}; },
    tidy: function (out, s) {
      var i, k;
      for (k = 0; k < 2; k++) {
        var from = k ? s.babies : s.dinos, to = k ? out.babies : out.dinos;
        if (from && typeof from === 'object') for (i = 0; i < KINDS.length; i++) { var n = from[KINDS[i]]; if (typeof n === 'number' && n > 0) to[KINDS[i]] = Math.floor(n); }
      }
      if (Array.isArray(s.eggs)) for (i = 0; i < s.eggs.length && out.eggs.length < EGGS; i++) {
        var e = s.eggs[i];
        if (e && typeof e === 'object' && KINDS.indexOf(e.kind) >= 0) out.eggs.push({kind: e.kind, warm: typeof e.warm === 'number' && e.warm >= 0 ? Math.min(99, e.warm) : 0, at: typeof e.at === 'number' ? e.at : now()});
      }
    }
  });

  var rules = world.rules;
  rules.KINDS = KINDS; rules.BONES = BONES; rules.WEBS = WEBS; rules.DOTS = DOTS; rules.FRIENDS = FRIENDS; rules.NOTES = NOTES; rules.warmUp = warmUp; rules.level = level; rules.volcanoAwake = volcanoAwake;
  rules.words = function () {
    var out = [TITLE, COIN, FOUND_BONE, FOUND_GEM, BONES_LEFT, WOKE, TO_NEST, OOPS, DASH_DONE,
      WEB_DONE, WIGGLE, HATCHED, NEST_OF, DIG_TALK, DASH_TALK, WEB_TALK, NEST_TALK, LOOK_HERE, AGAIN, VOLCANO_NAME, VOLCANO_ABOUT, VOLCANO_LOCKED, VOLCANO_OPEN, VOLCANO_TALK, VOLCANO_DONE, GOLD_EGG, LEVEL_UP].concat(HELLO, CHEERS, NOTES);
    for (var i = 0; i < KINDS.length; i++) out.push(DINO_NAMES[KINDS[i]]);
    for (i = 0; i < FRIENDS.length; i++) out.push(FRIENDS[i].kind);
    return out;
  };
  return {open: world.open, rules: rules};
})();
