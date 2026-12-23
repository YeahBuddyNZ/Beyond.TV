/*
 * Beyond™ Christmas (ADR 0089): one screen for the season, from the Christmas button at the top of the home screen
 * (1 to 26 December, while Christmas touches are on, Festive.on). Three things on it, all with the remote:
 *
 * - Christmas scenes: our own pictures (tools/xmas_art.js, fetched from GitHub Pages like Art mode's) brought to life
 *   on the TV: the fairy lights twinkle, the fire flickers, snow falls, the sea glitters. ◀ ▶ picks the scene and the
 *   house's pick is kept, so the TV opens on it next time.
 * - Santa watch: a dotted world map (web/santamap.js) with day and night on it. Before Christmas Eve Santa is at the
 *   North Pole getting ready; from Christmas Eve he flies the world from Aotearoa west, reaching each place at about
 *   midnight there, and the screen counts down to him reaching this house (midnight on the TV's own clock).
 * - The advent calendar: 24 doors, one more each day of December, each with a surprise: a Kiwi Christmas fact, a
 *   riddle, something to do together or something kind (a few for Mum, the queen of the house).
 * - Dancing scenes (ADR 0121): OK on a scene, or its own card, opens it in the Light show (web/lights.js), dancing to
 *   the room's microphone or Christmas carols on the piano (web/carols.js).
 * - Christmas crackers (web/cracker.js, ADR 0120): three tugs with OK, a bang, a paper crown, a toy and a terrible joke.
 *
 * Nothing is sent anywhere. Kept on the TV: the scene picked and which doors are open. Same file on Google TV
 * (TableActivity, start "xmas"), LG and Samsung. Words in all five languages. Plain ES5.
 */
