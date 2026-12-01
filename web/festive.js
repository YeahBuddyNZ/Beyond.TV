/*
 * Christmas on Beyond™ TV (ADR 0083): from 1 to 26 December on the TV's own clock, the home screen counts the sleeps
 * till Christmas, fairy lights hang along the top in Beyond's four colours, and Who's watching says Christmas things
 * too. Home Settings > Christmas touches turns it all off. The twin is Festive.java: change one, change both.
 * The season's art for Art mode is separate, in docs/art/seasons.json, and keeps its own dates.
 * Plain ES5.
 */
var Festive = (function () {
  'use strict';

  /** Christmas season: 1 to 26 December, both days in. */
  function season(d) { return d.getMonth() === 11 && d.getDate() <= 26; }

  /** Is it on today: the season, and nobody has turned it off. */
  function on(d) {
    var p = window.Prefs, off = p && p.festive && !p.festive();
    return !off && season(d || new Date());
  }

  /** Sleeps till Christmas: 24 on the 1st, 0 on the day, -1 outside the countdown. */
  function sleeps(d) { return d.getMonth() === 11 && d.getDate() <= 25 ? 25 - d.getDate() : -1; }

  function lang(l) { return l === 'pt' ? 0 : l === 'es' ? 2 : l === 'de' ? 3 : l === 'ru' ? 4 : 1; }

  /**
   * The countdown line for the home screen, '' outside the season. reo: English with te reo Māori on (Prefs.kupu),
   * which says "Meri Kirihimete" on the day.
   */
  function line(d, language, reo) {
    if (!season(d)) return '';
    var n = sleeps(d), i = lang(language), w;
    if (d.getDate() === 26) {
      w = ['Bom dia depois do Natal', 'Happy Boxing Day', 'Feliz día después de Navidad', 'Schönen zweiten Weihnachtstag', 'Хорошего дня после Рождества'];
      return '🎁 ' + w[i];
    }
    if (n === 0) {
      w = ['Feliz Natal!', reo ? 'Meri Kirihimete! Merry Christmas' : 'Merry Christmas!', '¡Feliz Navidad!', 'Frohe Weihnachten!', 'С Рождеством!'];
      return '🎄 ' + w[i];
    }
    if (n === 1) {
      w = ['Só mais uma noite até o Natal!', 'One more sleep till Christmas!', '¡Solo una noche más hasta Navidad!',
        'Nur noch einmal schlafen bis Weihnachten!', 'До Рождества осталась одна ночь!'];
      return '🎄 ' + w[i];
    }
    w = ['Faltam ' + n + ' noites para o Natal', n + ' sleeps till Christmas', 'Faltan ' + n + ' noches para Navidad',
      'Noch ' + n + ' Mal schlafen bis Weihnachten', 'До Рождества ночей: ' + n];
    return '🎄 ' + w[i];
  }

  /**
   * The fairy lights along the top of the home screen: count bulbs on a wire that dips between hooks, as
   * [{x, y, c}] in 1920 x 1080 (c: 0 to 3, Beyond's four dots). The same on every platform (HomeView draws them too).
   */
  function bulbs(count) {
    var out = [], hooks = 6, span = 1920 / hooks;
    for (var i = 0; i < count; i++) {
      var x = (i + 0.5) * 1920 / count, t = (x % span) / span;
      out.push({x: Math.round(x), y: Math.round(10 + 34 * 4 * t * (1 - t)), c: i % 4});
    }
    return out;
  }

  /** How bright bulb i is at time t (seconds), 0.35 to 1: each twinkles slowly on its own beat, never flashing. */
  function twinkle(i, t) { return 0.675 + 0.325 * Math.sin(t * (0.9 + (i % 5) * 0.23) + i * 1.7); }

  return {season: season, on: on, sleeps: sleeps, line: line, bulbs: bulbs, twinkle: twinkle};
})();
