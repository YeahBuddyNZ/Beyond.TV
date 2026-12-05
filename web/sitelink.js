/*
 * Beyond TV linked straight to the Beyond website (ADR 0101), with no other app. The TV says hello to
 * gobeyond.nz/api/tv/hello and gets its own secret (kept here, never shown) and a six-letter code (shown big). A
 * grown-up types the code on the Beyond TV card at gobeyond.nz/account/network. From then on the TV asks
 * /api/tv/settings now and then for what the family chose. First setting: the Live TV channels a kid's profile may
 * watch. Until a grown-up chooses, a kid sees only KIDS_DEFAULT, a few well known children's channels.
 *
 * Android's twin is SiteLink.java: change one, change both. KIDS_DEFAULT is also on the website (lib/tv/channels.ts).
 * Plain ES5, like the rest of web/.
 */
var SiteLink = (function () {
  'use strict';

  var KEY = 'btv.site';
  var API = (window.CONFIG && CONFIG.siteApi) || 'https://gobeyond.nz/api/tv';
  var KIDS_DEFAULT = ['bluey', 'pbs-kids', 'sesame', 'numberblocks', 'hey-duggee', 'wiggles'];
  var EVERY = 10 * 60 * 1000;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var state = load();

  function call(method, path, body, done) {
    var x = new XMLHttpRequest(), over = false;
    x.open(method, API + path, true);
    x.timeout = 15000;
    if (state.id && state.secret) x.setRequestHeader('Authorization', 'Bearer ' + state.id + '.' + state.secret);
    if (body !== undefined) x.setRequestHeader('Content-Type', 'application/json');
    x.onreadystatechange = function () {
      if (x.readyState !== 4 || over) return;
      over = true;
      var json = null;
      try { json = x.responseText ? JSON.parse(x.responseText) : {}; } catch (e) { json = {}; }
      if (x.status < 200 || x.status >= 300) { done({status: x.status}); return; }
      done(null, json);
    };
    x.ontimeout = x.onerror = function () { if (!over) { over = true; done({status: 0}); } };
    x.send(body === undefined ? null : JSON.stringify(body));
  }

  function paired() { return !!(state.id && state.paired); }

  /** The ids the allow-list holds: ids only, once each, the shape the website sends. */
  function cleanIds(raw) {
    if (!Array.isArray(raw)) return null;
    var out = [];
    for (var i = 0; i < raw.length && out.length < 120; i++) {
      if (typeof raw[i] === 'string' && /^[a-z0-9-]{1,40}$/.test(raw[i]) && out.indexOf(raw[i]) < 0) out.push(raw[i]);
    }
    return out;
  }

  /** The ids a kid may watch: what a grown-up chose on the website, else the short built-in list. */
  function kidIds() { return (paired() && state.kids) ? state.kids : KIDS_DEFAULT; }

  /** A list of channels ({id}) cut to the ones a kid may watch, in the list's own order. */
  function kidsOnly(list) {
    var ids = kidIds(), out = [];
    for (var i = 0; i < list.length; i++) if (ids.indexOf(list[i].id) >= 0) out.push(list[i]);
    return out;
  }

  /** What the website says now. A site that doesn't know this TV any more (404) means it was unlinked there. */
  function sync(done) {
    if (!state.id) { if (done) done(null); return; }
    call('GET', '/settings', undefined, function (err, res) {
      if (err && err.status === 404) {
        state = {};
        save();
        if (done) done(err);
        return;
      }
      if (err) { if (done) done(err); return; }
      var before = JSON.stringify([state.paired, state.kids]);
      state.paired = !!res.paired;
      state.name = res.name || '';
      state.code = res.code || '';
      state.kids = res.paired ? cleanIds(res.kidChannels) : null;
      save();
      if (before !== JSON.stringify([state.paired, state.kids]) && window.BeyondTV && BeyondTV.refresh) BeyondTV.refresh();
      if (done) done(null, res);
    });
  }

  var timer = 0;
  /** Checks on the website's choices every ten minutes, and now. Runs only once the TV has been linked. */
  function start() {
    clearTimeout(timer);
    if (!state.id) return;
    sync(function () { timer = setTimeout(start, EVERY); });
  }

  function spaced(code) { return code ? code.slice(0, 3) + ' ' + code.slice(3) : ''; }

  /** Settings: show the code until the website has it, then say so. Unlinked TVs get a code; linked ones can unlink. */
  function link(done) {
    var api = null, codeNode = null, noteNode = null, timer2 = 0, closed = false;
    function note(text) { if (noteNode) noteNode.textContent = text; }
    function show(code) { if (codeNode) { codeNode.textContent = spaced(code); UI.setClass(codeNode, 'waiting', !code); } }

    function hello() {
      show('');
      note(tr('Falando com o site da Beyond…', 'Talking to the Beyond website…', 'Hablando con el sitio de Beyond…'));
      var name = TV.samsung || TV.orsay ? 'Samsung TV' : TV.webos ? 'LG TV' : 'TV';
      var fresh = !state.id;
      var go = function (err, res) {
        if (closed) return;
        if (err && err.status === 404) { state = {}; save(); hello(); return; }
        if (err) {
          note(tr('Não deu para falar com o site da Beyond. Veja a internet da TV e tente de novo.',
            "Couldn't reach the Beyond website. Check the TV's internet and try again.",
            'No se pudo conectar con el sitio de Beyond. Revisa el internet del TV e inténtalo de nuevo.'));
          timer2 = setTimeout(hello, 10000);
          return;
        }
        if (fresh) { state = {id: res.id, secret: res.secret}; save(); }
        if (res.paired) { finish(); return; }
        show(res.code);
        note(tr('Digite o código em gobeyond.nz/account/network. Ele vale por 15 min.',
          'Type the code at gobeyond.nz/account/network. It lasts 15 minutes.',
          'Escribe el código en gobeyond.nz/account/network. Dura 15 minutos.'));
        timer2 = setTimeout(check, 3000);
      };
      if (fresh) call('POST', '/hello', {name: name}, function (err, res) { go(err, res); });
      else sync(function (err, res) { go(err, res); });
    }

    function check() {
      if (closed) return;
      sync(function (err, res) {
        if (closed) return;
        if (err && err.status === 404) { hello(); return; }
        if (err || !res.paired) {
          if (!err && res.code) show(res.code);
          timer2 = setTimeout(check, err ? 5000 : 3000);
          return;
        }
        finish();
      });
    }

    function finish() {
      closed = true;
      api.close();
      UI.toast(tr('Ligada ao site da Beyond', 'Linked to the Beyond website', 'Vinculado al sitio de Beyond'));
      start();
      if (done) done(true);
    }

    UI.open({
      cls: 'bt-link bt-family-link',
      build: function (layer, a) {
        api = a;
        var box = UI.el('div', 'bt-linkbox', layer);
        UI.el('div', 'bt-heading', box, tr('Ligue esta TV ao site', 'Link this TV to the website', 'Vincula este TV al sitio'));
        UI.el('div', 'bt-sub', box, tr('No celular ou computador, abra gobeyond.nz/account/network, e digite',
          'On your phone or computer, open gobeyond.nz/account/network, and type',
          'En tu móvil u ordenador, abre gobeyond.nz/account/network, y escribe'));
        codeNode = UI.el('div', 'bt-code', box);
        noteNode = UI.el('div', 'bt-note', box);
        var row = UI.el('div', 'bt-buttons', box);
        a.add(UI.button(row, tr('Cancelar', 'Cancel', 'Cancelar')), function () { a.close(); }, {first: true});
        hello();
      },
      closed: function () { closed = true; clearTimeout(timer2); }
    });
  }

  function manage() {
    UI.open({
      cls: 'bt-link bt-family-link',
      build: function (layer, a) {
        var box = UI.el('div', 'bt-linkbox', layer);
        UI.el('div', 'bt-heading', box, tr('Ligada ao site da Beyond', 'Linked to the Beyond website', 'Vinculado al sitio de Beyond'));
        UI.el('div', 'bt-note', box, tr('Os adultos escolhem em gobeyond.nz/account/network quais canais as crianças podem ver.',
          'Grown-ups choose at gobeyond.nz/account/network which channels kids can watch.',
          'Los adultos eligen en gobeyond.nz/account/network qué canales pueden ver los niños.'));
        var row = UI.el('div', 'bt-buttons', box);
        a.add(UI.button(row, tr('Pronto', 'Done', 'Listo')), function () { a.close(); }, {first: true});
        a.add(UI.button(row, tr('Desligar esta TV', 'Unlink this TV', 'Desvincular este TV'), null, 'danger'), function () {
          Profiles.guard(tr('Desligar do site', 'Unlink from the website', 'Desvincular del sitio'), function () {
            state = {};
            save();
            clearTimeout(timer);
            if (window.BeyondTV && BeyondTV.refresh) BeyondTV.refresh();
            UI.toast(tr('Desligada do site da Beyond', 'Unlinked from the Beyond website', 'Desvinculado del sitio de Beyond'));
            a.close();
          });
        });
      }
    });
  }

  return {
    paired: paired, link: link, manage: manage, start: start, sync: sync, kidIds: kidIds, kidsOnly: kidsOnly,
    rules: {cleanIds: cleanIds, KIDS_DEFAULT: KIDS_DEFAULT}
  };
}());
