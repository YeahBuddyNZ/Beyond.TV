/*
 * The household's TVs together (ADR 0117), through Beyond Family: a kind note left in somebody's world reaches every
 * TV in the house, a visit shows their world as they left it on whichever TV they played, and two TVs can play a
 * game against each other (fourrow.js).
 *
 * Only a TV linked to a household takes part. Anywhere else (a TV nobody linked, a browser trying the worlds) nothing
 * here does anything and the worlds keep everything on this TV, as before. Notes are numbers for picked words and a
 * sticker, never typed, so nothing a child writes travels. A note that can't go yet waits on this TV and goes the next
 * time a world opens.
 *
 * On LG and Samsung this talks through family.js. On Google TV it runs in TableActivity's WebView, which asks the app
 * (BeyondTable.family) to make the call with the TV's own secret, and the answer comes back as Link.answer. Plain ES5.
 */
var Link = (function () {
  'use strict';

  var OUTBOX = 'btv.link.outbox';
  var bridge = window.BeyondTable && window.BeyondTable.family ? window.BeyondTable : null;
  var asked = {}, n = 0;

  /** Linked to a household, so the other TVs can hear. */
  function ready() {
    try {
      if (bridge) return !!(bridge.familyLinked && bridge.familyLinked());
      return !!(window.Family && Family.linked && Family.linked() && Family.talk);
    } catch (e) { return false; }
  }

  /** One call to Beyond Family: done(err, json), err {status} when it failed or there's nobody to ask. */
  function call(method, path, body, done) {
    done = done || function () {};
    if (!ready()) { done({status: 0}); return; }
    if (bridge) {
      var id = ++n;
      asked[id] = done;
      try { bridge.family(id, method, path, body === undefined ? '' : JSON.stringify(body)); } catch (e) { delete asked[id]; done({status: 0}); }
      return;
    }
    Family.talk(method, path, body, done);
  }
  /** Google TV's answer to call n: status 200 and its JSON, or the status it failed with. */
  function answer(id, status, json) {
    var done = asked[id];
    delete asked[id];
    if (!done) return;
    var out = null;
    try { out = json ? JSON.parse(json) : {}; } catch (e) { out = {}; }
    if (status >= 200 && status < 300) done(null, out); else done({status: status, message: out && out.error});
  }

  /** A person's id in Beyond Family ('bf-<id>' on the TV), or '' for somebody who is only on this TV. */
  function member(p) {
    if (!p || p.together) return '';
    if (p.family) return String(p.family);
    var id = p.id === undefined || p.id === null ? '' : String(p.id);
    return id.indexOf('bf-') === 0 ? id.slice(3) : '';
  }
  /** A note's own name, made here so this TV's copy and everybody else's are the same note. */
  function ref() {
    var s = '', abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    for (var i = 0; i < 16; i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
    return s;
  }

  // MARK: - Notes

  function readBox() { try { var b = JSON.parse(window.localStorage.getItem(OUTBOX)); return Array.isArray(b) ? b : []; } catch (e) { return []; } }
  function writeBox(b) { try { window.localStorage.setItem(OUTBOX, JSON.stringify(b.slice(-30))); } catch (e) {} }

  /** Sends a note to the other TVs. If it can't go now it waits here for the next world to open. */
  function sendNote(world, to, from, note, sticker, id) {
    var toId = member(to);
    if (!toId || !ready()) return false;
    var body = {ref: id, to: toId, note: note, sticker: sticker};
    var fromId = member(from);
    if (fromId) body.from = fromId;
    post(world, body);
    return true;
  }
  function post(world, body) {
    call('POST', '/tv/worlds/' + world + '/notes', body, function (err) {
      // Not linked any more, or a note the house can't take (someone left the family): never try that one again.
      if (err && (err.status === 0 || err.status >= 500 || err.status === 429)) { var b = readBox(); b.push({world: world, body: body}); writeBox(b); }
    });
  }
  /** Notes that couldn't go before. */
  function flush() {
    var b = readBox();
    if (!b.length || !ready()) return;
    writeBox([]);
    for (var i = 0; i < b.length; i++) if (b[i] && b[i].world && b[i].body) post(b[i].world, b[i].body);
  }
  /** A note was read out here, so the other TVs don't pop it up again. */
  function seen(id) {
    if (id && ready()) call('POST', '/tv/worlds/notes/' + encodeURIComponent(id) + '/seen', {}, function () {});
  }

  /**
   * Puts the house's notes for one person into the notes this TV has for them: a note this TV hasn't got arrives
   * (marked read if it was read on another TV), one read on another TV is read here too. max: how many to keep.
   * {notes, changed, fresh: how many arrived unread}. Tested by tests/link.test.js.
   */
  function mergeNotes(local, remote, memberId, max) {
    var out = [], have = {}, changed = false, fresh = 0, i, n;
    local = Array.isArray(local) ? local : [];
    for (i = 0; i < local.length; i++) { n = local[i]; out.push(n); if (n && n.ref) have[n.ref] = n; }
    remote = Array.isArray(remote) ? remote : [];
    for (i = 0; i < remote.length; i++) {
      var r = remote[i];
      if (!r || r.to !== memberId || !r.id) continue;
      var mine = have[r.id];
      if (mine) { if (r.seen && !mine.seen) { mine.seen = true; changed = true; } continue; }
      out.push({from: typeof r.from === 'string' ? r.from : '', note: r.note, sticker: r.sticker, at: typeof r.at === 'number' ? r.at : 0, seen: !!r.seen, ref: r.id});
      have[r.id] = true;
      changed = true;
      if (!r.seen) fresh++;
    }
    if (changed) out.sort(function (a, b) { return (b && b.at || 0) - (a && a.at || 0); });
    return {notes: out.slice(0, max || 12), changed: changed, fresh: fresh};
  }

  // MARK: - A world from the other TVs

  /** The house's notes and saves for one world: done({notes, saves}) once they come, never if they don't. */
  function world(id, done) {
    if (!ready()) return;
    flush();
    call('GET', '/tv/worlds/' + id, undefined, function (err, json) {
      if (err || !json) return;
      done({notes: Array.isArray(json.notes) ? json.notes : [], saves: Array.isArray(json.saves) ? json.saves : []});
    });
  }
  /** Somebody's save in that world as the house last saw it, from what world() brought, or null. */
  function saveOf(house, p) {
    var id = member(p);
    if (!house || !id) return null;
    for (var i = 0; i < house.saves.length; i++) if (house.saves[i] && house.saves[i].member === id && house.saves[i].save) return house.saves[i].save;
    return null;
  }

  var timers = {};
  /** A copy of somebody's save for visits from the other TVs, a few seconds after they last changed it. */
  function saveUp(id, p, save) {
    var who = member(p);
    if (!who || !save || !ready()) return;
    var k = id + '.' + who;
    clearTimeout(timers[k]);
    var copy = {};
    for (var key in save) if (save.hasOwnProperty(key) && key !== 'notes') copy[key] = save[key];
    timers[k] = setTimeout(function () { call('POST', '/tv/worlds/' + id + '/save', {member: who, save: copy}, function () {}); }, 4000);
  }

  // MARK: - Games on two TVs

  /**
   * One game between two TVs. host(game, p, then) opens it here and waits; join(id, p, then) joins one another TV
   * opened; list(game, then) says which are waiting. A game's moves come to watch(), in order, once each.
   */
  var play = {
    host: function (game, p, then) {
      var body = {game: game}, id = member(p);
      if (id) body.member = id;
      call('POST', '/tv/play', body, then);
    },
    list: function (game, then) { call('GET', '/tv/play/open?game=' + encodeURIComponent(game), undefined, then); },
    join: function (id, p, then) {
      var body = {}, who = member(p);
      if (who) body.member = who;
      call('POST', '/tv/play/' + id + '/join', body, then);
    },
    move: function (id, move, then) { call('POST', '/tv/play/' + id + '/move', {move: move}, then || function () {}); },
    end: function (id) { call('POST', '/tv/play/' + id + '/end', {}, function () {}); },
    /**
     * Keeps asking for the game, each ask waiting up to 15 seconds for news. each(game) with every answer (its state,
     * the names, and only the moves it hasn't had). Returns stop().
     */
    watch: function (id, each) {
      var stopped = false, after = 0, misses = 0;
      function look() {
        if (stopped) return;
        call('GET', '/tv/play/' + id + '?wait=15&after=' + after, undefined, function (err, g) {
          if (stopped) return;
          if (err || !g) {
            misses++;
            if (err && (err.status === 403 || err.status === 404)) { each({state: 'over', moves: [], gone: true}); return; }
            setTimeout(look, Math.min(10000, 1000 * misses));
            return;
          }
          misses = 0;
          var moves = [];
          for (var i = 0; i < (g.moves || []).length; i++) if (g.moves[i].n > after) moves.push(g.moves[i]);
          if (moves.length) after = moves[moves.length - 1].n;
          g.moves = moves;
          each(g);
          if (g.state !== 'over') setTimeout(look, 50);
        });
      }
      look();
      return function () { stopped = true; };
    }
  };

  return {ready: ready, call: call, answer: answer, member: member, ref: ref, sendNote: sendNote, seen: seen, mergeNotes: mergeNotes,
    world: world, saveOf: saveOf, saveUp: saveUp, flush: flush, play: play};
})();
if (typeof module !== 'undefined') module.exports = Link;
