package nz.gobeyond.tv;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Set up from your phone (ADR 0092): a QR code for a phone on the same Wi-Fi, like Family photos. The phone opens a
 * page from the TV with the home screen's apps, look, screensaver and town, and Send to my TV changes them here. The
 * TV only listens while this screen is open, for 20 minutes at most, and only to the code in the QR.
 */
public class DesignActivity extends Activity {
    private static final long OPEN_FOR = 20 * 60_000L;

    private final Handler main = new Handler(Looper.getMainLooper());
    /** Opened from Getting started (ADR 0093): the code goes through gobeyond.nz/tv/design, then back to Getting started. */
    static final String EXTRA_SETUP = "setup";
    static final String WEB = "https://gobeyond.nz/tv/design";
    /** Wrong grown-up PINs from phones before the kids' part stops listening, until the screen opens again. */
    private static final int MOST_WRONG_PINS = 5;
    private int wrongPins;
    private PhotoDrop drop;
    private boolean setup;
    private TextView status;

    /** From Getting started: the result is RESULT_OK once a design arrives. */
    static void openForSetup(Activity a, int request) {
        a.startActivityForResult(new Intent(a, DesignActivity.class).putExtra(EXTRA_SETUP, true), request);
    }

    static void open(Context c) {
        c.startActivity(new Intent(c, DesignActivity.class));
    }

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Watchdog.install(this);
        Ui.init(this);
        setup = getIntent().getBooleanExtra(EXTRA_SETUP, false);
        float k = getResources().getDisplayMetrics().widthPixels / 1920f;
        String code = String.format(Locale.ROOT, "%04d", new SecureRandom().nextInt(10000));
        String address = PhotoDrop.address();
        final Context app = getApplicationContext();
        try {
            drop = new PhotoDrop(page(), code, new PhotoDrop.Sink() {
                @Override public boolean save(byte[] picture, boolean art, String by) { return false; }
                @Override public String names() { return "[]"; }
                @Override public String design() { return state(app); }
                @Override public boolean apply(String form) {
                    List<String[]> candidates = HomeApps.shelfCandidates(app);
                    PhoneDesign d = PhoneDesign.read(form, towns(), new HashSet<>(ids(candidates)), HomeApps.MAX_SHELF);
                    List<PhoneDesign.Kid> kids = new ArrayList<>();
                    String newPin = null;
                    if (!PhotoDrop.param(form, "kids").isEmpty()) {
                        String pin = PhotoDrop.param(form, "pin");
                        String verdict = pinFor(app, pin);
                        if (verdict == null) return false;
                        if ("new".equals(verdict)) newPin = pin;
                        Set<String> ids = new HashSet<>();
                        for (People.Person p : kidsHere(app)) ids.add(p.id);
                        kids = PhoneDesign.readKids(form, ids, new HashSet<>(ids(candidates)));
                    }
                    if (d == null && kids.isEmpty()) return false;
                    final List<PhoneDesign.Kid> k = kids;
                    final String pinNow = newPin;
                    main.post(() -> applied(d, k, pinNow));
                    return true;
                }
                @Override public String kids(String form) {
                    String verdict = pinFor(app, PhotoDrop.param(form, "pin"));
                    if (verdict == null) {
                        int left = Math.max(0, MOST_WRONG_PINS - wrongPins);
                        return "{\"ok\":false,\"why\":\"" + (left == 0 ? "locked" : "pin") + "\",\"left\":" + left + "}";
                    }
                    return kidsNow(app, "new".equals(verdict));
                }
            });
            drop.start();
        } catch (Exception e) {
            AppLog.w("set up from phone: couldn't listen: " + e.getMessage());
            drop = null;
        }

        FrameLayout root = new FrameLayout(this);
        root.addView(new FeedbackActivity.Backdrop(this), new FrameLayout.LayoutParams(-1, -1));
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        root.addView(row, new FrameLayout.LayoutParams(Math.round(1640 * k), -2, Gravity.CENTER));

