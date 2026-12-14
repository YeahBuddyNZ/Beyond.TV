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
        // What a kid may open by themselves (ADR 0109): YouTube Kids, never YouTube, never a browser or the Play Store.
        check("kid: youtube kids", Lock.kidApp("com.google.android.youtube.tvkids"));
        check("kid: netflix", Lock.kidApp("com.netflix.ninja"));
        check("kid: disney+", Lock.kidApp("com.disney.disneyplus"));
        check("kid: tvnz+", Lock.kidApp("nz.co.tvnz.ondemand.play"));
        check("kid: not youtube", !Lock.kidApp("com.google.android.youtube.tv"));
        check("kid: not youtube music", !Lock.kidApp("com.google.android.youtube.tvmusic"));
        for (String browser : new String[] {"com.android.chrome", "org.mozilla.tv.firefox", "com.phlox.tvwebbrowser", "com.opera.browser",
                "com.cloudmosa.puffinTV", "com.android.vending", "com.google.android.katniss", "com.google.android.videos",
                "com.sony.dtv.browser", "com.amazon.cloud9", "com.microsoft.emmx", "com.brave.browser", "com.duckduckgo.mobile.android"})
            check("kid: not " + browser, !Lock.kidApp(browser) && !Lock.teenApp(browser));
        check("teen: youtube", Lock.teenApp("com.google.android.youtube.tv"));
        check("teen: youtube kids too", Lock.teenApp("com.google.android.youtube.tvkids"));
        check("nothing is a kid app", !Lock.kidApp(null) && !Lock.teenApp(null) && !Lock.kidApp(""));
        // Links in Beyond TV's own pages never leave for another app (ADR 0109).
        check("web: youtube logo in the player", !Lock.keepIn("https://www.youtube.com/watch?v=abc", true, false));
        check("web: youtube app link", !Lock.keepIn("vnd.youtube:abc", true, false));
        check("web: intent link", !Lock.keepIn("intent://www.youtube.com/watch#Intent;package=com.google.android.youtube.tv;end", true, false));
        check("web: intent link in a frame", !Lock.keepIn("intent://x#Intent;end", false, false));
        check("web: play store", !Lock.keepIn("market://details?id=com.android.chrome", true, false));
        check("web: any page", !Lock.keepIn("https://www.google.com/", true, false));
        check("web: a look-alike host", !Lock.keepIn("https://127.0.0.1.evil.example/", true, false));
        check("web: nothing", !Lock.keepIn(null, true, false));
        check("web: the player's own frame", Lock.keepIn("https://www.youtube-nocookie.com/embed/abc", false, false));
        check("web: a redirect", Lock.keepIn("https://www.youtube.com/embed/abc", true, true));
        check("web: our games", Lock.keepIn("file:///android_asset/web/table.html#x", true, false));
        check("web: the music relay", Lock.keepIn("http://127.0.0.1:8123/?tv", true, false));
        check("web: about blank", Lock.keepIn("about:blank", true, false));
        System.out.println("Lock: " + passed + " passed, " + failed + " failed");
        if (failed > 0) System.exit(1);
    }
}
