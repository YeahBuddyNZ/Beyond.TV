package nz.gobeyond.tv;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Set up from your phone (ADR 0092) without a TV: what the phone's form may change (and what it may not), the state
 * the phone is shown, and the door: GET and POST /design only with the code, only where the screen offers a design.
 */
public class PhoneDesignTest {
    private static int failed, passed;

    private static void check(String name, boolean ok) {
        if (ok) passed++;
        else {
            failed++;
            System.out.println("FAIL " + name);
        }
    }

    private static final List<String> TOWNS = Arrays.asList("Auckland", "Nelson", "Whangārei");
    private static final Set<String> APPS = new HashSet<>(Arrays.asList("com.netflix.ninja", "com.google.android.youtube.tv", "nz.co.tvnz.ondemand.tv", "com.disney.disneyplus"));

    private static int call(String method, String address, String body, StringBuilder text) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(address).openConnection();
        c.setRequestMethod(method);
        c.setConnectTimeout(3000);
        c.setReadTimeout(5000);
        if (body != null) {
            byte[] b = body.getBytes(StandardCharsets.UTF_8);
            c.setDoOutput(true);
            c.setFixedLengthStreamingMode(b.length);
            try (OutputStream o = c.getOutputStream()) { o.write(b); }
        }
        int code = c.getResponseCode();
        InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        if (in != null) {
            byte[] buf = new byte[4096];
            for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n);
        }
        if (text != null) text.append(b.toString("UTF-8"));
        return code;
    }

    public static void main(String[] args) throws Exception {
        // The form: everything it may change.
        PhoneDesign d = PhoneDesign.read("theme=dark&saver=art&town=Nelson&weather=0&kupu=1&festive=0&sounds=1"
                + "&shelf=" + "com.netflix.ninja%2Ccom.google.android.youtube.tv", TOWNS, APPS, 8);
        check("reads the theme", d != null && "dark".equals(d.theme));
        check("reads the screensaver", "art".equals(d.saver));
        check("reads the town", "Nelson".equals(d.town));
        check("reads the switches", Boolean.FALSE.equals(d.weather) && Boolean.TRUE.equals(d.kupu)
                && Boolean.FALSE.equals(d.festive) && Boolean.TRUE.equals(d.sounds));
        check("reads the shelf in order", Arrays.asList("com.netflix.ninja", "com.google.android.youtube.tv").equals(d.shelf));

        // Only what the TV offered.
        PhoneDesign odd = PhoneDesign.read("theme=purple&saver=adverts&town=Sydney&weather=yes"
                + "&shelf=com.evil.app%2Ccom.netflix.ninja%2Ccom.netflix.ninja", TOWNS, APPS, 8);
        check("drops a made-up theme", odd != null && odd.theme == null);
        check("drops a made-up screensaver", odd.saver == null);
        check("drops a town the TV doesn't know", odd.town == null);
        check("drops a switch that isn't 1 or 0", odd.weather == null);
        check("drops apps the shelf can't hold, and repeats", Arrays.asList("com.netflix.ninja").equals(odd.shelf));
        check("nothing usable is null", PhoneDesign.read("theme=purple&shelf=com.evil.app", TOWNS, APPS, 8) == null);
        check("an empty form is null", PhoneDesign.read("", TOWNS, APPS, 8) == null);
        PhoneDesign two = PhoneDesign.read("shelf=com.netflix.ninja%2Ccom.google.android.youtube.tv%2Cnz.co.tvnz.ondemand.tv", TOWNS, APPS, 2);
        check("no more apps than the shelf holds", two != null && two.shelf.size() == 2);
        PhoneDesign macron = PhoneDesign.read("town=Whang%C4%81rei", TOWNS, APPS, 8);
        check("a town with a macron", macron != null && "Whangārei".equals(macron.town));

        // A town found with the phone's search comes with where it is.
        PhoneDesign found = PhoneDesign.read("town=Cambridge&lat=-37.89&lon=175.47", TOWNS, APPS, 8);
        check("a searched town with its place", found != null && "Cambridge".equals(found.town)
                && "-37.8900".equals(found.latitude) && "175.4700".equals(found.longitude));
        check("a listed town needs no place", d.latitude == null);
        check("a searched town without a place is dropped", PhoneDesign.read("town=Cambridge", TOWNS, APPS, 8) == null);
        check("a place off the globe is dropped", PhoneDesign.read("town=Cambridge&lat=-137&lon=175", TOWNS, APPS, 8) == null);
        check("a place that isn't a number is dropped", PhoneDesign.read("town=Cambridge&lat=1e3&lon=175", TOWNS, APPS, 8) == null);
        check("a name with tags is dropped", PhoneDesign.read("town=%3Cb%3E&lat=1&lon=2", TOWNS, APPS, 8) == null);
        check("Te Awamutu with a space", PhoneDesign.read("town=Te%20Awamutu&lat=-38.0&lon=175.3", TOWNS, APPS, 8) != null);

        // What the phone is shown.
        List<String[]> apps = new ArrayList<>();
        apps.add(new String[] {"com.netflix.ninja", "Netflix", "netflix"});
        apps.add(new String[] {"x.y", "Say \"hi\" </script>"});
        String state = PhoneDesign.state("auto", "family", "Nelson", true, false, true, true, TOWNS, apps,
                new HashSet<>(Arrays.asList("com.netflix.ninja")), 8, "");
        check("state names the country for the search", PhoneDesign.state("auto", "family", "Nelson", true, false, true, true,
                TOWNS, apps, new HashSet<>(), 8, "", "NZ").contains("\"country\":\"NZ\""));
        check("state has the look", state.contains("\"theme\":\"auto\"") && state.contains("\"saver\":\"family\""));
        check("state has the switches", state.contains("\"weather\":true") && state.contains("\"kupu\":false"));
        check("state marks the shelf", state.contains("{\"id\":\"com.netflix.ninja\",\"name\":\"Netflix\",\"key\":\"netflix\",\"on\":true}")
                && state.contains("\"on\":false"));
        check("an app without a key has an empty one", state.contains("\"key\":\"\",\"on\":false"));
        check("state escapes quotes and tags", state.contains("Say \\\"hi\\\" \\u003c/script\\u003e"));

        // Apps by name, as gobeyond.nz/tv/design calls them.
        check("Netflix by its package", "netflix".equals(PhoneDesign.keyOf("com.netflix.ninja", "Netflix")));
        check("TVNZ+ by its name", "tvnz".equals(PhoneDesign.keyOf("nz.co.tvnz.ondemand.tv", "TVNZ+")));
        check("Prime Video by its name", "prime".equals(PhoneDesign.keyOf("com.amazon.amazonvideo.livingroom", "Prime Video")));
        check("Sky Go, not Sky Sport Now", "skygo".equals(PhoneDesign.keyOf("nz.co.skygo", "Sky Go"))
                && "skysportnow".equals(PhoneDesign.keyOf("com.sky.sportnow", "Sky Sport Now")));
        check("an app the website doesn't offer", "".equals(PhoneDesign.keyOf("com.example.game", "Snake")));

        // The door.
        final List<String> applied = new ArrayList<>();
        PhotoDrop door = new PhotoDrop("<html>phone page</html>".getBytes(StandardCharsets.UTF_8), "7310", new PhotoDrop.Sink() {
            @Override public boolean save(byte[] picture, boolean art, String by) { return false; }
            @Override public String names() { return "[]"; }
            @Override public String design() { return "{\"ok\":true}"; }
            @Override public boolean apply(String form) {
                if (PhoneDesign.read(form, TOWNS, APPS, 8) == null) return false;
                applied.add(form);
                return true;
            }
        });
        door.start();
        String base = "http://127.0.0.1:" + door.port();
        check("the page needs no code", call("GET", base + "/", null, null) == 200);
        check("state needs the code", call("GET", base + "/design?c=1111", null, null) == 403);
        StringBuilder got = new StringBuilder();
        check("state with the code", call("GET", base + "/design?c=7310", null, got) == 200 && got.toString().equals("{\"ok\":true}"));
        check("send needs the code", call("POST", base + "/design?c=1111", "theme=dark", null) == 403 && applied.isEmpty());
        check("send with the code", call("POST", base + "/design?c=7310", "theme=dark", null) == 200 && applied.size() == 1);
        check("nothing usable is refused", call("POST", base + "/design?c=7310", "theme=purple", null) == 400 && applied.size() == 1);
        StringBuilder big = new StringBuilder();
        while (big.length() <= PhotoDrop.MOST_FORM) big.append("theme=dark&");
        check("too big a form is refused", call("POST", base + "/design?c=7310", big.toString(), null) == 413 && applied.size() == 1);
        door.close();

        // Family photos' door has no design: /design isn't there.
        PhotoDrop photos = new PhotoDrop("<html>photos</html>".getBytes(StandardCharsets.UTF_8), "4821", new PhotoDrop.Sink() {
            @Override public boolean save(byte[] picture, boolean art, String by) { return true; }
            @Override public String names() { return "[]"; }
        });
        photos.start();
        check("photos' door has no design", call("GET", "http://127.0.0.1:" + photos.port() + "/design?c=4821", null, null) == 404);
        photos.close();

        System.out.println("PhoneDesignTest: " + passed + " passed, " + failed + " failed");
        if (failed > 0) System.exit(1);
    }
}