        LinearLayout words = new LinearLayout(this);
        words.setOrientation(LinearLayout.VERTICAL);
        row.addView(words, new LinearLayout.LayoutParams(0, -2, 1));
        words.addView(left(FeedbackActivity.text(this, Ui.tr("Configure pelo celular", "Set up from your phone", "Configura desde el móvil"),
                Ui.displaySemibold, 72 * k, 0xFFFFFFFF)), new LinearLayout.LayoutParams(-1, -2));
        String steps = drop == null || address == null
                ? Ui.tr("A TV não está na rede de casa agora. Ligue o Wi-Fi e tente de novo.",
                        "The TV isn't on your home network right now. Check the Wi-Fi and try again.",
                        "La TV no está en la red de casa ahora. Revisa el Wi-Fi y vuelve a intentarlo.")
                : setup ? Ui.tr("1. Aponte a câmera do celular para o código.\n2. Já fez o seu em gobeyond.nz? Ele aparece. Se não, faça agora.\n3. Toque em Enviar para a TV.",
                        "1. Point your phone's camera at the code.\n2. Designed yours on gobeyond.nz? It's there. If not, do it now.\n3. Tap Send to my TV.",
                        "1. Apunta la cámara del móvil al código.\n2. ¿Hiciste el tuyo en gobeyond.nz? Ahí está. Si no, hazlo ahora.\n3. Toca Enviar a la TV.")
                : Ui.tr("1. Aponte a câmera do celular para o código.\n2. Arrume seus apps e escolha o visual.\n3. Toque em Enviar para a TV.",
                        "1. Point your phone's camera at the code.\n2. Tidy your apps and pick a look.\n3. Tap Send to my TV.",
                        "1. Apunta la cámara del móvil al código.\n2. Ordena tus apps y elige el aspecto.\n3. Toca Enviar a la TV.");
        TextView how = left(FeedbackActivity.text(this, steps, Ui.regular, 38 * k, 0xE6FFFFFF));
        how.setLineSpacing(14 * k, 1);
        how.setPadding(0, Math.round(30 * k), 0, 0);
        words.addView(how, new LinearLayout.LayoutParams(-1, -2));
        String local = address == null || drop == null ? null : "http://" + address + ":" + drop.port() + "/?c=" + code;
        String url = local == null || !setup ? local : WEB + "?to=" + java.net.URLEncoder.encode(local);
        if (url != null) {
            TextView typed = left(FeedbackActivity.text(this, Ui.tr("Ou abra ", "Or open ", "O abre ") + address + ":" + drop.port()
                    + Ui.tr(" e digite ", " and type ", " y escribe ") + code, Ui.regular, 30 * k, 0xA6FFFFFF));
            typed.setPadding(0, Math.round(28 * k), 0, 0);
            words.addView(typed, new LinearLayout.LayoutParams(-1, -2));
        }
        status = left(FeedbackActivity.text(this, Ui.tr("Nada muda até você tocar em Enviar.", "Nothing changes until you tap Send.",
                "Nada cambia hasta que toques Enviar."), Ui.medium, 32 * k, 0xFFFFFFFF));
        status.setPadding(0, Math.round(40 * k), 0, Math.round(40 * k));
        words.addView(status, new LinearLayout.LayoutParams(-1, -2));

        Button done = FeedbackActivity.button(this, "✓  " + Ui.tr("Pronto", "Done", "Listo"), k, true);
        done.setOnClickListener(v -> finish());
        LinearLayout buttons = new LinearLayout(this);
        buttons.addView(done, new LinearLayout.LayoutParams(-2, Math.round(96 * k)));
        words.addView(buttons, new LinearLayout.LayoutParams(-1, -2));

