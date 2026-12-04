package nz.gobeyond.tv;

/** Settings for grown-ups (ADR 0098): which apps are ways out, and when the grown-up PIN comes first. */
public class LockTest {
    private static int failed, passed;

    private static void check(String name, boolean ok) {
        if (ok) passed++;
        else {
            failed++;
            System.out.println("FAIL " + name);
        }
    }

    public static void main(String[] args) {
        String own = "nz.gobeyond.tv", home = "com.google.android.apps.tv.launcherx";
        // The TV's settings, wherever they come from.
        check("android tv settings", Lock.wayOut("com.android.tv.settings", own, home));
        check("phone settings", Lock.wayOut("com.android.settings", own, home));
        check("sony settings", Lock.wayOut("com.sony.dtv.tvsettings", own, home));
        check("settings ui", Lock.wayOut("com.example.tv.settingsui", own, home));
        // The original home screens.
        check("google tv home", Lock.wayOut(home, own, home));
        check("recorded home", Lock.wayOut("com.tcl.home", own, "com.tcl.home"));
        check("older android tv home", Lock.wayOut("com.google.android.tvlauncher", own, ""));
        // Never in the way.
        check("ourselves", !Lock.wayOut(own, own, home));
        check("our remote buttons", !Lock.wayOut("nz.gobeyond.tv.keys", own, home));
        check("netflix", !Lock.wayOut("com.netflix.ninja", own, home));
        check("youtube", !Lock.wayOut("com.google.android.youtube.tv", own, home));
        check("settings provider", !Lock.wayOut("com.android.providers.settings", own, home));
        check("mediatek overlay", !Lock.wayOut("com.mediatek.overlay.tvsettings", own, home));
        check("nothing", !Lock.wayOut(null, own, home) && !Lock.wayOut("", own, home));
        // When the PIN comes first.
        long now = 50 * 60_000L;
        check("no pin, grown-up: locked (set one first)", Lock.locked(false, false, 0, now));
        check("no pin, just set: open", !Lock.locked(true, false, now - 1_000, now));
        check("no pin, kid: locked", Lock.locked(false, true, 0, now));
        check("pin, family: locked", Lock.locked(true, false, 0, now));
        check("pin, kid: locked", Lock.locked(true, true, 0, now));
        check("just typed: open", !Lock.locked(true, false, now - 60_000, now));
        check("nine minutes on: open", !Lock.locked(true, true, now - 9 * 60_000, now));
        check("ten minutes on: locked", Lock.locked(true, false, now - Lock.OPEN_MS, now));
        check("clock went back: locked", Lock.locked(true, false, now + 1, now));
        System.out.println("Lock: " + passed + " passed, " + failed + " failed");
        if (failed > 0) System.exit(1);
    }
}
