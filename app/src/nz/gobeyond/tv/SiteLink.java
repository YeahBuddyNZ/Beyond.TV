package nz.gobeyond.tv;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Beyond TV linked straight to the Beyond website (ADR 0101), with no other app. The TV says hello to
 * gobeyond.nz/api/tv/hello and gets its own secret (kept here, never shown) and a six-letter code (shown big by
 * SiteLinkActivity). A grown-up types the code on the Beyond TV card at gobeyond.nz/account/network. From then on the
 * TV asks /api/tv/settings now and then for what the family chose. First setting: the Live TV channels a kid's profile
 * may watch. Until a grown-up chooses, a kid sees only KIDS_DEFAULT.
 *
 * Same as web/sitelink.js (LG and Samsung): change one, change both. KIDS_DEFAULT is also on the website
 * (lib/tv/channels.ts), and tests/sitelink.test.js checks the three agree.
 *
 * Kept in files/site.json. Plain Java apart from the file and the Handler, so the rest of the app can ask
 * {@link #kidsOnly} from anywhere.
 */
final class SiteLink {
    private SiteLink() {}

    static final String API = "https://gobeyond.nz/api/tv";
    static final String[] KIDS_DEFAULT = {"bluey", "pbs-kids", "sesame", "numberblocks", "hey-duggee", "wiggles"};
    private static final long EVERY = 10L * 60 * 1000;
    private static final Object LOCK = new Object();
    private static volatile boolean running;

    /** An answer from the website that wasn't a yes. Status 0: it couldn't be reached at all. */
    static final class Fail extends IOException {
        final int status;

        Fail(int status, String message) {
            super(message == null ? "HTTP " + status : message);
            this.status = status;
        }
    }

    // MARK: - What this TV knows

    private static File file(Context c) { return new File(c.getFilesDir(), "site.json"); }

    static JSONObject state(Context c) {
        synchronized (LOCK) {
            try (InputStream in = new FileInputStream(file(c))) {
                return new JSONObject(new String(Family.readAll(in), StandardCharsets.UTF_8));
            } catch (Exception e) {
                return new JSONObject();
            }
        }
    }

    private static void save(Context c, JSONObject s) {
        synchronized (LOCK) {
            File f = file(c), tmp = new File(f.getPath() + ".tmp");
            try (OutputStream out = new FileOutputStream(tmp)) {
                out.write(s.toString().getBytes(StandardCharsets.UTF_8));
            } catch (IOException e) {
                return;
            }
            //noinspection ResultOfMethodCallIgnored
            tmp.renameTo(f);
        }
    }

    static boolean paired(Context c) {
        JSONObject s = state(c);
        return !s.optString("id").isEmpty() && s.optBoolean("paired");
    }

    static void forget(Context c) {
        synchronized (LOCK) {
            //noinspection ResultOfMethodCallIgnored
            file(c).delete();
        }
    }

    // MARK: - Kids' channels

    /** Ids only, once each, at most 120. Null when the site sent no list at all (nobody has chosen). */
    static List<String> cleanIds(JSONArray raw) {
        if (raw == null) return null;
        List<String> out = new ArrayList<>();
        for (int i = 0; i < raw.length() && out.size() < 120; i++) {
            String id = raw.optString(i, "");
            if (id.matches("^[a-z0-9-]{1,40}$") && !out.contains(id)) out.add(id);
        }
        return out;
    }

    /** The ids a kid may watch: what a grown-up chose on the website, else the short built-in list. */
    static List<String> kidIds(Context c) {
        JSONObject s = state(c);
        if (!paired(c)) return Arrays.asList(KIDS_DEFAULT);
        List<String> chosen = cleanIds(s.optJSONArray("kids"));
        return chosen != null ? chosen : Arrays.asList(KIDS_DEFAULT);
    }

    /** Channels ({id, name, ...}) cut to the ones a kid may watch, in the list's own order. */
    static List<String[]> kidsOnly(Context c, List<String[]> channels) {
        List<String> ids = kidIds(c);
        List<String[]> out = new ArrayList<>();
        for (String[] ch : channels) if (ids.contains(ch[LiveTvActivity.ID])) out.add(ch);
        return out;
    }

    // MARK: - Talking to the website

    private static JSONObject call(JSONObject s, String method, String path, JSONObject body) throws IOException {
        HttpURLConnection http = (HttpURLConnection) new URL(API + path).openConnection();
        try {
            http.setRequestMethod(method);
            http.setConnectTimeout(10_000);
            http.setReadTimeout(15_000);
            http.setRequestProperty("Accept", "application/json");
            http.setRequestProperty("User-Agent", "BeyondTV");
            if (!s.optString("id").isEmpty()) http.setRequestProperty("Authorization", "Bearer " + s.optString("id") + "." + s.optString("secret"));
            if (body != null) {
                byte[] bytes = body.toString().getBytes(StandardCharsets.UTF_8);
                http.setDoOutput(true);
                http.setRequestProperty("Content-Type", "application/json");
                http.setFixedLengthStreamingMode(bytes.length);
                try (OutputStream out = http.getOutputStream()) {
                    out.write(bytes);
                }
            }
            int status;
            try {
                status = http.getResponseCode();
            } catch (IOException e) {
                throw new Fail(0, String.valueOf(e));
            }
            InputStream in = status >= 400 ? http.getErrorStream() : http.getInputStream();
            String text = in == null ? "" : new String(Family.readAll(in), StandardCharsets.UTF_8);
            JSONObject json;
            try {
                json = text.isEmpty() ? new JSONObject() : new JSONObject(text);
            } catch (Exception e) {
                json = new JSONObject();
            }
            if (status < 200 || status >= 300) throw new Fail(status, json.optString("error", null));
            return json;
        } catch (Fail f) {
            throw f;
        } catch (IOException e) {
            throw new Fail(0, String.valueOf(e));
        } finally {
            http.disconnect();
        }
    }

    /** A code to show. A new TV says hello and keeps its secret; one that has an id asks where it stands. */
    static JSONObject code(Context c) throws IOException {
        JSONObject s = state(c);
        if (s.optString("id").isEmpty()) {
            try {
                JSONObject res = call(s, "POST", "/hello", new JSONObject().put("name", Family.tvName()));
                save(c, new JSONObject().put("id", res.getString("id")).put("secret", res.getString("secret")));
                return res;
            } catch (org.json.JSONException e) {
                throw new Fail(0, "an answer without an id: " + e);
            }
        }
        try {
            return sync(c);
        } catch (Fail f) {
            if (f.status != 404) throw f;
            forget(c);
            return code(c);
        }
    }

    /** One look at what the website says now. A 404 means this TV was unlinked there: it forgets. */
    static JSONObject sync(Context c) throws IOException {
        JSONObject s = state(c);
        if (s.optString("id").isEmpty()) return new JSONObject();
        JSONObject res;
        try {
            res = call(s, "GET", "/settings", null);
        } catch (Fail f) {
            if (f.status == 404) forget(c);
            throw f;
        }
        try {
            boolean was = s.optBoolean("paired");
            String before = s.optString("kids", "");
            s.put("paired", res.optBoolean("paired"));
            s.put("name", res.optString("name", ""));
            JSONArray kids = res.optBoolean("paired") ? res.optJSONArray("kidChannels") : null;
            List<String> clean = cleanIds(kids);
            if (clean == null) s.remove("kids"); else s.put("kids", new JSONArray(clean));
            save(c, s);
            if (was != res.optBoolean("paired") || !before.equals(s.optString("kids", ""))) Prefs.version++;
        } catch (org.json.JSONException ignored) {
        }
        return res;
    }

    /** Checks on the website's choices every ten minutes, from now, once this TV has been linked. */
    static void start(Context c) {
        final Context app = c.getApplicationContext();
        if (running || state(app).optString("id").isEmpty()) return;
        running = true;
        new Thread(() -> {
            try {
                while (!state(app).optString("id").isEmpty()) {
                    try {
                        sync(app);
                    } catch (Exception ignored) {
                    }
                    Thread.sleep(EVERY);
                }
            } catch (InterruptedException ignored) {
            } finally {
                running = false;
            }
        }, "beyond-site-link").start();
    }
}
