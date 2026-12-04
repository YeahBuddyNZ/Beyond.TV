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
    /** Set with a town the phone searched for (not on the TV's list): where it is, as "-37.8833". */
    String latitude, longitude;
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
        else if (placeName(v)) {
            // A town found with the phone's search (any place, not only the list) comes with where it is.
            String lat = coordinate(PhotoDrop.param(form, "lat"), 90), lon = coordinate(PhotoDrop.param(form, "lon"), 180);
            if (lat != null && lon != null) { d.town = v; d.latitude = lat; d.longitude = lon; any = true; }
        }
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

    /** A place's name as the search gives it: letters (macrons too), spaces and a little punctuation, up to 60. */
    static boolean placeName(String v) {
        if (v == null || v.trim().isEmpty() || v.length() > 60) return false;
        for (int i = 0; i < v.length(); i++) {
            char c = v.charAt(i);
            if (!Character.isLetter(c) && " -'.,()".indexOf(c) < 0) return false;
        }
        return true;
    }

    /** A latitude (most 90) or longitude (most 180) in decimal degrees, to four places; null if it isn't one. */
    static String coordinate(String v, int most) {
        if (v == null || !v.matches("-?\\d{1,3}(\\.\\d{1,8})?")) return null;
        double d = Double.parseDouble(v);
        return Math.abs(d) <= most ? String.format(java.util.Locale.US, "%.4f", d) : null;
    }

    private static Boolean flag(String form, String name) {
        String v = PhotoDrop.param(form, name);
        return "1".equals(v) ? Boolean.TRUE : "0".equals(v) ? Boolean.FALSE : null;
    }

    private static boolean contains(String[] list, String v) {
        for (String s : list) if (s.equals(v)) return true;
        return false;
    }

    // MARK: - Kids, behind the grown-up PIN (ADR 0099)

    /** Most kids one send may change: more than any house has, so a made-up form can't grow without end. */
    static final int MOST_KIDS = 12;

    /**
     * One kid's rules, the same four things as the TV's own page (WhoActivity.kidRules, ADR 0095): screen time a day
     * (ScreenTime.CHOICES), bedtime (ScreenTime.BEDTIMES), Live TV (kids' channels or off), and their apps. apps null:
     * the TV picks the kids' apps by itself; auto: what it would pick, for the phone to show.
     */
    static final class Kid {
        String id, name = "";
        int time, bed;
        boolean live = true;
        List<String> apps, auto = new ArrayList<>();
    }

    /**
     * Is this the grown-up PIN? "ok" when it matches the one on the TV; "new" when the TV has none yet and the phone
     * picked four numbers, which become it; otherwise "wrong".
     */
    static String pinCheck(String saved, String typed) {
        if (typed == null || !typed.matches("[0-9]{4}")) return "wrong";
        if (saved == null || saved.isEmpty()) return "new";
        return saved.equals(typed) ? "ok" : "wrong";
    }

    /**
     * The kids' part of the phone's form: kids=2&k0=p3&k0t=60&k0b=1200&k0l=1&k0a=pkg,pkg&k1=... (k0a=auto lets the TV
     * pick). A kid the TV doesn't have, or a time or bedtime it doesn't offer, drops that kid whole; apps the TV
     * doesn't have are dropped one by one. kids: the ids of the kids on this TV; apps: the packages it can open.
     */
    static List<Kid> readKids(String form, Set<String> kids, Set<String> apps) {
        List<Kid> out = new ArrayList<>();
        if (form == null) return out;
        int n;
        try {
            n = Math.min(Integer.parseInt(PhotoDrop.param(form, "kids")), MOST_KIDS);
        } catch (NumberFormatException e) {
            return out;
        }
        Set<String> seen = new java.util.HashSet<>();
        for (int i = 0; i < n; i++) {
            String id = PhotoDrop.param(form, "k" + i);
            if (!kids.contains(id) || !seen.add(id)) continue;
            Integer time = number(PhotoDrop.param(form, "k" + i + "t")), bed = number(PhotoDrop.param(form, "k" + i + "b"));
            Boolean live = flag(form, "k" + i + "l");
            if (time == null || !contains(ScreenTime.CHOICES, time) || bed == null || !contains(ScreenTime.BEDTIMES, bed) || live == null) continue;
            Kid k = new Kid();
            k.id = id;
            k.time = time;
            k.bed = bed;
            k.live = live;
            String a = PhotoDrop.param(form, "k" + i + "a");
            if (!"auto".equals(a)) {
                Set<String> picked = new LinkedHashSet<>();
                for (String p : a.split(",")) if (apps.contains(p.trim())) picked.add(p.trim());
                k.apps = new ArrayList<>(picked);
            }
            out.add(k);
        }
        return out;
    }

    /**
     * What the phone sees once the PIN is right: the choices, the apps a kid could have ({package, name}) and each kid
     * as they are now. newPin: the TV has no grown-up PIN yet, so the phone's becomes it.
     */
    static String kidsState(boolean newPin, List<Kid> kids, List<String[]> apps) {
        StringBuilder b = new StringBuilder("{\"ok\":true,\"newPin\":").append(newPin).append(",\"times\":[");
        for (int i = 0; i < ScreenTime.CHOICES.length; i++) b.append(i == 0 ? "" : ",").append(ScreenTime.CHOICES[i]);
        b.append("],\"beds\":[");
        for (int i = 0; i < ScreenTime.BEDTIMES.length; i++) b.append(i == 0 ? "" : ",").append(ScreenTime.BEDTIMES[i]);
        b.append("],\"apps\":[");
        for (int i = 0; i < apps.size(); i++) {
            b.append(i == 0 ? "" : ",").append("{\"id\":").append(quote(apps.get(i)[0])).append(",\"name\":").append(quote(apps.get(i)[1])).append('}');
        }
        b.append("],\"kids\":[");
        for (int i = 0; i < kids.size(); i++) {
            Kid k = kids.get(i);
            b.append(i == 0 ? "" : ",").append("{\"id\":").append(quote(k.id)).append(",\"name\":").append(quote(k.name))
                    .append(",\"time\":").append(k.time).append(",\"bed\":").append(k.bed).append(",\"live\":").append(k.live)
                    .append(",\"apps\":").append(k.apps == null ? "null" : list(k.apps)).append(",\"auto\":").append(list(k.auto)).append('}');
        }
        return b.append("]}").toString();
    }

    /** The home screen's state with what the kids' part needs before the PIN: is there a PIN yet, and how many kids. */
    static String withKids(String state, boolean pin, int kids) {
        return state.substring(0, state.length() - 1) + ",\"pin\":" + pin + ",\"kidCount\":" + kids + "}";
    }

    private static String list(List<String> l) {
        StringBuilder b = new StringBuilder("[");
        for (int i = 0; i < l.size(); i++) b.append(i == 0 ? "" : ",").append(quote(l.get(i)));
        return b.append(']').toString();
    }

    private static Integer number(String v) {
        try {
            return Integer.parseInt(v);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static boolean contains(int[] list, int v) {
        for (int x : list) if (x == v) return true;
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
        return state(theme, saver, town, weather, kupu, festive, sounds, towns, apps, onShelf, most, tv, "");
    }

    /** country: the TV's two-letter country (tmdb_region), so the phone's town search only finds places there. */
    static String state(String theme, String saver, String town, boolean weather, boolean kupu, boolean festive, boolean sounds,
                        List<String> towns, List<String[]> apps, Set<String> onShelf, int most, String tv, String country) {
        StringBuilder b = new StringBuilder("{\"ok\":true");
        b.append(",\"tv\":").append(quote(tv));
        b.append(",\"theme\":").append(quote(theme)).append(",\"saver\":").append(quote(saver)).append(",\"town\":").append(quote(town));
        b.append(",\"weather\":").append(weather).append(",\"kupu\":").append(kupu).append(",\"festive\":").append(festive)
                .append(",\"sounds\":").append(sounds).append(",\"most\":").append(most).append(",\"country\":").append(quote(country));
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
