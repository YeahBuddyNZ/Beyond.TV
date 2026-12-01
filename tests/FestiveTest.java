package nz.gobeyond.tv;

import java.util.Calendar;

/** Christmas (ADR 0083): the same cases as tests/festive.test.js, so the TV and the web app agree. */
public class FestiveTest {
    private static int failed, passed;

    private static void check(String name, boolean ok) {
        if (ok) passed++;
        else {
            failed++;
            System.out.println("FAIL " + name);
        }
    }

    private static final int DEC = Calendar.DECEMBER, NOV = Calendar.NOVEMBER;

    public static void main(String[] args) {
        check("not in November", !Festive.season(NOV, 30));
        check("on from 1 December", Festive.season(DEC, 1));
        check("on Boxing Day", Festive.season(DEC, 26));
        check("off from 27 December", !Festive.season(DEC, 27));
        check("off in January", !Festive.season(Calendar.JANUARY, 1));
        check("24 sleeps on the 1st", Festive.sleeps(DEC, 1) == 24);
        check("no sleeps on the day", Festive.sleeps(DEC, 25) == 0);
        check("no countdown after", Festive.sleeps(DEC, 26) == -1);

        Object[][] want = {
            {DEC, 1, "en", false, "🎄 24 sleeps till Christmas"},
            {DEC, 24, "en", false, "🎄 One more sleep till Christmas!"},
            {DEC, 25, "en", false, "🎄 Merry Christmas!"},
            {DEC, 25, "en", true, "🎄 Meri Kirihimete! Merry Christmas"},
            {DEC, 26, "en", true, "🎁 Happy Boxing Day"},
            {DEC, 10, "de", false, "🎄 Noch 15 Mal schlafen bis Weihnachten"},
            {DEC, 10, "pt", false, "🎄 Faltam 15 noites para o Natal"},
            {DEC, 10, "es", false, "🎄 Faltan 15 noches para Navidad"},
            {DEC, 10, "ru", false, "🎄 До Рождества ночей: 15"},
            {NOV, 30, "en", false, ""}
        };
        for (Object[] w : want) {
            String got = Festive.line((Integer) w[0], (Integer) w[1], (String) w[2], (Boolean) w[3]);
            check("line " + w[1] + " " + w[2] + ": " + got, got.equals(w[4]));
        }

        int[][] b = Festive.bulbs(28);
        check("28 bulbs", b.length == 28);
        check("four colours in turn", b[0][2] == 0 && b[3][2] == 3 && b[4][2] == 0);
        check("same as festive.test.js", b[5][0] == 377 && b[5][1] == 30);
        for (int i = 0; i < 28; i++) {
            check("in the top 50 pixels", b[i][1] >= 10 && b[i][1] <= 44);
            for (float t = 0; t < 60; t += 0.37f) {
                float v = Festive.twinkle(i, t);
                if (v < 0.349f || v > 1.001f) check("twinkle in range", false);
            }
        }

        System.out.println(passed + " passed, " + failed + " failed");
        if (failed > 0) System.exit(1);
    }
}
