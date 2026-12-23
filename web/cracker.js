/*
 * Christmas crackers (ADR 0120), the fourth card on the Beyond™ Christmas screen (web/xmas.js). Give the cracker three
 * good tugs with OK, it goes bang in a shower of confetti, and out fall a paper crown, a little toy and a terrible
 * Christmas joke. The punchline waits a moment (time to groan in advance), then the TV says it out loud where it can.
 * Pull another and the next joke is a new one, until the whole box has been pulled.
 *
 * Our own jokes, written for Beyond™ TV, kind to kids and a bit Kiwi. Nothing is sent anywhere: the jokes already
 * pulled are kept on this TV so they don't come round again too soon. Same file on Google TV (TableActivity, start
 * "xmas"), LG and Samsung. Words in all five languages. Plain ES5.
 */
var Cracker = (function () {
  'use strict';

  var KEY = 'btv.cracker', TUGS = 3, PUNCH_AFTER = 3500;
  var LANG = {pt: 0, en: 1, es: 2, de: 3, ru: 4};
  function lang() { var l = LANG[typeof I18N !== 'undefined' ? I18N.lang : 'en']; return l === undefined ? 1 : l; }
  function L(t) { return t[lang()] || t[1]; }
  function fill(t, a, b) { return L(t).split('{a}').join(a === undefined ? '' : a).split('{b}').join(b === undefined ? '' : b); }

  // MARK: - Words

  var TITLE = ['Crackers de Natal', 'Christmas crackers', 'Petardos de Navidad', 'Knallbonbons', 'Рождественские хлопушки'];
  var CARD_SUB = ['Puxe um: coroa, brinquedo e uma piada terrível', 'Pull one for a crown, a toy and a terrible joke',
    'Tira de uno: corona, juguete y un chiste malísimo', 'Zieh einen: Krone, Spielzeug und ein schlimmer Witz', 'Потяните: корона, игрушка и ужасная шутка'];
  var PULL = ['Aperte OK para puxar', 'Press OK to pull', 'Pulsa OK para tirar', 'Drück OK zum Ziehen', 'Нажмите OK, чтобы потянуть'];
  var PULL_SUB = ['Dê três bons puxões. Chame alguém para segurar a outra ponta!', 'Give it three good tugs. Grab someone to hold the other end!',
    'Dale tres buenos tirones. ¡Que alguien sujete el otro lado!', 'Drei kräftige Züge. Hol jemanden für das andere Ende!',
    'Три хороших рывка. Позовите кого-нибудь держать второй конец!'];
  var TUG_LINES = [
    ['Puxa!', 'Tug!', '¡Tira!', 'Zieh!', 'Тяни!'],
    ['Mais forte!', 'Harder!', '¡Más fuerte!', 'Fester!', 'Сильнее!'],
    ['Quase lá...', 'Nearly...', 'Casi...', 'Gleich...', 'Почти...']
  ];
  var BANG = ['BUM!', 'BANG!', '¡PUM!', 'PENG!', 'БАХ!'];
  var CROWN = ['Uma coroa de papel {a}. Coloque!', 'A {a} paper crown. Pop it on!', 'Una corona de papel {a}. ¡Póntela!',
    'Eine {a} Papierkrone. Setz sie auf!', 'Вот {a} бумажная корона. Наденьте!'];
  var TOY = ['O seu brinquedo: {a}', 'Your toy: {a}', 'Tu juguete: {a}', 'Dein Spielzeug: {a}', 'Ваша игрушка: {a}'];
  var TELL = ['Conta!', 'Tell me!', '¡Dímelo!', 'Sag schon!', 'Ну скажи!'];
  var AGAIN = ['Puxar outro', 'Pull another', 'Tirar otro', 'Noch einen ziehen', 'Ещё одну'];
  var CLOSE = ['Fechar', 'Close', 'Cerrar', 'Schließen', 'Закрыть'];
  var GROAN = ['Que terrível 🙈', 'That was terrible 🙈', 'Qué malo 🙈', 'Das war schlimm 🙈', 'Это было ужасно 🙈'];
  var LAST = ['Essa foi a última da caixa. A caixa enche de novo!', 'That\'s the last one in the box. The box fills up again from the start!',
    'Era el último de la caja. ¡La caja vuelve a llenarse!', 'Das war der letzte in der Schachtel. Sie füllt sich wieder von vorn!',
    'Это была последняя в коробке. Коробка снова полна!'];

  var CROWNS = [
    {c: '#D85A30', n: ['vermelha', 'red', 'roja', 'rote', 'красная']},
    {c: '#E8A33D', n: ['dourada', 'gold', 'dorada', 'goldene', 'золотая']},
    {c: '#2F7D6D', n: ['verde', 'green', 'verde', 'grüne', 'зелёная']},
    {c: '#6E3DDB', n: ['roxa', 'purple', 'morada', 'lila', 'фиолетовая']},
    {c: '#378ADD', n: ['azul', 'blue', 'azul', 'blaue', 'синяя']},
    {c: '#E86FA6', n: ['cor-de-rosa', 'pink', 'rosa', 'rosa', 'розовая']}
  ];

  var TOYS = [
    {e: '🐟', n: ['um peixe da sorte que se enrola na mão', 'a fortune fish that curls up in your hand', 'un pez de la suerte que se enrolla en la mano',
      'ein Glücksfisch, der sich in der Hand krümmt', 'рыбка-гадалка, которая сворачивается на ладони']},
    {e: '🎲', n: ['um dado minúsculo', 'a teeny tiny dice', 'un dado diminuto', 'ein winziger Würfel', 'крошечный кубик']},
    {e: '💍', n: ['um anel de plástico muito chique', 'a very fancy plastic ring', 'un anillo de plástico elegantísimo', 'ein sehr schicker Plastikring',
      'очень шикарное пластмассовое кольцо']},
    {e: '🔧', n: ['uma chave inglesa do tamanho de um dedo', 'a spanner the size of your finger', 'una llave inglesa del tamaño de un dedo',
      'ein Schraubenschlüssel so groß wie ein Finger', 'гаечный ключ размером с палец']},
    {e: '📏', n: ['uma fita métrica que mede quase nada', 'a tape measure that measures almost nothing', 'un metro que no mide casi nada',
      'ein Maßband, das fast nichts misst', 'рулетка, которая почти ничего не меряет']},
    {e: '👓', n: ['óculos com bigode', 'glasses with a moustache', 'gafas con bigote', 'eine Brille mit Schnurrbart', 'очки с усами']},
    {e: '🐑', n: ['uma ovelhinha de plástico', 'a tiny plastic sheep', 'una ovejita de plástico', 'ein winziges Plastikschaf', 'крошечная пластмассовая овечка']},
    {e: '🦖', n: ['um dinossauro de bolso', 'a pocket dinosaur', 'un dinosaurio de bolsillo', 'ein Taschendino', 'карманный динозавр']},
    {e: '🎈', n: ['um balão que ninguém consegue encher', 'a balloon nobody can blow up', 'un globo que nadie consigue inflar',
      'ein Luftballon, den keiner aufblasen kann', 'шарик, который никто не может надуть']},
    {e: '🔑', n: ['um chaveiro sem chave', 'a keyring with no key', 'un llavero sin llave', 'ein Schlüsselring ohne Schlüssel', 'брелок без ключа']},
    {e: '🧩', n: ['um quebra-cabeça de quatro peças', 'a four-piece puzzle', 'un puzle de cuatro piezas', 'ein Puzzle mit vier Teilen', 'пазл из четырёх кусочков']},
    {e: '🐚', n: ['uma concha de plástico da praia', 'a plastic shell from the beach', 'una concha de plástico de la playa', 'eine Plastikmuschel vom Strand',
      'пластмассовая ракушка с пляжа']}
  ];

  // Our own groaners: [setup, punchline] in each language. Puns don't always survive the trip; that's half the fun.
  var JOKES = [
    {q: ['O que o Papai Noel calça na praia na Nova Zelândia?', 'What does Santa wear to the beach in Aotearoa?', '¿Qué se pone Papá Noel para ir a la playa en Aotearoa?',
      'Was zieht der Weihnachtsmann in Aotearoa am Strand an?', 'Что надевает Дед Мороз на пляж в Аотеароа?'],
      a: ['Chinelos de sininho!', 'Jingle jandals!', '¡Chanclas cascabel!', 'Klingel-Flipflops!', 'Шлёпанцы с бубенчиками!']},
    {q: ['Por que a pavlova foi ao médico?', 'Why did the pavlova go to the doctor?', '¿Por qué fue la pavlova al médico?',
      'Warum ging die Pavlova zum Arzt?', 'Почему павлова пошла к врачу?'],
      a: ['Estava se sentindo meio murcha.', 'It was feeling a bit flat.', 'Se sentía un poco aplastada.', 'Sie fühlte sich ein bisschen platt.', 'Она чувствовала себя немного плоской.']},
    {q: ['O que as ovelhas penduram na árvore de Natal?', 'What do sheep hang on their Christmas tree?', '¿Qué cuelgan las ovejas en su árbol de Navidad?',
      'Was hängen Schafe an ihren Weihnachtsbaum?', 'Что вешают овцы на ёлку?'],
      a: ['Béé-las bolas!', 'Baa-bles!', '¡Bee-litas!', 'Mäh-Kugeln!', 'Бее-шарики!']},
    {q: ['Como se chama o Papai Noel depois de um mergulho em Piha?', 'What do you call Santa after a swim at Piha?', '¿Cómo se llama Papá Noel después de bañarse en Piha?',
      'Wie nennt man den Weihnachtsmann nach dem Baden in Piha?', 'Как называют Деда Мороза после купания в Пихе?'],
      a: ['Papai Encharcado!', 'Soggy Claus!', '¡Papá Empapado!', 'Weihnachtsnassmann!', 'Дед Мокроз!']},
    {q: ['Qual é o sorvete favorito do Papai Noel?', 'What\'s Santa\'s favourite ice cream?', '¿Cuál es el helado favorito de Papá Noel?',
      'Was ist das Lieblingseis vom Weihnachtsmann?', 'Какое любимое мороженое у Деда Мороза?'],
      a: ['Ho-ho-hokey pokey!', 'Ho-ho-hokey pokey!', '¡Jo-jo-jokey pokey!', 'Ho-ho-Hokey-Pokey!', 'Хо-хо-хоки-поки!']},
    {q: ['Por que o trenó do Papai Noel atrasou na estrada?', 'Why was Santa\'s sleigh late on State Highway 1?', '¿Por qué llegó tarde el trineo de Papá Noel por la carretera?',
      'Warum kam der Schlitten vom Weihnachtsmann auf der Autobahn zu spät?', 'Почему сани Деда Мороза опоздали на трассе?'],
      a: ['Ficou preso atrás dos cones, como todo mundo.', 'It got stuck behind the road cones, like everyone else.', 'Se quedó atascado tras los conos, como todo el mundo.',
        'Er steckte hinter den Pylonen fest, wie alle anderen.', 'Застряли за дорожными конусами, как и все.']},
    {q: ['Como se chama um elfo que canta?', 'What do you call an elf who sings?', '¿Cómo se llama un elfo que canta?',
      'Wie nennt man einen Elf, der singt?', 'Как называют поющего эльфа?'],
      a: ['Um rapper de presentes!', 'A wrapper!', '¡Un rapero de regalos!', 'Ein Geschenk-Rapper!', 'Рэпер-упаковщик!']},
    {q: ['O que a praia disse quando o Papai Noel pousou?', 'What did the beach say when Santa landed?', '¿Qué dijo la playa cuando aterrizó Papá Noel?',
      'Was sagte der Strand, als der Weihnachtsmann landete?', 'Что сказал пляж, когда приземлился Дед Мороз?'],
      a: ['Nada. Só deu uma onda.', 'Nothing. It just waved.', 'Nada. Solo hizo una ola.', 'Nichts. Er hat nur gewellt.', 'Ничего. Просто помахал волной.']},
    {q: ['Como se chama um kiwi com protetores de ouvido?', 'What do you call a kiwi wearing earmuffs?', '¿Cómo se llama un kiwi con orejeras?',
      'Wie nennt man einen Kiwi mit Ohrenschützern?', 'Как называть киви в наушниках?'],
      a: ['Do que quiser. Ele não escuta!', 'Anything you like. It can\'t hear you!', 'Como quieras. ¡No te oye!', 'Wie du willst. Er hört dich nicht!', 'Как угодно. Он вас не слышит!']},
    {q: ['Por que o boneco de neve estava mexendo nas cenouras?', 'Why was the snowman looking through the carrots?', '¿Por qué el muñeco de nieve revolvía las zanahorias?',
      'Warum wühlte der Schneemann in den Karotten?', 'Почему снеговик рылся в морковке?'],
      a: ['Estava escolhendo o nariz.', 'He was picking his nose.', 'Estaba eligiendo su nariz.', 'Er suchte sich eine Nase aus.', 'Выбирал себе нос.']},
    {q: ['O que o selo disse ao cartão de Natal?', 'What did the stamp say to the Christmas card?', '¿Qué le dijo el sello a la tarjeta de Navidad?',
      'Was sagte die Briefmarke zur Weihnachtskarte?', 'Что сказала марка рождественской открытке?'],
      a: ['Fica grudado em mim que a gente vai longe.', 'Stick with me and we\'ll go places.', 'Quédate pegada a mí y llegaremos lejos.',
        'Kleb an mir, dann kommen wir weit.', 'Держись за меня, и мы далеко пойдём.']},
    {q: ['O que faz "oh oh oh"?', 'What goes "oh oh oh"?', '¿Qué hace "oj oj oj"?', 'Was macht "oh oh oh"?', 'Кто говорит «ох ох ох»?'],
      a: ['O Papai Noel andando de costas.', 'Santa walking backwards.', 'Papá Noel andando hacia atrás.', 'Der Weihnachtsmann, rückwärts.', 'Дед Мороз, который пятится назад.']},
    {q: ['Por que o ajudante do Papai Noel andava triste?', 'Why was Santa\'s little helper feeling down?', '¿Por qué estaba triste el ayudante de Papá Noel?',
      'Warum war der kleine Helfer vom Weihnachtsmann traurig?', 'Почему маленький помощник Деда Мороза грустил?'],
      a: ['Estava com a auto-elfima baixa.', 'Low elf-esteem.', 'Tenía la auto-elfima baja.', 'Wenig Selbst-Elf-Bewusstsein.', 'Низкая самоэльфооценка.']},
    {q: ['O que o pōhutukawa disse na manhã de Natal?', 'What did the pōhutukawa say on Christmas morning?', '¿Qué dijo el pōhutukawa la mañana de Navidad?',
      'Was sagte der Pōhutukawa am Weihnachtsmorgen?', 'Что сказало дерево похутукава рождественским утром?'],
      a: ['Estou vermelhinho e prontinho!', 'I\'m red-y!', '¡Estoy rojo y listo!', 'Ich bin rot und bereit!', 'Я покраснело и готово!']},
    {q: ['O que a ovelha cantou para o Papai Noel?', 'What did the sheep sing to Santa?', '¿Qué le cantó la oveja a Papá Noel?',
      'Was sang das Schaf dem Weihnachtsmann vor?', 'Что спела овечка Деду Морозу?'],
      a: ['Béé-liz Natal!', 'Fleece Navidad!', '¡Fe-bee-liz Navidad!', 'Frohe Mäh-nachten!', 'С Рождеством, бее-е!']},
    {q: ['Por que o homem de gengibre foi ao dentista?', 'Why did the gingerbread man go to the dentist?', '¿Por qué fue el hombre de jengibre al dentista?',
      'Warum ging der Lebkuchenmann zum Zahnarzt?', 'Почему пряничный человечек пошёл к зубному?'],
      a: ['Estava com um dente esfarelando.', 'He had a crumby tooth.', 'Tenía un diente hecho migas.', 'Er hatte einen krümeligen Zahn.', 'У него зуб крошился.']},
    {q: ['Por que o presunto de Natal arrumou um emprego?', 'Why did the Christmas ham get a job?', '¿Por qué consiguió trabajo el jamón de Navidad?',
      'Warum hat sich der Weihnachtsschinken einen Job gesucht?', 'Почему рождественская ветчина устроилась на работу?'],
      a: ['Queria trazer o bacon para casa.', 'It wanted to bring home the bacon.', 'Quería traer el beicon a casa.', 'Er wollte den Speck nach Hause bringen.', 'Хотела приносить домой бекон.']},
    {q: ['Como saber que o Papai Noel passou numa casa kiwi?', 'How do you know Santa\'s been to a Kiwi house?', '¿Cómo sabes que Papá Noel ha pasado por una casa kiwi?',
      'Woran merkt man, dass der Weihnachtsmann in einem Kiwi-Haus war?', 'Как понять, что Дед Мороз побывал в новозеландском доме?'],
      a: ['A pavlova sumiu e tem areia na meia.', 'The pavlova\'s gone and there\'s sand in the stocking.', 'La pavlova ha desaparecido y hay arena en el calcetín.',
        'Die Pavlova ist weg und im Strumpf ist Sand.', 'Павлова исчезла, а в носке песок.']},
    {q: ['Por que o pukeko atravessou a estrada na véspera de Natal?', 'Why did the pūkeko cross the road on Christmas Eve?', '¿Por qué cruzó el pūkeko la carretera en Nochebuena?',
      'Warum hat der Pūkeko an Heiligabend die Straße überquert?', 'Зачем пукеко перешёл дорогу в сочельник?'],
      a: ['Para entrar na fila da pavlova.', 'To get to the front of the pavlova queue.', 'Para ponerse el primero en la cola de la pavlova.',
        'Um ganz vorn in der Pavlova-Schlange zu stehen.', 'Чтобы встать первым в очередь за павловой.']},
    {q: ['Por que os kiwis não ajudam o Papai Noel a voar?', 'Why don\'t kiwi help Santa fly the sleigh?', '¿Por qué los kiwis no ayudan a Papá Noel a volar?',
      'Warum helfen Kiwis dem Weihnachtsmann nicht beim Fliegen?', 'Почему киви не помогают Деду Морозу летать?'],
      a: ['Não sabem voar, mas adoram o turno da noite.', 'They can\'t fly, but they love the night shift.', 'No saben volar, pero les encanta el turno de noche.',
        'Sie können nicht fliegen, lieben aber die Nachtschicht.', 'Летать не умеют, зато обожают ночную смену.']},
    {q: ['Por que a rena tirou nota baixa?', 'Why did Rudolph get a bad school report?', '¿Por qué sacó Rodolfo malas notas?',
      'Warum hatte Rudolph ein schlechtes Zeugnis?', 'Почему у Рудольфа плохой табель?'],
      a: ['Ele entrou para a história, mas não estudou.', 'He went down in history.', 'Pasó a la historia, pero no la estudió.', 'Er ging in die Geschichte ein, gelernt hat er sie nicht.',
        'Он вошёл в историю, но так её и не выучил.']},
    {q: ['O que a árvore de Natal disse para a bola?', 'What did the Christmas tree say to the bauble?', '¿Qué le dijo el árbol de Navidad a la bola?',
      'Was sagte der Weihnachtsbaum zur Kugel?', 'Что сказала ёлка шарику?'],
      a: ['Para de ficar pendurada aí!', 'Quit hanging around!', '¡Deja de estar colgada!', 'Hör auf, hier rumzuhängen!', 'Хватит тут висеть!']},
    {q: ['Por que os elfos são bons no críquete do quintal?', 'Why are elves so good at backyard cricket?', '¿Por qué son tan buenos los elfos al críquet del jardín?',
      'Warum sind Elfen so gut im Garten-Cricket?', 'Почему эльфы так хороши в крикете во дворе?'],
      a: ['Jogam muito bem de perto do chão.', 'They\'re brilliant at short leg.', 'Juegan genial cerca del suelo.', 'Sie spielen super nah am Boden.', 'Они отлично играют низом.']},
    {q: ['Como se chama um boneco de neve em Auckland no Natal?', 'What do you call a snowman in Auckland at Christmas?', '¿Cómo se llama un muñeco de nieve en Auckland en Navidad?',
      'Wie nennt man einen Schneemann zu Weihnachten in Auckland?', 'Как называют снеговика в Окленде на Рождество?'],
      a: ['Uma poça.', 'A puddle.', 'Un charco.', 'Eine Pfütze.', 'Лужа.']}
  ];

  // MARK: - Rules, kept apart from the screen so the tests can run them

  function load() {
    var s = null;
    try { s = JSON.parse(window.localStorage.getItem(KEY)); } catch (e) {}
    s = s || {};
    if (!s.seen || !s.seen.length) s.seen = [];
    return s;
  }
  function store(s) { try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  /** The next joke: one not pulled yet (rnd is 0 to 1). When the box is empty it fills again. {joke, seen, last}. */
  function nextJoke(seen, rnd) {
    var left = [], i;
    for (i = 0; i < JOKES.length; i++) if (seen.indexOf(i) < 0) left.push(i);
    var fresh = false;
    if (!left.length) {
      fresh = true;
      for (i = 0; i < JOKES.length; i++) if (i !== seen[seen.length - 1]) left.push(i);
      seen = [];
    }
    var pick = left[Math.min(left.length - 1, Math.floor(rnd * left.length))];
    var out = seen.concat([pick]);
    return {joke: pick, seen: out, last: out.length === JOKES.length, fresh: fresh};
  }

  /** One cracker's insides: a crown, a toy and the next joke. */
  function insides(seen, rnd) {
    var n = nextJoke(seen, rnd());
    return {crown: Math.floor(rnd() * CROWNS.length) % CROWNS.length, toy: Math.floor(rnd() * TOYS.length) % TOYS.length,
      joke: n.joke, seen: n.seen, last: n.last};
  }

  // MARK: - Sound and speech

  function speak(text) {
    try {
      if (window.Prefs && Prefs.sounds && !Prefs.sounds()) return;
      var sp = window.speechSynthesis, U = window.SpeechSynthesisUtterance;
      if (!sp || !U) return;
      sp.cancel();
      var u = new U(text);
      u.lang = ['pt-BR', 'en-NZ', 'es-ES', 'de-DE', 'ru-RU'][lang()];
      u.pitch = 1.1; u.rate = 0.92; u.volume = 0.9;
      sp.speak(u);
    } catch (e) {}
  }
  function hush() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} }
  function sound(k) { if (window.Sfx) Sfx.play(k); }

  // MARK: - Confetti, on one canvas, only while it's falling

  var COLOURS = ['#D85A30', '#E8A33D', '#2F7D6D', '#6E3DDB', '#378ADD', '#F7F6F2', '#F2C35B'];
  function confetti(cv) {
    var g = cv.getContext('2d'), bits = [], i, last = 0, live = true;
    for (i = 0; i < 160; i++) {
      var a = Math.random() * Math.PI * 2, v = 300 + Math.random() * 900;
      bits.push({x: 960, y: 470, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 500, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12,
        w: 10 + Math.random() * 12, h: 6 + Math.random() * 8, c: COLOURS[i % COLOURS.length]});
    }
    function frame(ts) {
      if (!live) return;
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016, alive = 0;
      last = ts;
      g.clearRect(0, 0, 1920, 1080);
      for (var k = 0; k < bits.length; k++) {
        var b = bits[k];
        b.vx *= 0.985; b.vy = b.vy * 0.985 + 900 * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
        if (b.y > 1100) continue;
        alive++;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.r);
        g.fillStyle = b.c;
        g.fillRect(-b.w / 2, -b.h / 2 * Math.abs(Math.cos(b.r * 1.7)), b.w, b.h * Math.abs(Math.cos(b.r * 1.7)) + 1);
        g.restore();
      }
      if (alive) window.requestAnimationFrame(frame);
      else g.clearRect(0, 0, 1920, 1080);
    }
    if (window.requestAnimationFrame) window.requestAnimationFrame(frame);
    return {stop: function () { live = false; g.clearRect(0, 0, 1920, 1080); }};
  }

  // MARK: - The screen

  var timers = [], fx = null;
  function later(f, ms) { timers.push(setTimeout(f, ms)); }
  function quiet() {
    while (timers.length) clearTimeout(timers.pop());
    if (fx) { fx.stop(); fx = null; }
    hush();
  }

  function el(tag, cls, parent, text) { return UI.el(tag, cls, parent, text); }

  function open() {
    var st = {phase: 'ready', tugs: 0, got: null, punch: false}, cv = null, box = load();
    UI.open({
      cls: 'bt-cracker',
      build: function (layer, api) {
        if (!cv) { cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; cv.className = 'ck-fx'; }
        el('div', 'xm-title', el('div', 'xm-head', layer), '🎉 ' + L(TITLE));
        if (st.phase === 'ready' || st.phase === 'bang') {
          var stage = el('div', 'ck-stage', layer);
          var cr = el('div', 'ck-cracker ck-t' + st.tugs, stage);
          var left = el('div', 'ck-half ck-left', cr), right = el('div', 'ck-half ck-right', cr);
          el('div', 'ck-end', left); el('div', 'ck-body', left); el('div', 'ck-band', left);
          el('div', 'ck-body', right); el('div', 'ck-band', right); el('div', 'ck-end', right);
          el('div', 'ck-say', layer, st.tugs ? L(TUG_LINES[Math.min(st.tugs, TUG_LINES.length) - 1]) : L(PULL));
          el('div', 'ck-hint', layer, L(PULL_SUB));
          api.add(cr, function () { tug(api); }, {first: true});
        } else {
          var g = st.got, card = el('div', 'ck-card', layer);
          var top = el('div', 'ck-loot', card);
          var crown = el('div', 'ck-crown', top, '👑');
          crown.style.backgroundColor = CROWNS[g.crown].c;
          el('div', 'ck-lline', top, fill(CROWN, L(CROWNS[g.crown].n)));
          el('div', 'ck-toy', top, TOYS[g.toy].e);
          el('div', 'ck-lline', top, fill(TOY, L(TOYS[g.toy].n)));
          el('div', 'ck-q', card, L(JOKES[g.joke].q));
          var a = el('div', 'ck-a' + (st.punch ? ' ck-shown' : ''), card, L(JOKES[g.joke].a));
          if (st.punch) el('div', 'ck-groan', card, g.last ? L(GROAN) + '   ·   ' + L(LAST) : L(GROAN));
          var foot = el('div', 'ck-foot', card);
          if (!st.punch) {
            api.add(UI.button(foot, L(TELL), null, 'primary'), function () { punch(api); }, {first: true});
          } else {
            api.add(UI.button(foot, L(AGAIN), null, 'primary'), function () { again(api); }, {first: true});
            api.add(UI.button(foot, L(CLOSE)), function () { api.close(); });
          }
          a.setAttribute('aria-hidden', st.punch ? 'false' : 'true');
        }
        layer.appendChild(cv);
      },
      closed: function () { quiet(); }
    });

    function tug(api) {
      if (st.phase !== 'ready') return;
      st.tugs++;
      if (st.tugs < TUGS) { sound('creak'); api.rebuild(); return; }
      st.phase = 'bang';
      var r = insides(box.seen, Math.random);
      box.seen = r.seen; store(box);
      st.got = r;
      sound('bang');
      // The halves fly apart from where they are, so add to the screen rather than build it again.
      var stage = api.root.querySelector('.ck-stage'), say = api.root.querySelector('.ck-say'), hint = api.root.querySelector('.ck-hint');
      if (stage) { stage.className += ' ck-snap'; UI.el('div', 'ck-bang', stage, L(BANG)); }
      if (say) say.style.visibility = 'hidden';
      if (hint) hint.style.visibility = 'hidden';
      if (fx) fx.stop();
      fx = confetti(cv);
      later(function () {
        st.phase = 'joke'; api.rebuild();
        speak(L(JOKES[r.joke].q));
        later(function () { punch(api); }, PUNCH_AFTER);
      }, 900);
    }
    function punch(api) {
      if (st.phase !== 'joke' || st.punch) return;
      while (timers.length) clearTimeout(timers.pop());
      st.punch = true;
      api.rebuild();
      sound('tss');
      later(function () { speak(L(JOKES[st.got.joke].a)); }, 700);
    }
    function again(api) {
      quiet();
      st.phase = 'ready'; st.tugs = 0; st.got = null; st.punch = false;
      api.rebuild();
    }
  }

  return {open: open, quiet: quiet,
    rules: {nextJoke: nextJoke, insides: insides, jokes: JOKES, toys: TOYS, crowns: CROWNS, tugs: TUGS,
      all: function () {
        var out = [TITLE, CARD_SUB, PULL, PULL_SUB, BANG, CROWN, TOY, TELL, AGAIN, CLOSE, GROAN, LAST].concat(TUG_LINES);
        CROWNS.forEach(function (x) { out.push(x.n); });
        TOYS.forEach(function (x) { out.push(x.n); });
        JOKES.forEach(function (x) { out.push(x.q); out.push(x.a); });
        return out;
      }},
    words: {title: TITLE, sub: CARD_SUB}};
})();