var Xmas = (function () {
  'use strict';

  var KEY = 'btv.xmas', HOUR = 3600000, MIN = 60000, DAY = 86400000;
  var ART = (typeof window !== 'undefined' && window.XMAS_ART) || 'https://yeahbuddynz.github.io/Beyond.TV/art/christmas/';
  var LANG = {pt: 0, en: 1, es: 2, de: 3, ru: 4};
  function lang() { var l = LANG[typeof I18N !== 'undefined' ? I18N.lang : 'en']; return l === undefined ? 1 : l; }
  function L(t) { return t[lang()] || t[1]; }
  function fill(t, a, b) { return L(t).split('{a}').join(a === undefined ? '' : a).split('{b}').join(b === undefined ? '' : b); }

  // MARK: - Words

  var TITLE = ['Natal Beyond™', 'Beyond™ Christmas', 'Navidad Beyond™', 'Beyond™ Weihnachten', 'Рождество Beyond™'];
  var SCENES_T = ['Cenas de Natal', 'Christmas scenes', 'Escenas navideñas', 'Weihnachtsbilder', 'Рождественские картины'];
  var SCENES_S = ['Transforme a TV numa janela de Natal', 'Turn the TV into a Christmas window', 'Convierte la tele en una ventana navideña',
    'Mach den Fernseher zum Weihnachtsfenster', 'Превратите телевизор в рождественское окно'];
  var SANTA_T = ['Onde está o Papai Noel', 'Santa watch', 'Dónde está Papá Noel', 'Wo ist der Weihnachtsmann', 'Где Дед Мороз'];
  var ADVENT_T = ['Calendário do Advento', 'Advent calendar', 'Calendario de Adviento', 'Adventskalender', 'Адвент-календарь'];
  var ADVENT_TODAY = ['Abra a porta {a}', 'Open door {a}', 'Abre la puerta {a}', 'Öffne Türchen {a}', 'Откройте дверцу {a}'];
  var ADVENT_DONE = ['Todas as portas de hoje abertas', 'All of today\'s doors are open', 'Ya están abiertas las puertas de hoy',
    'Alle Türchen für heute sind offen', 'Все дверцы на сегодня открыты'];
  var ADVENT_SOON = ['As portas abrem em 1 de dezembro', 'The doors open on 1 December', 'Las puertas se abren el 1 de diciembre',
    'Die Türchen gehen am 1. Dezember auf', 'Дверцы откроются 1 декабря'];
  var CLOSE = ['Fechar', 'Close', 'Cerrar', 'Schließen', 'Закрыть'];
  var BACK_HINT = ['◀ ▶ outra cena   ·   OK dança com a música   ·   Voltar sai', '◀ ▶ another scene   ·   OK to dance to the music   ·   Back to leave',
    '◀ ▶ otra escena   ·   OK baila con la música   ·   Atrás para salir', '◀ ▶ anderes Bild   ·   OK tanzt zur Musik   ·   Zurück zum Verlassen',
    '◀ ▶ другая картина   ·   OK танцует под музыку   ·   Назад выход'];
  // ADR 0121: the scenes dance in the Light show.
  var DANCE_T = ['Cenas que dançam', 'Dancing scenes', 'Escenas que bailan', 'Tanzende Bilder', 'Танцующие картины'];
  var DANCE_S = ['Com o microfone ou canções de Natal no piano', 'To the room, or Christmas carols on the piano', 'Con la sala o villancicos al piano',
    'Zum Raum oder zu Weihnachtsliedern am Klavier', 'Под звуки комнаты или рождественские песни на пианино'];
  var OFFLINE = ['A imagem precisa de internet. As luzes continuam.', 'The picture needs the internet. The lights carry on.',
    'La imagen necesita internet. Las luces siguen.', 'Das Bild braucht Internet. Die Lichter leuchten weiter.', 'Для картинки нужен интернет. Огоньки горят дальше.'];

  var SCENES = [
    {id: 'beach', name: ['Natal na praia', 'Christmas at the beach', 'Navidad en la playa', 'Weihnachten am Strand', 'Рождество на пляже'],
      sky: '#7FC4EA'},
    {id: 'fireside', name: ['Junto à lareira', 'By the fire', 'Junto a la chimenea', 'Am Kamin', 'У камина'], sky: '#3A1F2A'},
    {id: 'snow', name: ['Uma noite de neve', 'A snowy night', 'Una noche de nieve', 'Eine verschneite Nacht', 'Снежная ночь'], sky: '#2C2458'},
    {id: 'kiwi', name: ['Kiwi no mato', 'Kiwi in the bush', 'Kiwi en el bosque', 'Kiwi im Busch', 'Киви в лесу'], sky: '#14343A'}
  ];

  var MUM_LINES = [
    ['Feliz Natal, {a}, rainha da casa 👑', 'Merry Christmas, {a}, queen of the house 👑', 'Feliz Navidad, {a}, reina de la casa 👑',
      'Frohe Weihnachten, {a}, Königin des Hauses 👑', 'С Рождеством, {a}, королева дома 👑'],
    ['{a}, o melhor presente desta casa é você ❤️', '{a}, the best present in this house is you ❤️', '{a}, el mejor regalo de esta casa eres tú ❤️',
      '{a}, das schönste Geschenk in diesem Haus bist du ❤️', '{a}, ты лучший подарок в этом доме ❤️'],
    ['Pés para cima, {a}. Hoje a família cuida de tudo 🎄', 'Feet up, {a}. The family\'s got this today 🎄', 'Pies en alto, {a}. Hoy se encarga la familia 🎄',
      'Füße hoch, {a}. Heute kümmert sich die Familie 🎄', 'Отдыхай, {a}. Сегодня всё сделает семья 🎄']
  ];
  var GROWN_UPS = ['os adultos', 'the grown-ups', 'los adultos', 'die Großen', 'взрослых'];

  // MARK: - Santa's route: about midnight local time in each place, Aotearoa first, then west round the world.

  // [name, lat, lon, hours ahead of UTC in December]
  var STOPS = [
    ['Gisborne', -38.66, 178.02, 13], ['Auckland', -36.85, 174.76, 13], ['Wellington', -41.29, 174.78, 13],
    ['Christchurch', -43.53, 172.64, 13], ['Dunedin', -45.87, 170.5, 13], ['Queenstown', -45.03, 168.66, 13],
    ['Invercargill', -46.41, 168.35, 13], ['Suva', -18.14, 178.44, 12], ['Sydney', -33.87, 151.21, 11], ['Melbourne', -37.81, 144.96, 11],
    ['Hobart', -42.88, 147.33, 11], ['Brisbane', -27.47, 153.03, 10], ['Port Moresby', -9.44, 147.18, 10], ['Adelaide', -34.93, 138.6, 10.5],
    ['Darwin', -12.46, 130.84, 9.5], ['Tokyo', 35.68, 139.69, 9], ['Seoul', 37.57, 126.98, 9], ['Manila', 14.6, 120.98, 8],
    ['Shanghai', 31.23, 121.47, 8], ['Perth', -31.95, 115.86, 8], ['Singapore', 1.35, 103.82, 8], ['Jakarta', -6.2, 106.85, 7],
    ['Bangkok', 13.76, 100.5, 7], ['Kathmandu', 27.72, 85.32, 5.75], ['Delhi', 28.61, 77.21, 5.5], ['Mumbai', 19.08, 72.88, 5.5],
    ['Dubai', 25.2, 55.27, 4], ['Nairobi', -1.29, 36.82, 3], ['Moscow', 55.76, 37.62, 3], ['Istanbul', 41.01, 28.98, 3],
    ['Cairo', 30.04, 31.24, 2], ['Johannesburg', -26.2, 28.05, 2], ['Athens', 37.98, 23.73, 2], ['Rome', 41.9, 12.5, 1],
    ['Berlin', 52.52, 13.4, 1], ['Lagos', 6.52, 3.38, 1], ['Paris', 48.86, 2.35, 1], ['London', 51.51, -0.13, 0], ['Lisbon', 38.72, -9.14, 0],
    ['Reykjavík', 64.15, -21.94, 0], ['Rio de Janeiro', -22.91, -43.17, -3], ['Buenos Aires', -34.6, -58.38, -3], ['Santiago', -33.45, -70.67, -3],
    ['Halifax', 44.65, -63.57, -4], ['New York', 40.71, -74.01, -5], ['Toronto', 43.65, -79.38, -5], ['Lima', -12.05, -77.04, -5],
    ['Mexico City', 19.43, -99.13, -6], ['Chicago', 41.88, -87.63, -6], ['Denver', 39.74, -104.99, -7], ['Los Angeles', 34.05, -118.24, -8],
    ['Vancouver', 49.28, -123.12, -8], ['Anchorage', 61.22, -149.9, -9], ['Honolulu', 21.31, -157.86, -10], ['Rarotonga', -21.21, -159.78, -10],
    ['Pago Pago', -14.28, -170.7, -11]
  ];

  /** The route for a year: every stop with the time Santa reaches it (ms), in order. Stops sharing an hour share it out. */
  function route(year) {
    var out = [], i, j, groups = {};
    for (i = 0; i < STOPS.length; i++) (groups[STOPS[i][3]] = groups[STOPS[i][3]] || []).push(STOPS[i]);
    var offsets = Object.keys(groups).map(Number).sort(function (a, b) { return b - a; });
    for (i = 0; i < offsets.length; i++) {
      var g = groups[offsets[i]].slice().sort(function (a, b) { return b[2] - a[2]; });
      var base = Date.UTC(year, 11, 25) - offsets[i] * HOUR;
      for (j = 0; j < g.length; j++) out.push({name: g[j][0], lat: g[j][1], lon: g[j][2], at: base + Math.round(j / g.length * 50 * MIN)});
    }
    out.sort(function (a, b) { return a.at - b.at; });
    return out;
  }

  var PRESENTS = 2400000000;

  /**
   * Where Santa is at ms: {phase: 'ready' | 'flying' | 'home', lat, lon, prev, next (stops), stop (where he is
   * delivering, or null), delivered, leave (ms he takes off), done (ms he gets home)}.
   */
  function santa(ms) {
    var d = new Date(ms), year = d.getUTCMonth() === 0 ? d.getUTCFullYear() - 1 : d.getUTCFullYear();
    var r = route(year), leave = r[0].at - HOUR, done = r[r.length - 1].at + 30 * MIN;
    var out = {phase: 'ready', lat: 90, lon: 25, prev: null, next: r[0], stop: null, delivered: 0, leave: leave, done: done, route: r, visited: 0};
    if (ms < leave) return out;
    if (ms >= done) { out.phase = 'home'; out.next = null; out.delivered = PRESENTS; out.visited = r.length; return out; }
    out.phase = 'flying';
    var i = 0;
    while (i < r.length && r[i].at <= ms) i++;
    out.visited = i;
    out.prev = i > 0 ? r[i - 1] : null;
    out.next = i < r.length ? r[i] : null;
    var from = out.prev || {lat: 90, lon: r[0].lon, at: leave}, to = out.next || {lat: 90, lon: from.lon, at: done};
    var t = Math.max(0, Math.min(1, (ms - from.at) / Math.max(1, to.at - from.at)));
    out.lat = from.lat + (to.lat - from.lat) * t;
    out.lon = from.lon + (to.lon - from.lon) * t;
    if (out.prev && ms - out.prev.at < 6 * MIN) out.stop = out.prev;
    out.delivered = Math.round(PRESENTS * (ms - leave) / (done - leave));
    return out;
  }

  /** When Santa reaches this house: midnight starting Christmas Day on the TV's own clock. */
  function home(ms) {
    var d = new Date(ms), y = d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear();
    return new Date(y, 11, 25, 0, 0, 0).getTime();
  }

  /** How long until ms from now, in words: "3 days 4 hours", "5 h 12 min", "8 min". */
  function until(ms, now) {
    var left = Math.max(0, ms - now), days = Math.floor(left / DAY), hours = Math.floor(left % DAY / HOUR), mins = Math.floor(left % HOUR / MIN);
    var l = lang();
    var D = [['dia', 'dias'], ['day', 'days'], ['día', 'días'], ['Tag', 'Tage'], ['дн.', 'дн.']][l];
    var Hh = [['hora', 'horas'], ['hour', 'hours'], ['hora', 'horas'], ['Stunde', 'Stunden'], ['ч', 'ч']][l];
    if (days >= 1) return days + ' ' + D[days === 1 ? 0 : 1] + ' ' + hours + ' ' + Hh[hours === 1 ? 0 : 1];
    if (hours >= 1) return hours + ' h ' + mins + ' min';
    return Math.max(1, mins) + ' min';
  }

  // MARK: - Santa watch words

  var S_READY = ['No Polo Norte', 'At the North Pole', 'En el Polo Norte', 'Am Nordpol', 'На Северном полюсе'];
  var S_LIVE = ['Ele está a caminho! Acompanhe ao vivo.', 'He\'s on his way! Follow him live.', '¡Ya viene! Síguelo en directo.', 'Er ist unterwegs! Verfolgt ihn live.', 'Он уже в пути! Следите за ним.'];
  var S_TAKEOFF = ['O Papai Noel decola em {a}', 'Santa takes off in {a}', 'Papá Noel despega en {a}', 'Der Weihnachtsmann startet in {a}', 'Дед Мороз вылетает через {a}'];
  var S_FLYING = ['Voando para {a}', 'Flying to {a}', 'Volando hacia {a}', 'Fliegt nach {a}', 'Летит в {a}'];
  var S_AT = ['Entregando presentes em {a}', 'Delivering presents in {a}', 'Repartiendo regalos en {a}', 'Verteilt Geschenke in {a}', 'Раздаёт подарки: {a}'];
  var S_HOME = ['De volta ao Polo Norte, pés para cima', 'Back at the North Pole, feet up', 'De vuelta en el Polo Norte, a descansar', 'Zurück am Nordpol, Füße hoch', 'Дома на Северном полюсе, отдыхает'];
  var S_NOW = ['O Papai Noel agora', 'Santa right now', 'Papá Noel ahora', 'Der Weihnachtsmann gerade', 'Дед Мороз сейчас'];
  var S_PRESENTS = ['Presentes entregues', 'Presents delivered', 'Regalos repartidos', 'Verteilte Geschenke', 'Подарков доставлено'];
  var S_HOUSE = ['Na sua casa', 'At your house', 'En tu casa', 'Bei euch zu Hause', 'У вас дома'];
  var S_IN = ['em {a}', 'in {a}', 'en {a}', 'in {a}', 'через {a}'];
  var S_NEAR = ['Quase chegando! Hora de dormir 🌙', 'Nearly here! Time for bed 🌙', '¡Ya casi llega! A la cama 🌙', 'Fast da! Ab ins Bett 🌙', 'Почти здесь! Пора спать 🌙'];
  var S_BEEN = ['Ele já passou por aqui! 🎁', 'He\'s been! 🎁', '¡Ya ha pasado! 🎁', 'Er war schon da! 🎁', 'Он уже был! 🎁'];
  var S_ASLEEP = ['O Papai Noel só vem quando todos estão dormindo.', 'Santa only comes when everyone\'s asleep.', 'Papá Noel solo viene cuando todos duermen.',
    'Der Weihnachtsmann kommt nur, wenn alle schlafen.', 'Дед Мороз приходит, только когда все спят.'];
  var S_NEXT = ['Próxima parada: {a}', 'Next stop: {a}', 'Próxima parada: {a}', 'Nächster Halt: {a}', 'Следующая остановка: {a}'];
  var S_POLE = ['Polo Norte', 'North Pole', 'Polo Norte', 'Nordpol', 'Северный полюс'];
  var S_YOU = ['Sua casa', 'Your house', 'Tu casa', 'Euer Zuhause', 'Ваш дом'];
  var S_FIRST = ['A primeira parada é Aotearoa, Nova Zelândia!', 'His first stop is Aotearoa New Zealand!', '¡Su primera parada es Aotearoa, Nueva Zelanda!',
    'Sein erster Halt ist Aotearoa Neuseeland!', 'Первая остановка: Аотеароа, Новая Зеландия!'];
  var ELVES = [
    ['Os elfos estão embrulhando presentes nas quatro cores da Beyond.', 'The elves are wrapping presents in Beyond\'s four colours.', 'Los elfos envuelven regalos con los cuatro colores de Beyond.',
      'Die Elfen packen Geschenke in den vier Farben von Beyond ein.', 'Эльфы заворачивают подарки в четыре цвета Beyond.'],
    ['O nariz do Rudolph foi polido. Está brilhando muito.', 'Rudolph\'s nose has had a polish. It\'s very shiny.', 'Han pulido la nariz de Rudolph. Brilla muchísimo.',
      'Rudolphs Nase wurde poliert. Sie glänzt sehr.', 'Нос Рудольфа начистили. Он очень блестит.'],
    ['O Papai Noel está conferindo a lista dos bonzinhos. Duas vezes.', 'Santa is checking the nice list. Twice.', 'Papá Noel revisa la lista de los buenos. Dos veces.',
      'Der Weihnachtsmann prüft die Liste der Braven. Zweimal.', 'Дед Мороз проверяет список хороших детей. Дважды.'],
    ['As renas estão treinando decolagens na neve.', 'The reindeer are practising take-offs over the snow.', 'Los renos practican despegues sobre la nieve.',
      'Die Rentiere üben Starts über dem Schnee.', 'Олени тренируют взлёты над снегом.'],
    ['A Mamãe Noel está assando biscoitos. A oficina está cheirosa.', 'Mrs Claus is baking. The workshop smells amazing.', 'Mamá Noel está horneando. El taller huele de maravilla.',
      'Frau Weihnachtsmann backt. Die Werkstatt duftet herrlich.', 'Миссис Клаус печёт. В мастерской чудесно пахнет.'],
    ['O trenó foi lavado, encerado e carregado com mapas de Aotearoa.', 'The sleigh\'s been washed, waxed and loaded with maps of Aotearoa.', 'El trineo está lavado, encerado y cargado con mapas de Aotearoa.',
      'Der Schlitten ist gewaschen, gewachst und mit Karten von Aotearoa beladen.', 'Сани вымыты, натёрты и загружены картами Аотеароа.'],
    ['Os elfos acharam uma meia que sumiu no ano passado.', 'The elves just found a sock that\'s been missing since last year.', 'Los elfos encontraron un calcetín perdido desde el año pasado.',
      'Die Elfen haben eine Socke gefunden, die seit letztem Jahr fehlte.', 'Эльфы нашли носок, пропавший ещё в прошлом году.'],
    ['O Papai Noel está provando sua roupa de verão para a Nova Zelândia.', 'Santa\'s trying on his summer suit for New Zealand.', 'Papá Noel se prueba su traje de verano para Nueva Zelanda.',
      'Der Weihnachtsmann probiert seinen Sommeranzug für Neuseeland an.', 'Дед Мороз примеряет летний костюм для Новой Зеландии.']
  ];

  // MARK: - The advent calendar

  var KINDS = {
    fact: ['Natal kiwi', 'Kiwi Christmas fact', 'Dato de Navidad kiwi', 'Kiwi-Weihnachtswissen', 'Факт о Рождестве в Новой Зеландии'],
    riddle: ['Charada', 'Riddle', 'Adivinanza', 'Rätsel', 'Загадка'],
    together: ['Para fazer juntos', 'Do it together', 'Para hacer juntos', 'Gemeinsam machen', 'Сделайте вместе'],
    kind: ['Algo gentil', 'Something kind', 'Algo bonito', 'Etwas Liebes', 'Доброе дело']
  };
  var DOOR = ['Porta {a}', 'Door {a}', 'Puerta {a}', 'Türchen {a}', 'Дверца {a}'];
  var ANSWER = ['Ver a resposta', 'Show the answer', 'Ver la respuesta', 'Lösung zeigen', 'Показать ответ'];
  var LOCKED = ['A porta {a} abre em {a} de dezembro. Faltam {b}.', 'Door {a} opens on {a} December. {b} to go.', 'La puerta {a} se abre el {a} de diciembre. Faltan {b}.',
    'Türchen {a} geht am {a}. Dezember auf. Noch {b}.', 'Дверца {a} откроется {a} декабря. Осталось: {b}.'];
  var SLEEPS = [['1 noite', '{a} noites'], ['1 sleep', '{a} sleeps'], ['1 noche', '{a} noches'], ['1 Mal schlafen', '{a} Mal schlafen'], ['1 ночь', '{a} ноч.']];
  var GO = {
    lights: ['Abrir o show de luzes', 'Open the Light show', 'Abrir el espectáculo de luces', 'Lichtshow öffnen', 'Открыть световое шоу'],
    scenes: ['Abrir as cenas de Natal', 'Open Christmas scenes', 'Abrir escenas navideñas', 'Weihnachtsbilder öffnen', 'Открыть картины'],
    santa: ['Abrir Onde está o Papai Noel', 'Open Santa watch', 'Abrir Dónde está Papá Noel', 'Wo ist der Weihnachtsmann öffnen', 'Открыть «Где Дед Мороз»'],
    karaoke: ['Abrir o karaokê', 'Open Karaoke', 'Abrir el karaoke', 'Karaoke öffnen', 'Открыть караоке']
  };

  // The order the doors sit in on the screen, mixed up like a real calendar.
  var ORDER = [7, 15, 1, 20, 11, 4, 23, 9, 18, 2, 13, 24, 6, 16, 10, 21, 3, 12, 19, 8, 14, 5, 22, 17];

  // One surprise a day: kind, picture, text (and the answer for riddles, the button for some). {m} is Mum's name.
  var DAYS = [
    {k: 'fact', e: '🌳', t: ['O pōhutukawa é a árvore de Natal da Nova Zelândia: ele floresce em vermelho vivo em dezembro.',
      'The pōhutukawa is New Zealand\'s Christmas tree: it flowers bright red in December.', 'El pōhutukawa es el árbol de Navidad de Nueva Zelanda: florece rojo intenso en diciembre.',
      'Der Pōhutukawa ist Neuseelands Weihnachtsbaum: Er blüht im Dezember leuchtend rot.', 'Похутукава считается рождественским деревом Новой Зеландии: в декабре она цветёт ярко-красным.']},
    {k: 'riddle', e: '☂️', t: ['O que sobe pela chaminé fechado, mas não desce pela chaminé aberto?', 'What goes up the chimney down, but can\'t come down the chimney up?',
      '¿Qué sube por la chimenea cerrado, pero no baja por la chimenea abierto?', 'Was geht zu den Kamin hinauf, aber nicht offen den Kamin hinunter?',
      'Что поднимается по трубе сложенным, но не спустится по ней раскрытым?'],
      a: ['Um guarda-chuva!', 'An umbrella!', '¡Un paraguas!', 'Ein Regenschirm!', 'Зонтик!']},
    {k: 'together', e: '🎶', t: ['Cantem uma música de Natal todos juntos, o mais alto que puderem.', 'Sing one Christmas song all together, as loud as you can.',
      'Cantad una canción de Navidad todos juntos, lo más fuerte que podáis.', 'Singt alle zusammen ein Weihnachtslied, so laut ihr könnt.', 'Спойте все вместе рождественскую песню, как можно громче.'], go: 'karaoke'},
    {k: 'kind', e: '👑', t: ['Dê o maior abraço em {m} e diga que ela é a rainha da casa.', 'Give {m} the biggest hug and tell her she\'s the queen of the house.',
      'Dale a {m} el abrazo más grande y dile que es la reina de la casa.', 'Gib {m} die größte Umarmung und sag ihr, dass sie die Königin des Hauses ist.',
      'Крепко обнимите {m} и скажите, что она королева дома.']},
    {k: 'fact', e: '🏖️', t: ['Em Aotearoa o Natal é no verão, então muitas famílias almoçam na praia ou fazem churrasco.',
      'In Aotearoa, Christmas is in summer, so lots of families have Christmas lunch at the beach or a barbecue.',
      'En Aotearoa la Navidad es en verano, así que muchas familias comen en la playa o hacen barbacoa.',
      'In Aotearoa ist Weihnachten im Sommer, darum essen viele Familien am Strand oder grillen.',
      'В Аотеароа Рождество летом, поэтому многие семьи обедают на пляже или жарят барбекю.']},
    {k: 'riddle', e: '🦌', t: ['O que as renas têm que nenhum outro animal tem?', 'What do reindeer have that no other animal has?', '¿Qué tienen los renos que ningún otro animal tiene?',
      'Was haben Rentiere, das kein anderes Tier hat?', 'Что есть у оленей, чего нет ни у одного другого животного?'],
      a: ['Filhotes de rena!', 'Baby reindeer!', '¡Crías de reno!', 'Rentierbabys!', 'Оленята!']},
    {k: 'together', e: '⭐', t: ['Façam uma estrela de papel para a árvore e escrevam um desejo atrás.', 'Make a paper star for the tree, and write a wish on the back.',
      'Haced una estrella de papel para el árbol y escribid un deseo detrás.', 'Bastelt einen Papierstern für den Baum und schreibt einen Wunsch auf die Rückseite.',
      'Сделайте бумажную звезду на ёлку и напишите на обороте желание.']},
    {k: 'fact', e: '🥚', t: ['O ovo do kiwi é enorme: cerca de um quinto do peso da mãe.', 'A kiwi\'s egg is huge: about a fifth of the mum\'s weight.',
      'El huevo del kiwi es enorme: alrededor de una quinta parte del peso de la madre.', 'Das Ei eines Kiwis ist riesig: etwa ein Fünftel vom Gewicht der Mutter.',
      'Яйцо киви огромное: около пятой части веса мамы.']},
    {k: 'kind', e: '💌', t: ['Escreva um cartão de agradecimento para alguém que ajuda você, como um professor ou um vizinho.',
      'Write a thank you card for someone who helps you, like your teacher, your bus driver or a neighbour.',
      'Escribe una tarjeta de agradecimiento a alguien que te ayuda, como tu profe o un vecino.',
      'Schreib eine Dankeskarte für jemanden, der dir hilft, zum Beispiel deine Lehrerin oder einen Nachbarn.',
      'Напишите открытку с благодарностью тому, кто вам помогает: учителю, водителю автобуса или соседу.']},
    {k: 'riddle', e: '🎄', t: ['Qual lado da árvore de Natal tem mais agulhas?', 'Which side of a Christmas tree has the most needles?', '¿Qué lado del árbol de Navidad tiene más agujas?',
      'Welche Seite eines Weihnachtsbaums hat die meisten Nadeln?', 'С какой стороны у ёлки больше всего иголок?'],
      a: ['O lado de fora!', 'The outside!', '¡El de fuera!', 'Die Außenseite!', 'Снаружи!']},
    {k: 'fact', e: '🍓', t: ['Pavlova, morangos e batatinhas com hortelã são favoritos do Natal kiwi.', 'Pavlova, strawberries and new potatoes with mint are Kiwi Christmas favourites.',
      'Pavlova, fresas y patatas nuevas con menta son favoritos de la Navidad kiwi.', 'Pavlova, Erdbeeren und junge Kartoffeln mit Minze sind Kiwi-Weihnachtslieblinge.',
      'Павлова, клубника и молодой картофель с мятой: любимые блюда новозеландского Рождества.']},
    {k: 'together', e: '🌲', t: ['Hora do show de luzes: escolham a árvore de Natal e dancem.', 'Light show time: pick the Christmas tree look and have a dance.',
      'Hora del espectáculo de luces: elegid el árbol de Navidad y a bailar.', 'Lichtshow-Zeit: Wählt den Weihnachtsbaum und tanzt.', 'Время светового шоу: выберите ёлку и потанцуйте.'], go: 'lights'},
    {k: 'fact', e: '🎅', t: ['Meri Kirihimete quer dizer Feliz Natal em te reo Māori.', 'Meri Kirihimete means Merry Christmas in te reo Māori.',
      'Meri Kirihimete significa Feliz Navidad en te reo maorí.', 'Meri Kirihimete heißt Frohe Weihnachten auf te reo Māori.', 'Meri Kirihimete значит «С Рождеством» на языке маори.']},
    {k: 'riddle', e: '❄️', t: ['O que cai no Natal, mas nunca se machuca?', 'What falls at Christmas but never gets hurt?', '¿Qué cae en Navidad pero nunca se hace daño?',
      'Was fällt an Weihnachten, tut sich aber nie weh?', 'Что падает на Рождество, но никогда не ушибается?'],
      a: ['A neve!', 'Snow!', '¡La nieve!', 'Schnee!', 'Снег!']},
    {k: 'kind', e: '🧸', t: ['Escolha um brinquedo ou livro que você já não usa para dar a uma família que precise.', 'Pick a toy or book you\'ve grown out of to give to a family who needs one.',
      'Elige un juguete o libro que ya no uses para dárselo a una familia que lo necesite.', 'Such ein Spielzeug oder Buch aus, das du nicht mehr brauchst, für eine Familie, die es braucht.',
      'Выберите игрушку или книгу, из которой вы выросли, для семьи, которой она нужна.']},
    {k: 'fact', e: '⛪', t: ['O primeiro Natal cristão na Nova Zelândia foi celebrado na baía de Oihi, na Bay of Islands, em 25 de dezembro de 1814.',
      'The first Christmas service in New Zealand was held at Oihi Bay in the Bay of Islands on 25 December 1814.',
      'La primera misa de Navidad en Nueva Zelanda fue en la bahía de Oihi, en Bay of Islands, el 25 de diciembre de 1814.',
      'Der erste Weihnachtsgottesdienst in Neuseeland fand am 25. Dezember 1814 in der Oihi Bay in der Bay of Islands statt.',
      'Первая рождественская служба в Новой Зеландии прошла в бухте Оихи, в заливе Бей-оф-Айлендс, 25 декабря 1814 года.']},
    {k: 'together', e: '🍪', t: ['Façam algo gostoso juntos e deixem um pedaço para o Papai Noel, com uma cenoura para as renas.',
      'Bake something together and leave one out for Santa, with a carrot for the reindeer.', 'Hornead algo juntos y dejad uno para Papá Noel, con una zanahoria para los renos.',
      'Backt zusammen etwas und legt eins für den Weihnachtsmann hin, mit einer Karotte für die Rentiere.', 'Испеките что-нибудь вместе и оставьте угощение Деду Морозу, а оленям морковку.']},
    {k: 'riddle', e: '🧵', t: ['O que tem muitas agulhas, mas nunca costura?', 'What has lots of needles but never sews?', '¿Qué tiene muchas agujas pero nunca cose?',
      'Was hat viele Nadeln, näht aber nie?', 'У кого много иголок, но он никогда не шьёт?'],
      a: ['A árvore de Natal!', 'A Christmas tree!', '¡El árbol de Navidad!', 'Ein Weihnachtsbaum!', 'У ёлки!']},
    {k: 'fact', e: '☀️', t: ['Dezembro tem os dias mais longos do ano na Nova Zelândia: o solstício de verão é em 21 ou 22 de dezembro.',
      'December has the longest days of the year in New Zealand: the summer solstice is on 21 or 22 December.',
      'Diciembre tiene los días más largos del año en Nueva Zelanda: el solsticio de verano es el 21 o 22 de diciembre.',
      'Im Dezember sind in Neuseeland die längsten Tage des Jahres: Die Sommersonnenwende ist am 21. oder 22. Dezember.',
      'В декабре в Новой Зеландии самые длинные дни: летнее солнцестояние 21 или 22 декабря.']},
    {k: 'kind', e: '🧹', t: ['Surpresa para {m}: arrumem a sala antes que ela peça. Rainhas merecem descanso.', 'Surprise {m}: tidy the lounge before she asks. Queens deserve a day off.',
      'Sorpresa para {m}: ordenad el salón antes de que lo pida. Las reinas merecen descansar.', 'Überrascht {m}: Räumt das Wohnzimmer auf, bevor sie fragt. Königinnen verdienen frei.',
      'Сюрприз для {m}: уберите в гостиной, пока она не попросила. Королевы заслуживают отдыха.']},
    {k: 'together', e: '📺', t: ['Escolham uma cena de Natal na TV, apaguem as luzes e contem a melhor história de Natal que souberem.',
      'Pick a Christmas scene on the TV, turn the lights down and tell the best Christmas story you know.',
      'Elegid una escena navideña en la tele, bajad las luces y contad la mejor historia de Navidad que sepáis.',
      'Wählt ein Weihnachtsbild auf dem Fernseher, macht das Licht aus und erzählt die schönste Weihnachtsgeschichte.',
      'Выберите рождественскую картину на телевизоре, приглушите свет и расскажите лучшую рождественскую историю.'], go: 'scenes'},
    {k: 'riddle', e: '🤧', t: ['O que você pega no Natal, mas nunca consegue jogar?', 'What can you catch at Christmas but never throw?', '¿Qué puedes pillar en Navidad pero nunca lanzar?',
      'Was kann man an Weihnachten fangen, aber nie werfen?', 'Что можно подхватить на Рождество, но нельзя бросить?'],
      a: ['Um resfriado!', 'A cold!', '¡Un resfriado!', 'Eine Erkältung!', 'Простуду!']},
    {k: 'together', e: '🛷', t: ['Vejam onde o Papai Noel está amanhã à noite. Lembrem: ele só vem quando todos estão dormindo.',
      'Check where Santa is tomorrow night. Remember, he only comes when everyone\'s asleep.', 'Mirad dónde está Papá Noel mañana por la noche. Recordad: solo viene cuando todos duermen.',
      'Schaut morgen Abend, wo der Weihnachtsmann ist. Denkt dran: Er kommt nur, wenn alle schlafen.', 'Посмотрите завтра вечером, где Дед Мороз. Помните: он приходит, только когда все спят.'], go: 'santa'},
    {k: 'kind', e: '❤️', t: ['Hoje é a noite. Digam uma coisa que amam em cada pessoa da família, e guardem uma especial para {m}.',
      'Tonight\'s the night. Say one thing you love about each person in your family, and save a big one for {m}.',
      'Esta es la noche. Decid algo que queréis de cada persona de la familia, y guardad uno grande para {m}.',
      'Heute ist die Nacht. Sagt jedem in der Familie etwas, das ihr an ihm liebt, und hebt ein großes für {m} auf.',
      'Сегодня та самая ночь. Скажите каждому в семье, что вы в нём любите, а самое большое оставьте для {m}.']}
  ];

  /** Can door n (1 to 24) open at ms? From its own day in December (catching up is fine), and on until the season ends. */
  function canOpen(n, ms) {
    var d = new Date(ms);
    return d.getMonth() === 11 && d.getDate() >= n;
  }

  function mumOf(people) {
    for (var i = 0; i < (people || []).length; i++) if (people[i] && people[i].parent === 'mum' && people[i].name) return people[i].name;
    return '';
  }

  /** A surprise's words, with Mum's name in (or the grown-ups when there's no Mum set up). */
  function words(n, people) {
    var s = DAYS[n - 1], who = mumOf(people) || L(GROWN_UPS);
    return {kind: L(KINDS[s.k]), emoji: s.e, text: L(s.t).split('{m}').join(who), answer: s.a ? L(s.a) : '', go: s.go || ''};
  }

  // MARK: - What's kept: the scene picked and the doors opened, on this TV only.

  function load() {
    var s = null;
    try { s = JSON.parse(window.localStorage.getItem(KEY)); } catch (e) {}
    s = s || {};
    if (typeof s.scene !== 'number') s.scene = 0;
    if (!s.opened || typeof s.opened !== 'object') s.opened = {};
    return s;
  }
  function store(s) { try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function yearOf(ms) { return String(new Date(ms).getFullYear()); }
  function opened(s, ms) { return s.opened[yearOf(ms)] || []; }

  /** The first door that can open now but hasn't, or 0. */
  function nextDoor(s, ms) {
    var o = opened(s, ms);
    for (var n = 1; n <= 24; n++) if (canOpen(n, ms) && o.indexOf(n) < 0) return n;
    return 0;
  }

  function el(tag, cls, parent, text) { return UI.el(tag, cls, parent, text); }
  function people() { return window.Profiles && Profiles.list ? Profiles.list() : []; }
  function sleepsWord(n) { var w = SLEEPS[lang()]; return n === 1 ? w[0] : w[1].split('{a}').join(n); }
  function now() { return Date.now(); }

  // MARK: - The Christmas screen

  var hub = null;

  function open() {
    var s = load();
    hub = UI.open({
      cls: 'bt-xmas',
      hub: true,
      build: function (layer, api) {
        var bg = el('div', 'xm-bg', layer);
        bg.style.backgroundColor = SCENES[s.scene % SCENES.length].sky;
        bg.style.backgroundImage = 'url(' + ART + SCENES[s.scene % SCENES.length].id + '.jpg)';
        el('div', 'xm-shade', layer);
        var head = el('div', 'xm-head', layer);
        el('div', 'xm-title', head, L(TITLE));
        var line = window.Festive ? Festive.line(new Date(), typeof I18N !== 'undefined' ? I18N.lang : 'en', window.Prefs && Prefs.kupu && Prefs.kupu()) : '';
        if (line) el('div', 'xm-sub', head, line);
        var row = el('div', 'xm-cards', layer);
        var t = now(), sw = santa(t), door = nextDoor(s, t);
        var cards = [
          {e: '🌳', title: L(SCENES_T), sub: L(SCENES_S), run: function () { scenes(); }, pic: ART + SCENES[s.scene % SCENES.length].id + '.jpg'},
          {e: '🎅', title: L(SANTA_T), sub: santaLine(sw, t), run: function () { watch(); }},
          {e: '🎁', title: L(ADVENT_T), sub: door ? fill(ADVENT_TODAY, door) : new Date(t).getMonth() === 11 ? L(ADVENT_DONE) : L(ADVENT_SOON),
            run: function () { advent(); }, glow: !!door}
        ];
        if (window.Lights && Lights.open) cards.splice(1, 0, {e: '🎶', title: L(DANCE_T), sub: L(DANCE_S), run: function () { dance(SCENES[load().scene % SCENES.length].id); }});
        // Christmas crackers (cracker.js, ADR 0120)
        if (window.Cracker) cards.push({e: '🎉', title: L(Cracker.words.title), sub: L(Cracker.words.sub), run: function () { Cracker.open(); }});
        if (cards.length > 4) row.className += ' xm-many';
        for (var i = 0; i < cards.length; i++) {
          var c = cards[i], card = el('div', 'xm-card' + (c.glow ? ' xm-glow' : ''), row);
          var art = el('div', 'xm-art', card);
          if (c.pic) art.style.backgroundImage = 'url(' + c.pic + ')';
          el('span', 'xm-emoji', art, c.e);
          el('div', 'xm-ctitle', card, c.title);
          el('div', 'xm-csub', card, c.sub);
          api.add(card, c.run, {first: i === 0});
        }
        var mum = mumOf(people());
        if (mum) el('div', 'xm-mum', layer, fill(MUM_LINES[new Date(t).getDate() % MUM_LINES.length], mum));
      },
      closed: function () { hub = null; }
    });
  }

  function santaLine(sw, t) {
    if (sw.phase === 'ready') return fill(S_TAKEOFF, until(sw.leave, t));
    if (sw.phase === 'home') return L(S_HOME);
    return sw.stop ? fill(S_AT, sw.stop.name) : fill(S_FLYING, sw.next ? sw.next.name : L(S_POLE));
  }

  // MARK: - Christmas scenes, alive

  var anim = null;   // the running scene or Santa watch: {stop()}

  function stopAnim() { if (anim) { anim.stop(); anim = null; } }

  /** Glow sprites, made once per colour: drawing a small picture is far cheaper than a gradient each frame. */
  var sprites = {};
  function sprite(c) {
    if (sprites[c]) return sprites[c];
    var cv = document.createElement('canvas'), n = 64;
    cv.width = cv.height = n;
    var g = cv.getContext('2d'), grd = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    grd.addColorStop(0, '#FFFFFF');
    grd.addColorStop(0.18, c);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, n, n);
    return (sprites[c] = cv);
  }

  /** ADR 0121: this scene in the Light show, dancing to the room or to Christmas carols on the piano. */
  function dance(id) { Lights.open({look: 'x' + id}); }

  function sceneMeta(id) {
    var all = window.XmasScenes || [];
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return {lights: [], fx: {}};
  }

  /** How bright light i is at time t (seconds): a slow twinkle each on its own beat, never a flash. Same as Festive's. */
  function twinkle(i, t, kind) {
    if (kind === 2) return 0.75 + 0.1 * Math.sin(t * 0.7 + i);
    if (kind === 3) return 0.35 + 0.65 * Math.max(0, Math.sin(t * (0.35 + (i % 7) * 0.05) + i * 2.1));
    return 0.55 + 0.45 * Math.sin(t * (0.9 + (i % 5) * 0.23) + i * 1.7);
  }

  function scenes() {
    var s = load(), at = s.scene % SCENES.length, label = null, hint = null, img = null, off = null, hideAt = 0;
    UI.open({
      cls: 'bt-xmas-scene',
      build: function (layer, api) {
        img = el('div', 'xm-scene', layer);
        var cv = el('canvas', 'xm-fx', layer);
        cv.width = 1920; cv.height = 1080;
        label = el('div', 'xm-label', layer);
        hint = el('div', 'xm-hint', layer, L(BACK_HINT));
        off = el('div', 'xm-off', layer, L(OFFLINE));
        // OK: this scene dances in the Light show (ADR 0121). The still scene closes first, so only one draws.
        api.add(img, function () { if (window.Lights && Lights.open) { api.close(); dance(SCENES[at].id); } else show(); }, {first: true,
          left: function () { go(-1); }, right: function () { go(1); }});
        put();
        run(cv);
      },
      closed: function () { stopAnim(); if (hub) hub.rebuild(); }
    });

    function show() { label.style.opacity = 1; hint.style.opacity = 1; hideAt = now() + 4000; }
    function go(d) {
      at = (at + d + SCENES.length) % SCENES.length;
      s.scene = at;
      store(s);
      put();
    }
    function put() {
      var sc = SCENES[at];
      img.style.backgroundColor = sc.sky;
      off.style.display = 'none';
      var probe = new Image();
      probe.onload = function () { img.style.backgroundImage = 'url(' + probe.src + ')'; };
      probe.onerror = function () { img.style.backgroundImage = 'none'; off.style.display = 'block'; };
      probe.src = ART + sc.id + '.jpg';
      label.textContent = L(sc.name);
      show();
    }
    function run(cv) {
      stopAnim();
      var g = cv.getContext('2d'), live = true, last = 0, flakes = [], embers = [], k;
      for (k = 0; k < 140; k++) flakes.push({x: Math.random() * 1920, y: Math.random() * 1080, r: 1.5 + Math.random() * 3.5, v: 30 + Math.random() * 60, w: Math.random() * 6});
      for (k = 0; k < 24; k++) embers.push({x: 0, y: 2000, v: 0, life: 0});
      function frame(ts) {
        if (!live) return;
        window.requestAnimationFrame(frame);
        if (ts - last < 33) return;   // about 30 frames a second is plenty, and kind to older TVs
        var dt = last ? Math.min(0.1, (ts - last) / 1000) : 0.033, t = ts / 1000;
        last = ts;
        if (hideAt && now() > hideAt) { label.style.opacity = 0; hint.style.opacity = 0; hideAt = 0; }
        var meta = sceneMeta(SCENES[at].id), fx = meta.fx || {}, i, L1 = meta.lights;
        g.clearRect(0, 0, 1920, 1080);
        g.globalCompositeOperation = 'lighter';
        if (fx.fire) {
          var f = fx.fire, flick = 0.55 + 0.25 * Math.sin(t * 7.3) + 0.15 * Math.sin(t * 13.1 + 1) + 0.05 * Math.random();
          g.globalAlpha = Math.max(0, Math.min(1, flick)) * 0.55;
          g.drawImage(sprite('#FF8A2E'), f[0] - f[2], f[1] - f[3] * 1.4, f[2] * 2, f[3] * 2);
          for (i = 0; i < embers.length; i++) {
            var em = embers[i];
            if (em.life <= 0) { em.x = f[0] + (Math.random() - 0.5) * f[2] * 0.5; em.y = f[1] - 120 - Math.random() * 60; em.v = 40 + Math.random() * 60; em.life = 1 + Math.random() * 1.5; }
            em.life -= dt; em.y -= em.v * dt; em.x += Math.sin(t * 3 + i) * 0.6;
            g.globalAlpha = Math.max(0, Math.min(1, em.life)) * 0.9;
            g.drawImage(sprite('#FFB347'), em.x - 4, em.y - 4, 8, 8);
          }
        }
        for (i = 0; i < L1.length; i++) {
          var p = L1[i], kind = p[3] || 0, size = kind === 1 ? 120 : kind === 2 ? 170 : kind === 3 ? 18 : 44;
          g.globalAlpha = twinkle(i, t, kind) * (kind === 2 ? 0.5 : 0.85);
          g.drawImage(sprite(p[2]), p[0] - size / 2, p[1] - size / 2, size, size);
        }
        if (fx.glitter) {
          var gl = fx.glitter;
          for (i = 0; i < 26; i++) {
            var gy = gl[1] + 8 + ((i * 37) % 150) * ((i * 37) % 150) / 150, gx = gl[0] + Math.sin(i * 12.9898) * (40 + (gy - gl[1]) * 2.2);
            g.globalAlpha = Math.max(0, Math.sin(t * 2.2 + i * 1.3)) * 0.8;
            g.drawImage(sprite('#FFF8DC'), gx - 9, gy - 9, 18, 18);
          }
        }
        g.globalCompositeOperation = 'source-over';
        if (fx.snow) {
          g.fillStyle = '#FFFFFF';
          for (i = 0; i < flakes.length; i++) {
            var fl = flakes[i];
            fl.y += fl.v * dt; fl.x += Math.sin(t * 0.8 + fl.w) * 0.5;
            if (fl.y > 1090) { fl.y = -10; fl.x = Math.random() * 1920; }
            g.globalAlpha = 0.55 + fl.r / 10;
            g.beginPath(); g.arc(fl.x, fl.y, fl.r, 0, 6.2832); g.fill();
          }
        }
        g.globalAlpha = 1;
      }
      window.requestAnimationFrame(frame);
      anim = {stop: function () { live = false; }};
    }
  }

  // MARK: - Santa watch

  function watch() {
    var box = {};
    UI.open({
      cls: 'bt-xmas-santa',
      build: function (layer, api) {
        var head = el('div', 'xm-head', layer);
        el('div', 'xm-title', head, '🎅 ' + L(SANTA_T));
        box.sub = el('div', 'xm-sub', head, '');
        var cv = el('canvas', 'xm-map', layer);
        cv.width = 1560; cv.height = 728;
        var panel = el('div', 'xm-panel', layer);
        function stat(title) { var b = el('div', 'xm-stat', panel); el('div', 'xm-stitle', b, title); return el('div', 'xm-sval', b, ''); }
        box.now = stat(L(S_NOW));
        box.presents = stat(L(S_PRESENTS));
        box.house = stat(L(S_HOUSE));
        box.tip = el('div', 'xm-tip', layer, '');
        var close = UI.button(layer, L(CLOSE), null, 'primary');
        close.className += ' xm-close';
        api.add(close, function () { api.close(); }, {first: true});
        run(cv);
      },
      closed: function () { stopAnim(); if (hub) hub.rebuild(); }
    });

    function run(cv) {
      stopAnim();
      var g = cv.getContext('2d'), live = true, base = document.createElement('canvas'), baseAt = 0, lastText = 0;
      base.width = cv.width; base.height = cv.height;
      var M = window.SantaMap, cw = cv.width / M.cols, ch = cv.height / M.rows;
      function xy(lat, lon) {
        return [(lon + 180) / 360 * cv.width, (M.north - Math.max(M.south, Math.min(M.north, lat))) / (M.north - M.south) * cv.height];
      }
      /** The world's dots with day and night on them, drawn again every few minutes. */
      function paint(ms) {
        var b = base.getContext('2d'), d = new Date(ms);
        var doy = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / DAY;
        var dec = -23.44 * Math.cos(2 * Math.PI * (doy + 10) / 365) * Math.PI / 180;
        var sunLon = -15 * (d.getUTCHours() + d.getUTCMinutes() / 60 - 12);
        b.clearRect(0, 0, base.width, base.height);
        for (var r = 0; r < M.rows; r++) {
          var lat = (M.north - (r + 0.5) * (M.north - M.south) / M.rows) * Math.PI / 180, row = M.land[r];
          for (var c = 0; c < M.cols; c++) {
            var x = (c + 0.5) * cw, y = (r + 0.5) * ch;
            if (row.charAt(c) !== '1') { b.fillStyle = 'rgba(185,160,255,0.10)'; b.fillRect(x - 1, y - 1, 2, 2); continue; }
            var lon = (-180 + (c + 0.5) * 360 / M.cols - sunLon) * Math.PI / 180;
            var sun = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(lon);
            var day = Math.max(0, Math.min(1, (sun + 0.1) / 0.2));
            b.fillStyle = day > 0.5 ? 'rgba(185,160,255,' + (0.55 + 0.35 * day).toFixed(2) + ')' : 'rgba(110,61,219,' + (0.5 + 0.3 * day).toFixed(2) + ')';
            b.beginPath(); b.arc(x, y, cw * 0.36, 0, 6.2832); b.fill();
          }
        }
      }
      var place = window.Place || {}, hLat = parseFloat(place.lat), hLon = parseFloat(place.lon);
      function frame() {
        if (!live) return;
        var t = now(), sw = santa(t);
        if (t - baseAt > 5 * MIN) { paint(t); baseAt = t; }
        g.clearRect(0, 0, cv.width, cv.height);
        g.drawImage(base, 0, 0);
        var r = sw.route, i, p;
        // Where he's been, in gold, and where he's going, faint.
        for (i = 0; i < r.length; i++) {
          p = xy(r[i].lat, r[i].lon);
          g.fillStyle = i < sw.visited ? '#E8A33D' : 'rgba(247,246,242,0.45)';
          g.beginPath(); g.arc(p[0], p[1], i < sw.visited ? 4 : 3, 0, 6.2832); g.fill();
        }
        if (sw.phase === 'flying' && sw.visited > 0) {
          g.strokeStyle = 'rgba(232,163,61,0.7)'; g.lineWidth = 2; g.setLineDash ? g.setLineDash([6, 8]) : 0;
          g.beginPath();
          for (i = 0; i < sw.visited; i++) { p = xy(r[i].lat, r[i].lon); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
          p = xy(sw.lat, sw.lon); g.lineTo(p[0], p[1]); g.stroke();
          if (g.setLineDash) g.setLineDash([]);
        }
        // Home.
        if (!isNaN(hLat) && !isNaN(hLon)) {
          p = xy(hLat, hLon);
          g.fillStyle = '#E8A33D';
          g.beginPath(); g.moveTo(p[0], p[1] - 14); g.lineTo(p[0] + 11, p[1] - 4); g.lineTo(p[0] + 8, p[1] - 4); g.lineTo(p[0] + 8, p[1] + 8);
          g.lineTo(p[0] - 8, p[1] + 8); g.lineTo(p[0] - 8, p[1] - 4); g.lineTo(p[0] - 11, p[1] - 4); g.closePath(); g.fill();
          g.font = '600 22px Inter, Arial, sans-serif'; g.fillStyle = '#F7F6F2';
          var right = p[0] > cv.width - 140;
          g.textAlign = right ? 'right' : 'center';
          g.fillText(L(S_YOU), right ? p[0] - 18 : p[0], right ? p[1] + 6 : p[1] + 34);
        }
        // Santa: a glowing sleigh that breathes.
        var sp = sw.phase === 'flying' ? xy(sw.lat, sw.lon) : [xy(80, 25)[0], 18];
        var pulse = 0.75 + 0.25 * Math.sin(t / 400);
        g.globalAlpha = pulse;
        g.drawImage(sprite('#FF6B5A'), sp[0] - 48, sp[1] - 48, 96, 96);
        g.globalAlpha = 1;
        g.fillStyle = '#D8303A';
        g.beginPath(); g.moveTo(sp[0] - 16, sp[1] - 6); g.lineTo(sp[0] + 12, sp[1] - 6); g.quadraticCurveTo(sp[0] + 18, sp[1] - 6, sp[0] + 16, sp[1] + 4);
        g.lineTo(sp[0] - 12, sp[1] + 4); g.closePath(); g.fill();
        g.strokeStyle = '#F2C35B'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(sp[0] - 18, sp[1] + 9); g.lineTo(sp[0] + 14, sp[1] + 9); g.quadraticCurveTo(sp[0] + 22, sp[1] + 9, sp[0] + 20, sp[1] + 2); g.stroke();
        g.fillStyle = '#FFF8EE'; g.beginPath(); g.arc(sp[0] - 6, sp[1] - 11, 5, 0, 6.2832); g.fill();
        g.font = '700 24px Sora, Inter, Arial, sans-serif'; g.fillStyle = '#FFFFFF'; g.textAlign = 'center';
        var tag = sw.phase === 'flying' ? (sw.stop ? sw.stop.name : sw.next ? fill(S_NEXT, sw.next.name) : L(S_POLE)) : L(S_POLE);
        g.fillText(tag, Math.max(120, Math.min(cv.width - 120, sp[0])), sp[1] + (sw.phase === 'flying' ? -30 : 52));
        if (t - lastText > 900) { lastText = t; words(sw, t); }
      }
      function words(sw, t) {
        var h = home(t);
        var nowText = sw.phase === 'ready' ? L(S_READY) : santaLine(sw, t);
        box.now.textContent = nowText;
        // Long place names ("Delivering presents in Rio de Janeiro") go to two smaller lines rather than being cut.
        box.now.className = 'xm-sval' + (nowText.length > 20 ? ' xm-long' : '');
        box.presents.textContent = sw.delivered.toLocaleString ? sw.delivered.toLocaleString(typeof I18N !== 'undefined' && I18N.locale ? I18N.locale() : undefined) : String(sw.delivered);
        box.house.textContent = t >= h ? L(S_BEEN) : h - t < HOUR ? L(S_NEAR) : fill(S_IN, until(h, t));
        box.sub.textContent = sw.phase === 'ready' ? fill(S_TAKEOFF, until(sw.leave, t)) : sw.phase === 'home' ? L(S_HOME) : L(S_LIVE);
        box.tip.textContent = sw.phase === 'ready' ? '🧝 ' + L(ELVES[new Date(t).getDate() % ELVES.length]) + '   ·   ' + L(S_FIRST) : '🌙 ' + L(S_ASLEEP);
      }
      var timer = setInterval(frame, 100);
      frame();
      anim = {stop: function () { live = false; clearInterval(timer); }};
    }
  }

  // MARK: - The advent calendar

  var doors = null;   // the advent calendar while it's open, to show a door just opened

  function advent() {
    var s = load();
    doors = UI.open({
      cls: 'bt-xmas-advent',
      build: function (layer, api) {
        var head = el('div', 'xm-head', layer);
        el('div', 'xm-title', head, '🎁 ' + L(ADVENT_T));
        var t = now(), o = opened(s, t), next = nextDoor(s, t), first = null;
        el('div', 'xm-sub', head, next ? fill(ADVENT_TODAY, next) : new Date(t).getMonth() === 11 ? L(ADVENT_DONE) : L(ADVENT_SOON));
        var grid = el('div', 'xm-doors', layer);
        for (var i = 0; i < ORDER.length; i++) {
          (function (n, i) {
            var isOpen = o.indexOf(n) >= 0, ready = canOpen(n, t);
            var d = el('div', 'xm-door xm-c' + (i % 5) + (isOpen ? ' xm-open' : '') + (!isOpen && ready ? ' xm-ready' : '') + (!ready ? ' xm-locked' : ''), grid);
            d.style.left = (i % 8) * 210 + 'px';
            d.style.top = Math.floor(i / 8) * 250 + 'px';
            el('div', 'xm-num', d, String(n));
            if (isOpen) el('div', 'xm-pic', d, DAYS[n - 1].e);
            api.add(d, function () {
              if (!canOpen(n, now())) {
                var left = Math.ceil((new Date(new Date(t).getFullYear(), 11, n).getTime() - now()) / DAY);
                UI.toast(fill(LOCKED, n, sleepsWord(Math.max(1, left))));
                return;
              }
              var list = opened(s, now());
              if (list.indexOf(n) < 0) { list.push(n); s.opened[yearOf(now())] = list; store(s); }
              gift(n);
            }, {first: n === next || (!next && first === null && i === 0)});
            if (n === next) first = d;
          })(ORDER[i], i);
        }
      },
      closed: function () { doors = null; if (hub) hub.rebuild(); }
    });
  }

  function gift(n) {
    var w = words(n, people());
    UI.open({
      cls: 'bt-xmas-gift',
      build: function (layer, api) {
        var card = el('div', 'xm-gift', layer);
        el('div', 'xm-burst', card);
        el('div', 'xm-gemoji', card, w.emoji);
        el('div', 'xm-gkind', card, fill(DOOR, n) + '   ·   ' + w.kind);
        el('div', 'xm-gtext', card, w.text);
        var ans = null;
        if (w.answer) ans = el('div', 'xm-gans', card, w.answer);
        var foot = el('div', 'xm-gfoot', card);
        if (ans) {
          api.add(UI.button(foot, L(ANSWER), null, 'primary'), function () { ans.className += ' xm-shown'; api.focusNode(closeBtn); }, {first: true});
        }
        var closeBtn = UI.button(foot, L(CLOSE), null, ans ? '' : 'primary');
        api.add(closeBtn, function () { api.close(); }, {first: !ans});
        if (w.go && reachable(w.go)) {
          api.add(UI.button(foot, L(GO[w.go])), function () { api.close(); launch(w.go); });
        }
      },
      closed: function () { if (doors) doors.rebuild(); }
    });
  }

  function reachable(what) {
    if (what === 'scenes' || what === 'santa') return true;
    if (what === 'lights') return !!(window.Lights && Lights.open);
    if (what === 'karaoke') return !!(window.Karaoke && Karaoke.open);
    return false;
  }
  function launch(what) {
    if (what === 'scenes') scenes();
    else if (what === 'santa') watch();
    else if (what === 'lights') Lights.open();
    else if (what === 'karaoke') Karaoke.open();
  }

  /** The page is going away (Google TV paused the screen, or the tab was hidden): stop drawing. */
  function away() { stopAnim(); if (window.Cracker) Cracker.quiet(); }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', function () { if (document.hidden) away(); });

  return {open: open, scenes: scenes, watch: watch, advent: advent, away: away,
    rules: {route: route, santa: santa, home: home, until: until, canOpen: canOpen, words: words, nextDoor: nextDoor, mumOf: mumOf,
      stops: STOPS, days: DAYS, order: ORDER, scenes: SCENES,
      all: function () {
        var out = [TITLE, SCENES_T, SCENES_S, SANTA_T, ADVENT_T, ADVENT_TODAY, ADVENT_DONE, ADVENT_SOON, CLOSE, BACK_HINT, OFFLINE, GROWN_UPS,
          S_READY, S_LIVE, S_TAKEOFF, S_FLYING, S_AT, S_HOME, S_NOW, S_PRESENTS, S_HOUSE, S_IN, S_NEAR, S_BEEN, S_ASLEEP, S_NEXT, S_POLE, S_YOU, S_FIRST,
          DOOR, ANSWER, LOCKED, SLEEPS, DANCE_T, DANCE_S];
        var k;
        for (k in KINDS) out.push(KINDS[k]);
        for (k in GO) out.push(GO[k]);
        out = out.concat(MUM_LINES, ELVES);
        SCENES.forEach(function (x) { out.push(x.name); });
        DAYS.forEach(function (x) { out.push(x.t); if (x.a) out.push(x.a); });
        return out;
      }}};
})();
