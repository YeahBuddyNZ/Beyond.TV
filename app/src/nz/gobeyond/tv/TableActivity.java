package nz.gobeyond.tv;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Board and card games against the robots (ADR 0024): Ludo, Sheep, Penguin, Volcano, and Snap. The games are the same
 * files LG and Samsung run (web/table.js, ludo.js, snap.js), which build.sh puts in the APK's assets with
 * web/table.html, so there is one set of rules and one robot to change. This WebView shows them; the remote's keys go
 * straight to the page (TableHost.key), and the page reads who's playing from People. Each person's levels and tips
 * stay in files/table.json on this TV and are never sent anywhere.
 */
public class TableActivity extends Activity {
    static void open(Context c) { open(c, null); }

    /** start: "silly" opens the silly games (web/laughs.js), "lunch" school lunches (web/lunch.js), "arcade" the arcade (web/arcade.js), "rcland" Milo's Remote Control Land (web/rcland.js), "candy" London's Candy Land (web/candy.js), "bricks" Leo's Brick World (web/bricks.js), "tunes" Talia's Music World (web/tunes.js), "dinos" Milo's Dino and Spider World (web/dinos.js), "road" Build a road, "bridge" Build a bridge and "town" Plan a town (web/builder.js), "chores" Daily chores (web/chores.js), "wall" the family wall and to-dos (web/wall.js), "morning" the Morning board (web/morning.js), "week" Our week, the Sunday family recap (web/week.js), "xmas" Beyond™ Christmas (web/xmas.js, ADR 0089), "scores" the family scoreboard (web/scores.js), "sky" Look around (web/skylook.js), "lights" the light show (web/lights.js) and "guides" How to play (web/guides.js), rather than the board and card games. "coach:<game>" is Kea the coach's first-time offer for a native game, which then starts it, and "guide:<game>" one game's How to play (ADR 0075). */
    static void open(Context c, String start) {
        c.startActivity(new Intent(c, TableActivity.class).putExtra("start", start).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    /**
     * The Morning board (web/morning.js, ADR 0069) opens by itself the first time the home screen shows between 5 and
     * 10 in the morning, once a day, when the TV is linked to Beyond Family and nobody turned it off. Same rule as
     * Morning.rules.due: change one, change both. Called from HomeActivity.onResume.
     */
    static void maybeMorning(Activity home) {
        java.util.Calendar now = java.util.Calendar.getInstance();
        int h = now.get(java.util.Calendar.HOUR_OF_DAY);
        String today = String.format(java.util.Locale.ROOT, "%04d-%02d-%02d", now.get(java.util.Calendar.YEAR),
                now.get(java.util.Calendar.MONTH) + 1, now.get(java.util.Calendar.DAY_OF_MONTH));
        if (h < 5 || h >= 10 || !Prefs.morningAuto() || today.equals(Prefs.morningShown()) || !Family.linked(home)) return;
        // A moment later, and only if the home screen is still in front: Who's watching or the pets come first.
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
            if (!ScreenTimeService.homeInFront || home.isFinishing() || today.equals(Prefs.morningShown())) return;
            Prefs.setMorningShown(today);
            open(home, "morning");
        }, 1500);
    }

