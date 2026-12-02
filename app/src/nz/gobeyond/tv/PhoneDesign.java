package nz.gobeyond.tv;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Set up from your phone (ADR 0092): what the phone may change on the home screen, and the checks on it. The phone
 * sends a form (theme=dark&saver=art&weather=1&town=Nelson&shelf=a,b,c); anything not on these lists is dropped, so a
 * phone can only pick from what the TV offered. Plain Java, no Android: tests/PhoneDesignTest.java runs it.
 */
final class PhoneDesign {
    static final String[] THEMES = {"auto", "light", "dark"};
    static final String[] SAVERS = {"auto", "art", "photos", "family"};

    /** What the phone chose; null (or an empty shelf list) where it left something as it was. */
    String theme, saver, town;
    Boolean weather, kupu, festive, sounds;
    List<String> shelf;

    /**
     * Reads the phone's form. towns: the names the TV offers (SetupActivity.CITIES); apps: the packages the shelf can
     * hold (HomeApps.shelfCandidates); most: the shelf's size. Null if there is nothing at all it can use.
     */
    static PhoneDesign read(String form, List<String> towns, Set<String> apps, int most) {
        if (form == null) return null;
        PhoneDesign d = new PhoneDesign();
        boolean any = false;
        String v = PhotoDrop.param(form, "theme");
        if (contains(THEMES, v)) { d.theme = v; any = true; }
        v = PhotoDrop.param(form, "saver");
        if (contains(SAVERS, v)) { d.saver = v; any = true; }
        v = PhotoDrop.param(form, "town");
        if (towns.contains(v)) { d.town = v; any = true; }
        d.weather = flag(form, "weather");
        d.kupu = flag(form, "kupu");
        d.festive = flag(form, "festive");
        d.sounds = flag(form, "sounds");
        any |= d.weather != null || d.kupu != null || d.festive != null || d.sounds != null;
        if (!PhotoDrop.param(form, "shelf").isEmpty()) {
            Set<String> picked = new LinkedHashSet<>();
            for (String p : PhotoDrop.param(form, "shelf").split(",")) {
                if (apps.contains(p.trim()) && picked.size() < most) picked.add(p.trim());
            }
            if (!picked.isEmpty()) {
                d.shelf = new ArrayList<>(picked);
                any = true;
            }
        }
        return any ? d : null;
    }

    private static Boolean flag(String form, String name) {
        String v = PhotoDrop.param(form, name);
        return "1".equals(v) ? Boolean.TRUE : "0".equals(v) ? Boolean.FALSE : null;
    }

    private static boolean contains(String[] list, String v) {
        for (String s : list) if (s.equals(v)) return true;
        return false;
    }

    // MARK: - Apps by name

    /**
     * The apps gobeyond.nz/tv/design offers, by key, and what finds each on a TV: its package or its name. Same keys
     * as APPS in the website's lib/tv-design.ts.
     */
    static final String[][] KEYS = {
            {"netflix", "com\\.netflix\\.ninja"}, {"youtube", "com\\.google\\.android\\.youtube\\.tv"},
            {"prime", "com\\.amazon\\.amazonvideo\\.livingroom|prime video"}, {"disney", "com\\.disney\\.disneyplus"},
            {"appletv", "com\\.apple\\.atve\\."}, {"paramount", "com\\.cbs\\.ott|paramount\\+"},
            {"spotify", "com\\.spotify\\.tv"}, {"tvnz", "tvnz"}, {"threenow", "threenow"},
            {"neon", "neon|nz\\.co\\.lightbox"}, {"skygo", "sky ?go\\b|nz\\.co\\.skygo"},
            {"skysportnow", "sky ?sport ?now"}, {"freeview", "freeview"}, {"plex", "plex"}};

    /** The key of an app on the TV ({package, name}), or "" if the website doesn't offer it. */
    static String keyOf(String pkg, String name) {
        String both = (pkg + " " + name).toLowerCase(java.util.Locale.ROOT);
        for (String[] k : KEYS) {
            if (java.util.regex.Pattern.compile(k[1]).matcher(both).find()) return k[0];
        }
        return "";
    }

    // MARK: - What the phone sees

    /**
     * The home screen as it is now, for the phone's page. apps: {package, name, key} in the order to show them (the
     * shelf's first, in its order); key is the app's name on gobeyond.nz/tv/design (KEYS), empty for any other app;
     * onShelf: which of them are on it.
     */
    static String state(String theme, String saver, String town, boolean weather, boolean kupu, boolean festive, boolean sounds,
                        List<String> towns, List<String[]> apps, Set<String> onShelf, int most, String tv) {
        StringBuilder b = new StringBuilder("{\"ok\":true");
        b.append(",\"tv\":").append(quote(tv));
        b.append(",\"theme\":").append(quote(theme)).append(",\"saver\":").append(quote(saver)).append(",\"town\":").append(quote(town));
        b.append(",\"weather\":").append(weather).append(",\"kupu\":").append(kupu).append(",\"festive\":").append(festive)
                .append(",\"sounds\":").append(sounds).append(",\"most\":").append(most);
        b.append(",\"towns\":[");
        for (int i = 0; i < towns.size(); i++) b.append(i == 0 ? "" : ",").append(quote(towns.get(i)));
        b.append("],\"apps\":[");
        for (int i = 0; i < apps.size(); i++) {
            String[] a = apps.get(i);
            b.append(i == 0 ? "" : ",").append("{\"id\":").append(quote(a[0])).append(",\"name\":").append(quote(a[1]))
                    .append(",\"key\":").append(quote(a.length > 2 ? a[2] : "")).append(",\"on\":").append(onShelf.contains(a[0])).append('}');
        }
        return b.append("]}").toString();
    }

    static String quote(String s) {
        if (s == null) return "\"\"";
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 0x20 || c == '<' || c == '>' || c == '&' || c == 0x2028 || c == 0x2029) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }
}
