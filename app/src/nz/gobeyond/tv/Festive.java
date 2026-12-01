package nz.gobeyond.tv;

import java.util.Calendar;

/**
 * Christmas on Beyond™ TV (ADR 0083): from 1 to 26 December on the TV's own clock, the home screen counts the sleeps
 * till Christmas, fairy lights hang along the top in Beyond's four colours, and Who's watching says Christmas things
 * too. Home Settings > Christmas touches turns it all off (Prefs.festive). Plain Java with no Android in it, so CI runs
 * it (tests/FestiveTest.java). The twin is web/festive.js: change one, change both.
 */
final class Festive {
    private Festive() {}

    /** Christmas season: 1 to 26 December, both days in. month is 0 to 11, day 1 to 31. */
    static boolean season(int month, int day) { return month == Calendar.DECEMBER && day <= 26; }

    static boolean season(long now) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(now);
        return season(c.get(Calendar.MONTH), c.get(Calendar.DAY_OF_MONTH));
    }

    /** Sleeps till Christmas: 24 on the 1st, 0 on the day, -1 outside the countdown. */
    static int sleeps(int month, int day) { return month == Calendar.DECEMBER && day <= 25 ? 25 - day : -1; }

    private static int lang(String l) {
        return "pt".equals(l) ? 0 : "es".equals(l) ? 2 : "de".equals(l) ? 3 : "ru".equals(l) ? 4 : 1;
    }

    /** The countdown line for the home screen, "" outside the season. reo: English with te reo Māori on (Prefs.kupu). */
    static String line(int month, int day, String language, boolean reo) {
        if (!season(month, day)) return "";
        int n = sleeps(month, day), i = lang(language);
        if (day == 26) {
            return "🎁 " + new String[] {"Bom dia depois do Natal", "Happy Boxing Day", "Feliz día después de Navidad",
                "Schönen zweiten Weihnachtstag", "Хорошего дня после Рождества"}[i];
        }
        if (n == 0) {
            return "🎄 " + new String[] {"Feliz Natal!", reo ? "Meri Kirihimete! Merry Christmas" : "Merry Christmas!",
                "¡Feliz Navidad!", "Frohe Weihnachten!", "С Рождеством!"}[i];
        }
        if (n == 1) {
            return "🎄 " + new String[] {"Só mais uma noite até o Natal!", "One more sleep till Christmas!",
                "¡Solo una noche más hasta Navidad!", "Nur noch einmal schlafen bis Weihnachten!",
                "До Рождества осталась одна ночь!"}[i];
        }
        return "🎄 " + new String[] {"Faltam " + n + " noites para o Natal", n + " sleeps till Christmas",
            "Faltan " + n + " noches para Navidad", "Noch " + n + " Mal schlafen bis Weihnachten", "До Рождества ночей: " + n}[i];
    }

    static String line(long now, String language, boolean reo) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(now);
        return line(c.get(Calendar.MONTH), c.get(Calendar.DAY_OF_MONTH), language, reo);
    }

    /**
     * The fairy lights along the top of the home screen: count bulbs on a wire that dips between hooks, as
     * {x, y, colour 0 to 3} in 1920 x 1080. Worked out once, never per frame. Same as Festive.bulbs in festive.js.
     */
    static int[][] bulbs(int count) {
        int[][] out = new int[count][];
        int hooks = 6;
        double span = 1920.0 / hooks;
        for (int i = 0; i < count; i++) {
            double x = (i + 0.5) * 1920 / count, t = (x % span) / span;
            out[i] = new int[] {(int) Math.round(x), (int) Math.round(10 + 34 * 4 * t * (1 - t)), i % 4};
        }
        return out;
    }

    /** How bright bulb i is at time t (seconds), 0.35 to 1: each twinkles slowly on its own beat, never flashing. */
    static float twinkle(int i, float t) {
        return (float) (0.675 + 0.325 * Math.sin(t * (0.9 + (i % 5) * 0.23) + i * 1.7));
    }
}
