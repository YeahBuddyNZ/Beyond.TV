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

    /**
     * Must the PIN come first? Always, until it was typed in the last ten minutes. With no PIN set yet, a grown-up or
     * Family sets one first, and a kid switches to a grown-up (Kyle, 04/12/2026: Family needs one too).
     */
    static boolean locked(boolean hasPin, boolean kid, long openedAt, long now) {
        return !(openedAt > 0 && now >= openedAt && now - openedAt < OPEN_MS);
    }
}