    /**
     * Our week (web/week.js, ADR 0077) opens by itself the first time the home screen shows on a Sunday between 4 and 9
     * at night, once a week, when there's a family here (more than one person, or Beyond Family) and nobody turned it
     * off. WeekRecap holds the rule, the twin of Week.rules.due. Called from HomeActivity.onResume.
     */
    static void maybeWeek(Activity home) {
        java.util.Calendar now = java.util.Calendar.getInstance();
        boolean family = People.list(home).size() > 1 || Family.linked(home);
        if (!WeekRecap.due(now, Prefs.weekAuto(), Prefs.weekShown(), family)) return;
        String week = WeekRecap.weekOf(now);
        // A moment later, and only if the home screen is still in front: Who's watching comes first.
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
            if (!ScreenTimeService.homeInFront || home.isFinishing() || week.equals(Prefs.weekShown())) return;
            Prefs.setWeekShown(week);
            open(home, "week");
        }, 1800);
    }

    /** The screen showing Look around, if there is one: a phone's compass (Family, ADR 0040) turns its view. */
    private static volatile TableActivity sky;

    /** True while Look around is showing, so a second Point the sky does not stack another screen on it. */
    static boolean skyOpen() { return sky != null; }

    /** Turns Look around to where a phone is pointing. Nothing happens when it isn't showing, so a stray update never opens a screen. */
    static void look(double az, double alt) {
        TableActivity a = sky;
        if (a == null || Double.isNaN(az) || Double.isNaN(alt)) return;
        final String js = String.format(java.util.Locale.ROOT, "if(window.SkyLook)SkyLook.look(%.1f,%.1f)", az, alt);
        a.runOnUiThread(() -> { if (a.web != null) a.web.evaluateJavascript(js, null); });
    }

    /** The games screen while it is in front: a phone controller's presses go straight into its page (ADR 0080). */
    private static volatile TableActivity front;

    /**
     * One press from a phone controller, into the page in front, as {button, memberId, name, colour}. False when no
     * games screen is in front, so Family presses the key through the TV's own ADB instead, like the phone's remote.
     */
    static boolean pad(String button, String memberId, String name, String colour) {
        TableActivity a = front;
        if (a == null) return false;
        org.json.JSONObject o = new org.json.JSONObject();
        try {
            o.put("button", button);
            o.put("memberId", memberId);
            o.put("name", name);
            o.put("colour", colour);
        } catch (org.json.JSONException e) {
            return false;
        }
        // U+2028 and U+2029 are fine in JSON but end a line in JavaScript.
        final String js = "window.TableHost && TableHost.pad && TableHost.pad(" + o.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029") + ")";
        a.runOnUiThread(() -> { if (a.web != null) a.web.evaluateJavascript(js, null); });
        return true;
    }

    private static final String FILE = "table.json";
    private static final int ASK_MIC = 41, ASK_CAMERA = 42;
    private WebView web;
    // The light show's way to Beyond Music (ADR 0027's relay on 127.0.0.1), started the first time the page asks.
    private MusicRelay relay;
    // The light show's "The TV's sound" (ADR 0044): Android's Visualizer on the TV's output, only while it's on screen.
    private final TvSound tvSound = new TvSound();
    // The light show's "Listen to the room" (ADR 0050): a USB or built-in microphone picked by the app, not the WebView.
    private final RoomSound roomSound = new RoomSound();

    /** Android is asking for the camera or microphone over the page (onRequestPermissionsResult clears it). */
    private boolean asking;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Watchdog.install(this);
        Ui.init(this);
        try {
            web = new WebView(this);
            web.setWebViewClient(new SafeWeb());   // links never leave for another app (ADR 0109)
        } catch (Throwable t) {
            // No WebView on this TV (it's switched off or missing): nothing to play the games in.
            Toast.makeText(this, Ui.tr("Os jogos precisam do Android System WebView.", "The games need Android System WebView.",
                    "Los juegos necesitan Android System WebView."), Toast.LENGTH_LONG).show();
            finish();
            return;
        }
        web.setBackgroundColor(0xFF0D0C18);
        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);   // the games make their sounds without a tap
        // The page is drawn on a 1920 x 1080 stage (its viewport tag): without these the WebView lays it out at the
        // screen's width in dp (960 on a 1080p TV), so everything came out twice the size and ran off the right.
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        ws.setTextZoom(100);
        web.setFocusable(false);
        web.addJavascriptInterface(new Bridge(), "BeyondTable");
        // The light show's "Listen to the room" (ADR 0041): only the microphone, only for our own page, and only once
        // the person has said yes to Android's own question. The sound is read as levels on the TV, never kept.
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {
                boolean ours = r.getOrigin() != null && "file".equals(r.getOrigin().getScheme());
                // The light show's "Wave to make ripples" (ADR 0050): the camera, only once Android's own question said
                // yes. Its pictures are only compared on the TV, a few small grey frames at a time, never kept or sent.
                if (ours && r.getResources().length == 1) {
                    String want = r.getResources()[0];
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(want) && micAllowed()) { r.grant(r.getResources()); return; }
                    if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(want) && cameraAllowed()) { r.grant(r.getResources()); return; }
                }
                r.deny();
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/table.html");
        if ("sky".equals(getIntent().getStringExtra("start"))) sky = this;
    }

    /** Answers the page's n-th question to Beyond Family (wall.js). On the main thread, where Family calls back. */
    private void answer(int n, boolean ok) {
        // The wall and the Morning board each keep their own numbers; only one of them is open at a time.
        if (web != null) web.evaluateJavascript("window.Wall && Wall.answer(" + n + ", " + ok + "); window.Morning && Morning.answer && Morning.answer(" + n + ", " + ok + ")", null);
    }

    /** Beyond Family's answer to link.js's call n (ADR 0118). The JSON goes in as a string literal, never as code. */
    private void linkAnswer(int n, int status, String json) {
        if (web != null) web.evaluateJavascript("window.Link && Link.answer(" + n + ", " + status + ", " + JSONObject.quote(json) + ")", null);
    }

    /** What the page asks of the TV. Runs on the WebView's own thread. */
    private final class Bridge {
        @JavascriptInterface public String people() {
            JSONArray out = new JSONArray();
            for (People.Person p : People.list(TableActivity.this)) {
                try {
                    out.put(new JSONObject().put("id", p.id).put("name", p.name == null ? "" : p.name)
                            .put("emoji", p.emoji == null ? "" : p.emoji).put("colour", String.format("#%06X", p.colour & 0xFFFFFF))
                            .put("kid", p.kid).put("teen", p.teen).put("parent", p.parent == null ? "" : p.parent));
                } catch (JSONException ignored) {
                }
            }
            return out.toString();
        }

        @JavascriptInterface public String current() {
            People.Person p = People.current(TableActivity.this);
            return p == null || p.id == null ? "" : p.id;
        }

        @JavascriptInterface public String language() { return Ui.language; }

        /** The family wall and everyone's to-dos (web/wall.js, ADR 0067): {wall, todos}. */
        @JavascriptInterface public String wall() { return Family.wallJson(); }

        /** Linked to a household, so notes and games can reach the house's other TVs (web/link.js, ADR 0118). */
        @JavascriptInterface public boolean familyLinked() { return Family.linked(TableActivity.this); }

        /**
         * One call to Beyond Family as this TV, for web/link.js: only the kids' worlds and the two-TV games, nothing
         * else. The answer comes back as Link.answer(n, status, json), on the main thread.
         */
        @JavascriptInterface public void family(int n, String method, String path, String body) {
            final boolean get = "GET".equals(method);
            if (!(get || "POST".equals(method)) || path == null || !path.matches("/tv/(worlds|play)(/[A-Za-z0-9_-]+)*(\\?[A-Za-z0-9=&_-]*)?")) {
                runOnUiThread(() -> linkAnswer(n, 400, "{}"));
                return;
            }
            final android.content.Context app = getApplicationContext();
            new Thread(() -> {
                int status;
                String json;
                try {
                    JSONObject in = get || body == null || body.isEmpty() ? null : new JSONObject(body);
                    json = Family.call(app, method, path, in, 20_000).toString();
                    status = 200;
                } catch (Family.Fail f) {
                    status = f.status;
                    json = "{}";
                } catch (Throwable t) {
                    status = 0;
                    json = "{}";
                }
                final int s = status;
                final String j = json;
                runOnUiThread(() -> linkAnswer(n, s, j));
            }, "beyond-link").start();
        }

        /** Ticks a to-do in Beyond Family; the answer comes back as Wall.answer(n, ok). */
        @JavascriptInterface public void tick(int n, String id, String member, boolean on) {
            Family.tickTodo(TableActivity.this, id, member, on, ok -> answer(n, ok));
        }

        /** Puts a sticky on the family wall; the answer comes back as Wall.answer(n, ok). */
        @JavascriptInterface public void sticky(int n, String text, String colour, String member) {
            Family.sticky(TableActivity.this, text, colour, member, ok -> answer(n, ok));
        }

        /** Ticks an item on the household's HQ lists; the answer comes back as Wall.answer(n, ok). */
        @JavascriptInterface public void listTick(int n, String id, boolean on) {
            Family.tickList(TableActivity.this, id, on, ok -> answer(n, ok));
        }

        /** Adds to one of the household's HQ lists; the answer comes back as Wall.answer(n, ok). */
        @JavascriptInterface public void listAdd(int n, String kind, String text) {
            Family.addToList(TableActivity.this, kind, text, ok -> answer(n, ok));
        }

        /** The tidy-up race's places for the family scoreboard (ScoreLog, ADR 0057). */
        @JavascriptInterface public String scores() { return ScoreLog.all(TableActivity.this); }

        /** Where the TV is, for the sky: latitude and longitude as set in Home Settings, the city and the country. */
        @JavascriptInterface public String place() {
            try {
                return new JSONObject().put("lat", Prefs.latitude()).put("lon", Prefs.longitude()).put("city", Prefs.city())
                        .put("country", Config.TMDB_REGION.trim().toUpperCase(java.util.Locale.ROOT)).toString();
            } catch (JSONException e) {
                return "";
            }
        }

        /** Today for the Morning board (web/morning.js, ADR 0069): to-dos, the noticeboard and the weather. */
        @JavascriptInterface public String morning() { return Family.morning(TableActivity.this).toString(); }

        /** The Morning board's Show it each morning. */
        @JavascriptInterface public void morningAuto(boolean on) { Prefs.setMorningAuto(on); }

        /**
         * Our week (web/week.js, ADR 0077): the household's name and up to four of the family's own photos that came
         * in since the week began, small, as data the page shows. They never leave the TV.
         */
        @JavascriptInterface public String week(double since) {
            JSONObject out = new JSONObject();
            try {
                out.put("home", Family.linked(TableActivity.this) ? Family.homeName(TableActivity.this) : "");
                out.put("photos", FamilyPhotos.since(TableActivity.this, (long) since, 4));
            } catch (JSONException ignored) {
            }
            return out.toString();
        }

        /** Our week's Show it on Sundays. */
        @JavascriptInterface public void weekAuto(boolean on) { Prefs.setWeekAuto(on); }

        /** Which games to open: "silly" for the silly games, "arcade" for the arcade, otherwise the board and card games. */
        @JavascriptInterface public String start() {
            String s = getIntent().getStringExtra("start");
            return s == null ? "" : s;
        }

        /** Beyond Music through this TV's relay, for the light show, or "" when there's no music to be found. */
        @JavascriptInterface public String music() {
            synchronized (TableActivity.this) {
                if (relay != null) return "http://127.0.0.1:" + relay.port();
                String base = Music.base();
                if (base == null) return "";
                try {
                    relay = new MusicRelay(new URL(base));
                    relay.start();
                    return "http://127.0.0.1:" + relay.port();
                } catch (Exception e) {
                    relay = null;
                    return "";
                }
            }
        }

        /** Whether this TV has a microphone at all (built in, often only in the remote, or a USB one or webcam plugged in). */
        @JavascriptInterface public boolean canListen() {
            return getPackageManager().hasSystemFeature(PackageManager.FEATURE_MICROPHONE) || RoomSound.any(TableActivity.this);
        }

        /** "usb" when a USB microphone or webcam is plugged in, "tv" for one built in (often the remote's), else "". */
        @JavascriptInterface public String micKind() {
            android.media.AudioDeviceInfo d = RoomSound.best(TableActivity.this);
            if (d == null) return "";
            return d.getType() == android.media.AudioDeviceInfo.TYPE_BUILTIN_MIC ? "tv" : "usb";
        }

        /** Starts listening to the room after ask() said yes: "usb", "tv" or "other" for the microphone, or "". */
        @JavascriptInterface public String roomStart() { return micAllowed() ? roomSound.start(TableActivity.this) : ""; }

        /** The microphone gave exact silence: the next way to open it, or "" when none is left (RoomSound.next). */
        @JavascriptInterface public String roomNext() { return micAllowed() ? roomSound.next(TableActivity.this) : ""; }

        @JavascriptInterface public String roomFft() { return roomSound.fft(); }

        @JavascriptInterface public String roomWave() { return roomSound.wave(); }

        @JavascriptInterface public int roomNyquist() { return roomSound.nyquist(); }

        @JavascriptInterface public float roomPeak() { return roomSound.peak(); }

        @JavascriptInterface public void roomStop() { roomSound.stop(); }

        /** A camera is plugged in or built in right now, for "Wave to make ripples". */
        @JavascriptInterface public boolean canWatch() {
            try {
                android.hardware.camera2.CameraManager cm = (android.hardware.camera2.CameraManager) getSystemService(Context.CAMERA_SERVICE);
                return cm != null && cm.getCameraIdList().length > 0;
            } catch (Throwable t) {
                return false;
            }
        }

        /** Asks Android for the camera; the answer comes back as Lights.cameraAnswer(true or false). */
        @JavascriptInterface public void askCamera() {
            runOnUiThread(() -> {
                if (cameraAllowed()) cameraAnswer(true);
                else { asking = true; requestPermissions(new String[]{Manifest.permission.CAMERA}, ASK_CAMERA); }
            });
        }

        /** Asks Android for the microphone; the answer comes back as Lights.answer(true or false). */
        @JavascriptInterface public void ask() {
            runOnUiThread(() -> {
                if (micAllowed()) answer(true);
                else { asking = true; requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, ASK_MIC); }
            });
        }

        /** The TV's own sound can be drawn: Visualizer needs the microphone permission and an audio output. */
        @JavascriptInterface public boolean canHearTv() {
            return getPackageManager().hasSystemFeature(PackageManager.FEATURE_AUDIO_OUTPUT);
        }

        /** Starts listening to the TV's output, after ask() said yes; false when this TV won't share it. */
        @JavascriptInterface public boolean tvStart() { return micAllowed() && tvSound.start(); }

        @JavascriptInterface public String tvFft() { return tvSound.fft(); }

        @JavascriptInterface public String tvWave() { return tvSound.wave(); }

        @JavascriptInterface public int tvNyquist() { return tvSound.nyquist(); }

        @JavascriptInterface public void tvStop() { tvSound.stop(); }

        /** Older TVs (Android 9 to 11) and 1 GB ones: the light show starts in its light mode. */
        @JavascriptInterface public boolean lowPower() {
            ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
            return Ui.LEGACY || (am != null && am.isLowRamDevice());
        }

        /** A kid watching with a grown-up PIN set: grown-up things (Start fresh) wait for a grown-up. */
        @JavascriptInterface public boolean locked() { return People.kid(TableActivity.this) && People.hasPin(TableActivity.this); }

        @JavascriptInterface public String load() {
            File f = new File(getFilesDir(), FILE);
            if (!f.exists()) return "";
            try (FileInputStream in = new FileInputStream(f)) {
                byte[] b = new byte[(int) Math.min(f.length(), 512 * 1024)];
                int n = 0, r;
                while (n < b.length && (r = in.read(b, n, b.length - n)) > 0) n += r;
                return new String(b, 0, n, StandardCharsets.UTF_8);
            } catch (IOException e) {
                return "";
            }
        }

        @JavascriptInterface public void save(String json) {
            if (json == null || json.length() > 512 * 1024) return;
            File tmp = new File(getFilesDir(), FILE + ".tmp");
            try (FileOutputStream out = new FileOutputStream(tmp)) {
                out.write(json.getBytes(StandardCharsets.UTF_8));
            } catch (IOException e) {
                return;
            }
            if (!tmp.renameTo(new File(getFilesDir(), FILE))) tmp.delete();
        }

        @JavascriptInterface public void toast(String text) {
            runOnUiThread(() -> Toast.makeText(TableActivity.this, text, Toast.LENGTH_SHORT).show());
        }

        @JavascriptInterface public void close() { runOnUiThread(TableActivity.this::finish); }

        /** Kea the coach (web/guides.js, ADR 0075): whether this TV has offered a game's guide yet, kept in Prefs so GamesActivity knows too. */
        @JavascriptInterface public boolean coached(String id) { return Prefs.coached(id); }

        @JavascriptInterface public void setCoached(String id) { Prefs.setCoached(id); }

        /** After Kea's first-time offer ("coach:karaoke"), starts that native game and closes this screen. */
        @JavascriptInterface public void play(String id) {
            runOnUiThread(() -> {
                if (GamesActivity.NATIVE.contains(id)) GamesActivity.start(TableActivity.this, id);
                finish();
            });
        }
    }

    private boolean micAllowed() {
        return checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean cameraAllowed() {
        return checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
    }

    private void cameraAnswer(boolean yes) {
        if (web != null) web.evaluateJavascript("window.Lights && Lights.cameraAnswer(" + yes + ")", null);
    }

    private void answer(boolean yes) {
        if (web != null) web.evaluateJavascript("window.Lights && Lights.answer(" + yes + ")", null);
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        asking = false;
        if (code == ASK_MIC) answer(results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED);
        if (code == ASK_CAMERA) cameraAnswer(results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED);
    }

    /** The remote straight to the page: arrows, OK and Back, as the LG and Samsung key codes the games expect. */
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int js;
        switch (e.getKeyCode()) {
            case KeyEvent.KEYCODE_DPAD_LEFT: js = 37; break;
            case KeyEvent.KEYCODE_DPAD_UP: js = 38; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: js = 39; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: js = 40; break;
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER:
            case KeyEvent.KEYCODE_BUTTON_A: js = 13; break;
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_ESCAPE:
            case KeyEvent.KEYCODE_BUTTON_B: js = 4; break;
            default: return super.dispatchKeyEvent(e);
        }
        // One press, one key: a held OK must not slap over and over.
        if (web != null && e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) {
            web.evaluateJavascript("window.TableHost && TableHost.key(" + js + ")", null);
        }
        return true;
    }

    @Override protected void onPause() {
        super.onPause();
        if (front == this) front = null;
        // Off to the home screen or another app: the light show ends rather than listening and drawing behind it
        // (Kyle 24/11/2026: it kept going in the background and the TV hung). Its buttons are there on the way back.
        // Android's own question about the camera or microphone covers the page for a moment: that isn't leaving.
        if (asking) return;
        if (web != null) {
            web.evaluateJavascript("window.Lights && Lights.away && Lights.away(); window.LightShape && LightShape.away && LightShape.away(); window.Xmas && Xmas.away && Xmas.away()", null);
            web.onPause();
        }
        tvSound.stop();
        roomSound.stop();
    }

    @Override protected void onResume() {
        super.onResume();
        front = this;
        if (web != null) web.onResume();
    }

    @Override protected void onStop() {
        super.onStop();
        // Out of sight for good (Home pressed, not a question on top): let go of the page, its canvas and the WebView,
        // which share the home screen's process. The games keep their progress as they go, so a fresh start finds it.
        if (!isChangingConfigurations() && !isFinishing() && !asking && web != null) finish();
    }

    @Override protected void onDestroy() {
        if (sky == this) sky = null;
        if (front == this) front = null;
        tvSound.stop();
        roomSound.stop();
        synchronized (this) {
            if (relay != null) relay.close();
            relay = null;
        }
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