        if (url != null) {
            PhotosActivity.QrView qr = new PhotosActivity.QrView(this, Qr.encode(url));
            LinearLayout.LayoutParams qp = new LinearLayout.LayoutParams(Math.round(520 * k), Math.round(520 * k));
            qp.leftMargin = Math.round(80 * k);
            row.addView(qr, qp);
        }
        setContentView(root);
        done.requestFocus();
        main.postDelayed(this::finish, OPEN_FOR);
    }

    private static TextView left(TextView t) {
        t.setGravity(Gravity.START);
        return t;
    }

    static List<String> towns() {
        List<String> out = new ArrayList<>();
        for (String[] c : SetupActivity.CITIES) out.add(c[0]);
        return out;
    }

    private static List<String> ids(List<String[]> apps) {
        List<String> out = new ArrayList<>();
        for (String[] a : apps) out.add(a[0]);
        return out;
    }

    /** The home screen now: the shelf's apps first, in order, then the rest the shelf could hold. Off the UI thread. */
    private static String state(Context c) {
        PackageManager pm = c.getPackageManager();
        Set<String> on = new LinkedHashSet<>();
        for (String pkg : HomeApps.shelfPackages(c)) if (HomeApps.launchIntent(pm, pkg) != null) on.add(pkg);
        List<String[]> candidates = HomeApps.shelfCandidates(c), apps = new ArrayList<>();
        for (String pkg : on) for (String[] a : candidates) if (a[0].equals(pkg)) { apps.add(keyed(a)); break; }
        for (String[] a : candidates) if (!on.contains(a[0])) apps.add(keyed(a));
        return PhoneDesign.withKids(PhoneDesign.state(Prefs.theme(), Prefs.screensaver(), Prefs.city(), Prefs.weather(), Prefs.kupu(),
                Prefs.festive(), Prefs.sounds(), towns(), apps, on, HomeApps.MAX_SHELF, "",
                Config.TMDB_REGION.trim().toUpperCase(java.util.Locale.ROOT)), People.hasPin(c), kidsHere(c).size());
    }

    // MARK: - Kids, behind the grown-up PIN (ADR 0099)

    /** "ok" or "new" (PhoneDesign.pinCheck), or null for a wrong PIN or too many of them. */
    private synchronized String pinFor(Context c, String typed) {
        if (wrongPins >= MOST_WRONG_PINS) return null;
        String verdict = PhoneDesign.pinCheck(People.pin(c), typed);
        if (!"wrong".equals(verdict)) return verdict;
        wrongPins++;
        AppLog.w("set up from phone: wrong grown-up PIN");
        return null;
    }

    /** The kids on this TV (not Family). */
    private static List<People.Person> kidsHere(Context c) {
        List<People.Person> out = new ArrayList<>();
        for (People.Person p : People.list(c)) if (p.kid && !p.together()) out.add(p);
        return out;
    }

    /** Each kid's rules as they are now, for the phone, as on the TV's own page (WhoActivity.kidRules). */
    private static String kidsNow(Context c, boolean newPin) {
        List<String[]> apps = HomeApps.shelfCandidates(c);
        List<PhoneDesign.Kid> kids = new ArrayList<>();
        for (People.Person p : kidsHere(c)) {
            PhoneDesign.Kid k = new PhoneDesign.Kid();
            k.id = p.id;
            k.name = p.name;
            k.time = ScreenTimeService.limit(c, p.id);
            k.bed = ScreenTimeService.bed(c, p.id);
            k.live = !People.liveOff(c, p.id);
            k.apps = People.kidApps(c, p.id);
            for (String[] a : apps) if (p.teen ? People.teenApp(a[0]) : People.kidApp(a[0])) k.auto.add(a[0]);
            kids.add(k);
        }
        return PhoneDesign.kidsState(newPin, kids, apps);
    }

    private static String[] keyed(String[] app) {
        return new String[] {app[0], app[1], PhoneDesign.keyOf(app[0], app[1])};
    }

    /** On the UI thread: the phone's choices, then home to see them. */
    private void applied(PhoneDesign d, List<PhoneDesign.Kid> kids, String newPin) {
        if (isFinishing()) return;
        if (newPin != null) People.setPin(this, newPin);
        for (PhoneDesign.Kid k : kids) {
            ScreenTimeService.setLimit(this, k.id, k.time);
            ScreenTimeService.setBed(this, k.id, k.bed);
            People.setLiveOff(this, k.id, !k.live);
            People.setKidApps(this, k.id, k.apps);
        }
        if (!kids.isEmpty()) AppLog.w("set up from phone: kids' rules for " + kids.size());
        if (d != null) design(d);
        AppLog.w("set up from phone: applied");
        status.setText("✓  " + Ui.tr("Pronto! Sua tela inicial mudou.", "Done! Your home screen has changed.", "¡Listo! Tu pantalla de inicio ha cambiado."));
        main.postDelayed(() -> {
            if (isFinishing()) return;
            if (setup) setResult(RESULT_OK);
            else startActivity(new Intent(this, HomeActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP));
            finish();
        }, 2500);
    }

    private static void design(PhoneDesign d) {
        if (d.theme != null) Prefs.setTheme(d.theme);
        if (d.saver != null) Prefs.setScreensaver(d.saver);
        if (d.weather != null) Prefs.setWeather(d.weather);
        if (d.kupu != null) Prefs.setKupu(d.kupu);
        if (d.festive != null) Prefs.setFestive(d.festive);
        if (d.sounds != null) Prefs.setSounds(d.sounds);
        if (d.town != null) {
            if (d.latitude != null) Prefs.setCity(d.town, d.latitude, d.longitude);
            else for (String[] c : SetupActivity.CITIES) if (c[0].equals(d.town)) Prefs.setCity(c[0], c[1], c[2]);
        }
        if (d.shelf != null) Prefs.setShelf(d.shelf);
    }

    private byte[] page() throws Exception {
        try (InputStream in = getAssets().open("design.html")) {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
            return b.toByteArray();
        }
    }

    @Override protected void onDestroy() {
        main.removeCallbacksAndMessages(null);
        if (drop != null) drop.close();
        super.onDestroy();
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int code = e.getKeyCode();
        if (code == KeyEvent.KEYCODE_BACK || code == KeyEvent.KEYCODE_ESCAPE) {
            if (e.getAction() == KeyEvent.ACTION_UP) finish();
            return true;
        }
        return super.dispatchKeyEvent(e);
    }
}
