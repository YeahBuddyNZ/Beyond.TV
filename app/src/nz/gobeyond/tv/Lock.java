package nz.gobeyond.tv;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Settings for grown-ups (ADR 0098): the rules, with nothing from Android so tests/LockTest.java runs them anywhere.
 * The ways out of Beyond TV (its own Settings, the TV's settings and Developer options, the TV's original home screen)
 * need the grown-up PIN, whoever is watching, Family included. With none set yet, a grown-up sets one first; a kid
 * switches to a grown-up. After the PIN they stay open for ten minutes, until somebody else is picked.
 */
final class Lock {
    private Lock() {}

    /** How long the PIN keeps settings open. */
    static final long OPEN_MS = 10 * 60_000L;

    /** The TV's settings apps, by name (Sony, TCL, Hisense and plain Android TV all end like this). */
    private static final Pattern SETTINGS = Pattern.compile("(^|\\.)(tv)?settings(ui)?$|\\.tvsettings(\\.|$)|^com\\.android\\.tv\\.settings");

    /** Home screens a TV may come with: opening one is going back to the original. */
    private static final Set<String> HOMES = new HashSet<>(Arrays.asList(
            "com.google.android.apps.tv.launcherx", "com.google.android.tvlauncher", "com.google.android.leanbacklauncher",
            "com.google.android.tungsten.setupwraith", "com.android.tv.launcher", "com.amazon.tv.launcher"));

    /** Overlays and helpers that only look like settings: never in the way. */
    private static final Set<String> NEVER = new HashSet<>(Arrays.asList(
            "com.mediatek.overlay.tvsettings", "com.android.providers.settings", "com.android.settings.intelligence"));

    /** Does opening this app leave Beyond TV for the TV's settings or its original home screen? */
    static boolean wayOut(String pkg, String ownPkg, String originalHomePkg) {
        if (pkg == null || pkg.isEmpty() || pkg.equals(ownPkg) || pkg.startsWith(ownPkg + ".") || NEVER.contains(pkg)) return false;
        if (HOMES.contains(pkg) || pkg.equals(originalHomePkg)) return true;
        return SETTINGS.matcher(pkg).find();
    }

    // MARK: - What a kid may open (ADR 0109)

    /** Apps a kids' profile keeps on its shelf, by package. YouTube Kids, never YouTube itself, and no browser. */
    private static final Pattern KID_APPS = Pattern.compile("youtube\\.tvkids|disney|netflix|plex|abc.*kids|tvnz|nick|cartoon|pbskids|kidoodle|sesame",
            Pattern.CASE_INSENSITIVE);
    /** What a teen gets on top of the kids' apps: YouTube itself (13 is its own minimum age) and music. */
    private static final Pattern TEEN_APPS = Pattern.compile("youtube|spotify|music|tidal|soundcloud", Pattern.CASE_INSENSITIVE);

    static boolean kidApp(String pkg) { return pkg != null && KID_APPS.matcher(pkg).find(); }

    /** A teen's shelf: the kids' apps plus YouTube and music. */
    static boolean teenApp(String pkg) { return kidApp(pkg) || pkg != null && TEEN_APPS.matcher(pkg).find(); }

    /**
     * Beyond TV's own web pages (games, Live TV, karaoke, Ask): may this navigation load in place? Nothing a page does
     * may hand a link to another app, so YouTube's "Watch on YouTube" or a link in a page can't open the YouTube app or
     * the TV's browser (ADR 0109). Loads inside a frame (YouTube's player) and redirects stay; our own pages stay; any
     * other page, and anything that isn't a web address (intent:, vnd.youtube:, market:), is dropped: nothing opens.
     */
    static boolean keepIn(String url, boolean mainFrame, boolean redirect) {
        if (url == null) return false;
        String u = url.trim().toLowerCase(java.util.Locale.ROOT);
        boolean web = u.startsWith("http://") || u.startsWith("https://");
        if (u.startsWith("file:") || u.startsWith("about:") || u.startsWith("data:") || u.startsWith("blob:")) return true;
        if (!web) return false;
        if (!mainFrame || redirect) return true;
        String host = u.substring(u.indexOf("//") + 2);
        int end = host.length();
        for (char ch : new char[] {'/', '?', '#', ':'}) {
            int at = host.indexOf(ch);
            if (at >= 0 && at < end) end = at;
        }
        host = host.substring(0, end);
        return host.equals("127.0.0.1") || host.equals("localhost");
    }

    /**
     * Must the PIN come first? Always, until it was typed in the last ten minutes. With no PIN set yet, a grown-up or
     * Family sets one first, and a kid switches to a grown-up (Kyle, 04/12/2026: Family needs one too).
     */
    static boolean locked(boolean hasPin, boolean kid, long openedAt, long now) {
        return !(openedAt > 0 && now >= openedAt && now - openedAt < OPEN_MS);
    }
}
