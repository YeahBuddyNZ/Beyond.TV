/*
 * Leo's Brick World (ADR 0112): a world of toy building bricks, walked with the remote like Candy Land, and joined to
 * the other kids' worlds by the Rainbow Gate (worldkit.js, ADR 0111). Four places of its own:
 *  - the Build Bench: build anything, brick by brick, in eight colours, and keep it;
 *  - Follow the Plans: a model (a house, a rocket, a car, a castle, a robot, a dino, a boat) built one brick at a
 *    time, slid along with ◀ ▶ and dropped with OK; a brick a bit off is popped into place for you;
 *  - the Brick Racer: ▲ ▼ change lanes, pick up studs, fly off ramps, and crash through brick walls for fun;
 *  - Brick Town, where every model you finish moves in, and your own builds go up on the wall.
 * Plus Visit (someone's town, and a kind note), the mailbox and the Rainbow Gate. No losing, no game over: studs only
 * go up and bring new friends. Saved on this TV only (btv.bricks.<id>). Public copy calls it Brick World.
 */
var Bricks = (function () {
  'use strict';

  var COLOURS = ['#E3342F', '#FFD84A', '#2F7BE3', '#3FA34D', '#F4F4F4', '#FF9F43', '#3A3550', '#9E7BFF'];
  var COLOUR_NAMES = [['Vermelho', 'Red', 'Rojo', 'Rot', 'Красный'], ['Amarelo', 'Yellow', 'Amarillo', 'Gelb', 'Жёлтый'],
    ['Azul', 'Blue', 'Azul', 'Blau', 'Синий'], ['Verde', 'Green', 'Verde', 'Grün', 'Зелёный'], ['Branco', 'White', 'Blanco', 'Weiß', 'Белый'],
    ['Laranja', 'Orange', 'Naranja', 'Orange', 'Оранжевый'], ['Preto', 'Black', 'Negro', 'Schwarz', 'Чёрный'], ['Roxo', 'Purple', 'Morado', 'Lila', 'Фиолетовый']];
  var INK = '#2A2440', WHITE = '#FFFFFF', GOLD = '#FFC93C', GREY = '#9AA3B5';

  // MARK: - Words

  var TITLE = ['O Mundo dos Blocos do Leo', 'Leo\'s Brick World', 'El Mundo de Bloques de Leo', 'Leos Steinewelt', 'Мир кубиков Лео'];
  var STUDS = ['Pinos', 'Studs', 'Botones', 'Noppen', 'Кнопки'];
  var HELLO = [
    ['Kia ora, {n}! O que vamos construir hoje?', 'Kia ora, {n}! What shall we build today?', '¡Kia ora, {n}! ¿Qué construimos hoy?', 'Kia ora, {n}! Was bauen wir heute?', 'Киа ора, {n}! Что построим сегодня?'],
    ['Oi, {n}! Os blocos estavam esperando por você!', 'Hi {n}! The bricks have been waiting for you!', '¡Hola, {n}! ¡Los bloques te estaban esperando!', 'Hallo {n}! Die Steine haben auf dich gewartet!', 'Привет, {n}! Кубики тебя заждались!'],
    ['Bem-vindo de volta, mestre construtor {n}!', 'Welcome back, master builder {n}!', '¡Bienvenido otra vez, maestro constructor {n}!', 'Willkommen zurück, Baumeister {n}!', 'С возвращением, мастер-строитель {n}!']];
  var CHEERS = [
    ['Fantástico de blocos!', 'Brick-tastic!', '¡Bloque-tástico!', 'Stein-tastisch!', 'Кубико-тастично!'],
    ['Que mestre construtor!', 'What a master builder!', '¡Qué maestro constructor!', 'Was für ein Baumeister!', 'Вот это мастер-строитель!'],
    ['Clique! Encaixe perfeito!', 'Click! Perfect fit!', '¡Clic! ¡Encaje perfecto!', 'Klick! Passt perfekt!', 'Щёлк! Идеально!']];

  var BUILD_HELP = ['Setas mover  ·  OK pôr ou tirar  ·  ▼ cores  ·  Voltar mapa', 'Arrows to move  ·  OK to add or take off  ·  ▼ for colours  ·  Back to the map', 'Flechas mover  ·  OK poner o quitar  ·  ▼ colores  ·  Atrás mapa', 'Pfeile bewegen  ·  OK setzen oder weg  ·  ▼ Farben  ·  Zurück zur Karte', 'Стрелки двигать  ·  OK поставить или убрать  ·  ▼ цвета  ·  «Назад» на карту'];
  var DONE = ['Pronto!', 'All done!', '¡Listo!', 'Fertig!', 'Готово!'];
  var BUILD_DONE = ['Que construção brilhante! Está no muro da cidade.', 'What a brilliant build! It\'s up on the town wall.', '¡Qué construcción tan genial! Ya está en el muro del pueblo.', 'Was für ein tolles Bauwerk! Es hängt an der Stadtmauer.', 'Какая классная постройка! Она теперь на стене города.'];
  var BUILD_MORE = ['Coloque mais alguns blocos primeiro!', 'Pop a few more bricks on first!', '¡Pon unos bloques más primero!', 'Setz erst noch ein paar Steine drauf!', 'Сначала добавь ещё пару кубиков!'];
  var BUILD_AGAIN = ['OK construir outra  ·  Voltar mapa', 'OK to build another  ·  Back to the map', 'OK construir otra  ·  Atrás mapa', 'OK noch eins bauen  ·  Zurück zur Karte', 'OK построить ещё  ·  «Назад» на карту'];
  var PLANS_PICK = ['Escolha o que construir', 'Pick what to build', 'Elige qué construir', 'Wähl, was du baust', 'Выберите, что строить'];

  // What to do in each place, said out loud as you go in (ADR 0115).
  var BUILD_TALK = ['Construa o que quiser! Use as setas para mover, o OK para pôr ou tirar um bloco, e a seta para baixo para as cores.', 'Build anything you like! Use the arrows to move, OK to add or take off a brick, and the down arrow for colours.', '¡Construye lo que quieras! Usa las flechas para moverte, OK para poner o quitar un bloque, y la flecha abajo para los colores.', 'Bau, was du willst! Mit den Pfeilen bewegen, mit OK einen Stein setzen oder wegnehmen, und mit dem Pfeil nach unten die Farben.', 'Строй что хочешь! Стрелки двигают, OK ставит или убирает кубик, а стрелка вниз открывает цвета.'];
  var PLANS_TALK = ['Escolha o que construir com as setas e aperte OK. Depois deslize cada bloco até o lugar certo e aperte OK para soltar.', 'Pick what to build with the arrows and press OK. Then slide each brick into place and press OK to drop it.', 'Elige qué construir con las flechas y pulsa OK. Luego mueve cada bloque a su sitio y pulsa OK para soltarlo.', 'Wähl mit den Pfeilen, was du baust, und drück OK. Dann schieb jeden Stein an seinen Platz und drück OK, um ihn fallen zu lassen.', 'Выбери стрелками, что строить, и нажми OK. Потом двигай каждый кубик на место и нажимай OK, чтобы его опустить.'];
  var RACE_TALK = ['Use as setas para cima e para baixo para trocar de pista. Pegue os blocos e pule nas rampas!', 'Use the up and down arrows to change lanes. Grab the bricks and hit the ramps for big air!', 'Usa las flechas arriba y abajo para cambiar de carril. ¡Coge los bloques y salta en las rampas!', 'Mit den Pfeilen hoch und runter wechselst du die Spur. Schnapp dir die Steine und nimm die Rampen!', 'Стрелки вверх и вниз меняют полосу. Собирай кубики и прыгай с трамплинов!'];
  var TOWN_TALK = ['Tudo o que você constrói mora aqui. Escolha alguém com as setas e aperte OK para dar oi.', 'Everything you build lives here. Pick someone with the arrows and press OK to say hi.', 'Todo lo que construyes vive aquí. Elige a alguien con las flechas y pulsa OK para saludar.', 'Alles, was du baust, wohnt hier. Wähl jemanden mit den Pfeilen und drück OK, um Hallo zu sagen.', 'Всё, что ты строишь, живёт здесь. Выбери кого-нибудь стрелками и нажми OK, чтобы поздороваться.'];
  var PLANS_PICK_HELP = ['◀ ▶ escolher  ·  OK começar  ·  Voltar mapa', '◀ ▶ pick  ·  OK to start  ·  Back to the map', '◀ ▶ elegir  ·  OK empezar  ·  Atrás mapa', '◀ ▶ wählen  ·  OK los  ·  Zurück zur Karte', '◀ ▶ выбрать  ·  OK начать  ·  «Назад» на карту'];
  var PLANS_HELP = ['◀ ▶ deslizar o bloco  ·  OK soltar  ·  Voltar mapa', '◀ ▶ slide the brick  ·  OK to drop it  ·  Back to the map', '◀ ▶ mover el bloque  ·  OK soltar  ·  Atrás mapa', '◀ ▶ Stein schieben  ·  OK fallen lassen  ·  Zurück zur Karte', '◀ ▶ двигать кубик  ·  OK уронить  ·  «Назад» на карту'];
  var PERFECT = ['Clique! Perfeito!', 'Click! Perfect!', '¡Clic! ¡Perfecto!', 'Klick! Perfekt!', 'Щёлк! Идеально!'];
  var NEARLY = ['Quase! Eu encaixo para você.', 'Nearly! I\'ll pop it in for you.', '¡Casi! Te lo encajo yo.', 'Fast! Ich steck ihn für dich rein.', 'Почти! Я его поставлю.'];
  var BUILT = ['Você construiu: {n}!', 'You built the {n}!', '¡Construiste: {n}!', 'Du hast gebaut: {n}!', 'Построено: {n}!'];
  var TO_TOWN = ['Já foi morar na Cidade dos Blocos.', 'It\'s moved into Brick Town.', 'Ya vive en el Pueblo de Bloques.', 'Es ist nach Steinstadt gezogen.', 'Теперь это в Кубиковом городе.'];
  var PLANS_AGAIN = ['OK construir o próximo  ·  Voltar mapa', 'OK to build the next one  ·  Back to the map', 'OK construir el siguiente  ·  Atrás mapa', 'OK das nächste bauen  ·  Zurück zur Karte', 'OK строить следующее  ·  «Назад» на карту'];
  var BUILT_N = ['Construído {n}x', 'Built {n}x', 'Construido {n}x', '{n}x gebaut', 'Построено: {n}'];
  var RACE_HELP = ['▲ ▼ trocar de pista  ·  Voltar mapa', '▲ ▼ change lanes  ·  Back to the map', '▲ ▼ cambiar de carril  ·  Atrás mapa', '▲ ▼ Spur wechseln  ·  Zurück zur Karte', '▲ ▼ сменить полосу  ·  «Назад» на карту'];
  var BIG_AIR = ['Que salto!', 'Big air!', '¡Qué salto!', 'Riesensprung!', 'Вот это прыжок!'];
  var BRICK_PARTY = ['Bum! Festa de blocos!', 'Crash! Brick party!', '¡Pum! ¡Fiesta de bloques!', 'Krach! Steineparty!', 'Бах! Кубиковая вечеринка!'];
  var RACE_DONE = ['Você pegou {n} pinos!', 'You picked up {n} studs!', '¡Recogiste {n} botones!', 'Du hast {n} Noppen gesammelt!', 'Собрано кнопок: {n}!'];
  var FINISH = ['Linha de chegada!', 'Finish line!', '¡Meta!', 'Ziellinie!', 'Финиш!'];
  var TOWN_HELP = ['◀ ▶ escolher  ·  OK dar oi  ·  Voltar mapa', '◀ ▶ pick  ·  OK to say hi  ·  Back to the map', '◀ ▶ elegir  ·  OK saludar  ·  Atrás mapa', '◀ ▶ wählen  ·  OK Hallo sagen  ·  Zurück zur Karte', '◀ ▶ выбрать  ·  OK поздороваться  ·  «Назад» на карту'];
  var TOWN_EMPTY = ['Construa algo em Siga o Plano e ele vem morar aqui!', 'Build something at Follow the Plans and it moves in here!', '¡Construye algo en Sigue el Plano y vendrá a vivir aquí!', 'Bau etwas bei Nach Plan bauen, und es zieht hier ein!', 'Постройте что-нибудь в «По чертежу», и оно поселится здесь!'];
  var TOWN_HI = ['Oi! Obrigado por me construir!', 'Hi! Thanks for building me!', '¡Hola! ¡Gracias por construirme!', 'Hallo! Danke, dass du mich gebaut hast!', 'Привет! Спасибо, что построил меня!'];
  var TOWN_WALL = ['O muro das suas construções', 'Your builds on the wall', 'El muro de tus construcciones', 'Deine Bauwerke an der Wand', 'Ваши постройки на стене'];
  var TOWN_OF = ['Cidade dos Blocos de {n}', '{n}\'s Brick Town', 'Pueblo de Bloques de {n}', '{n}s Steinstadt', 'Кубиковый город: {n}'];

  var PLACES = [
    {id: 'build', x: 200, y: 560, name: ['Bancada de Montar', 'Build Bench', 'Mesa de Construir', 'Bautisch', 'Стол для стройки'],
      about: ['Construa o que quiser, bloco por bloco', 'Build anything you like, brick by brick', 'Construye lo que quieras, bloque a bloque', 'Bau, was du willst, Stein für Stein', 'Стройте что угодно, кубик за кубиком']},
    {id: 'plans', x: 470, y: 610, name: ['Siga o Plano', 'Follow the Plans', 'Sigue el Plano', 'Nach Plan bauen', 'По чертежу'],
      about: ['Construa uma casa, um foguete, um carro e mais', 'Build a house, a rocket, a car and more', 'Construye una casa, un cohete, un coche y más', 'Bau ein Haus, eine Rakete, ein Auto und mehr', 'Постройте дом, ракету, машину и другое']},
    {id: 'race', x: 790, y: 620, name: ['Corrida de Blocos', 'Brick Racer', 'Carrera de Bloques', 'Steine-Rennen', 'Кубиковые гонки'],
      about: ['Pegue pinos e voe nas rampas', 'Pick up studs and fly off the ramps', 'Recoge botones y salta en las rampas', 'Sammle Noppen und flieg über Rampen', 'Собирайте кнопки и прыгайте с трамплинов']},
    {id: 'town', x: 1060, y: 520, name: ['Cidade dos Blocos', 'Brick Town', 'Pueblo de Bloques', 'Steinstadt', 'Кубиковый город'],
      about: ['Tudo o que você construiu mora aqui', 'Everything you have built lives here', 'Todo lo que construiste vive aquí', 'Alles, was du gebaut hast, wohnt hier', 'Здесь живёт всё, что вы построили']}
  ];

  /** The models to follow: each brick is [column, row from the bottom, width, colour], bottom row first. */
  var MODELS = [
    {id: 'house', name: ['Casa', 'House', 'Casa', 'Haus', 'Дом'],
      bricks: [[1, 0, 2, 0], [3, 0, 2, 1], [5, 0, 2, 0], [1, 1, 2, 0], [3, 1, 2, 4], [5, 1, 2, 0], [1, 2, 6, 0], [0, 3, 8, 2], [1, 4, 6, 2], [2, 5, 4, 2], [3, 6, 2, 2]]},
    {id: 'rocket', name: ['Foguete', 'Rocket', 'Cohete', 'Rakete', 'Ракета'],
      bricks: [[2, 0, 1, 5], [5, 0, 1, 5], [2, 1, 4, 4], [2, 2, 4, 0], [3, 3, 2, 2], [2, 4, 4, 4], [2, 5, 4, 0], [3, 6, 2, 0], [3, 7, 2, 1]]},
    {id: 'car', name: ['Carro', 'Car', 'Coche', 'Auto', 'Машина'],
      bricks: [[1, 0, 2, 6], [5, 0, 2, 6], [0, 1, 8, 0], [0, 2, 8, 0], [2, 3, 4, 4], [2, 4, 4, 0]]},
    {id: 'castle', name: ['Castelo', 'Castle', 'Castillo', 'Burg', 'Замок'],
      bricks: [[0, 0, 3, 4], [3, 0, 2, 5], [5, 0, 3, 4], [0, 1, 8, 4], [0, 2, 2, 4], [3, 2, 2, 2], [6, 2, 2, 4], [0, 3, 8, 4], [0, 4, 1, 7], [2, 4, 1, 7], [5, 4, 1, 7], [7, 4, 1, 7]]},
    {id: 'robot', name: ['Robô', 'Robot', 'Robot', 'Roboter', 'Робот'],
      bricks: [[2, 0, 1, 2], [5, 0, 1, 2], [2, 1, 4, 2], [1, 2, 6, 7], [0, 3, 8, 7], [2, 4, 4, 4], [2, 5, 4, 4], [3, 6, 2, 0]]},
    {id: 'dino', name: ['Dinossauro', 'Dino', 'Dinosaurio', 'Dino', 'Динозавр'],
      bricks: [[1, 0, 1, 3], [4, 0, 1, 3], [0, 1, 6, 3], [1, 2, 5, 3], [5, 3, 2, 3], [5, 4, 3, 3], [2, 3, 1, 1], [3, 3, 1, 1]]},
    {id: 'boat', name: ['Barco', 'Boat', 'Barco', 'Boot', 'Лодка'],
      bricks: [[1, 0, 6, 2], [0, 1, 8, 0], [3, 2, 1, 6], [3, 3, 1, 6], [4, 3, 3, 4], [4, 4, 2, 4], [3, 5, 1, 0]]}
  ];

  var FRIENDS = [
    {id: 'robot', name: 'Bolt', at: 0, kind: ['robô', 'robot', 'robot', 'Roboter', 'робот']},
    {id: 'puppy', name: 'Stud', at: 25, kind: ['cachorrinho de blocos', 'brick puppy', 'perrito de bloques', 'Steinwelpe', 'кубиковый щенок']},
    {id: 'astronaut', name: 'Cosmo', at: 60, kind: ['astronauta', 'astronaut', 'astronauta', 'Astronaut', 'космонавт']},
    {id: 'parrot', name: 'Click', at: 110, kind: ['papagaio de blocos', 'brick parrot', 'loro de bloques', 'Steinpapagei', 'кубиковый попугай']},
    {id: 'knight', name: 'Sir Clunk', at: 170, kind: ['cavaleiro', 'knight', 'caballero', 'Ritter', 'рыцарь']},
    {id: 'pirate', name: 'Captain Kai', at: 240, kind: ['pirata', 'pirate', 'pirata', 'Pirat', 'пират']},
    {id: 'dragon', name: 'Blocky', at: 320, kind: ['dragão de blocos', 'brick dragon', 'dragón de bloques', 'Steindrache', 'кубиковый дракон']},
    {id: 'wizard', name: 'Merlo', at: 410, kind: ['mago', 'wizard', 'mago', 'Zauberer', 'волшебник']}
  ];

  var NOTES = [
    ['Suas construções são incríveis!', 'Your builds are awesome!', '¡Tus construcciones son geniales!', 'Deine Bauwerke sind großartig!', 'Твои постройки потрясающие!'],
    ['Adorei sua cidade!', 'I love your town!', '¡Me encanta tu pueblo!', 'Ich liebe deine Stadt!', 'Обожаю твой город!'],
    ['Você é um mestre construtor!', 'You\'re a master builder!', '¡Eres un maestro constructor!', 'Du bist ein Baumeister!', 'Ты мастер-строитель!'],
    ['Vamos construir juntos logo?', 'Shall we build together soon?', '¿Construimos juntos pronto?', 'Bauen wir bald zusammen?', 'Построим скоро вместе?'],
    ['Seu mundo é muito legal!', 'Your world is so cool!', '¡Tu mundo es genial!', 'Deine Welt ist so cool!', 'Твой мир такой классный!'],
    ['Você é demais!', 'You\'re the best!', '¡Eres lo más!', 'Du bist super!', 'Ты лучше всех!'],
    ['Eu te amo!', 'I love you!', '¡Te quiero!', 'Ich hab dich lieb!', 'Я тебя люблю!'],
    ['Estou muito orgulhoso de você!', 'I\'m so proud of you!', '¡Estoy muy orgulloso de ti!', 'Ich bin so stolz auf dich!', 'Я так тобой горжусь!'],
    ['Seus amigos de blocos são demais!', 'Your brick friends are so cool!', '¡Tus amigos de bloques molan mucho!', 'Deine Steinfreunde sind so cool!', 'Твои кубиковые друзья классные!'],
    ['Constrói um foguete para mim?', 'Will you build me a rocket?', '¿Me construyes un cohete?', 'Baust du mir eine Rakete?', 'Построишь мне ракету?']];
  var STICKERS = ['brick', 'star', 'heart', 'rocket', 'robot', 'trophy'];

  // MARK: - Shapes

  var w0 = null;
  function D() { return w0.D; }
  /** One brick seen from the front, with studs. */
  function brick(x, y, wd, h, col) { D().brick(x, y, wd, h, col); }
  function minifig(x, y, s, t, shirt, hat, dir) {
    var d = D(), c = d.ctx(), bob = Math.sin(t * 6) * 2;
    c.save(); c.translate(x, y); c.scale(s * (dir || 1), s);
    d.box(-24, -60, 20, 60, 6, '#2F4A8A'); d.box(4, -60, 20, 60, 6, '#2F4A8A');
    d.poly([-34, -60, 34, -60, 26, -130, -26, -130], shirt);
    d.box(-46, -126, 16, 54, 8, shirt); d.box(30, -126, 16, 54, 8, shirt);
    d.disc(-38, -66, 9, '#FFD84A'); d.disc(38, -66, 9, '#FFD84A');
    d.box(-10, -140, 20, 12, 4, '#FFD84A');
    d.box(-30, -196 + bob, 60, 58, 18, '#FFD84A');
    d.box(-12, -206 + bob, 24, 12, 4, '#FFD84A');
    d.face(0, -168 + bob, 1.3);
    if (hat === 'helmet') { d.ctx().globalAlpha = 0.5; d.disc(0, -170 + bob, 46, '#BDE6FF'); d.ctx().globalAlpha = 1; d.ring(0, -170 + bob, 46, WHITE, 5); }
    else if (hat === 'knight') { d.box(-34, -212 + bob, 68, 40, 14, GREY); d.poly([0, -250 + bob, 16, -212 + bob, -16, -212 + bob], '#E3342F'); }
    else if (hat === 'pirate') { d.poly([-44, -196 + bob, 44, -196 + bob, 30, -226 + bob, -30, -226 + bob], INK); d.disc(0, -212 + bob, 6, WHITE); }
    else if (hat === 'wizard') { d.poly([-40, -196 + bob, 40, -196 + bob, 6, -276 + bob], '#7A4FD0'); d.star(0, -226 + bob, 9, GOLD); }
    else if (hat === 'robot') { d.box(-32, -200 + bob, 64, 62, 10, GREY); d.disc(-12, -170 + bob, 7, '#4CD97B'); d.disc(12, -170 + bob, 7, '#4CD97B'); d.line(0, -200 + bob, 0, -222 + bob, 4, GREY); d.disc(0, -226 + bob, 6, '#E3342F'); }
    else if (hat === 'cap') { d.box(-32, -206 + bob, 64, 22, 10, shirt); d.box(0, -194 + bob, 44, 10, 5, shirt); }
    c.restore();
  }
  /** Brick animals: a puppy, a parrot, a dragon. */
  function brickPet(id, x, y, s, t) {
    var d = D(), c = d.ctx(), hop = Math.abs(Math.sin(t * 3)) * 6;
    c.save(); c.translate(x, y - hop); c.scale(s, s);
    if (id === 'puppy') {
      brick(-50, -50, 80, 34, '#C98D5E'); brick(-50, -16, 20, 16, '#C98D5E'); brick(10, -16, 20, 16, '#C98D5E');
      brick(20, -96, 46, 46, '#C98D5E'); d.box(54, -80, 22, 20, 6, '#3A3550'); d.box(22, -112, 16, 24, 4, '#8A5A3C');
      d.disc(40, -76, 5, INK); d.line(-50, -40, -70, -60 - Math.sin(t * 10) * 8, 8, '#C98D5E');
    } else if (id === 'parrot') {
      brick(-26, -80, 52, 60, '#E3342F'); brick(-20, -120, 40, 40, '#E3342F'); d.poly([20, -104, 44, -96, 20, -86], '#FFD84A');
      d.disc(6, -104, 5, INK); d.poly([-26, -70, -60, -40 + Math.sin(t * 8) * 10, -26, -30], '#2F7BE3'); d.box(-14, -20, 28, 20, 4, '#3FA34D');
    } else {
      brick(-60, -60, 100, 40, '#3FA34D'); brick(30, -110, 50, 50, '#3FA34D'); d.disc(60, -92, 6, INK);
      for (var i = 0; i < 4; i++) d.poly([-50 + i * 24, -60, -40 + i * 24, -80, -30 + i * 24, -60], '#FFD84A');
      d.poly([-60, -50, -96, -30, -60, -24], '#3FA34D'); d.poly([-10, -60, -40, -110 + Math.sin(t * 6) * 10, 20, -70], '#9AD36A');
      brick(-50, -20, 24, 20, '#3FA34D'); brick(10, -20, 24, 20, '#3FA34D');
    }
    c.restore();
  }
  function friend(w, i, x, y, s, t) {
    w0 = w;
    var f = FRIENDS[i];
    if (f.id === 'puppy' || f.id === 'parrot' || f.id === 'dragon') brickPet(f.id, x, y, s, t + i);
    else minifig(x, y, s * 0.55, t + i, {robot: GREY, astronaut: WHITE, knight: '#7A8496', pirate: '#E3342F', wizard: '#9E7BFF'}[f.id], f.id === 'astronaut' ? 'helmet' : f.id);
  }
  /** A model drawn whole, each brick unit u wide, sitting on (x, y) at its middle bottom. */
  function model(m, x, y, u, count) {
    var n = count === undefined ? m.bricks.length : count, h = u * 0.9;
    for (var i = 0; i < n; i++) {
      var b = m.bricks[i];
      brick(x + (b[0] - 4) * u, y - (b[1] + 1) * h, b[2] * u - 2, h - 2, COLOURS[b[3]]);
    }
  }
  /** A build from the Build Bench, small. */
  function smallBuild(grid, x, y, u) {
    for (var r = 0; r < BUILD_ROWS; r++) for (var cI = 0; cI < BUILD_COLS; cI++) {
      var v = grid[r * BUILD_COLS + cI];
      if (v >= 0) brick(x + cI * u, y + r * u, u - 1, u - 1, COLOURS[v]);
    }
  }
  function sticker(w, id, x, y, r) {
    w0 = w;
    var d = D(), c = d.ctx();
    d.disc(x, y, r, '#FFF3C4'); d.ring(x, y, r, '#E3342F', 5);
    c.save(); c.translate(x, y); c.scale(r / 70, r / 70);
    if (id === 'brick') { brick(-40, -10, 80, 40, '#E3342F'); }
    else if (id === 'star') d.star(0, 0, 44, GOLD);
    else if (id === 'heart') d.heart(0, 4, 40, '#FF5A8C');
    else if (id === 'rocket') { d.poly([0, -50, 20, -10, 20, 30, -20, 30, -20, -10], WHITE); d.disc(0, -6, 8, '#2F7BE3'); d.poly([-20, 10, -34, 34, -20, 30], '#E3342F'); d.poly([20, 10, 34, 34, 20, 30], '#E3342F'); d.poly([-12, 30, 0, 52, 12, 30], '#FF9F43'); }
    else if (id === 'robot') { d.box(-30, -34, 60, 50, 10, GREY); d.disc(-12, -12, 7, '#4CD97B'); d.disc(12, -12, 7, '#4CD97B'); d.box(-20, 20, 40, 24, 6, GREY); }
    else { d.poly([-30, -40, 30, -40, 20, 0, -20, 0], GOLD); d.box(-6, 0, 12, 20, 2, GOLD); d.box(-22, 20, 44, 12, 4, GOLD); }
    c.restore();
  }

  // MARK: - The map

  var PATH = [[200, 560], [330, 610], [470, 610], [620, 560], [790, 620], [930, 590], [1060, 520], [1000, 420], [900, 350]];
  function drawMap(w) {
    w0 = w;
    var d = D(), c = d.ctx(), t = w.clock, i;
    d.sky('#7CC8FF', '#DFF4FF');
    // Clouds made of white bricks.
    var cl = [[140, 150], [560, 110], [1120, 190]];
    for (i = 0; i < cl.length; i++) { var cx = cl[i][0] + Math.sin(t * 0.2 + i) * 20; brick(cx - 60, cl[i][1], 120, 30, WHITE); brick(cx - 30, cl[i][1] - 30, 70, 30, WHITE); }
    // Stepped brick hills far away.
    var hills = [[0, 300, 260, '#6CC36F'], [220, 320, 300, '#4FAE5A'], [560, 300, 280, '#6CC36F'], [880, 310, 400, '#4FAE5A']];
    for (i = 0; i < hills.length; i++) { var hx = hills[i][0], hy = hills[i][1], hw = hills[i][2]; for (var s = 0; s < 3; s++) d.box(hx + s * hw * 0.15, hy - s * 34, hw - s * hw * 0.3, 40 + s * 34, 6, hills[i][3]); }
    // A big tower in the distance.
    for (i = 0; i < 6; i++) brick(640, 300 - i * 34, 70, 32, COLOURS[i % 4]);
    // The green baseplate, with its studs.
    d.box(0, 330, w.W, w.H - 330, 0, '#58B860');
    for (var y = 350; y < w.H; y += 40) for (var x = 20 + ((y / 40) % 2) * 20; x < w.W; x += 40) d.disc(x, y, 7, 'rgba(255,255,255,0.12)');
    // The road of grey plates.
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#7C8597'; c.lineWidth = 56; c.beginPath(); c.moveTo(PATH[0][0], PATH[0][1]); for (i = 1; i < PATH.length; i++) c.lineTo(PATH[i][0], PATH[i][1]); c.stroke();
    c.strokeStyle = '#9AA3B5'; c.lineWidth = 44; c.stroke();
    if (c.setLineDash) { c.strokeStyle = '#FFD84A'; c.lineWidth = 6; c.setLineDash([20, 22]); c.lineDashOffset = -t * 20; c.stroke(); c.setLineDash([]); }
    // Brick trees.
    var trees = [[90, 450], [330, 470], [580, 700], [1230, 640], [700, 430], [1200, 420]];
    for (i = 0; i < trees.length; i++) { var tx = trees[i][0], ty = trees[i][1]; brick(tx - 10, ty - 40, 20, 40, '#8A5A3C'); brick(tx - 40, ty - 76, 80, 36, '#3FA34D'); brick(tx - 26, ty - 108, 52, 34, '#3FA34D'); }
  }
  function drawPlace(w, id, t) {
    w0 = w;
    var d = D();
    if (id === 'build') {
      d.box(-70, -40, 140, 18, 6, '#C98D5E'); d.box(-62, -22, 14, 40, 4, '#8A5A3C'); d.box(48, -22, 14, 40, 4, '#8A5A3C');
      brick(-50, -70, 40, 28, COLOURS[0]); brick(-6, -70, 26, 28, COLOURS[1]); brick(24, -70, 30, 28, COLOURS[2]); brick(-30, -98, 50, 28, COLOURS[3]);
    } else if (id === 'plans') {
      d.box(-60, -120, 120, 90, 8, '#2F6FD6'); for (var i = 0; i < 4; i++) d.line(-48, -104 + i * 20, 48, -104 + i * 20, 2, 'rgba(255,255,255,0.6)');
      d.poly([-20, -50, 0, -100, 20, -50], 'rgba(255,255,255,0.9)');
      d.line(-40, -30, -56, 20, 6, '#8A5A3C'); d.line(40, -30, 56, 20, 6, '#8A5A3C');
    } else if (id === 'race') {
      d.line(-40, 10, -40, -110, 6, '#3A3550');
      for (var r = 0; r < 3; r++) for (var k = 0; k < 4; k++) d.box(-40 + k * 16, -110 + r * 16, 16, 16, 0, (r + k) % 2 ? WHITE : INK);
      car(20, 0, 0.5, t, 0);
    } else if (id === 'town') {
      house(-50, 0, 0.5, COLOURS[0]); house(10, 0, 0.6, COLOURS[2]); house(66, 0, 0.45, COLOURS[1]);
    }
  }
  function house(x, y, s, col) {
    var d = D(), c = d.ctx();
    c.save(); c.translate(x, y); c.scale(s, s);
    brick(-40, -70, 80, 70, col); d.box(-12, -40, 24, 40, 4, '#FFD84A'); d.poly([-50, -70, 50, -70, 0, -120], '#3A3550');
    c.restore();
  }
  function car(x, y, s, t, col) {
    var d = D(), c = d.ctx();
    c.save(); c.translate(x, y); c.scale(s, s);
    brick(-60, -50, 120, 34, COLOURS[col || 0]); brick(-30, -84, 60, 34, WHITE);
    d.box(-24, -78, 22, 20, 4, '#BDE6FF'); d.box(4, -78, 22, 20, 4, '#BDE6FF');
    for (var i = -1; i <= 1; i += 2) { d.disc(i * 36, -12, 18, '#3A3550'); d.disc(i * 36, -12, 7, GREY); }
    minifigHead(0, -96, 0.5, t);
    c.restore();
  }
  function minifigHead(x, y, s, t) { var d = D(); d.box(x - 30 * s, y - 50 * s, 60 * s, 50 * s, 14 * s, '#FFD84A'); d.face(x, y - 26 * s, s * 1.2); d.box(x - 32 * s, y - 60 * s, 64 * s, 18 * s, 8 * s, '#E3342F'); }
  function player(w, x, y, s, t, dir, moving, look) {
    w0 = w;
    minifig(x, y, s * 0.7, moving ? t * 1.5 : t, COLOURS[(look || w.save).shirt || 0], 'cap', dir);
  }

  // MARK: - The Build Bench

  var BUILD_COLS = 12, BUILD_ROWS = 8, CELL = 52, BX = 640 - BUILD_COLS * CELL / 2, BY = 150;
  var MAX_BUILDS = 8;
  function newBuild() { var g = []; for (var i = 0; i < BUILD_COLS * BUILD_ROWS; i++) g.push(-1); return {grid: g, cx: 5, cy: 7, col: 0, pal: false, pi: 0, done: false, placed: 0, t: 0}; }
  var BUILD = {
    open: function (w) { w.s = newBuild(); },
    key: function (w, k) {
      var b = w.s;
      if (b.done) { if (k === w.OK) { w.s = newBuild(); w.sound('pop'); } return; }
      if (b.pal) {
        var n = COLOURS.length + 1;
        if (k === w.LEFT) { b.pi = (b.pi + n - 1) % n; w.sound('pick'); }
        else if (k === w.RIGHT) { b.pi = (b.pi + 1) % n; w.sound('pick'); }
        else if (k === w.UP) { b.pal = false; w.sound('step'); }
        else if (k === w.OK) {
          if (b.pi < COLOURS.length) { b.col = b.pi; b.pal = false; w.sound('click'); w.say(w.L(COLOUR_NAMES[b.col]), false); }
          else finishBuild(w);
        }
        return;
      }
      if (k === w.LEFT) b.cx = Math.max(0, b.cx - 1);
      else if (k === w.RIGHT) b.cx = Math.min(BUILD_COLS - 1, b.cx + 1);
      else if (k === w.UP) b.cy = Math.max(0, b.cy - 1);
      else if (k === w.DOWN) { if (b.cy < BUILD_ROWS - 1) b.cy++; else { b.pal = true; b.pi = b.col; } }
      else if (k === w.OK) {
        var i = b.cy * BUILD_COLS + b.cx;
        if (b.grid[i] === b.col) { b.grid[i] = -1; w.sound('plop'); }
        else {
          b.grid[i] = b.col; b.placed++; w.sound('click');
          w.burst(BX + b.cx * CELL + CELL / 2, BY + b.cy * CELL, 6, 120, 0);
          if (b.placed <= 30) w.give(1, BX + b.cx * CELL + CELL / 2, BY + b.cy * CELL);
          if (b.placed % 12 === 0) w.cheer();
        }
        return;
      }
      w.sound('step');
    },
    step: function (w, dt) { w.s.t += dt; },
    draw: function (w) { drawBuild(w); }
  };
  function bricksIn(grid) { var n = 0; for (var i = 0; i < grid.length; i++) if (grid[i] >= 0) n++; return n; }
  function finishBuild(w) {
    var b = w.s;
    if (bricksIn(b.grid) < 3) { w.say(w.L(BUILD_MORE)); return; }
    w.save.builds.unshift(b.grid.slice());
    w.save.builds = w.save.builds.slice(0, MAX_BUILDS);
    w.save.made++;
    b.done = true;
    w.give(5, 640, 300); w.point(); w.sound('yay'); w.confetti();
    w.say(w.L(BUILD_DONE));
  }
  function drawBuild(w) {
    w0 = w;
    var d = D(), b = w.s, t = w.clock, i;
    d.sky('#FFF1D6', '#FFE0B0');
    d.box(BX - 26, BY - 30, BUILD_COLS * CELL + 52, BUILD_ROWS * CELL + 56, 20, '#58B860');
    for (var r = 0; r < BUILD_ROWS; r++) for (var cI = 0; cI < BUILD_COLS; cI++) {
      var x = BX + cI * CELL, y = BY + r * CELL, v = b.grid[r * BUILD_COLS + cI];
      if (v >= 0) brick(x + 1, y + 8, CELL - 2, CELL - 8, COLOURS[v]);
      else d.disc(x + CELL / 2, y + CELL / 2, 9, 'rgba(255,255,255,0.18)');
    }
    if (!b.done && !b.pal) {
      var gx = BX + b.cx * CELL, gy = BY + b.cy * CELL, pulse = 0.5 + Math.sin(t * 6) * 0.3;
      d.ctx().globalAlpha = pulse; brick(gx + 1, gy + 8, CELL - 2, CELL - 8, COLOURS[b.col]); d.ctx().globalAlpha = 1;
      d.frame(gx - 2, gy - 4, CELL + 4, CELL + 6, 10, WHITE, 4);
    }
    // The colours, and All done.
    var px = 640 - (COLOURS.length * 70 + 150) / 2;
    for (i = 0; i <= COLOURS.length; i++) {
      var on = b.pal && b.pi === i, sel = i === b.col, x2 = px + i * 70 + 35 + (i === COLOURS.length ? 40 : 0), y2 = 640;
      if (i < COLOURS.length) { brick(x2 - 26, y2 - 18, 52, 36, COLOURS[i]); if (sel) d.ring(x2, y2, 34, INK, 4); }
      else { d.box(x2 - 50, y2 - 24, 120, 48, 24, '#3FA34D'); d.text(w.L(DONE), x2 + 10, y2, 20, WHITE, 'center', '800'); }
      if (on) d.frame(x2 - 34 - (i === COLOURS.length ? 20 : 0), y2 - 30, 68 + (i === COLOURS.length ? 56 : 0), 60, 16, '#E3342F', 5);
    }
    w.title(w.L(PLACES[0].name));
    w.jar(1220, 78);
    w.particles();
    if (b.done) w.card(w.L(BUILD_DONE), w.L(CHEERS[w.save.made % CHEERS.length]), w.L(BUILD_AGAIN));
    else { w.banner(); w.help(w.L(BUILD_HELP)); }
  }

  // MARK: - Follow the Plans

  var PU = 50, PX = 820, PY = 600;
  function nextModel(sv) {
    for (var i = 0; i < MODELS.length; i++) if (!sv.models[MODELS[i].id]) return i;
    return Math.floor(sv.made % MODELS.length);
  }
  var PLANS = {
    open: function (w) { w.s = {step: 'pick', at: nextModel(w.save), t: 0}; w.say(w.L(PLANS_PICK)); },
    key: function (w, k) {
      var p = w.s;
      if (p.step === 'pick') {
        if (k === w.LEFT) { p.at = (p.at + MODELS.length - 1) % MODELS.length; w.sound('pick'); w.say(w.L(MODELS[p.at].name), false); }
        else if (k === w.RIGHT) { p.at = (p.at + 1) % MODELS.length; w.sound('pick'); w.say(w.L(MODELS[p.at].name), false); }
        else if (k === w.OK) startModel(w, p.at);
      } else if (p.step === 'build') {
        if (p.fall) return;
        var b = MODELS[p.at].bricks[p.n];
        if (k === w.LEFT) { p.col = Math.max(0, p.col - 1); w.sound('step'); }
        else if (k === w.RIGHT) { p.col = Math.min(8 - b[2], p.col + 1); w.sound('step'); }
        else if (k === w.OK) { p.fall = {t: 0, from: p.col, ok: p.col === b[0]}; w.sound('whoosh'); }
      } else if (k === w.OK) { var nx = nextModel(w.save); startModel(w, nx === p.at ? (p.at + 1) % MODELS.length : nx); }
    },
    step: function (w, dt) {
      var p = w.s;
      p.t += dt;
      if (p.step !== 'build' || !p.fall) return;
      p.fall.t += dt * 2.6;
      if (p.fall.t < 1) return;
      var m = MODELS[p.at], b = m.bricks[p.n];
      if (p.fall.ok) { w.give(2, PX + (b[0] + b[2] / 2 - 4) * PU, PY - b[1] * PU * 0.9); w.say(w.L(PERFECT), false); w.sound('click'); }
      else { w.give(1, PX + (b[0] + b[2] / 2 - 4) * PU, PY - b[1] * PU * 0.9); w.say(w.L(NEARLY)); w.sound('plop'); }
      w.burst(PX + (b[0] + b[2] / 2 - 4) * PU, PY - (b[1] + 0.5) * PU * 0.9, 10, 160, 0);
      p.fall = null; p.n++;
      if (p.n >= m.bricks.length) {
        p.step = 'done';
        w.save.models[m.id] = (w.save.models[m.id] || 0) + 1;
        w.save.made++;
        w.give(10, PX, PY - 250); w.point(); w.sound('yay'); w.confetti();
        w.say(w.fill(BUILT, w.L(m.name)) + ' ' + w.L(TO_TOWN));
      } else p.col = Math.max(0, Math.min(8 - m.bricks[p.n][2], 3));
    },
    draw: function (w) { drawPlans(w); }
  };
  function startModel(w, at) {
    w.s = {step: 'build', at: at, n: 0, col: 3, fall: null, t: 0};
    w.sound('chime');
    w.say(w.L(MODELS[at].name) + '!');
  }
  function drawPlans(w) {
    w0 = w;
    var d = D(), p = w.s, t = w.clock, i, c = d.ctx();
    d.sky('#2F6FD6', '#1E4FA8');
    for (i = 0; i < 16; i++) d.line(i * 90, 0, i * 90, w.H, 1, 'rgba(255,255,255,0.12)');
    for (i = 0; i < 9; i++) d.line(0, i * 90, w.W, i * 90, 1, 'rgba(255,255,255,0.12)');
    if (p.step === 'pick') {
      w.title(w.L(PLACES[1].name));
      d.text(w.L(PLANS_PICK), 640, 150, 34, WHITE, 'center', '800');
      for (i = -2; i <= 2; i++) {
        var at = (p.at + i + MODELS.length * 2) % MODELS.length, m = MODELS[at], x = 640 + i * 240, s = i ? 0.7 : 1;
        c.save(); c.globalAlpha = i ? 0.6 : 1;
        d.box(x - 110 * s, 220, 220 * s, 300 * s, 24, i ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.95)');
        model(m, x, 220 + 240 * s, 22 * s);
        d.text(w.L(m.name), x, 220 + 270 * s, 26 * s, i ? WHITE : INK, 'center', '800');
        if (w.save.models[m.id]) d.text(w.fill(BUILT_N, w.save.models[m.id]), x, 220 + 290 * s + 14, 16 * s, i ? WHITE : '#3FA34D', 'center', '700');
        c.restore();
      }
      w.jar(1220, 78); w.particles(); w.banner(); w.help(w.L(PLANS_PICK_HELP));
      return;
    }
    var mm = MODELS[p.at];
    // The plan, small, on the left.
    d.box(60, 170, 330, 360, 24, 'rgba(255,255,255,0.95)');
    d.text(w.L(mm.name), 225, 205, 26, INK, 'center', '800');
    model(mm, 225, 500, 30);
    if (p.step === 'build') {
      var nb = mm.bricks[p.n];
      c.save(); c.globalAlpha = 0.5 + Math.sin(t * 6) * 0.3;
      d.frame(225 + (nb[0] - 4) * 30 - 3, 500 - (nb[1] + 1) * 27 - 3, nb[2] * 30 + 4, 30, 6, '#E3342F', 4);
      c.restore();
    }
    // The baseplate and what is built so far.
    d.box(PX - 4 * PU - 20, PY, 8 * PU + 40, 26, 6, '#58B860');
    model(mm, PX, PY, PU, p.n);
    if (p.step === 'build') {
      var b = mm.bricks[p.n], h = PU * 0.9, topY = 150, landY = PY - (b[1] + 1) * h, y, col;
      if (p.fall) { var k = Math.min(1, p.fall.t); y = topY + (landY - topY) * k * k; col = p.fall.ok ? p.col : p.fall.from + (b[0] - p.fall.from) * Math.max(0, (k - 0.5) * 2); }
      else { y = topY + Math.sin(t * 3) * 4; col = p.col; }
      // Where it will land: a soft shadow.
      if (!p.fall) { c.save(); c.globalAlpha = 0.25; brick(PX + (col - 4) * PU, landY, b[2] * PU - 2, h - 2, COLOURS[b[3]]); c.restore(); }
      brick(PX + (col - 4) * PU, y, b[2] * PU - 2, h - 2, COLOURS[b[3]]);
      d.text((p.n + 1) + ' / ' + mm.bricks.length, PX, 110, 24, WHITE, 'center', '800');
    }
    w.jar(1220, 78);
    w.particles();
    if (p.step === 'done') w.card(w.fill(BUILT, w.L(mm.name)), w.L(TO_TOWN), w.L(PLANS_AGAIN));
    else { w.title(w.L(PLACES[1].name)); w.banner(); w.help(w.L(PLANS_HELP)); }
  }

  // MARK: - The Brick Racer

  var LANES = [400, 500, 600], RACE_TIME = 40;
  var RACE = {
    open: function (w) { w.s = {lane: 1, y: LANES[1], items: [], t: 0, next: 0.8, got: 0, jump: 0, scroll: 0, done: false}; },
    key: function (w, k) {
      var r = w.s;
      if (r.done) { if (k === w.OK) RACE.open(w); return; }
      if (k === w.UP && r.lane > 0) { r.lane--; w.sound('step'); }
      else if (k === w.DOWN && r.lane < 2) { r.lane++; w.sound('step'); }
    },
    step: function (w, dt) {
      var r = w.s, i;
      r.t += dt;
      if (r.done) return;
      var speed = 420;
      r.scroll += speed * dt;
      r.y += (LANES[r.lane] - r.y) * Math.min(1, dt * 12);
      if (r.jump > 0) r.jump = Math.max(0, r.jump - dt);
      r.next -= dt;
      if (r.next <= 0 && r.t < RACE_TIME - 2) {
        r.next = 0.45 + w.rnd() * 0.5;
        var roll = w.rnd(), kind = roll < 0.6 ? 'stud' : roll < 0.7 ? 'gold' : roll < 0.85 ? 'ramp' : 'wall';
        r.items.push({lane: Math.floor(w.rnd() * 3), x: w.W + 60, kind: kind, hit: false});
      }
      for (i = r.items.length - 1; i >= 0; i--) {
        var it = r.items[i];
        it.x -= speed * dt;
        if (it.x < -80) { r.items.splice(i, 1); continue; }
        if (!it.hit && it.lane === r.lane && Math.abs(it.x - 260) < 50) {
          it.hit = true;
          if (it.kind === 'stud') { r.got++; w.give(1, 260, r.y - 60); w.sound('coin'); }
          else if (it.kind === 'gold') { r.got += 3; w.give(3, 260, r.y - 60); w.sound('coin'); w.burst(260, r.y - 40, 14, 200, 1); }
          else if (it.kind === 'ramp') { r.jump = 0.8; r.got += 2; w.give(2, 260, r.y - 90); w.sound('whoosh'); w.say(w.L(BIG_AIR), false); }
          else { r.got++; w.give(1, 260, r.y - 60); w.sound('stomp'); w.say(w.L(BRICK_PARTY), false); for (var b = 0; b < 12; b++) w.part(it.x, r.y - 40, (w.rnd() - 0.2) * 400, -200 - w.rnd() * 300, 1.2, w.pick(COLOURS), 14, 3, 700); }
          if (it.kind !== 'wall') r.items.splice(i, 1);
        }
      }
      if (r.t >= RACE_TIME) { r.done = true; w.save.races++; w.point(); w.sound('yay'); w.confetti(); w.say(w.fill(RACE_DONE, r.got)); }
    },
    draw: function (w) { drawRace(w); }
  };
  function drawRace(w) {
    w0 = w;
    var d = D(), r = w.s, t = w.clock, i, c = d.ctx();
    d.sky('#7CC8FF', '#DFF4FF');
    for (i = 0; i < 5; i++) { var hx = ((i * 320 - r.scroll * 0.2) % 1600 + 1600) % 1600 - 160; for (var s = 0; s < 3; s++) d.box(hx + s * 30, 300 - s * 30, 200 - s * 60, 60 + s * 30, 6, '#6CC36F'); }
    d.box(0, 340, w.W, 330, 0, '#7C8597');
    for (i = 0; i < 2; i++) { var ly = (LANES[i] + LANES[i + 1]) / 2; for (var x = -((r.scroll) % 120); x < w.W; x += 120) d.box(x, ly - 4, 60, 8, 4, '#FFD84A'); }
    d.box(0, 660, w.W, 60, 0, '#58B860');
    // Finish line near the end.
    var left = RACE_TIME - r.t;
    if (left < 3 && !r.done) { var fx = 260 + left * 420 - 100; for (var fr = 0; fr < 10; fr++) for (var fk = 0; fk < 2; fk++) d.box(fx + fk * 20, 350 + fr * 32, 20, 32, 0, (fr + fk) % 2 ? WHITE : INK); }
    for (i = 0; i < r.items.length; i++) {
      var it = r.items[i], y = LANES[it.lane];
      if (it.kind === 'stud' || it.kind === 'gold') { var col = it.kind === 'gold' ? GOLD : '#FFD84A', sc = it.kind === 'gold' ? 1.4 : 1; d.oval(it.x, y - 20, 22 * sc, 10 * sc, col); d.box(it.x - 22 * sc, y - 40 * sc, 44 * sc, 20 * sc, 4, col); d.oval(it.x, y - 40 * sc, 22 * sc, 10 * sc, '#FFF3A0'); }
      else if (it.kind === 'ramp') d.poly([it.x - 60, y + 10, it.x + 50, y + 10, it.x + 50, y - 50], '#FF9F43');
      else if (!it.hit) for (var b = 0; b < 3; b++) brick(it.x - 30, y - 30 - b * 30, 60, 28, COLOURS[(b + it.lane) % 4]);
    }
    var jy = r.jump > 0 ? Math.sin((0.8 - r.jump) / 0.8 * Math.PI) * 110 : 0;
    c.save(); c.translate(260, r.y + 10 - jy); c.rotate(r.jump > 0 ? -0.15 : Math.sin(t * 20) * 0.01);
    car(0, 0, 0.9, t, w.save.shirt || 0);
    c.restore();
    d.text(Math.max(0, Math.ceil(left)) + 's', 640, 118, 34, WHITE, 'center', '800', '#2F6FD6');
    w.jar(1220, 78);
    w.particles();
    if (r.done) w.card(w.fill(RACE_DONE, r.got), w.L(FINISH), w.L(w.words.again));
    else { w.title(w.L(PLACES[2].name)); w.banner(); w.help(w.L(RACE_HELP)); }
  }

  // MARK: - Brick Town

  /** What lives in a town: every model built at least once, in plan order. */
  function residents(sv) { var out = []; for (var i = 0; i < MODELS.length; i++) if (sv.models[MODELS[i].id]) out.push(i); return out; }
  var TOWN = {
    open: function (w) {
      w.s = {at: 0, hop: 0, t: 0};
      var list = residents(w.save);
      if (!list.length && !w.save.builds.length) w.say(w.L(TOWN_EMPTY));
      else { w.cheer(); if (!w.save.townToday || w.save.townToday !== day()) { w.save.townToday = day(); w.give(2, 640, 300); } }
    },
    key: function (w, k) {
      var s = w.s, n = residents(w.save).length;
      if (!n) return;
      if (k === w.LEFT) { s.at = (s.at + n - 1) % n; w.sound('pick'); }
      else if (k === w.RIGHT) { s.at = (s.at + 1) % n; w.sound('pick'); }
      else if (k === w.OK) { s.hop = 1; w.sound('pop'); w.burst(townX(s.at, n), 520, 20, 240); w.say(w.L(TOWN_HI)); }
    },
    step: function (w, dt) { w.s.t += dt; if (w.s.hop > 0) w.s.hop = Math.max(0, w.s.hop - dt * 1.6); },
    draw: function (w) { drawTown(w, w.save, w.s, ''); }
  };
  function day() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function townX(i, n) { return 640 + (i - (n - 1) / 2) * Math.min(170, 1100 / Math.max(1, n)); }
  function drawTown(w, sv, s, owner) {
    w0 = w;
    var d = D(), t = w.clock, i, c = d.ctx();
    d.sky('#FFD9A8', '#BDE6FF');
    d.disc(1100, 140, 50, '#FFE58A');
    // The wall with their own builds on it.
    if (sv.builds.length) {
      d.box(60, 140, 1160, 190, 20, 'rgba(255,255,255,0.6)');
      d.text(w.L(TOWN_WALL), 640, 162, 20, INK, 'center', '800');
      for (i = 0; i < sv.builds.length && i < MAX_BUILDS; i++) smallBuild(sv.builds[i], 100 + i * 140, 186, 10);
    }
    // Hills and a few houses behind the street.
    for (i = 0; i < 6; i++) house(110 + i * 215, 560, 0.7 + (i % 3) * 0.15, COLOURS[(i * 3) % 6]);
    d.box(0, 560, w.W, 160, 0, '#58B860');
    d.box(0, 600, w.W, 60, 0, '#9AA3B5');
    var list = residents(sv), n = list.length;
    for (i = 0; i < n; i++) {
      var x = townX(i, n), on = s && i === s.at, hop = on && s.hop ? Math.sin(s.hop * Math.PI) * 50 : 0;
      if (on) d.oval(x, 566, 90, 18, 'rgba(255,255,255,0.6)');
      c.save(); c.translate(0, -hop); model(MODELS[list[i]], x, 560, 14); c.restore();
      d.text(w.L(MODELS[list[i]].name), x, 590, 16, INK, 'center', '800');
    }
    // Minifigs strolling down the street.
    for (i = 0; i < Math.min(sv.friends, FRIENDS.length); i++) { var fx = ((i * 260 + t * 40) % 1500) - 110; friend(w, i, fx, 700, 0.8, t); }
    if (!n && !sv.builds.length) { var ls = d.wrap(w.L(TOWN_EMPTY), 26, 800); for (i = 0; i < ls.length; i++) d.text(ls[i], 640, 420 + i * 36, 26, INK, 'center', '800'); }
    w.jar(1220, 78);
    w.particles();
    if (owner) { var nm = w.fill(TOWN_OF, owner); d.box(40, 96, d.width(nm, 28, '800') + 60, 54, 27, WHITE); d.text(nm, 70, 123, 28, '#E3342F', 'left', '800'); }
    else { w.title(w.L(PLACES[3].name)); w.banner(); w.help(w.L(TOWN_HELP)); }
  }

  // MARK: - The world itself

  PLACES[0].talk = BUILD_TALK; PLACES[1].talk = PLANS_TALK; PLACES[2].talk = RACE_TALK; PLACES[3].talk = TOWN_TALK;
  PLACES[0].open = BUILD.open; PLACES[0].key = BUILD.key; PLACES[0].step = BUILD.step; PLACES[0].draw = BUILD.draw;
  PLACES[1].open = PLANS.open; PLACES[1].key = PLANS.key; PLACES[1].step = PLANS.step; PLACES[1].draw = PLANS.draw;
  PLACES[2].open = RACE.open; PLACES[2].key = RACE.key; PLACES[2].step = RACE.step; PLACES[2].draw = RACE.draw;
  PLACES[3].open = TOWN.open; PLACES[3].key = TOWN.key; PLACES[3].step = TOWN.step; PLACES[3].draw = TOWN.draw;

  var world = WorldKit.make({
    id: 'bricks', cls: 'bt-bricks', title: TITLE, coin: STUDS, pitch: 1.1,
    colours: {ink: INK, accent: '#E3342F', soft: '#FFD84A'},
    burst: COLOURS.concat([GOLD]),
    places: PLACES, visitAt: [620, 470], gateAt: [900, 360],
    friends: FRIENDS, friendSpots: [[1180, 600], [100, 650], [340, 520], [560, 690], [900, 690], [1230, 470], [740, 500], [60, 520]],
    drawFriend: friend, drawMap: drawMap, drawPlace: drawPlace, drawPlayer: player,
    drawVisit: function (w, sv, name) { drawTown(w, sv, null, name); },
    notes: NOTES, stickers: STICKERS, drawSticker: sticker, hello: HELLO, cheers: CHEERS,
    fresh: function () { return {builds: [], models: {}, made: 0, races: 0, shirt: 0, townToday: 0}; },
    tidy: function (out, s) {
      var i;
      if (Array.isArray(s.builds)) for (i = 0; i < s.builds.length && out.builds.length < MAX_BUILDS; i++) {
        var g = s.builds[i];
        if (Array.isArray(g) && g.length === BUILD_COLS * BUILD_ROWS) { var clean = []; for (var j = 0; j < g.length; j++) clean.push(typeof g[j] === 'number' && g[j] >= 0 && g[j] < COLOURS.length ? Math.floor(g[j]) : -1); out.builds.push(clean); }
      }
      if (s.models && typeof s.models === 'object') for (i = 0; i < MODELS.length; i++) { var n = s.models[MODELS[i].id]; if (typeof n === 'number' && n > 0) out.models[MODELS[i].id] = Math.floor(n); }
      if (out.shirt < 0 || out.shirt >= COLOURS.length) out.shirt = 0;
    }
  });

  var rules = world.rules;
  rules.MODELS = MODELS; rules.FRIENDS = FRIENDS; rules.NOTES = NOTES; rules.COLOURS = COLOURS; rules.COLOUR_NAMES = COLOUR_NAMES;
  rules.words = function () {
    return [BUILD_TALK, PLANS_TALK, RACE_TALK, TOWN_TALK, TITLE, STUDS, BUILD_HELP, DONE, BUILD_DONE, BUILD_MORE, BUILD_AGAIN, PLANS_PICK, PLANS_PICK_HELP, PLANS_HELP, PERFECT, NEARLY, BUILT,
      TO_TOWN, PLANS_AGAIN, BUILT_N, RACE_HELP, BIG_AIR, BRICK_PARTY, RACE_DONE, FINISH, TOWN_HELP, TOWN_EMPTY, TOWN_HI, TOWN_WALL, TOWN_OF]
      .concat(HELLO, CHEERS, NOTES, COLOUR_NAMES);
  };
  return {open: world.open, rules: rules};
})();
