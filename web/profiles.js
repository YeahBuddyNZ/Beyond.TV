/*
 * Who's watching: a profile for each person on this TV, each with their own colour, shelf and picks.
 *  - A kids' profile (★) gets a shelf of kids' apps, only family and animated picks, no inputs or TV settings, and
 *    needs the grown-up PIN to open the settings or to switch to a grown-up's profile.
 *  - Profiles live on the TV (localStorage). Paired with Beyond Family (family.js), they come from the household's
 *    members instead: same names, same colours, kids already marked.
 *  - "Who's watching?" opens when the home screen starts and after a long idle, when there's more than one profile.
 *  - Each Beyond Family person's face, colour, world, loves and shelf are kept with them in Beyond Family: a change
 *    here is sent up (family.js) and comes down on every other TV they're on. Somebody from another home can sign in
 *    here as a visitor (Who's watching › Sign in with Beyond Family) and bring theirs across.
 *  - Family comes first: everyone watching together. Family-friendly picks, its own shelf, and the grown-up
 *    buttons stay (somebody grown up is usually on the couch too), but a kid needs the PIN to switch to it.
 */
var Profiles = (function () {
  'use strict';

  var KEY = 'btv.profiles', WHO = 'btv.who', PIN = 'btv.pin', TOGETHER = 'btv.together', WARM = 'btv.warm';

  /** Beyond's people colours (the same family as Beyond Family's member swatches). */
  var COLOURS = ['#2F7D6D', '#D85A30', '#378ADD', '#E8A33D', '#7A4FD0', '#D6589A', '#2A9DA8', '#55534B'];
  var EMOJI = ['', '🦖', '🦄', '🚀', '🐱', '🐶', '🦊', '🐼', '⚽', '🎨'];

  /** Apps a kids' profile starts with on its shelf, when the TV has them. */
  var KID_APPS = /youtube ?kids|disney|netflix|plex|abc ?kids|tvnz|nick|cartoon|pbs kids|kidoodle|sesame/i;
  /** What a teen gets on top of the kids' apps: YouTube itself (13 is its own minimum age) and music. */
  var TEEN_APPS = /youtube|spotify|music|tidal|soundcloud/i;

  function load(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v === null || v === undefined ? fallback : v; } catch (e) { return fallback; }
  }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  /** Today on the TV's clock, as YYYY-MM-DD. */
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  /** A sample household for the browser preview and the website's demo, so the screens have people in them. */
  var DEMO = [
    {id: 'p1', name: 'Mum', colour: '#2F7D6D'},
    {id: 'p2', name: 'Dad', colour: '#378ADD'},
    {id: 'p3', name: 'Aroha', colour: '#7A4FD0', kid: true, emoji: '🦄'},
    {id: 'p4', name: 'Nikau', colour: '#D85A30', kid: true, emoji: '🦖'}
  ];

  var list = load(KEY, null);
  if (!list || !list.length) {
    list = TV.browser ? DEMO.slice() : [{id: 'p1', name: tr('Eu', 'Me', 'Yo'), colour: '#2F7D6D'}];
    save(KEY, list);
  }
  /** Family: not a person, so it never joins the list, Beyond Family's members or the editor. Only its shelf is kept. */
  var FAMILY = {id: 'together', together: true, colour: '#6E3DDB', shelf: load(TOGETHER, {}).shelf};
  var who = load(WHO, list[0].id);
  var listeners = [];

  /** Somebody's look or shelf changed on this TV: keep it here until Beyond Family has it, then it's theirs everywhere. */
  function touched(p) {
    if (!p || !p.family) return;
    p.pending = (p.pending || 0) + 1;
    if (window.Family && Family.pushProfile) Family.pushProfile(p);
  }

  /** What Beyond Family keeps for a person, from this TV's copy. */
  function look(p) {
    return {emoji: p.emoji || '', colour: p.colour, world: p.world || undefined, loves: p.loves || [], shelf: p.shelf || undefined};
  }

  /**
   * One person from Beyond Family, merged with this TV's copy of them: their shelf on this TV, their Plex user, and
   * anything changed here that Beyond Family hasn't got yet. Otherwise what Beyond Family keeps wins, so a change on
   * another TV shows up here.
   */
  function merge(p, old) {
    var prof = p.profile;
    delete p.profile;
    if (old) {
      p.shelf = old.shelf; p.plexUser = old.plexUser; p.emoji = p.emoji || old.emoji;
      // What a kid picked in Make it yours stays theirs, even over the household's colour.
      if (old.look) { p.look = true; p.emoji = old.emoji; p.colour = old.colour; p.world = old.world; }
      // What a kid said they like is theirs; what the household set wins over what was set here.
      p.loves = old.loves;
      if (!p.likes) p.likes = old.likes;
      p.offered = old.offered;
      // Kept on this TV only (ADR 0066): Mum or Dad, a kid's stage chosen here, a grown-up's own PIN.
      p.parent = old.parent; p.stageHere = old.stageHere; p.ownPin = old.ownPin;
      // What a grown-up decided a kid can use on this TV (ADR 0095): kept here, never sent anywhere.
      p.allow = old.allow; p.liveOff = old.liveOff;
      if (old.pending) { p.pending = old.pending; return p; }
      // Made up on this TV before Beyond Family kept looks: send it up once, so it isn't lost.
      if (old.look && !prof) p.pending = 1;
    }
    if (prof) {
      if (prof.emoji !== undefined) p.emoji = prof.emoji;
      if (prof.colour) p.colour = prof.colour;
      if (prof.world !== undefined) p.world = prof.world;
      if (prof.emoji || prof.colour || prof.world) p.look = true;
      if (prof.loves) p.loves = prof.loves;
      if (prof.shelf && prof.shelf.length) p.shelf = prof.shelf;
    }
    return p;
  }

  function changed() { save(KEY, list); save(TOGETHER, {shelf: FAMILY.shelf}); for (var i = 0; i < listeners.length; i++) listeners[i](); }

  function find(id) { if (id === FAMILY.id) { FAMILY.name = tr('Família', 'Family', 'Familia'); return FAMILY; } for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function current() { return find(who) || list[0]; }
  function nextId() { var n = 1; while (find('p' + n)) n++; return 'p' + n; }

  // MARK: - The grown-up PIN

  function pin() { return load(PIN, ''); }
  function grownUps() { return list.filter(function (p) { return !p.kid; }); }

  /** Runs then() straight away for grown-ups (or when there's no PIN), else after the PIN is typed right. */
  function guard(reason, then) {
    if (!current().kid || !pin()) { then(); return; }
    askPin(reason, function (typed) {
      if (typed === pin()) { then(); return true; }
      return false;
    });
  }

  /**
   * Settings for grown-ups (ADR 0098, Lock.java on Android): once a PIN is set, Settings need it whoever is watching,
   * Family included, and stay open for ten minutes after it, until somebody else is picked.
   */
  var OPEN_MS = 10 * 60000, openedAt = 0;
  function settingsOpen(now) { return openedAt > 0 && now >= openedAt && now - openedAt < OPEN_MS; }
  function guardSettings(reason, then, needPin) {
    if (settingsOpen(Date.now())) { then(); return; }
    // No PIN yet: Settings get one set first (Kyle, 04/12/2026: Family needs one too); Manage profiles opens as before.
    if (!pin()) {
      if (needPin) setPin(function () { openedAt = Date.now(); then(); });
      else then();
      return;
    }
    askPin(reason, function (typed) {
      if (typed === pin()) { openedAt = Date.now(); then(); return true; }
      return false;
    });
  }

  /** The PIN pad: four dots, digits 0 to 9 on screen (or the remote's number keys). check(typed) → true to close. */
  function askPin(title, check, sub, extra) {
    var typed = '';
    var dotsRow;
    function paintDots(wrong) {
      dotsRow.innerHTML = '';
      for (var i = 0; i < 4; i++) UI.setClass(UI.el('span', i < typed.length ? 'on' : '', dotsRow), 'wrong', !!wrong);
    }
    function press(d, api) {
      if (typed.length >= 4) return;
      typed += d;
      paintDots();
      if (typed.length === 4) {
        setTimeout(function () {
          if (check(typed)) { api.close(); return; }
          paintDots(true);
          typed = '';
          setTimeout(function () { paintDots(); }, 600);
        }, 150);
      }
    }
    UI.open({
      cls: 'bt-pin',
      build: function (layer, api) {
        var box = UI.el('div', 'bt-box', layer);
        UI.heading(box, title, sub || tr('Digite o PIN de adulto', 'Type the grown-up PIN', 'Escribe el PIN de adulto'));
        dotsRow = UI.el('div', 'bt-pindots', box);
        paintDots();
        var pad = UI.el('div', 'bt-pad', box);
        var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
        for (var i = 0; i < keys.length; i++) {
          (function (k, i) {
            var b = UI.el('div', 'bt-padkey' + (k ? '' : ' blank'), pad, k);
            b.style.left = (i % 3) * 132 + 'px';
            b.style.top = Math.floor(i / 3) * 112 + 'px';
            if (!k) return;
            api.add(b, function () {
              if (k === '⌫') { typed = typed.slice(0, -1); paintDots(); } else press(k, api);
            }, {first: k === '5'});
          })(keys[i], i);
        }
        if (extra) extra(UI.el('div', 'bt-pin-extra', box), api);
      },
      closed: function () { if (stopAsking) { stopAsking(); stopAsking = null; } },
      key: function (k) {
        if (k >= 48 && k <= 57) { press(String(k - 48), UI.top()); return true; }
        return false;
      }
    });
  }

  /** A kid's kindy, school or college: what was chosen on this TV, else what Beyond Family worked out. */
  function school(p) { return p.stageHere ? (p.stageHere === 'none' ? '' : p.stageHere) : (p.stage || ''); }

  var stopAsking = null;

  /**
   * A grown-up's own PIN (ADR 0066): typed with the remote's numbers or the pad, or, when they're in Beyond Family,
   * allowed with one tap on their phone. Either way then() runs.
   */
  function askOwn(p, then) {
    var phone = !!(p.family && window.Family && Family.listening && Family.listening());
    askPin(p.name, function (t) { if (t === p.ownPin) { setTimeout(then, 0); return true; } return false; },
      phone ? tr('Digite seu PIN, ou permita pelo celular.', 'Type your PIN, or allow it from your phone.', 'Escribe tu PIN, o permítelo desde tu móvil.')
        : tr('Digite seu PIN.', 'Type your PIN.', 'Escribe tu PIN.'),
      phone ? function (foot, api) {
        var b = UI.button(foot, tr('Permitir pelo meu celular', 'Allow from my phone', 'Permitir desde mi móvil'));
        var busy = false;
        function say(t) { b.lastChild.textContent = t; }
        api.add(b, function () {
          if (busy) return;
          busy = true;
          say(tr('Perguntando ao seu celular…', 'Asking your phone…', 'Preguntando a tu móvil…'));
          if (stopAsking) stopAsking();
          stopAsking = Family.unlock(p.family, function (state) {
            if (state === 'asked') { say(tr('Olhe o celular e toque em Permitir', 'Look at your phone and tap Allow', 'Mira el móvil y toca Permitir')); return; }
            stopAsking = null;
            if (state === 'allowed') { api.close(); setTimeout(then, 0); return; }
            busy = false;
            say(tr('Perguntar de novo', 'Ask again', 'Preguntar otra vez'));
            UI.toast(state === 'no' ? tr('Seu celular disse que não era você.', "Your phone said that wasn't you.", 'Tu móvil dijo que no eras tú.')
              : state === 'late' ? tr('O celular não respondeu. Digite seu PIN.', 'No answer from your phone. Type your PIN instead.', 'El móvil no respondió. Escribe tu PIN.')
              : tr('Não deu para falar com o celular. Digite seu PIN.', "Couldn't reach your phone. Type your PIN instead.", 'No se pudo llegar a tu móvil. Escribe tu PIN.'));
          });
        });
      } : null);
  }

  // MARK: - Who's watching?

  var whoOpen = false;
  var warmTimers = [];
  function stopWarm() { while (warmTimers.length) clearTimeout(warmTimers.pop()); }

  /** Warm notes (warm.js, ADR 0066): one kind line at a time under the faces, each person in turn, with a little hop. */
  function warmNotes(layer, people, faces, top) {
    stopWarm();
    if (!window.Warm || !people.length) return;
    var line = UI.el('div', 'bt-warm', layer);
    line.style.top = top + 'px';
    var dot = UI.el('span', 'dot', line), words = UI.el('span', '', line);
    // Shuffled (ADR 0072), and remembered between visits so opening the screen again carries on.
    var mem = load(WARM, null) || Warm.memory();
    var lang = window.I18N ? I18N.lang : 'en';
    function show() {
      var note = Warm.next(people, mem, Math.random, lang, !!(window.Festive && Festive.on()));
      if (!note) return;
      save(WARM, mem);
      dot.style.background = people[note.who].colour || '#9E7BFF';
      words.textContent = note.text;
      UI.setClass(line, 'out', false);
      UI.setClass(line, 'in', false);
      warmTimers.push(setTimeout(function () { UI.setClass(line, 'in', true); }, 30));
      var av = faces[note.who];
      if (av) {
        UI.setClass(av, 'hop', true);
        warmTimers.push(setTimeout(function () { UI.setClass(av, 'hop', false); }, 800));
      }
      warmTimers.push(setTimeout(function () { UI.setClass(line, 'in', false); UI.setClass(line, 'out', true); }, 5600));
      warmTimers.push(setTimeout(show, 6400));
    }
    warmTimers.push(setTimeout(show, 900));
  }

  /** The picker. manage=true opens it to edit (every face opens the editor, and there's an Add). */
  function pick(manage, done) {
    if (whoOpen && !manage) return;
    whoOpen = true;
    UI.open({
      cls: 'bt-who',
      build: function (layer, api) {
        var hello = UI.el('div', 'bt-who-head', layer);
        UI.dots(hello);
        UI.el('span', '', hello, manage ? tr('Perfis', 'Profiles', 'Perfiles') : tr('Quem está assistindo?', "Who's watching?", '¿Quién está viendo?'));
        var row = UI.el('div', 'bt-faces', layer);
        // Grown-ups first with Mum leading, then the kids (warm.js, ADR 0066). Family stays first of all.
        var ordered = window.Warm ? Warm.order(list) : list.slice();
        var all = manage || list.length < 2 ? ordered : [find(FAMILY.id)].concat(ordered);
        // Everyone on one screen: smaller faces for a big family, then two or three rows, never a scroll. Smaller
        // than they were, to leave room for the warm notes underneath.
        var n = all.length + (manage ? 1 : 0), rows = n <= 7 ? 1 : n <= 14 ? 2 : 3, across = Math.ceil(n / rows);
        var size = manage ? (rows === 3 ? 105 : rows === 2 ? 140 : n > 5 ? 170 : 200) : rows === 3 ? 92 : rows === 2 ? 120 : n > 5 ? 140 : 164;
        var gap = rows > 1 ? 44 : n > 5 ? 56 : 70;
        var noted = [], notedFaces = [];
        var rowH = size + (rows === 3 ? 70 : 90), lastAcross = n - (rows - 1) * across;
        if (rows > 1) { row.style.top = rows === 3 ? '320px' : '350px'; row.className += ' rows'; }
        function spot(f, i) {
          var r = Math.floor(i / across), inRow = r === rows - 1 ? lastAcross : across;
          var left = (1920 - (inRow * size + (inRow - 1) * gap)) / 2;
          f.style.left = (left + (i - r * across) * (size + gap)) + 'px';
          f.style.top = (r * rowH) + 'px';
          f.style.width = size + 'px';
        }
        for (var i = 0; i < all.length; i++) {
          (function (p, i) {
            var f = UI.el('div', 'bt-face', row);
            spot(f, i);
            var av = UI.avatar(p, f, size);
            if (!manage && !p.together && !p.visitor) { noted.push({name: p.name, kid: !!p.kid, stage: school(p), parent: p.parent, colour: p.colour, awards: p.kid ? p.awards : undefined}); notedFaces.push(av); }
            UI.el('div', 'name', f, p.name);
            // Their newest award from Beyond Family, for a fortnight (ADR 0072).
            var won = !manage && p.kid && window.Warm ? Warm.badge(p, today()) : '';
            if (won) UI.el('div', 'edit award', f, won);
            if (p.together) UI.el('div', 'edit', f, tr('Todos juntos', 'Everyone together', 'Todos juntos'));
            if (manage) UI.el('div', 'edit', f, tr('Editar', 'Edit', 'Editar'));
            api.add(f, function () {
              if (manage) { edit(p, function () { api.rebuild(); }); return; }
              choose(p, api, done);
            }, {first: p.id === who});
          })(all[i], i);
        }
        if (manage) {
          var add = UI.el('div', 'bt-face add', row);
          spot(add, all.length);
          var plus = UI.el('div', 'avatar plus', add);
          plus.style.width = plus.style.height = size + 'px';
          plus.style.borderRadius = (size / 2) + 'px';
          UI.el('span', 'initial', plus, '+').style.lineHeight = size + 'px';
          UI.el('div', 'name', add, tr('Adicionar', 'Add someone', 'Añadir'));
          api.add(add, function () { edit(null, function () { api.rebuild(); }); });
        }
        var rowTop = rows === 3 ? 320 : rows === 2 ? 350 : 380, rowH2 = size + (rows === 3 ? 70 : 90);
        var warmTop = rowTop + (rows === 1 ? size + 150 : rows * rowH2) + 20;
        var foot = UI.el('div', 'bt-who-foot', layer);
        if (!manage) {
          warmNotes(layer, noted, notedFaces, warmTop);
          foot.style.top = Math.max(860, warmTop + 110) + 'px';
          var m = UI.button(foot, tr('Gerenciar perfis', 'Manage profiles', 'Administrar perfiles'), 'settings');
          api.add(m, function () { guardSettings(tr('Gerenciar perfis', 'Manage profiles', 'Administrar perfiles'), function () { pick(true, function () { UI.top() && UI.top().rebuild(); }); }); });
          if (window.Family && Family.visit) {
            // Your own face and apps from Beyond Family, on this TV or anybody's.
            // Linked, the family is already here: the button is for somebody visiting from another home.
            var s = UI.button(foot, Family.linked() ? tr('Visitando? Entre aqui', 'Visiting? Sign in here', '¿De visita? Entra aquí')
              : tr('Entrar com o Beyond Family', 'Sign in with Beyond Family', 'Entrar con Beyond Family'), 'sparkles');
            api.add(s, function () { Family.visit(function (p) { if (p) choose(p, api, done); }); });
          }
        }
        if (window.Family && Family.linked()) UI.el('div', 'bt-who-note', foot, tr('Do Beyond Family: ', 'From Beyond Family: ', 'De Beyond Family: ') + Family.homeName());
      },
      back: function () { return !manage && !current(); },
      closed: function () { if (!manage) stopWarm(); whoOpen = false; if (manage && done) done(); }
    });
  }

  function choose(p, api, done) {
    function go() {
      who = p.id;
      save(WHO, who);
      changed();
      api.close();
      if (done) done(p);
    }
    // A grown-up with their own PIN (ADR 0066): theirs, typed or allowed from their phone.
    if (!p.together && !p.kid && p.ownPin && p.id !== who) { askOwn(p, go); return; }
    // A kid moving to a grown-up's profile needs the PIN; anyone moving to a kid's doesn't.
    // Family needs it too unless a grown-up is the one moving (Kyle, 04/12/2026, ADR 0100).
    var now = current();
    if (pin() && ((now.kid && !p.kid) || (p.together && (now.kid || now.together)))) {
      askPin(tr('Perfil de adulto', "A grown-up's profile", 'Perfil de adulto'), function (t) { if (t === pin()) { setTimeout(go, 0); return true; } return false; });
      return;
    }
    go();
  }

  // MARK: - Editing a profile

  function edit(person, done) {
    var p = person ? JSON.parse(JSON.stringify(person)) : {id: nextId(), name: '', colour: COLOURS[list.length % COLOURS.length], kid: false, emoji: ''};
    var isNew = !person;
    var preview, kb;
    UI.open({
      cls: 'bt-edit',
      build: function (layer, api) {
        var box = UI.el('div', 'bt-editbox', layer);
        UI.heading(box, isNew ? tr('Novo perfil', 'New profile', 'Nuevo perfil') : p.name);
        preview = UI.el('div', 'bt-edit-face', box);
        function repaint() {
          preview.innerHTML = '';
          UI.avatar({name: p.name || '?', colour: p.colour, emoji: p.emoji, kid: p.kid}, preview, 220);
        }
        repaint();
        kb = UI.keyboard(box, api, {value: p.name, placeholder: tr('Nome', 'Name', 'Nombre'), max: 16,
          spaceLabel: tr('Espaço', 'Space', 'Espacio'),
          typed: function (t) { p.name = t; repaint(); }});
        var swatches = UI.el('div', 'bt-swatches', box);
        UI.el('div', 'bt-label', swatches, tr('Cor', 'Colour', 'Color'));
        for (var i = 0; i < COLOURS.length; i++) {
          (function (c) {
            var s = UI.el('div', 'bt-swatch' + (c === p.colour ? ' on' : ''), swatches);
            s.style.background = c;
            api.add(s, function () {
              p.colour = c;
              var all = swatches.querySelectorAll('.bt-swatch');
              for (var j = 0; j < all.length; j++) UI.setClass(all[j], 'on', all[j] === s);
              repaint();
            });
          })(COLOURS[i]);
        }
        var faces = UI.el('div', 'bt-emoji', box);
        UI.el('div', 'bt-label', faces, tr('Rosto', 'Face', 'Cara'));
        for (var e = 0; e < EMOJI.length; e++) {
          (function (em) {
            var s = UI.el('div', 'bt-emo' + (em === (p.emoji || '') ? ' on' : ''), faces, em || 'Aa');
            api.add(s, function () {
              p.emoji = em;
              var all = faces.querySelectorAll('.bt-emo');
              for (var j = 0; j < all.length; j++) UI.setClass(all[j], 'on', all[j] === s);
              repaint();
            });
          })(EMOJI[e]);
        }
        var actions = UI.el('div', 'bt-actions', box);
        var kid = UI.button(actions, '', null, 'toggle-row');
        function kidLabel() { kid.lastChild.textContent = (p.kid ? '★ ' : '') + tr('Perfil infantil: ', "Kids' profile: ", 'Perfil infantil: ') + (!p.kid ? tr('não', 'off', 'no') : p.teen ? tr('adolescente, com YouTube', 'teen, with YouTube', 'adolescente, con YouTube') : tr('sim', 'on', 'sí')); }
        kidLabel();
        api.add(kid, function () {
          if (!p.kid && grownUps().length <= 1 && !isNew && !person.kid) { UI.toast(tr('Precisa de pelo menos um adulto.', 'There needs to be at least one grown-up.', 'Hace falta al menos un adulto.')); return; }
          // Off, then kids, then teen (YouTube and music on the shelf), then off again.
          if (!p.kid) p.kid = true;
          else if (!p.teen) p.teen = true;
          else { p.kid = false; p.teen = false; }
          kidLabel(); repaint(); moreLabels(); likesBtn.style.display = timeBtn.style.display = p.kid ? '' : 'none';
        });
        // Who they are and their own PIN for a grown-up; kindy, school or college for a kid (ADR 0066).
        var parentBtn = UI.button(actions, '', null, 'toggle-row');
        var pinBtn = UI.button(actions, '', null, 'toggle-row');
        var stageBtn = UI.button(actions, '', null, 'toggle-row');
        function moreLabels() {
          parentBtn.lastChild.textContent = tr('Quem é: ', 'Who they are: ', 'Quién es: ') + (p.parent === 'mum' ? tr('Mãe', 'Mum', 'Mamá') : p.parent === 'dad' ? tr('Pai', 'Dad', 'Papá') : tr('Adulto', 'Grown-up', 'Adulto'));
          pinBtn.lastChild.textContent = tr('PIN próprio: ', 'Their own PIN: ', 'PIN propio: ') + (p.ownPin ? tr('sim', 'on', 'sí') : tr('não', 'off', 'no'));
          var at = school(p);
          stageBtn.lastChild.textContent = tr('Estuda: ', 'At: ', 'Estudia: ') + (at === 'kindy' ? tr('escolinha', 'kindy', 'kínder') : at === 'school' ? tr('escola', 'school', 'cole')
            : at === 'college' ? tr('ensino médio', 'college', 'instituto') : tr('não marcado', 'not set', 'sin marcar'));
          parentBtn.style.display = p.kid ? 'none' : '';
          pinBtn.style.display = p.kid ? 'none' : '';
          stageBtn.style.display = p.kid ? '' : 'none';
        }
        moreLabels();
        api.add(parentBtn, function () { if (p.kid) return; p.parent = !p.parent ? 'mum' : p.parent === 'mum' ? 'dad' : ''; moreLabels(); });
        api.add(stageBtn, function () {
          if (!p.kid) return;
          // Kindy, school, college, then not set, then back to whatever Beyond Family says.
          var at = school(p);
          p.stageHere = at === 'kindy' ? 'school' : at === 'school' ? 'college' : at === 'college' ? 'none' : p.stage && p.stageHere === 'none' ? '' : 'kindy';
          moreLabels();
        });
        api.add(pinBtn, function () {
          if (p.kid) return;
          function choose() {
            askPin(p.name || tr('Novo PIN', 'New grown-up PIN', 'Nuevo PIN'), function (first) {
              setTimeout(function () {
                askPin(tr('Confirme o PIN', 'Type it again', 'Confirma el PIN'), function (again) {
                  if (again !== first) { UI.toast(tr('Os PINs não batem. Tente de novo.', "Those didn't match. Try again.", 'No coinciden. Prueba otra vez.')); return true; }
                  p.ownPin = first;
                  moreLabels();
                  return true;
                }, tr('Mais uma vez', 'Once more, to be sure', 'Una vez más'));
              }, 0);
              return true;
            }, tr('Quatro números só seus.', 'Four numbers that are only yours.', 'Cuatro números que son solo tuyos.'));
          }
          if (!p.ownPin) { choose(); return; }
          // One already: type it first, then change it or take it off.
          askPin(tr('PIN atual', 'Current PIN', 'PIN actual'), function (t) {
            if (t !== p.ownPin) return false;
            setTimeout(function () {
              UI.open({cls: 'bt-pin', build: function (layer2, api2) {
                var box2 = UI.el('div', 'bt-box', layer2);
                UI.heading(box2, p.name, tr('O que fazer com o seu PIN?', 'What would you like to do with your PIN?', '¿Qué quieres hacer con tu PIN?'));
                var row2 = UI.el('div', 'bt-pin-extra', box2);
                api2.add(UI.button(row2, tr('Mudar o PIN', 'Change my PIN', 'Cambiar el PIN'), null, 'primary'), function () { api2.close(); setTimeout(choose, 0); }, {first: true});
                api2.add(UI.button(row2, tr('Tirar o PIN', 'Take my PIN off', 'Quitar el PIN'), null, 'danger'), function () { p.ownPin = ''; moreLabels(); api2.close(); });
              }});
            }, 0);
            return true;
          }, p.name);
        });
        // What a kid is into, set by a grown-up (this is already behind the PIN): it picks the shows on their cards.
        var likesBtn = UI.button(actions, tr('Do que gosta', "What they're into", 'Lo que le gusta'), 'sparkles');
        likesBtn.style.display = p.kid ? '' : 'none';
        api.add(likesBtn, function () {
          if (!p.kid) return;
          KidPicks.choose(tr('Do que gosta', "What they're into", 'Lo que le gusta'),
            tr('As escolhas na tela inicial vêm daqui.', 'Their picks on the home screen come from this.', 'Sus sugerencias salen de aquí.'),
            p.likes || [], function (picked) { p.likes = picked; });
        });
        // A kid's apps, Live TV, screen time and bedtime are on their own page (ADR 0095), opened after saving.
        var timeBtn = UI.button(actions, tr('Apps, TV ao vivo e hora de dormir', 'Apps, Live TV and bedtime', 'Apps, TV en vivo y hora de dormir'), 'settings');
        timeBtn.style.display = p.kid ? '' : 'none';
        /** Saves this page; false while the name is empty. */
        function saveIt() {
          p.name = (kb.text() || '').replace(/^\s+|\s+$/g, '');
          if (!p.name) { UI.toast(tr('Dê um nome ao perfil.', 'Give the profile a name.', 'Ponle un nombre al perfil.')); return false; }
          if (p.kid) { delete p.parent; delete p.ownPin; } else { delete p.stageHere; delete p.allow; delete p.liveOff; }
          if (isNew) list.push(p);
          else for (var i = 0; i < list.length; i++) if (list[i].id === p.id) list[i] = p;
          if (window.ScreenTime && !p.kid) { ScreenTime.setLimit(p.id, 0); ScreenTime.setBed(p.id, 0); }
          if (!isNew && (p.emoji !== person.emoji || p.colour !== person.colour)) { p.look = true; touched(p); }
          changed();
          api.close();
          return true;
        }
        api.add(timeBtn, function () {
          if (!p.kid || !saveIt()) return;
          setTimeout(function () { kidRules(p.id, done); }, 0);
        });
        api.add(UI.button(actions, tr('Salvar', 'Save', 'Guardar'), 'check', 'primary'), function () {
          if (!saveIt()) return;
          if (isNew && p.kid) setTimeout(function () { kidRules(p.id, done); }, 0);
          else if (done) done();
        });
        if (!isNew && p.visitor) {
          api.add(UI.button(actions, tr('Sair desta TV', 'Sign out of this TV', 'Cerrar sesión en este TV'), null, 'danger'), function () {
            if (window.Family) Family.signOut(p);
            list = list.filter(function (x) { return x.id !== p.id; });
            if (who === p.id) { who = list[0].id; save(WHO, who); }
            changed();
            api.close();
            if (done) done();
          });
        } else if (!isNew && list.length > 1) {
          api.add(UI.button(actions, tr('Apagar', 'Remove', 'Eliminar'), null, 'danger'), function () {
            if (!p.kid && grownUps().length <= 1) { UI.toast(tr('Precisa de pelo menos um adulto.', 'There needs to be at least one grown-up.', 'Hace falta al menos un adulto.')); return; }
            list = list.filter(function (x) { return x.id !== p.id; });
            if (who === p.id) { who = list[0].id; save(WHO, who); }
            changed();
            api.close();
            if (done) done();
          });
        }
      }
    });
  }

  // MARK: - What a kid can use (ADR 0095)

  /** The TV's apps, from the home screen (home.js), for choosing a kid's. */
  var appsOf = function () { return []; };

  /** On a kid's home screen: the apps a grown-up picked, else the kids' apps (a teen's, for a teen). */
  function fits(p, app) {
    if (p.allow) return p.allow.indexOf(app.id) >= 0;
    return KID_APPS.test(app.title || '') || KID_APPS.test(app.id || '') ||
      (!!p.teen && (TEEN_APPS.test(app.title || '') || TEEN_APPS.test(app.id || '')));
  }

  /**
   * Everything a grown-up decides for one kid, on one page with the remote: screen time a day, bedtime, Live TV, and
   * the apps on their home screen (once picked, the only ones they can open). Kept on this TV, behind the PIN like
   * the rest of Manage profiles. Same as kidRules in WhoActivity.java.
   */
  function kidRules(id, done) {
    var p = find(id);
    if (!p) { if (done) done(); return; }
    var apps = appsOf() || [], picked = [], auto = !p.allow, live = !p.liveOff, i;
    var limit = window.ScreenTime ? ScreenTime.limit(p.id) : 0, bed = window.ScreenTime ? ScreenTime.bed(p.id) : 0;
    function autoPick() { picked = []; var q = {teen: p.teen}; for (var j = 0; j < apps.length; j++) if (fits(q, apps[j])) picked.push(apps[j].id); }
    if (auto) autoPick(); else picked = p.allow.slice();
    function next(all, now) { var at = all.indexOf(now); return all[(at + 1) % all.length]; }
    UI.open({
      cls: 'bt-likes bt-kidrules',
      build: function (layer, api) {
        var box = UI.el('div', 'bt-box', layer);
        UI.heading(box, tr('O que ' + p.name + ' pode usar', 'What ' + p.name + ' can use', 'Lo que ' + p.name + ' puede usar'),
          tr('Só um adulto pode mudar isto. Fica guardado nesta TV.', 'Only a grown-up can change this. It stays on this TV.', 'Solo un adulto puede cambiar esto. Se queda en esta TV.'));
        var top = UI.el('div', 'bt-buttons', box);
        var time = UI.button(top, ''), night = UI.button(top, ''), tv = UI.button(top, '');
        function labels() {
          time.lastChild.textContent = '⏳ ' + tr('Tela por dia: ', 'Screen time a day: ', 'Pantalla al día: ') + (window.ScreenTime ? ScreenTime.label(limit) : '');
          night.lastChild.textContent = '🌙 ' + tr('Hora de dormir: ', 'Bedtime: ', 'A la cama: ') + (bed && window.ScreenTime ? ScreenTime.clock(bed) : tr('sem', 'none', 'sin hora'));
          tv.lastChild.textContent = '📺 ' + tr('TV ao vivo: ', 'Live TV: ', 'TV en vivo: ') + (live ? tr('canais infantis', "kids' channels", 'canales infantiles') : tr('desligada', 'off', 'apagada'));
        }
        labels();
        api.add(time, function () { if (window.ScreenTime) { limit = next(ScreenTime.CHOICES, limit); labels(); } }, {first: true});
        api.add(night, function () { if (window.ScreenTime) { bed = next(ScreenTime.BEDTIMES, bed); labels(); } });
        api.add(tv, function () { live = !live; labels(); });
        UI.el('div', 'bt-sub', box, tr('Apps na tela de ' + p.name + '. Só estes abrem.', 'Apps on ' + p.name + "'s home screen. Only these open.",
          'Apps en la pantalla de ' + p.name + '. Solo estas se abren.'));
        var scroll = UI.el('div', 'bt-kid-apps', box), g = UI.el('div', 'mw-grid', scroll), w = 300, h = 90, gap = 22, cols = 4, nodes = [];
        g.style.width = (cols * (w + gap)) + 'px';
        g.style.height = (Math.ceil(apps.length / cols) * (h + gap)) + 'px';
        if (!apps.length) UI.el('div', 'bt-sub', scroll, tr('Nenhum app nesta TV ainda.', 'No apps on this TV yet.', 'Todavía no hay apps en esta TV.'));
        function paint() { for (var j = 0; j < nodes.length; j++) { UI.setClass(nodes[j], 'on', picked.indexOf(apps[j].id) >= 0); nodes[j].firstChild.textContent = (picked.indexOf(apps[j].id) >= 0 ? '✓ ' : '') + apps[j].title; } }
        for (i = 0; i < apps.length; i++) {
          (function (a, i) {
            var c = UI.el('div', 'bt-kid-app', g);
            UI.el('span', '', c);
            c.style.left = (i % cols) * (w + gap) + 'px';
            c.style.top = Math.floor(i / cols) * (h + gap) + 'px';
            nodes.push(c);
            api.add(c, function () {
              var at = picked.indexOf(a.id);
              if (at >= 0) picked.splice(at, 1); else picked.push(a.id);
              auto = false;
              paint();
            });
          })(apps[i], i);
        }
        paint();
        var row = UI.el('div', 'bt-buttons', box);
        api.add(UI.button(row, tr('Salvar', 'Save', 'Guardar'), 'check', 'primary'), function () {
          if (window.ScreenTime) { ScreenTime.setLimit(p.id, limit); ScreenTime.setBed(p.id, bed); }
          if (live) delete p.liveOff; else p.liveOff = true;
          if (auto) delete p.allow; else p.allow = picked.slice();
          changed();
          api.close();
          if (done) done();
        });
        api.add(UI.button(row, tr('Deixar a TV escolher os apps', "Let the TV pick kids' apps", 'Que la TV elija las apps')), function () { auto = true; autoPick(); paint(); });
        api.add(UI.button(row, tr('Voltar', 'Back', 'Volver')), function () { api.close(); if (done) done(); });
      },
      // The app grid scrolls under the remote: the focused app is always in view.
      focused: function (node) {
        var sc = node.parentNode && node.parentNode.parentNode;
        if (!sc || !/bt-kid-apps/.test(sc.className)) return;
        var top = node.offsetTop, bottom = top + node.offsetHeight;
        if (top < sc.scrollTop) sc.scrollTop = Math.max(0, top - 20);
        else if (bottom > sc.scrollTop + sc.clientHeight) sc.scrollTop = bottom - sc.clientHeight + 20;
      }
    });
  }

  // MARK: - Setting the PIN

  function setPin(done) {
    function ask() {
      askPin(tr('Novo PIN', 'New grown-up PIN', 'Nuevo PIN'), function (first) {
        setTimeout(function () {
          askPin(tr('Confirme o PIN', 'Type it again', 'Confirma el PIN'), function (again) {
            if (again !== first) { UI.toast(tr('Os PINs não batem. Tente de novo.', "Those didn't match. Try again.", 'No coinciden. Prueba otra vez.')); return true; }
            save(PIN, first);
            UI.toast(tr('PIN salvo. As configurações agora pedem o PIN.', 'PIN saved. Settings ask for it now.', 'PIN guardado. Los ajustes ahora lo piden.'));
            if (done) done();
            return true;
          }, tr('Mais uma vez', 'Once more, to be sure', 'Una vez más'));
        }, 0);
        return true;
      }, tr('Quatro números que só os adultos sabem', 'Four numbers only the grown-ups know', 'Cuatro números que solo saben los adultos'));
    }
    if (pin()) guardAdult(ask); else ask();
  }

  /** The PIN even for a grown-up (changing the PIN itself). */
  function guardAdult(then) {
    askPin(tr('PIN atual', 'Current PIN', 'PIN actual'), function (t) { if (t === pin()) { setTimeout(then, 0); return true; } return false; });
  }

  return {
    COLOURS: COLOURS,
    list: function () { return list.slice(); },
    count: function () { return list.length; },
    current: current,
    kid: function () { return !!current().kid; },
    teen: function () { return !!(current().kid && current().teen); },
    /** Family-friendly picks only: a kid watching, or the whole family together. */
    gentle: function () { return !!(current().kid || current().together); },
    together: function () { return !!current().together; },
    /** On the watching kid's home screen (ADR 0095). Everyone else: true. */
    allowed: function (app) { var p = current(); return !p.kid || !!p.together || fits(p, app); },
    /** May the watching kid open this app? Only the ones on their home screen (ADR 0100). Everyone else: true. */
    mayOpen: function (app) { var p = current(); return !p.kid || !!p.together || fits(p, app); },
    /** Live TV is off for the watching kid. */
    liveOff: function () { var p = current(); return !!(p.kid && !p.together && p.liveOff); },
    useApps: function (fn) { appsOf = fn; },
    /** A kid's apps, Live TV, screen time and bedtime (ADR 0095), already behind the PIN. */
    kidRules: kidRules,
    kidApp: function (app) { return KID_APPS.test(app.title || '') || KID_APPS.test(app.id || ''); },
    /** A teen's shelf: the kids' apps plus YouTube and music. */
    teenApp: function (app) { return KID_APPS.test(app.title || '') || KID_APPS.test(app.id || '') || TEEN_APPS.test(app.title || '') || TEEN_APPS.test(app.id || ''); },
    pick: pick,
    manage: function (done) { guardSettings(tr('Gerenciar perfis', 'Manage profiles', 'Administrar perfiles'), function () { pick(true, done); }); },
    guard: guard,
    guardSettings: guardSettings,
    hasPin: function () { return !!pin(); },
    setPin: setPin,
    /** Saves something for the current profile only (its shelf, its Plex user...). */
    setOwn: function (name, value) { var p = current(); p[name] = value; if (name === 'shelf') touched(p); changed(); },
    own: function (name) { return current()[name]; },
    /** Replaces the people with a household's members (Beyond Family), keeping each one's shelf when the id matches. */
    replace: function (people) {
      var keep = {};
      for (var i = 0; i < list.length; i++) keep[list[i].id] = list[i];
      list = people.map(function (p) { return merge(p, keep[p.id]); });
      if (!find(who)) who = list[0].id;
      save(WHO, who);
      changed();
    },
    /** On a TV that isn't linked: this TV's own people stay, and whoever signed in from Beyond Family joins them. */
    visitors: function (people) {
      var keep = {}, mine = [];
      for (var i = 0; i < list.length; i++) { keep[list[i].id] = list[i]; if (!list[i].visitor) mine.push(list[i]); }
      list = mine.concat(people.map(function (p) { return merge(p, keep[p.id]); }));
      if (!find(who)) who = list[0].id;
      save(WHO, who);
      changed();
    },
    /** Beyond Family has this person's change; from now on theirs wins again. Only when nothing changed since. */
    saved: function (id, stamp) {
      var p = find(id);
      if (p && p.pending === stamp) { delete p.pending; save(KEY, list); }
    },
    look: look,
    /** Everyone waiting for Beyond Family to take a change (sent again when the TV gets back online). */
    unsent: function () { return list.filter(function (p) { return p.pending && p.family; }); },
    /** Make it yours (myworld.js): how the watcher's profile looks. Never the name, shelf, PIN or kid flag. */
    setLook: function (look) {
      var p = current();
      p.emoji = look.emoji; p.colour = look.colour; p.world = look.world; p.loves = look.loves; p.look = true;
      touched(p);
      changed();
    },
    /** What the watching kid said they like to watch (kidpicks.js). */
    setLoves: function (loves) { var p = current(); p.loves = loves; touched(p); changed(); },
    /** Switches to someone from Beyond Family's remote. The app already checked who may (a kid only to themselves). */
    use: function (id) { if (!find(id) || id === who) return false; who = id; openedAt = 0; save(WHO, who); changed(); return true; },
    onChange: function (fn) { listeners.push(fn); }
  };
})();
